import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROVIDER_ENDPOINTS,
  ProviderValidationError,
  resolveProviderConfig,
  fetchProviderQuota,
  buildUpstreamChatRequest,
  extractRateLimitHeaders,
  parseUpstreamSseChunk,
} from '../server/providers.js';

test('rejects unknown providerId or unlisted region to block SSRF', () => {
  assert.throws(
    () => resolveProviderConfig('evil.example.com', 'cn'),
    (err) => err instanceof ProviderValidationError && err.status === 400,
  );
  assert.throws(
    () => resolveProviderConfig('kimi', 'mars'),
    (err) => err instanceof ProviderValidationError && err.status === 400,
  );
  assert.ok(PROVIDER_ENDPOINTS.openrouter.keyUrl.includes('openrouter.ai'));
});

test('resolves dual-region official endpoints cleanly for cn and intl', () => {
  assert.equal(resolveProviderConfig('kimi', 'cn').baseUrl, 'https://api.moonshot.cn/v1');
  assert.equal(resolveProviderConfig('kimi', 'intl').baseUrl, 'https://api.moonshot.ai/v1');
  assert.equal(resolveProviderConfig('minimax', 'cn').baseUrl, 'https://api.minimaxi.com/v1');
  assert.equal(resolveProviderConfig('minimax', 'intl').baseUrl, 'https://api.minimax.io/v1');
  assert.equal(resolveProviderConfig('glm', 'cn').baseUrl, 'https://open.bigmodel.cn/api/paas/v4');
  assert.equal(resolveProviderConfig('glm', 'intl').baseUrl, 'https://api.z.ai/api/paas/v4');
  assert.equal(resolveProviderConfig('qwen', 'cn').baseUrl, 'https://dashscope.aliyuncs.com/compatible-mode/v1');
  assert.equal(resolveProviderConfig('qwen', 'intl').baseUrl, 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1');
});

test('normalizes real balance endpoints for openrouter, deepseek, kimi, stepfun, minimax', async () => {
  const mockFetch = async (url, init) => {
    assert.equal(init?.method || 'GET', 'GET');
    if (url === 'https://openrouter.ai/api/v1/credits') {
      return new Response(JSON.stringify({ data: { total_credits: 25.5, total_usage: 5.25 } }), { status: 200 });
    }
    if (url === 'https://api.deepseek.com/user/balance') {
      return new Response(JSON.stringify({
        is_available: true,
        balance_infos: [{ currency: 'CNY', total_balance: '48.20' }],
      }), { status: 200 });
    }
    if (url === 'https://api.moonshot.cn/v1/users/me/balance') {
      return new Response(JSON.stringify({ data: { available_balance: 31.4, voucher_balance: 5 } }), { status: 200 });
    }
    if (url === 'https://api.stepfun.com/v1/accounts') {
      return new Response(JSON.stringify({ data: { balance: 120.0, currency: 'CNY' } }), { status: 200 });
    }
    if (url === 'https://api.minimax.io/v1/token_plan/remains') {
      return new Response(JSON.stringify({ model_remains: [{ current_interval_usage_count: 150000, current_interval_total_count: 2000000 }] }), { status: 200 });
    }
    return new Response('unexpected', { status: 404 });
  };

  const orRes = await fetchProviderQuota({ providerId: 'openrouter', apiKey: 'sk-or-test', fetchImpl: mockFetch });
  assert.equal(orRes.valid, true);
  assert.equal(orRes.mode, 'balance');
  assert.equal(orRes.balance, 20.25);
  assert.equal(orRes.currency, 'USD');

  const dsRes = await fetchProviderQuota({ providerId: 'deepseek', apiKey: 'sk-ds-test', fetchImpl: mockFetch });
  assert.equal(dsRes.balance, 48.2);
  assert.equal(dsRes.currency, 'CNY');

  const kimiRes = await fetchProviderQuota({ providerId: 'kimi', region: 'cn', apiKey: 'sk-kimi', fetchImpl: mockFetch });
  assert.equal(kimiRes.balance, 31.4);

  const stepRes = await fetchProviderQuota({ providerId: 'stepfun', apiKey: 'sk-step', fetchImpl: mockFetch });
  assert.equal(stepRes.balance, 120);

  const mmRes = await fetchProviderQuota({ providerId: 'minimax', region: 'intl', apiKey: 'sk-mm', fetchImpl: mockFetch });
  assert.equal(mmRes.mode, 'token_plan');
  assert.equal(mmRes.remainingTokens, 1850000);
});

test('never sends paid POST probes when checking claude or openai quota', async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, method: init?.method || 'GET', headers: init?.headers || {} });
    return new Response(JSON.stringify({ data: [{ id: 'model-1' }] }), { status: 200 });
  };

  const claudeRes = await fetchProviderQuota({ providerId: 'claude', apiKey: 'sk-ant-test', fetchImpl: mockFetch });
  const openaiRes = await fetchProviderQuota({ providerId: 'openai', apiKey: 'sk-oa-test', fetchImpl: mockFetch });

  assert.equal(claudeRes.valid, true);
  assert.equal(claudeRes.mode, 'meter');
  assert.equal(openaiRes.valid, true);
  assert.equal(openaiRes.mode, 'meter');
  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url}`),
    ['GET https://api.anthropic.com/v1/models', 'GET https://api.openai.com/v1/models'],
  );
  assert.equal(calls[0].headers['x-api-key'], 'sk-ant-test');
  assert.equal(calls[0].headers['anthropic-version'], '2023-06-01');
});

test('builds protocol-specific chat payloads and parses SSE events + rate-limit headers', () => {
  const antReq = buildUpstreamChatRequest({
    providerId: 'claude',
    apiKey: 'sk-ant-123',
    model: 'claude-sonnet-4-20250514',
    messages: [
      { role: 'system', content: 'Be brief.' },
      { role: 'user', content: 'Hi' },
    ],
    temperature: 0.4,
    maxTokens: 1024,
  });
  assert.equal(antReq.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(antReq.body.system, 'Be brief.');
  assert.equal(antReq.body.stream, true);
  assert.equal(antReq.headers['x-api-key'], 'sk-ant-123');

  const gemReq = buildUpstreamChatRequest({
    providerId: 'gemini',
    apiKey: 'AIza-test',
    model: 'gemini-2.5-flash',
    messages: [{ role: 'user', content: 'Hello' }],
  });
  assert.ok(gemReq.url.includes('/models/gemini-2.5-flash:streamGenerateContent?alt=sse'));
  assert.equal(gemReq.headers['x-goog-api-key'], 'AIza-test');

  const rl = extractRateLimitHeaders('anthropic', new Headers({
    'anthropic-ratelimit-requests-remaining': '49',
    'anthropic-ratelimit-tokens-remaining': '38000',
  }));
  assert.deepEqual(rl, { requestsRemaining: 49, tokensRemaining: 38000 });

  assert.deepEqual(
    parseUpstreamSseChunk('openai-compat', JSON.stringify({
      choices: [{ delta: { content: 'abc' } }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
    })),
    { deltas: ['abc'], usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 }, done: false },
  );

  assert.deepEqual(
    parseUpstreamSseChunk('anthropic', JSON.stringify({
      type: 'content_block_delta',
      delta: { type: 'text_delta', text: 'xyz' },
    })),
    { deltas: ['xyz'], usage: null, done: false },
  );

  assert.deepEqual(
    parseUpstreamSseChunk('gemini', JSON.stringify({
      candidates: [{ content: { parts: [{ text: 'gem' }] } }],
      usageMetadata: { promptTokenCount: 8, candidatesTokenCount: 4, totalTokenCount: 12 },
    })),
    { deltas: ['gem'], usage: { promptTokens: 8, completionTokens: 4, totalTokens: 12 }, done: false },
  );
});

test('blocks prototype property lookups, invalid key chars, and verifies MiniMax /models fallback', async () => {
  assert.throws(
    () => resolveProviderConfig('toString'),
    (err) => err instanceof ProviderValidationError && err.status === 400,
  );
  assert.throws(
    () => resolveProviderConfig('kimi', 'constructor'),
    (err) => err instanceof ProviderValidationError && err.status === 400,
  );
  await assert.rejects(
    () => fetchProviderQuota({ providerId: 'openai', apiKey: 'sk-bad\nkey', fetchImpl: fetch }),
    (err) => err instanceof ProviderValidationError && err.status === 400,
  );

  const calls = [];
  const mmFallbackFetch = async (url) => {
    calls.push(url);
    if (url.endsWith('/token_plan/remains')) return new Response('not found', { status: 404 });
    if (url.endsWith('/models')) return new Response(JSON.stringify({ data: [{ id: 'MiniMax-M1' }] }), { status: 200 });
    return new Response('err', { status: 500 });
  };
  const mm = await fetchProviderQuota({ providerId: 'minimax', region: 'cn', apiKey: 'sk-mm-std', fetchImpl: mmFallbackFetch });
  assert.equal(mm.valid, true);
  assert.equal(mm.mode, 'meter');
  assert.equal(mm.modelCount, 1);
  assert.equal(calls.length, 2);
});
