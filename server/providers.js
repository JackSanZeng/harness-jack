export class ProviderValidationError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'ProviderValidationError';
    this.status = status;
  }
}

export const PROVIDER_ENDPOINTS = {
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    protocol: 'openai-compat',
    defaultRegion: 'global',
    regions: {
      global: 'https://openrouter.ai/api/v1',
    },
    keyUrl: 'https://openrouter.ai/settings/keys',
    supportsOAuth: true,
    quotaPath: '/credits',
    quotaMode: 'balance',
    windowQuota: 'api',
    defaultModels: ['anthropic/claude-sonnet-4', 'google/gemini-2.5-flash', 'deepseek/deepseek-r1:free', 'x-ai/grok-4'],
  },
  claude: {
    id: 'claude',
    label: 'Anthropic Claude',
    protocol: 'anthropic',
    defaultRegion: 'global',
    regions: {
      global: 'https://api.anthropic.com/v1',
    },
    keyUrl: 'https://console.anthropic.com/settings/keys',
    quotaPath: '/models',
    quotaMode: 'meter',
    windowQuota: 'console',
    defaultModels: ['claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-3-7-sonnet-20250219'],
  },
  gemini: {
    id: 'gemini',
    label: 'Google AI Studio',
    protocol: 'gemini',
    defaultRegion: 'global',
    regions: {
      global: 'https://generativelanguage.googleapis.com/v1beta',
    },
    keyUrl: 'https://aistudio.google.com/apikey',
    quotaPath: '/models',
    quotaMode: 'meter',
    windowQuota: 'console',
    videoQuota: { api: false },
    defaultModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    protocol: 'openai-compat',
    defaultRegion: 'global',
    regions: {
      global: 'https://api.openai.com/v1',
    },
    keyUrl: 'https://platform.openai.com/api-keys',
    quotaPath: '/models',
    quotaMode: 'meter',
    windowQuota: 'console',
    consoleUrl: 'https://platform.openai.com/usage',
    videoQuota: { api: false },
    defaultModels: ['gpt-4.1', 'o4-mini', 'gpt-4o'],
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    protocol: 'openai-compat',
    defaultRegion: 'global',
    regions: {
      global: 'https://api.deepseek.com',
    },
    keyUrl: 'https://platform.deepseek.com/api_keys',
    quotaPath: '/user/balance',
    quotaMode: 'balance',
    windowQuota: 'balance_only',
    defaultModels: ['deepseek-chat', 'deepseek-reasoner'],
    consoleUrl: 'https://platform.deepseek.com/usage',
  },
  kimi: {
    id: 'kimi',
    label: 'Moonshot Kimi',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://api.moonshot.cn/v1',
      intl: 'https://api.moonshot.ai/v1',
    },
    keyUrl: 'https://platform.moonshot.cn/console/api-keys',
    quotaPath: '/users/me/balance',
    quotaMode: 'balance',
    windowQuota: 'balance_only',
    defaultModels: ['kimi-k2-0905-preview', 'moonshot-v1-auto', 'moonshot-v1-32k'],
  },
  stepfun: {
    id: 'stepfun',
    label: 'StepFun (阶跃星辰)',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://api.stepfun.com/v1',
    },
    keyUrl: 'https://platform.stepfun.com/interface-key',
    quotaPath: '/accounts',
    quotaMode: 'balance',
    windowQuota: 'balance_only',
    consoleUrl: 'https://platform.stepfun.com/usage',
    videoQuota: { api: false },
    defaultModels: ['step-2-16k', 'step-1-8k', 'step-1o-turbo-vision'],
  },
  minimax: {
    id: 'minimax',
    label: 'MiniMax',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://api.minimaxi.com/v1',
      intl: 'https://api.minimax.io/v1',
    },
    keyUrl: 'https://platform.minimaxi.com/user-center/basic-information/interface-key',
    quotaPath: '/token_plan/remains',
    quotaMode: 'token_plan',
    windowQuota: 'api',
    videoQuota: { api: false },
    defaultModels: ['MiniMax-Text-01', 'MiniMax-M1'],
    consoleUrls: {
      cn: 'https://platform.minimaxi.com/console/usage',
      intl: 'https://platform.minimax.io/console/usage',
    },
  },
  glm: {
    id: 'glm',
    label: 'Z.ai (智谱 GLM)',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://open.bigmodel.cn/api/paas/v4',
      intl: 'https://api.z.ai/api/paas/v4',
    },
    keyUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    quotaPath: '/models',
    quotaMode: 'meter',
    windowQuota: 'api',
    consoleUrls: {
      cn: 'https://open.bigmodel.cn/console',
      intl: 'https://z.ai/console',
    },
    videoQuota: { api: false },
    defaultModels: ['glm-4-plus', 'glm-4-air-250414', 'glm-z1-air'],
    quotaUrls: {
      cn: 'https://open.bigmodel.cn/api/monitor/usage/quota/limit',
      intl: 'https://api.z.ai/api/monitor/usage/quota/limit',
    },
    quotaAuth: 'raw',
  },
  qwen: {
    id: 'qwen',
    label: 'Alibaba Qwen (百炼)',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      intl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    },
    keyUrl: 'https://bailian.console.aliyun.com/?apiKey=1#/api-key',
    quotaPath: '/models',
    quotaMode: 'meter',
    windowQuota: 'api',
    consoleUrl: 'https://bailian.console.aliyun.com/',
    videoQuota: { api: false },
    defaultModels: ['qwen-plus', 'qwen-max', 'qwen3-235b-a22b'],
    quotaUrls: {
      cn: 'https://dashscope.aliyuncs.com/api/v1/account/quota',
      intl: 'https://dashscope-intl.aliyuncs.com/api/v1/account/quota',
    },
  },
  opencode: {
    id: 'opencode',
    label: 'OpenCode',
    protocol: 'openai-compat',
    defaultRegion: 'go',
    regions: {
      go: 'https://opencode.ai/inference/go/openai/v1',
      zen: 'https://opencode.ai/inference/openai/v1',
    },
    keyUrl: 'https://opencode.ai/console',
    consoleUrl: 'https://opencode.ai/console/go',
    quotaMode: 'window',
    windowQuota: 'api',
    usageUrls: {
      go: 'https://opencode.ai/inference/go/v1/usage',
    },
    modelsUrls: {
      zen: 'https://opencode.ai/inference/v1/models',
    },
    defaultModels: ['glm-5.3', 'kimi-k3', 'minimax-m3', 'deepseek-v4.1-flash', 'qwen3.8-max'],
  },
};

export function resolveProviderConfig(providerId, region) {
  if (typeof providerId !== 'string' || !Object.hasOwn(PROVIDER_ENDPOINTS, providerId)) {
    throw new ProviderValidationError(`Unsupported provider: ${String(providerId)}`, 400);
  }
  const entry = PROVIDER_ENDPOINTS[providerId];
  const targetRegion = region || entry.defaultRegion;
  if (typeof targetRegion !== 'string' || !Object.hasOwn(entry.regions, targetRegion)) {
    throw new ProviderValidationError(`Unsupported region "${String(targetRegion)}" for provider "${providerId}"`, 400);
  }
  const baseUrl = entry.regions[targetRegion];
  return {
    providerId: entry.id,
    protocol: entry.protocol,
    region: targetRegion,
    baseUrl,
    entry,
  };
}

function buildAuthHeaders(protocol, apiKey) {
  if (typeof apiKey !== 'string' || !apiKey.trim() || /[\r\n\x00-\x1F\x7F]|[^\x20-\x7E]/.test(apiKey)) {
    throw new ProviderValidationError('Invalid API key format or characters', 400);
  }
  if (protocol === 'anthropic') {
    return {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    };
  }
  if (protocol === 'gemini') {
    return {
      'x-goog-api-key': apiKey,
    };
  }
  return {
    Authorization: `Bearer ${apiKey}`,
  };
}

export function extractRateLimitHeaders(protocol, headers) {
  if (!headers || typeof headers.get !== 'function') return null;
  const readNum = (name) => {
    const val = headers.get(name);
    if (val === null || val === '') return null;
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : null;
  };
  if (protocol === 'anthropic') {
    const requestsRemaining = readNum('anthropic-ratelimit-requests-remaining');
    const tokensRemaining = readNum('anthropic-ratelimit-tokens-remaining');
    if (requestsRemaining === null && tokensRemaining === null) return null;
    return { requestsRemaining, tokensRemaining };
  }
  const requestsRemaining = readNum('x-ratelimit-remaining-requests');
  const tokensRemaining = readNum('x-ratelimit-remaining-tokens');
  if (requestsRemaining === null && tokensRemaining === null) return null;
  return { requestsRemaining, tokensRemaining };
}

function roundNum(value, decimals = 4) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

const QUOTA_TIMEOUT_MS = 15_000;

function toNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toEpochMs(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return value < 1e12 ? Math.round(value * 1000) : Math.round(value);
  }
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : null;
}

function firstNumber(source, keys) {
  if (!source || typeof source !== 'object') return null;
  for (const key of keys) {
    const num = toNumber(source[key]);
    if (num !== null) return num;
  }
  return null;
}

function firstValue(source, keys) {
  if (!source || typeof source !== 'object') return null;
  for (const key of keys) {
    const val = source[key];
    if (val !== undefined && val !== null && val !== '') return val;
  }
  return null;
}

function classifyWindow(resetsAt) {
  const ms = toEpochMs(resetsAt);
  if (ms === null) return 'limit';
  const delta = ms - Date.now();
  if (delta <= 6.5 * 60 * 60 * 1000) return 'rolling';
  if (delta <= 8 * 24 * 60 * 60 * 1000) return 'weekly';
  return 'monthly';
}

function buildWindow(opts) {
  const total = opts.total === undefined ? null : opts.total;
  const used = opts.used === undefined ? null : opts.used;
  const remaining = opts.remaining === undefined ? null : opts.remaining;
  let pct = toNumber(opts.percent);
  if (pct === null && total !== null && total > 0 && used !== null) {
    pct = (used / total) * 100;
  }
  return {
    kind: opts.kind,
    total: total === null ? null : roundNum(total),
    used: used === null ? null : roundNum(used),
    remaining: remaining === null ? null : roundNum(remaining),
    percent: pct === null ? null : Math.max(0, Math.min(100, Math.round(pct * 10) / 10)),
    resetsAt: toEpochMs(opts.resetsAt),
    unlimited: Boolean(opts.unlimited),
    unit: opts.unit || 'token',
    status: opts.status || null,
    resetInterval: opts.resetInterval || null,
    resetCards: opts.resetCards ?? null,
  };
}

function quotaSignal() {
  return AbortSignal.timeout?.(QUOTA_TIMEOUT_MS);
}

async function readJsonResponse(response) {
  let rawText = '';
  try {
    rawText = await response.text();
  } catch {
    rawText = '';
  }
  let payload = null;
  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch {
      payload = null;
    }
  }
  return { payload, rawText };
}

function resolveConsoleUrl(entry, region) {
  const perRegion = entry.consoleUrls && entry.consoleUrls[region];
  return perRegion || entry.consoleUrl || entry.keyUrl || null;
}

function upstreamErrorNote(payload, response) {
  return (payload && payload.error && payload.error.message)
    || (payload && payload.message)
    || ('HTTP ' + response.status);
}

async function probeModelsQuota(args) {
  const { baseUrl, headers, protocol, fetchImpl, base } = args;
  const response = await fetchImpl(baseUrl + '/models', {
    method: 'GET',
    headers,
    signal: quotaSignal(),
  });
  const { payload } = await readJsonResponse(response);
  const rateLimit = extractRateLimitHeaders(protocol, response.headers);
  if (!response.ok) {
    return {
      ...base,
      ok: false,
      valid: false,
      status: response.status,
      rateLimit,
      note: upstreamErrorNote(payload, response),
    };
  }
  const modelCount = Array.isArray(payload?.data)
    ? payload.data.length
    : Array.isArray(payload?.models)
      ? payload.models.length
      : null;
  return {
    ...base,
    ok: true,
    valid: true,
    mode: 'meter',
    modelCount,
    rateLimit,
    note: args.fallbackNote || 'Verified via /models (local token ledger)',
  };
}

function extractModelIds(payload) {
  const rows = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.models)
      ? payload.models
      : Array.isArray(payload?.data?.models)
        ? payload.data.models
        : Array.isArray(payload?.result?.models)
          ? payload.result.models
          : [];
  const ids = rows.map((row) => {
    if (typeof row === 'string') return row;
    const raw = row?.id ?? row?.name ?? row?.model ?? row?.modelId ?? row?.model_id;
    return raw === null || raw === undefined ? null : String(raw);
  }).filter((id) => id && id.trim());
  return [...new Set(ids.map((id) => id.trim().replace(/^models\//, '')))].sort((a, b) => a.localeCompare(b));
}

export async function fetchProviderModels({ providerId, region, apiKey, fetchImpl = fetch }) {
  if (!apiKey || typeof apiKey !== 'string') {
    throw new ProviderValidationError('Missing API key', 400);
  }
  const { entry, baseUrl, protocol, region: usedRegion } = resolveProviderConfig(providerId, region);
  const headers = buildAuthHeaders(protocol, apiKey);
  const modelsUrl = entry.modelsUrls?.[usedRegion] || `${baseUrl}/models`;
  const response = await fetchImpl(modelsUrl, {
    method: 'GET',
    headers,
    signal: quotaSignal(),
  });
  const { payload } = await readJsonResponse(response);
  if (!response.ok) {
    return {
      ok: false,
      valid: false,
      providerId,
      region: usedRegion,
      status: response.status,
      models: [],
      note: upstreamErrorNote(payload, response),
    };
  }
  const models = extractModelIds(payload);
  return {
    ok: true,
    valid: true,
    providerId,
    region: usedRegion,
    models,
    count: models.length,
    note: models.length > 0 ? 'Platform model catalog' : 'Model endpoint returned no recognizable model IDs',
  };
}

async function fetchOpenRouterQuota(args) {
  const { baseUrl, headers, fetchImpl, base } = args;
  const response = await fetchImpl(baseUrl + '/credits', {
    method: 'GET',
    headers,
    signal: quotaSignal(),
  });
  const { payload } = await readJsonResponse(response);
  const rateLimit = extractRateLimitHeaders('openai-compat', response.headers);
  if (!response.ok) {
    return {
      ...base,
      ok: false,
      valid: false,
      status: response.status,
      rateLimit,
      note: upstreamErrorNote(payload, response),
    };
  }
  const totalCredits = toNumber(payload?.data?.total_credits) ?? 0;
  const totalUsage = toNumber(payload?.data?.total_usage) ?? 0;
  const result = {
    ...base,
    ok: true,
    valid: true,
    rateLimit,
    balance: roundNum(totalCredits - totalUsage),
    totalCredits: roundNum(totalCredits),
    totalUsage: roundNum(totalUsage),
    currency: 'USD',
    note: 'OpenRouter credits',
  };
  try {
    const keyRes = await fetchImpl(baseUrl + '/key', {
      method: 'GET',
      headers,
      signal: quotaSignal(),
    });
    const { payload: keyPayload } = await readJsonResponse(keyRes);
    const key = keyPayload?.data;
    if (keyRes.ok && key && typeof key === 'object') {
      const limit = toNumber(key.limit);
      const remaining = toNumber(key.limit_remaining);
      const usage = toNumber(key.usage);
      const budget = key.effective_budget && typeof key.effective_budget === 'object' ? key.effective_budget : null;
      const budgetLimit = toNumber(budget?.limit_usd);
      if (limit !== null) {
        const used = usage !== null ? usage : (remaining !== null ? limit - remaining : null);
        result.windows.push(buildWindow({
          kind: 'limit',
          total: limit,
          used,
          remaining: remaining !== null ? remaining : (used !== null ? limit - used : null),
          resetsAt: budget?.resets_at ?? null,
          unit: 'usd',
          resetInterval: key.limit_reset || budget?.reset_interval || null,
        }));
      } else if (budgetLimit !== null) {
        result.windows.push(buildWindow({
          kind: 'limit',
          total: budgetLimit,
          used: toNumber(budget?.spend_usd),
          remaining: toNumber(budget?.remaining_usd),
          resetsAt: budget?.resets_at ?? null,
          unit: 'usd',
          resetInterval: budget?.reset_interval || null,
        }));
      }
      const usageKeys = ['usage_daily', 'usage_weekly', 'usage_monthly', 'usage_total'];
      for (const usageKey of usageKeys) {
        const value = toNumber(usageKey === 'usage_total' ? key.usage : key[usageKey]);
        if (value !== null) result.breakdown.push({ key: usageKey, value: roundNum(value), unit: 'usd' });
      }
      const rl = key.rate_limit;
      if (rl && toNumber(rl.requests) !== null) {
        result.breakdown.push({
          key: 'rate_limit',
          value: String(rl.requests) + ' / ' + String(rl.interval || '?'),
          unit: 'text',
        });
      }
    }
  } catch {
    // Key metadata is optional; the credits snapshot stays valid on its own.
  }
  return result;
}

async function fetchDeepSeekQuota(args) {
  const { baseUrl, headers, fetchImpl, base } = args;
  const response = await fetchImpl(baseUrl + '/user/balance', {
    method: 'GET',
    headers,
    signal: quotaSignal(),
  });
  const { payload } = await readJsonResponse(response);
  const rateLimit = extractRateLimitHeaders('openai-compat', response.headers);
  if (!response.ok) {
    return {
      ...base,
      ok: false,
      valid: false,
      status: response.status,
      rateLimit,
      note: upstreamErrorNote(payload, response),
    };
  }
  const infos = Array.isArray(payload?.balance_infos) ? payload.balance_infos : [];
  const info = infos.find((row) => row?.currency === 'CNY') || infos[0] || null;
  const balance = info ? toNumber(info.total_balance) : null;
  const breakdown = [];
  if (info) {
    const granted = toNumber(info.granted_balance);
    const toppedUp = toNumber(info.topped_up_balance);
    const unit = info.currency || 'CNY';
    if (granted !== null) breakdown.push({ key: 'granted', value: roundNum(granted), unit });
    if (toppedUp !== null) breakdown.push({ key: 'topped_up', value: roundNum(toppedUp), unit });
  }
  return {
    ...base,
    ok: true,
    valid: true,
    rateLimit,
    balance: balance === null ? null : roundNum(balance),
    currency: info?.currency || 'CNY',
    breakdown,
    note: payload?.is_available === false ? 'Account unavailable' : 'DeepSeek balance',
  };
}

async function fetchKimiQuota(args) {
  const { baseUrl, headers, fetchImpl, base } = args;
  const response = await fetchImpl(baseUrl + '/users/me/balance', {
    method: 'GET',
    headers,
    signal: quotaSignal(),
  });
  const { payload } = await readJsonResponse(response);
  const rateLimit = extractRateLimitHeaders('openai-compat', response.headers);
  if (!response.ok) {
    return {
      ...base,
      ok: false,
      valid: false,
      status: response.status,
      rateLimit,
      note: upstreamErrorNote(payload, response),
    };
  }
  const data = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const available = toNumber(data?.available_balance);
  const voucher = toNumber(data?.voucher_balance);
  const cash = toNumber(data?.cash_balance);
  const breakdown = [];
  if (voucher !== null) breakdown.push({ key: 'voucher', value: roundNum(voucher), unit: 'CNY' });
  if (cash !== null) breakdown.push({ key: 'cash', value: roundNum(cash), unit: 'CNY' });
  return {
    ...base,
    ok: true,
    valid: true,
    rateLimit,
    balance: available === null ? null : roundNum(available),
    currency: 'CNY',
    breakdown,
    note: 'Moonshot Kimi balance',
  };
}

async function fetchStepFunQuota(args) {
  const { baseUrl, headers, fetchImpl, base } = args;
  const response = await fetchImpl(baseUrl + '/accounts', {
    method: 'GET',
    headers,
    signal: quotaSignal(),
  });
  const { payload } = await readJsonResponse(response);
  const rateLimit = extractRateLimitHeaders('openai-compat', response.headers);
  if (!response.ok) {
    return {
      ...base,
      ok: false,
      valid: false,
      status: response.status,
      rateLimit,
      note: upstreamErrorNote(payload, response),
    };
  }
  const src = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const balance = toNumber(src?.balance ?? src?.cash_balance ?? payload?.balance);
  const breakdown = [];
  const cash = toNumber(src?.total_cash_balance);
  const voucher = toNumber(src?.total_voucher_balance);
  if (cash !== null) breakdown.push({ key: 'cash', value: roundNum(cash), unit: 'CNY' });
  if (voucher !== null) breakdown.push({ key: 'voucher', value: roundNum(voucher), unit: 'CNY' });
  if (src?.type) breakdown.push({ key: 'account_type', value: String(src.type), unit: 'text' });
  return {
    ...base,
    ok: true,
    valid: true,
    rateLimit,
    balance: balance === null ? null : roundNum(balance),
    currency: src?.currency || 'CNY',
    breakdown,
    note: 'StepFun account',
  };
}

async function fetchMiniMaxQuota(args) {
  const { baseUrl, headers, fetchImpl, base, entry } = args;
  const response = await fetchImpl(baseUrl + entry.quotaPath, {
    method: 'GET',
    headers,
    signal: quotaSignal(),
  });
  const { payload } = await readJsonResponse(response);
  const rateLimit = extractRateLimitHeaders('openai-compat', response.headers);

  const bizCode = payload?.base_resp?.status_code;
  const bizMsg = payload?.base_resp?.status_msg;
  const bizFailed = bizCode !== undefined && bizCode !== null && toNumber(bizCode) !== 0;

  if (!response.ok || bizFailed) {
    if (!bizFailed) {
      const planNote = bizMsg || upstreamErrorNote(payload, response);
      return probeModelsQuota({
        baseUrl,
        headers,
        protocol: 'openai-compat',
        fetchImpl,
        base,
        fallbackNote: `Verified via /models - plan quota unavailable (${planNote})`,
      });
    }
    return {
      ...base,
      ok: false,
      valid: false,
      status: response.status,
      rateLimit,
      note: bizMsg || upstreamErrorNote(payload, response),
    };
  }

  const root = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const items = Array.isArray(root?.model_remains)
    ? root.model_remains
    : Array.isArray(payload?.model_remains)
      ? payload.model_remains
      : [];

  // MiniMax token_plan/remains uses two levels:
  //   Root level          — plan window totals (5h + weekly)
  //   model_remains[]     — per-model breakdown within the current window
  // We read each level explicitly so root-level totals are never polluted by
  // per-model numbers, and we treat usage_count as tokens USED (the
  // standard API convention), computing remaining = total - used.
  const pickRootNumber = (key) => {
    const v = root ? root[key] : undefined;
    const n = toNumber(v);
    return n;
  };
  const pickItemNumber = (key) => {
    for (const item of items) {
      const n = toNumber(item?.[key]);
      if (n !== null) return n;
    }
    return null;
  };
  const pickRootValue = (key) => {
    const v = root?.[key];
    if (v !== undefined && v !== null && v !== '') return v;
    return null;
  };

  // --- interval / 5h window ---
  const intervalTotal   = pickRootNumber('current_interval_total_count') ?? pickItemNumber('current_interval_total_count');
  const intervalUsed    = pickRootNumber('current_interval_usage_count') ?? pickItemNumber('current_interval_usage_count');
  const intervalRemaining = (intervalTotal !== null && intervalUsed !== null)
    ? Math.max(0, intervalTotal - intervalUsed)
    : (intervalTotal !== null && intervalUsed === null ? intervalTotal : null);

  // --- weekly window ---
  const weeklyTotal     = pickRootNumber('current_weekly_total_count') ?? pickItemNumber('current_weekly_total_count');
  const weeklyUsed      = pickRootNumber('current_weekly_usage_count') ?? pickItemNumber('current_weekly_usage_count');
  const weeklyRemaining = (weeklyTotal !== null && weeklyUsed !== null)
    ? Math.max(0, weeklyTotal - weeklyUsed)
    : (weeklyTotal !== null && weeklyUsed === null ? weeklyTotal : null);

  const weeklyUnlimited = toNumber(pickRootValue('current_weekly_status')) === 3;

  // reset card count (if the API exposes it)
  const resetCards = toNumber(pickRootValue('reset_card_count') ?? pickRootValue('reset_cards') ?? root?.reset_card_count ?? root?.reset_cards);

  const windows = [];
  if (intervalTotal !== null) {
    windows.push(buildWindow({
      kind: 'rolling',
      total: intervalTotal,
      used: intervalUsed !== null ? Math.max(0, intervalUsed) : null,
      remaining: intervalRemaining !== null ? Math.max(0, intervalRemaining) : null,
      resetsAt: pickRootValue('current_interval_reset_time') ?? pickRootValue('end_time') ?? null,
      unit: 'token',
      resetCards,
    }));
  }
  if (weeklyUnlimited) {
    windows.push(buildWindow({ kind: 'weekly', unlimited: true, unit: 'token', resetCards }));
  } else if (weeklyTotal !== null) {
    windows.push(buildWindow({
      kind: 'weekly',
      total: weeklyTotal,
      used: weeklyUsed !== null ? Math.max(0, weeklyUsed) : null,
      remaining: weeklyRemaining !== null ? Math.max(0, weeklyRemaining) : null,
      resetsAt: pickRootValue('current_weekly_reset_time') ?? null,
      unit: 'token',
      resetCards,
    }));
  }

  const breakdown = [];
  for (const item of items.slice(0, 8)) {
    const label = item?.model_name || item?.model;
    if (!label) continue;
    const total = toNumber(item.current_interval_total_count);
    const remaining = toNumber(item.current_interval_usage_count) ?? toNumber(item.remains);
    if (total === null && remaining === null) continue;
    breakdown.push({
      key: 'model',
      label: String(label),
      value: remaining === null ? null : roundNum(remaining),
      total: total === null ? null : roundNum(total),
      unit: 'token',
    });
  }

  return {
    ...base,
    ok: true,
    valid: true,
    rateLimit,
    windows,
    breakdown,
    remainingTokens: intervalRemaining === null ? null : Math.max(0, intervalRemaining),
    totalTokens: intervalTotal,
    rawKeys: root && typeof root === 'object' ? Object.keys(root).slice(0, 24) : [],
    resetCards,
    note: windows.length > 0
      ? 'MiniMax plan windows (usage_count fields normalized; resetCards included if available)'
      : 'MiniMax plan endpoint reachable but returned no window fields',
  };
}

function classifyGlmLimit(limit) {
  const unit = toNumber(limit?.unit);
  const number = toNumber(limit?.number);
  if (unit === 3 && number === 5) return 'rolling';
  if (unit === 6 && number === 1) return 'weekly';
  return classifyWindow(limit?.nextResetTime);
}

async function fetchGlmQuota(args) {
  const { baseUrl, headers, fetchImpl, base, entry, region, apiKey } = args;
  const quotaUrl = entry.quotaUrls && (entry.quotaUrls[region] || entry.quotaUrls[entry.defaultRegion]);
  let planNote = null;
  if (quotaUrl) {
    try {
      // BigModel plan quota expects the raw key in Authorization (no Bearer prefix).
      const response = await fetchImpl(quotaUrl, {
        method: 'GET',
        headers: { Authorization: apiKey },
        signal: quotaSignal(),
      });
      const { payload } = await readJsonResponse(response);
      const limits = Array.isArray(payload?.data?.limits) ? payload.data.limits : [];
      const succeeded = response.ok && payload && (payload.success === true || toNumber(payload.code) === 200);
      if (succeeded && limits.length > 0) {
        const sorted = limits.slice().sort((a, b) => {
          const left = toEpochMs(a?.nextResetTime);
          const right = toEpochMs(b?.nextResetTime);
          return (left === null ? Number.MAX_SAFE_INTEGER : left) - (right === null ? Number.MAX_SAFE_INTEGER : right);
        });
        const windows = sorted.map((limit) => {
          const total = toNumber(limit?.usage);
          const used = toNumber(limit?.currentValue);
          const remaining = toNumber(limit?.remaining);
          return buildWindow({
            kind: classifyGlmLimit(limit),
            total,
            used,
            remaining: remaining !== null ? remaining : (total !== null && used !== null ? total - used : null),
            percent: toNumber(limit?.percentage),
            resetsAt: limit?.nextResetTime ?? null,
            unit: 'credit',
          });
        });
        const breakdown = [];
        if (payload?.data?.level) {
          breakdown.push({ key: 'plan', value: String(payload.data.level).toUpperCase(), unit: 'text' });
        }
        return {
          ...base,
          ok: true,
          valid: true,
          mode: 'window',
          windows,
          breakdown,
          note: 'GLM plan quota via /api/monitor/usage/quota/limit',
        };
      }
      planNote = payload?.msg || payload?.message || (response.ok ? 'no plan limits returned' : 'HTTP ' + response.status);
    } catch (err) {
      planNote = err?.message || 'plan quota endpoint error';
    }
  }
  return probeModelsQuota({
    baseUrl,
    headers,
    protocol: 'openai-compat',
    fetchImpl,
    base,
    fallbackNote: planNote
      ? 'Verified via /models - plan quota unavailable (' + planNote + ')'
      : 'Verified via /models (local token ledger)',
  });
}

async function fetchQwenQuota(args) {
  const { baseUrl, headers, fetchImpl, base, entry, region, protocol } = args;
  const quotaUrl = entry.quotaUrls && entry.quotaUrls[region];
  let quotaNote = null;
  if (quotaUrl) {
    try {
      const response = await fetchImpl(quotaUrl, {
        method: 'GET',
        headers,
        signal: quotaSignal(),
      });
      const { payload } = await readJsonResponse(response);
      if (response.ok && payload) {
        const root = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
        const remaining = firstNumber(root, ['remaining', 'remain', 'remaining_tokens', 'available', 'left']);
        const total = firstNumber(root, ['total', 'limit', 'total_tokens', 'quota']);
        const used = firstNumber(root, ['used', 'usage', 'used_tokens', 'consumed']);
        const resetsAt = firstValue(root, ['reset_time', 'reset_at', 'resetTime', 'expire_time', 'expires_at']);
        if (remaining !== null || total !== null) {
          return {
            ...base,
            ok: true,
            valid: true,
            mode: 'window',
            windows: [buildWindow({
              kind: 'limit',
              total,
              used: used !== null ? used : (total !== null && remaining !== null ? total - remaining : null),
              remaining,
              resetsAt,
              unit: 'token',
            })],
            rawKeys: Object.keys(root).slice(0, 24),
            note: 'DashScope account quota (undocumented endpoint)',
          };
        }
        quotaNote = 'quota payload not recognized';
      } else {
        quotaNote = payload?.message || payload?.error?.message || 'HTTP ' + response.status;
      }
    } catch (err) {
      quotaNote = err?.message || 'quota endpoint error';
    }
  }
  return probeModelsQuota({
    baseUrl,
    headers,
    protocol,
    fetchImpl,
    base,
    fallbackNote: quotaNote
      ? 'Verified via /models - account quota unavailable (' + quotaNote + ')'
      : 'Verified via /models (local token ledger)',
  });
}

function openCodeQuotaError(payload, response) {
  const message = String(upstreamErrorNote(payload, response) || '');
  const type = String(payload?.error?.type || payload?.type || '');
  const text = `${type} ${message}`;
  if (/subscription ended|payment method|subscribe again/i.test(text)) {
    return { errorCode: 'subscription_ended', note: 'Subscription ended; update payment method' };
  }
  if (/subscription required|not subscribed|no active subscription/i.test(text)) {
    return { errorCode: 'subscription_required', note: 'Subscription required' };
  }
  if (/entitlement/i.test(text)) {
    return { errorCode: 'subscription_required', note: 'Subscription required' };
  }
  if (response.status === 401) return { errorCode: 'invalid_key', note: 'Invalid API key' };
  if (response.status === 403) return { errorCode: 'forbidden', note: 'Access denied' };
  return { errorCode: 'quota_error', note: 'OpenCode quota request failed' };
}

async function fetchOpenCodeQuota(args) {
  const { headers, fetchImpl, base, entry, region } = args;
  if (region === 'go') {
    const usageUrl = entry.usageUrls && entry.usageUrls.go;
    const response = await fetchImpl(usageUrl, {
      method: 'GET',
      headers,
      signal: quotaSignal(),
    });
    const { payload } = await readJsonResponse(response);
    if (!response.ok) {
      return {
        ...base,
        ok: false,
        valid: false,
        status: response.status,
        ...openCodeQuotaError(payload, response),
      };
    }
    const usage = payload?.usage && typeof payload.usage === 'object' ? payload.usage : {};
    const windows = [];
    const meters = [['rolling', 'rolling'], ['weekly', 'weekly'], ['monthly', 'monthly']];
    for (const [key, kind] of meters) {
      const meter = usage[key];
      if (!meter || typeof meter !== 'object') continue;
      windows.push(buildWindow({
        kind,
        percent: toNumber(meter.percent),
        resetsAt: meter.resetsAt ?? null,
        unit: 'percent',
        status: meter.status || null,
      }));
    }
    return {
      ...base,
      ok: true,
      valid: true,
      mode: 'window',
      windows,
      note: windows.length > 0
        ? 'OpenCode Go usage windows'
        : 'OpenCode Go usage endpoint returned no meters',
    };
  }
  const modelsUrl = entry.modelsUrls && entry.modelsUrls.zen;
  const response = await fetchImpl(modelsUrl, {
    method: 'GET',
    headers,
    signal: quotaSignal(),
  });
  const { payload } = await readJsonResponse(response);
  if (!response.ok) {
    return {
      ...base,
      ok: false,
      valid: false,
      status: response.status,
      ...openCodeQuotaError(payload, response),
    };
  }
  const modelCount = Array.isArray(payload?.data) ? payload.data.length : null;
  return {
    ...base,
    ok: true,
    valid: true,
    mode: 'meter',
    modelCount,
    note: 'OpenCode Models (pay-as-you-go) - no window quota API',
  };
}

export async function fetchProviderQuota({ providerId, region, apiKey, fetchImpl = fetch }) {
  if (!apiKey || typeof apiKey !== 'string') {
    throw new ProviderValidationError('Missing API key', 400);
  }
  const resolved = resolveProviderConfig(providerId, region);
  const { entry, baseUrl, protocol, region: usedRegion } = resolved;
  const headers = buildAuthHeaders(protocol, apiKey);
  const base = {
    providerId,
    region: usedRegion,
    mode: entry.quotaMode,
    checkedAt: Date.now(),
    consoleUrl: resolveConsoleUrl(entry, usedRegion),
    videoQuota: entry.videoQuota || null,
    windowQuota: entry.windowQuota || 'unknown',
    windows: [],
    breakdown: [],
  };

  switch (providerId) {
    case 'openrouter':
      return fetchOpenRouterQuota({ baseUrl, headers, fetchImpl, base });
    case 'deepseek':
      return fetchDeepSeekQuota({ baseUrl, headers, fetchImpl, base });
    case 'kimi':
      return fetchKimiQuota({ baseUrl, headers, fetchImpl, base });
    case 'stepfun':
      return fetchStepFunQuota({ baseUrl, headers, fetchImpl, base });
    case 'minimax':
      return fetchMiniMaxQuota({ baseUrl, headers, fetchImpl, base, entry });
    case 'glm':
      return fetchGlmQuota({ baseUrl, headers, fetchImpl, base, entry, region: usedRegion, apiKey });
    case 'qwen':
      return fetchQwenQuota({ baseUrl, headers, fetchImpl, base, entry, region: usedRegion, protocol });
    case 'opencode':
      return fetchOpenCodeQuota({ headers, fetchImpl, base, entry, region: usedRegion });
    default:
      return probeModelsQuota({ baseUrl, headers, protocol, fetchImpl, base });
  }
}

const GENERATION_LIMITS = {
  claude: { temperature: [0, 1], maxTokens: 128000 },
  kimi: { temperature: [0, 1], maxTokens: 32768 },
  gemini: { temperature: [0, 2], maxTokens: 65536 },
  minimax: { temperature: [0, 2], maxTokens: 131072 },
  opencode: { temperature: [0, 2], maxTokens: 131072 },
  openai: { temperature: [0, 2], maxTokens: 32768 },
  openrouter: { temperature: [0, 2], maxTokens: 32768 },
  deepseek: { temperature: [0, 2], maxTokens: 32768 },
  stepfun: { temperature: [0, 2], maxTokens: 32768 },
  glm: { temperature: [0, 2], maxTokens: 32768 },
  qwen: { temperature: [0, 2], maxTokens: 32768 },
};

function modelSupportsTemperature(providerId, model) {
  const id = String(model || '').toLowerCase();
  if (providerId === 'openai' && /^o\d/.test(id)) return false;
  if (providerId === 'deepseek' && /reasoner/.test(id)) return false;
  if (providerId === 'kimi' && /k[23]\.(?:6|7)|k3/.test(id)) return false;
  if (providerId === 'minimax' && /minimax-m[34]/i.test(id)) return false;
  if (providerId === 'gemini' && /gemini-[3-9]/i.test(id)) return false;
  return true;
}

export function normalizeGenerationParams(providerId, model, temperature, maxTokens) {
  const limits = GENERATION_LIMITS[providerId] || GENERATION_LIMITS.openrouter;
  const rawTemperature = Number(temperature);
  const rawMaxTokens = Number(maxTokens);
  return {
    temperature: Math.max(limits.temperature[0], Math.min(limits.temperature[1], Number.isFinite(rawTemperature) ? rawTemperature : 0.7)),
    maxTokens: Math.max(1, Math.min(limits.maxTokens, Number.isFinite(rawMaxTokens) ? Math.round(rawMaxTokens) : 4096)),
    supportsTemperature: modelSupportsTemperature(providerId, model),
  };
}

export function buildUpstreamChatRequest({
  providerId,
  region,
  apiKey,
  model,
  messages,
  temperature = 0.7,
  maxTokens = 2048,
}) {
  if (!apiKey || typeof apiKey !== 'string') {
    throw new ProviderValidationError('Missing API key', 400);
  }
  if (!model || typeof model !== 'string') {
    throw new ProviderValidationError('Missing model ID', 400);
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new ProviderValidationError('Messages array must not be empty', 400);
  }
  const resolved = resolveProviderConfig(providerId, region);
  const { protocol, baseUrl } = resolved;
  const params = normalizeGenerationParams(providerId, model, temperature, maxTokens);

  if (protocol === 'anthropic') {
    const systemMsgs = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const chatMsgs = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') }));
    const body = {
      model: model.trim(),
      messages: chatMsgs,
      max_tokens: params.maxTokens,
      stream: true,
    };
    if (params.supportsTemperature) body.temperature = params.temperature;
    if (systemMsgs) body.system = systemMsgs;
    return {
      protocol,
      url: `${baseUrl}/messages`,
      headers: {
        ...buildAuthHeaders(protocol, apiKey),
        'Content-Type': 'application/json',
      },
      body,
    };
  }

  if (protocol === 'gemini') {
    const safeModel = encodeURIComponent(model.trim().replace(/^models\//, ''));
    const systemMsgs = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '') }],
      }));
    const body = {
      contents,
      generationConfig: {
        maxOutputTokens: params.maxTokens,
      },
    };
    if (params.supportsTemperature) body.generationConfig.temperature = params.temperature;
    if (systemMsgs) {
      body.systemInstruction = { parts: [{ text: systemMsgs }] };
    }
    return {
      protocol,
      url: `${baseUrl}/models/${safeModel}:streamGenerateContent?alt=sse`,
      headers: {
        ...buildAuthHeaders(protocol, apiKey),
        'Content-Type': 'application/json',
      },
      body,
    };
  }

  // OpenAI-compatible protocol (openrouter, deepseek, kimi, stepfun, minimax, openai, glm, qwen)
  const cleanMsgs = messages.map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : (m.role === 'system' ? 'system' : 'user'),
    content: String(m.content || ''),
  }));
  const body = {
    model: model.trim(),
    messages: cleanMsgs,
    stream: true,
  };
  if (providerId === 'openai') body.max_completion_tokens = params.maxTokens;
  else body.max_tokens = params.maxTokens;
  if (params.supportsTemperature) body.temperature = params.temperature;
  if (providerId === 'openai' || providerId === 'openrouter' || providerId === 'deepseek') {
    body.stream_options = { include_usage: true };
  }
  const headers = {
    ...buildAuthHeaders(protocol, apiKey),
    'Content-Type': 'application/json',
  };
  if (providerId === 'openrouter') {
    headers['X-Title'] = 'Harness-Jack Workbench';
  }
  return {
    protocol,
    url: `${baseUrl}/chat/completions`,
    headers,
    body,
  };
}

export function parseUpstreamSseChunk(protocol, rawEventData) {
  const trimmed = (rawEventData || '').trim();
  if (!trimmed) return { deltas: [], usage: null, done: false };
  if (trimmed === '[DONE]') return { deltas: [], usage: null, done: true };

  let data;
  try {
    data = JSON.parse(trimmed);
  } catch {
    return { deltas: [], usage: null, done: false };
  }

  if (data?.error) {
    return {
      deltas: [],
      usage: null,
      done: true,
      error: data.error.message || String(data.error),
    };
  }

  if (protocol === 'anthropic') {
    const deltas = [];
    if (data.type === 'content_block_delta' && data.delta?.type === 'text_delta' && data.delta.text) {
      deltas.push(data.delta.text);
    }
    let usage = null;
    if (data.type === 'message_start' && data.message?.usage) {
      usage = {
        promptTokens: Number(data.message.usage.input_tokens || 0),
        completionTokens: Number(data.message.usage.output_tokens || 0),
        totalTokens: Number(data.message.usage.input_tokens || 0) + Number(data.message.usage.output_tokens || 0),
      };
    } else if (data.type === 'message_delta' && data.usage) {
      usage = {
        promptTokens: 0,
        completionTokens: Number(data.usage.output_tokens || 0),
        totalTokens: Number(data.usage.output_tokens || 0),
      };
    }
    return {
      deltas,
      usage,
      done: data.type === 'message_stop',
    };
  }

  if (protocol === 'gemini') {
    const deltas = [];
    const parts = data?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part?.text) deltas.push(part.text);
    }
    let usage = null;
    if (data?.usageMetadata) {
      const p = Number(data.usageMetadata.promptTokenCount || 0);
      const c = Number(data.usageMetadata.candidatesTokenCount || 0);
      const t = Number(data.usageMetadata.totalTokenCount || (p + c));
      usage = { promptTokens: p, completionTokens: c, totalTokens: t };
    }
    return {
      deltas,
      usage,
      done: false,
    };
  }

  // openai-compat
  const deltas = [];
  const deltaContent = data?.choices?.[0]?.delta?.content;
  if (typeof deltaContent === 'string' && deltaContent.length > 0) {
    deltas.push(deltaContent);
  }
  let usage = null;
  if (data?.usage) {
    const p = Number(data.usage.prompt_tokens || 0);
    const c = Number(data.usage.completion_tokens || 0);
    const t = Number(data.usage.total_tokens || (p + c));
    usage = { promptTokens: p, completionTokens: c, totalTokens: t };
  }
  return {
    deltas,
    usage,
    done: false,
  };
}
