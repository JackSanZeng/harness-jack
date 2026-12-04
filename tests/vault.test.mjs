import test from 'node:test';
import assert from 'node:assert/strict';
import { createVault } from '../src/vault.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

test('vault stores, isolates, exports/imports, and clears visitor credentials', () => {
  const storage = createMemoryStorage();
  const vault = createVault({ storage, fetchImpl: async () => new Response('{}', { status: 200 }) });

  vault.saveKey('deepseek', { apiKey: 'sk-ds-111', region: 'global' });
  vault.saveKey('kimi', { apiKey: 'sk-kimi-222', region: 'intl', customModel: 'kimi-k2-0905-preview' });

  assert.equal(vault.getCredential('deepseek').apiKey, 'sk-ds-111');
  assert.equal(vault.getCredential('kimi').region, 'intl');
  assert.equal(vault.getCredential('kimi').customModel, 'kimi-k2-0905-preview');

  vault.recordChatUsage('claude', {
    promptTokens: 120,
    completionTokens: 80,
    rateLimit: { requestsRemaining: 42, tokensRemaining: 20000 },
  });
  const claudeCred = vault.getCredential('claude');
  assert.equal(claudeCred.usageLedger.promptTokens, 120);
  assert.equal(claudeCred.usageLedger.completionTokens, 80);
  assert.equal(claudeCred.usageLedger.requests, 1);
  assert.equal(claudeCred.usageLedger.lastRateLimit.requestsRemaining, 42);

  const exported = vault.exportVaultJson();
  vault.clearAll();
  assert.equal(vault.getCredential('deepseek'), null);
  assert.equal(vault.getSummary().connectedCount, 0);

  vault.importVaultJson(exported);
  assert.equal(vault.getCredential('deepseek').apiKey, 'sk-ds-111');
  assert.equal(vault.getCredential('kimi').region, 'intl');
});

test('vault refreshes quota via /api/quota and handles PKCE OAuth edge cases cleanly', async () => {
  const storage = createMemoryStorage();
  let replacedUrl = null;
  const mockWin = {
    location: { href: 'http://localhost:4173/?code=oauth_code_99', search: '?code=oauth_code_99', pathname: '/', origin: 'http://localhost:4173' },
    history: { replaceState: (_s, _t, u) => { replacedUrl = u; } },
  };

  const mockFetch = async (url, init) => {
    if (url === '/api/oauth/openrouter/exchange') {
      const body = JSON.parse(init.body);
      assert.equal(body.code, 'oauth_code_99');
      assert.equal(body.code_verifier, 'stored-verifier-xyz');
      return new Response(JSON.stringify({ ok: true, key: 'sk-or-oauth-real' }), { status: 200 });
    }
    if (url === '/api/quota') {
      return new Response(JSON.stringify({ ok: true, valid: true, mode: 'balance', balance: 15.75, currency: 'USD' }), { status: 200 });
    }
    return new Response('err', { status: 404 });
  };

  // Edge case: stale/tampered ?code= when verifier is missing must leave existing keys intact
  const v1 = createVault({ storage, fetchImpl: mockFetch, windowObj: mockWin });
  v1.saveKey('deepseek', { apiKey: 'sk-ds-keep' });
  const staleRes = await v1.consumeOpenRouterOAuthCallback();
  assert.equal(staleRes.ok, false);
  assert.equal(v1.getCredential('deepseek').apiKey, 'sk-ds-keep');
  assert.equal(v1.getCredential('openrouter'), null);

  // Valid verifier present -> exchanges key cleanly, cleans URL, fetches quota
  storage.setItem('harness-or-pkce-verifier', 'stored-verifier-xyz');
  const okRes = await v1.consumeOpenRouterOAuthCallback();
  assert.equal(okRes.ok, true);
  assert.equal(v1.getCredential('openrouter').apiKey, 'sk-or-oauth-real');
  assert.equal(v1.getCredential('openrouter').quota.balance, 15.75);
  assert.equal(replacedUrl, '/');
});

test('vault refreshes and caches platform model catalogs via /api/models', async () => {
  const storage = createMemoryStorage();
  let fail = false;
  const mockFetch = async (url, init) => {
    assert.equal(url, '/api/models');
    assert.equal(init.headers['X-Provider-Key'], 'sk-oa-models');
    const body = JSON.parse(init.body);
    assert.equal(body.providerId, 'openai');
    if (fail) return new Response(JSON.stringify({ ok: false, note: 'upstream unavailable' }), { status: 200 });
    return new Response(JSON.stringify({ ok: true, models: ['gpt-4.1', 'o4-mini'] }), { status: 200 });
  };
  const vault = createVault({ storage, fetchImpl: mockFetch });
  vault.saveKey('openai', { apiKey: 'sk-oa-models', region: 'global' });

  const result = await vault.refreshModels('openai');
  assert.equal(result.ok, true);
  assert.deepEqual(vault.getCredential('openai').models, ['gpt-4.1', 'o4-mini']);
  assert.equal(vault.getCredential('openai').modelsError, null);

  fail = true;
  await vault.refreshModels('openai');
  assert.deepEqual(vault.getCredential('openai').models, ['gpt-4.1', 'o4-mini']);
  assert.equal(vault.getCredential('openai').modelsError, 'upstream unavailable');
});

test('vault rejects malformed import JSON and prevents stale refreshQuota clobbering concurrent updates', async () => {
  const storage = createMemoryStorage();
  let resolveQuota;
  const vault = createVault({
    storage,
    fetchImpl: () => new Promise((resolve) => { resolveQuota = resolve; }),
  });

  vault.saveKey('deepseek', { apiKey: 'sk-ds-1' });
  assert.throws(() => vault.importVaultJson('{"credentials": null}'));
  assert.throws(() => vault.importVaultJson('{"credentials": []}'));
  assert.equal(vault.getCredential('deepseek').apiKey, 'sk-ds-1');

  // Start async quota refresh, record chat usage mid-flight, ensure refresh doesn't overwrite usageLedger
  const pendingQuota = vault.refreshQuota('deepseek');
  vault.recordChatUsage('deepseek', { promptTokens: 50, completionTokens: 30 });
  resolveQuota(new Response(JSON.stringify({ ok: true, valid: true, balance: 12.5, currency: 'CNY' }), { status: 200 }));
  await pendingQuota;

  const updated = vault.getCredential('deepseek');
  assert.equal(updated.quota.balance, 12.5);
  assert.equal(updated.usageLedger.promptTokens, 50);
  assert.equal(updated.usageLedger.completionTokens, 30);

  // If key is removed mid-flight, refreshQuota must not resurrect deleted credential
  let resolveSecond;
  const v2 = createVault({
    storage: createMemoryStorage(),
    fetchImpl: () => new Promise((r) => { resolveSecond = r; }),
  });
  v2.saveKey('openai', { apiKey: 'sk-oa-del' });
  const p2 = v2.refreshQuota('openai');
  v2.removeKey('openai');
  resolveSecond(new Response(JSON.stringify({ ok: true, valid: true }), { status: 200 }));
  await p2;
  assert.equal(v2.getCredential('openai'), null);
});
