const VAULT_STORAGE_KEY = 'harness-jack-vault-v1';
const PKCE_VERIFIER_KEY = 'harness-or-pkce-verifier';

function base64UrlEncode(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function generatePkcePair() {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error('PKCE OAuth requires HTTPS or localhost (WebCrypto unavailable on plain LAN HTTP).');
  }
  const randomBytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(randomBytes);
  const verifier = base64UrlEncode(randomBytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64UrlEncode(new Uint8Array(digest));
  return { verifier, challenge };
}

function defaultLedger() {
  return {
    promptTokens: 0,
    completionTokens: 0,
    requests: 0,
    lastRateLimit: null,
  };
}

export function createVault({
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  fetchImpl = typeof fetch !== 'undefined' ? fetch : null,
  windowObj = typeof window !== 'undefined' ? window : null,
} = {}) {
  const listeners = new Set();
  let state = { credentials: {} };

  function load() {
    if (!storage) return;
    try {
      const raw = storage.getItem(VAULT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.credentials !== null &&
        typeof parsed.credentials === 'object' &&
        !Array.isArray(parsed.credentials)
      ) {
        state = { credentials: parsed.credentials };
      }
    } catch {
      state = { credentials: {} };
    }
  }

  function persist() {
    if (storage) {
      try {
        storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(state));
      } catch {}
    }
    listeners.forEach((fn) => fn(getSummary()));
  }

  load();

  function getCredential(providerId) {
    if (!providerId) return null;
    return state.credentials[providerId] || null;
  }

  function saveKey(providerId, { apiKey, region, customModel, budgetUsd } = {}) {
    if (!providerId) return null;
    const prev = state.credentials[providerId] || {};
    const next = {
      ...prev,
      providerId,
      apiKey: apiKey !== undefined ? String(apiKey).trim() : (prev.apiKey || ''),
      region: region || prev.region || undefined,
      customModel: customModel !== undefined ? String(customModel).trim() : (prev.customModel || ''),
      budgetUsd: budgetUsd !== undefined ? budgetUsd : prev.budgetUsd,
      usageLedger: prev.usageLedger || defaultLedger(),
      updatedAt: Date.now(),
    };
    if (!next.apiKey) {
      delete state.credentials[providerId];
    } else {
      state.credentials[providerId] = next;
    }
    persist();
    return state.credentials[providerId] || null;
  }

  function removeKey(providerId) {
    delete state.credentials[providerId];
    persist();
  }

  function clearAll() {
    state = { credentials: {} };
    if (storage) {
      try {
        storage.removeItem(PKCE_VERIFIER_KEY);
      } catch {}
    }
    persist();
  }

  function recordChatUsage(providerId, { promptTokens = 0, completionTokens = 0, rateLimit = null } = {}) {
    if (!providerId) return;
    const prev = state.credentials[providerId] || {
      providerId,
      apiKey: '',
      usageLedger: defaultLedger(),
    };
    const ledger = prev.usageLedger || defaultLedger();
    state.credentials[providerId] = {
      ...prev,
      usageLedger: {
        promptTokens: ledger.promptTokens + (Number(promptTokens) || 0),
        completionTokens: ledger.completionTokens + (Number(completionTokens) || 0),
        requests: ledger.requests + 1,
        lastRateLimit: rateLimit || ledger.lastRateLimit || null,
      },
      updatedAt: Date.now(),
    };
    persist();
  }

  async function refreshQuota(providerId) {
    const cred = getCredential(providerId);
    if (!cred?.apiKey || !fetchImpl) return null;
    try {
      const res = await fetchImpl('/api/quota', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Provider-Key': cred.apiKey,
        },
        body: JSON.stringify({ providerId, region: cred.region }),
      });
      const data = await res.json();
      const latest = state.credentials[providerId];
      if (!latest) return data;
      state.credentials[providerId] = {
        ...latest,
        quota: data,
      };
      persist();
      return data;
    } catch (err) {
      const fallback = { ok: false, valid: false, providerId, note: err?.message || 'Network error', checkedAt: Date.now() };
      const latest = state.credentials[providerId];
      if (latest) {
        state.credentials[providerId] = { ...latest, quota: fallback };
        persist();
      }
      return fallback;
    }
  }

  async function refreshModels(providerId) {
    const cred = getCredential(providerId);
    if (!cred?.apiKey || !fetchImpl) return null;
    try {
      const res = await fetchImpl('/api/models', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Provider-Key': cred.apiKey,
        },
        body: JSON.stringify({ providerId, region: cred.region }),
      });
      const data = await res.json();
      const latest = state.credentials[providerId];
      if (!latest) return data;
      const failed = res.ok === false || data?.ok === false || data?.valid === false;
      const models = failed
        ? (Array.isArray(latest.models) ? latest.models : [])
        : (Array.isArray(data?.models) ? data.models : (Array.isArray(latest.models) ? latest.models : []));
      state.credentials[providerId] = {
        ...latest,
        models,
        modelsCheckedAt: Date.now(),
        modelsError: failed ? (data.note || data.error || 'Model list unavailable') : null,
      };
      persist();
      return data;
    } catch (err) {
      const latest = state.credentials[providerId];
      if (latest) {
        state.credentials[providerId] = {
          ...latest,
          modelsCheckedAt: Date.now(),
          modelsError: err?.message || 'Network error',
        };
        persist();
      }
      return { ok: false, valid: false, providerId, models: [], note: err?.message || 'Network error' };
    }
  }

  async function refreshAllQuotas() {
    const ids = Object.keys(state.credentials).filter((id) => state.credentials[id]?.apiKey);
    await Promise.all(ids.map((id) => refreshQuota(id)));
  }

  async function startOpenRouterOAuth() {
    if (!windowObj?.location || !storage) return false;
    const { verifier, challenge } = await generatePkcePair();
    storage.setItem(PKCE_VERIFIER_KEY, verifier);
    const callbackUrl = `${windowObj.location.origin}${windowObj.location.pathname}`;
    const authUrl = `https://openrouter.ai/auth?callback_url=${encodeURIComponent(callbackUrl)}&code_challenge=${encodeURIComponent(challenge)}&code_challenge_method=S256`;
    windowObj.location.href = authUrl;
    return true;
  }

  async function consumeOpenRouterOAuthCallback() {
    if (!windowObj?.location?.search || !fetchImpl) return { ok: false, reason: 'no_callback' };
    const params = new URLSearchParams(windowObj.location.search);
    const code = params.get('code');
    if (!code) return { ok: false, reason: 'no_code' };

    const verifier = storage?.getItem(PKCE_VERIFIER_KEY);
    // Clean URL immediately so refresh won't replay stale code
    try {
      params.delete('code');
      const nextSearch = params.toString();
      const nextUrl = `${windowObj.location.pathname || '/'}${nextSearch ? `?${nextSearch}` : ''}`;
      windowObj.history?.replaceState({}, '', nextUrl);
    } catch {}

    if (!verifier) {
      return { ok: false, reason: 'missing_verifier' };
    }
    storage?.removeItem(PKCE_VERIFIER_KEY);

    try {
      const res = await fetchImpl('/api/oauth/openrouter/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          code_verifier: verifier,
          code_challenge_method: 'S256',
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.key) {
        return { ok: false, reason: json?.error || 'exchange_failed' };
      }
      saveKey('openrouter', { apiKey: json.key, region: 'global' });
      const quota = await refreshQuota('openrouter');
      return { ok: true, providerId: 'openrouter', quota };
    } catch (err) {
      return { ok: false, reason: err?.message || 'exchange_error' };
    }
  }

  function exportVaultJson() {
    return JSON.stringify(state, null, 2);
  }

  function importVaultJson(raw) {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (
      !parsed ||
      parsed.credentials === null ||
      typeof parsed.credentials !== 'object' ||
      Array.isArray(parsed.credentials)
    ) {
      throw new Error('Invalid vault backup JSON');
    }
    state = { credentials: { ...parsed.credentials } };
    persist();
  }

  function getSummary() {
    const entries = Object.values(state.credentials).filter((c) => Boolean(c?.apiKey));
    let sessionTokens = 0;
    let sessionRequests = 0;
    entries.forEach((c) => {
      sessionTokens += (c.usageLedger?.promptTokens || 0) + (c.usageLedger?.completionTokens || 0);
      sessionRequests += c.usageLedger?.requests || 0;
    });
    return {
      connectedCount: entries.length,
      sessionTokens,
      sessionRequests,
      credentials: { ...state.credentials },
    };
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  return {
    getCredential,
    saveKey,
    removeKey,
    clearAll,
    recordChatUsage,
    refreshQuota,
    refreshModels,
    refreshAllQuotas,
    startOpenRouterOAuth,
    consumeOpenRouterOAuthCallback,
    exportVaultJson,
    importVaultJson,
    getSummary,
    onChange,
  };
}
