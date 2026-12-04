import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROVIDER_ENDPOINTS,
  ProviderValidationError,
  resolveProviderConfig,
  fetchProviderQuota,
  fetchProviderModels,
  buildUpstreamChatRequest,
  normalizeGenerationParams,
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

test('resolves dual-region official endpoints cleanly for cn, intl, go and zen', () => {
  assert.equal(resolveProviderConfig('kimi', 'cn').baseUrl, 'https://api.moonshot.cn/v1');
  assert.equal(resolveProviderConfig('kimi', 'intl').baseUrl, 'https://api.moonshot.ai/v1');
  assert.equal(resolveProviderConfig('minimax', 'cn').baseUrl, 'https://api.minimaxi.com/v1');
  assert.equal(resolveProviderConfig('minimax', 'intl').baseUrl, 'https://api.minimax.io/v1');
  assert.equal(resolveProviderConfig('glm', 'cn').baseUrl, 'https://open.bigmodel.cn/api/paas/v4');
  assert.equal(resolveProviderConfig('glm', 'intl').baseUrl, 'https://api.z.ai/api/paas/v4');
  assert.equal(resolveProviderConfig('qwen', 'cn').baseUrl, 'https://dashscope.aliyuncs.com/compatible-mode/v1');
  assert.equal(resolveProviderConfig('qwen', 'intl').baseUrl, 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1');
  assert.equal(resolveProviderConfig('opencode', 'go').baseUrl, 'https://opencode.ai/inference/go/openai/v1');
  assert.equal(resolveProviderConfig('opencode', 'zen').baseUrl, 'https://opencode.ai/inference/openai/v1');
  assert.equal(resolveProviderConfig('opencode').region, 'go');
});

test('fetches platform model IDs from official /models endpoints', async () => {
  const openAiFetch = async (url, init) => {
    assert.equal(url, 'https://api.openai.com/v1/models');
    assert.equal(init.headers.Authorization, 'Bearer sk-oa-test');
    return new Response(JSON.stringify({ data: [{ id: 'gpt-4.1' }, { id: 'o4-mini' }, { id: 'gpt-4.1' }] }), { status: 200 });
  };
  const openAi = await fetchProviderModels({ providerId: 'openai', apiKey: 'sk-oa-test', fetchImpl: openAiFetch });
  assert.equal(openAi.ok, true);
  assert.deepEqual(openAi.models, ['gpt-4.1', 'o4-mini']);

  const geminiFetch = async (url) => {
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models');
    return new Response(JSON.stringify({ models: [{ name: 'models/gemini-2.5-flash' }, { name: 'models/gemini-2.5-pro' }] }), { status: 200 });
  };
  const gemini = await fetchProviderModels({ providerId: 'gemini', apiKey: 'AIza-test', fetchImpl: geminiFetch });
  assert.deepEqual(gemini.models, ['gemini-2.5-flash', 'gemini-2.5-pro']);

  const zenFetch = async (url) => {
    assert.equal(url, 'https://opencode.ai/inference/v1/models');
    return new Response(JSON.stringify({ data: [{ id: 'kimi-k3' }, { id: 'glm-5.3' }] }), { status: 200 });
  };
  const zen = await fetchProviderModels({ providerId: 'opencode', region: 'zen', apiKey: 'oc_sk_test', fetchImpl: zenFetch });
  assert.deepEqual(zen.models, ['glm-5.3', 'kimi-k3']);
});

test('normalizes balance endpoints with breakdown and key limits', async () => {
  const mockFetch = async (url, init) => {
    assert.equal(init?.method || 'GET', 'GET');
    if (url === 'https://openrouter.ai/api/v1/credits') {
      return new Response(JSON.stringify({ data: { total_credits: 25.5, total_usage: 5.25 } }), { status: 200 });
    }
    if (url === 'https://openrouter.ai/api/v1/key') {
      return new Response(JSON.stringify({
        data: {
          limit: 500,
          limit_remaining: 406.5,
          limit_reset: 'weekly',
          usage: 93.5,
          usage_daily: 1.5,
          usage_weekly: 20,
          usage_monthly: 93.5,
          rate_limit: { requests: 60, interval: 'minute' },
          effective_budget: {
            limit_usd: 500,
            spend_usd: 93.5,
            remaining_usd: 406.5,
            reset_interval: 'weekly',
            resets_at: '2026-11-23T00:00:00.000Z',
          },
        },
      }), { status: 200 });
    }
    if (url === 'https://api.deepseek.com/user/balance') {
      return new Response(JSON.stringify({
        is_available: true,
        balance_infos: [{ currency: 'CNY', total_balance: '48.20', granted_balance: '8.00', topped_up_balance: '40.20' }],
      }), { status: 200 });
    }
    if (url === 'https://api.moonshot.cn/v1/users/me/balance') {
      return new Response(JSON.stringify({ data: { available_balance: 31.4, voucher_balance: 5, cash_balance: 26.4 } }), { status: 200 });
    }
    if (url === 'https://api.stepfun.com/v1/accounts') {
      return new Response(JSON.stringify({
        object: 'account',
        type: 'prepaid',
        balance: 120.0,
        total_cash_balance: 100,
        total_voucher_balance: 26,
      }), { status: 200 });
    }
    return new Response('unexpected', { status: 404 });
  };

  const orRes = await fetchProviderQuota({ providerId: 'openrouter', apiKey: 'sk-or-test', fetchImpl: mockFetch });
  assert.equal(orRes.valid, true);
  assert.equal(orRes.mode, 'balance');
  assert.equal(orRes.balance, 20.25);
  assert.equal(orRes.currency, 'USD');
  assert.equal(orRes.windows.length, 1);
  assert.equal(orRes.windows[0].kind, 'limit');
  assert.equal(orRes.windows[0].total, 500);
  assert.equal(orRes.windows[0].used, 93.5);
  assert.equal(orRes.windows[0].remaining, 406.5);
  assert.equal(orRes.windows[0].resetInterval, 'weekly');
  assert.ok(orRes.windows[0].resetsAt > 0);
  assert.deepEqual(
    orRes.breakdown.map((b) => b.key),
    ['usage_daily', 'usage_weekly', 'usage_monthly', 'usage_total', 'rate_limit'],
  );
  assert.equal(orRes.consoleUrl, 'https://openrouter.ai/settings/keys');

  const dsRes = await fetchProviderQuota({ providerId: 'deepseek', apiKey: 'sk-ds-test', fetchImpl: mockFetch });
  assert.equal(dsRes.balance, 48.2);
  assert.equal(dsRes.currency, 'CNY');
  assert.deepEqual(dsRes.breakdown.map((b) => b.key), ['granted', 'topped_up']);
  assert.equal(dsRes.consoleUrl, 'https://platform.deepseek.com/usage');

  const kimiRes = await fetchProviderQuota({ providerId: 'kimi', region: 'cn', apiKey: 'sk-kimi', fetchImpl: mockFetch });
  assert.equal(kimiRes.balance, 31.4);
  assert.deepEqual(kimiRes.breakdown.map((b) => b.key), ['voucher', 'cash']);

  const stepRes = await fetchProviderQuota({ providerId: 'stepfun', apiKey: 'sk-step', fetchImpl: mockFetch });
  assert.equal(stepRes.balance, 120);
  assert.deepEqual(stepRes.breakdown.map((b) => b.key), ['cash', 'voucher', 'account_type']);
});

test('keeps zero balances instead of dropping them', async () => {
  const zeroFetch = async (url) => {
    if (url === 'https://api.stepfun.com/v1/accounts') {
      return new Response(JSON.stringify({ balance: 0, total_cash_balance: 0, total_voucher_balance: 0 }), { status: 200 });
    }
    return new Response('unexpected', { status: 404 });
  };
  const res = await fetchProviderQuota({ providerId: 'stepfun', apiKey: 'sk-step', fetchImpl: zeroFetch });
  assert.equal(res.balance, 0);
  assert.equal(res.valid, true);
});

test('treats MiniMax usage_count as used and exposes 5h + weekly windows', async () => {
  const mockFetch = async (url) => {
    if (url === 'https://api.minimax.io/v1/token_plan/remains') {
      return new Response(JSON.stringify({
        data: {
          current_interval_total_count: 2000000,
          current_interval_usage_count: 150000,
          current_interval_reset_time: '2026-12-04T15:00:00+08:00',
          current_weekly_total_count: 35000000,
          current_weekly_usage_count: 8420000,
          current_weekly_reset_time: '2026-12-07T00:00:00+08:00',
          reset_card_count: 3,
          model_remains: [
            { model_name: 'general', current_interval_total_count: 2000000, current_interval_usage_count: 150000 },
            { model_name: 'MiniMax-M4', current_interval_total_count: 500000, current_interval_usage_count: 400000 },
          ],
        },
      }), { status: 200 });
    }
    return new Response('unexpected', { status: 404 });
  };

  const res = await fetchProviderQuota({ providerId: 'minimax', region: 'intl', apiKey: 'sk-mm', fetchImpl: mockFetch });
  assert.equal(res.mode, 'token_plan');
  // usage_count now means USED tokens; remaining = total - used
  assert.equal(res.remainingTokens, 1850000);
  assert.equal(res.totalTokens, 2000000);
  assert.equal(res.windows.length, 2);
  const [rolling, weekly] = res.windows;
  assert.equal(rolling.kind, 'rolling');
  assert.equal(rolling.total, 2000000);
  assert.equal(rolling.remaining, 1850000);
  assert.equal(rolling.used, 150000);
  assert.ok(rolling.resetsAt > 0);
  assert.equal(weekly.kind, 'weekly');
  assert.equal(weekly.total, 35000000);
  assert.equal(weekly.remaining, 26580000);
  assert.equal(weekly.used, 8420000);
  assert.equal(weekly.percent, 24.1);
  assert.equal(res.resetCards, 3);
  assert.equal(rolling.resetCards, 3);
  assert.equal(weekly.resetCards, 3);
  assert.deepEqual(res.breakdown.map((b) => b.label), ['general', 'MiniMax-M4']);
  assert.ok(res.consoleUrl.includes('minimax'));
});

test('marks MiniMax weekly window unlimited and surfaces business errors', async () => {
  const unlimitedFetch = async () => new Response(JSON.stringify({
    current_interval_total_count: 1000,
    current_interval_usage_count: 900,
    current_weekly_status: 3,
  }), { status: 200 });
  const res = await fetchProviderQuota({ providerId: 'minimax', region: 'cn', apiKey: 'sk-mm', fetchImpl: unlimitedFetch });
  assert.equal(res.windows.length, 2);
  assert.equal(res.windows[1].kind, 'weekly');
  assert.equal(res.windows[1].unlimited, true);

  const bizErrFetch = async () => new Response(JSON.stringify({
    base_resp: { status_code: 1004, status_msg: 'login fail' },
  }), { status: 200 });
  const err = await fetchProviderQuota({ providerId: 'minimax', region: 'cn', apiKey: 'sk-mm', fetchImpl: bizErrFetch });
  assert.equal(err.ok, false);
  assert.equal(err.valid, false);
  assert.equal(err.note, 'login fail');
});

test('falls back to MiniMax /models when plan quota requires a subscription', async () => {
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    if (url === 'https://api.minimaxi.com/v1/token_plan/remains') {
      return new Response(JSON.stringify({ message: 'subscription required' }), { status: 403 });
    }
    if (url === 'https://api.minimaxi.com/v1/models') {
      return new Response(JSON.stringify({ data: [{ id: 'MiniMax-M4' }, { id: 'MiniMax-M3.1' }] }), { status: 200 });
    }
    return new Response('unexpected', { status: 404 });
  };

  const res = await fetchProviderQuota({ providerId: 'minimax', region: 'cn', apiKey: 'sk-mm-payg', fetchImpl: mockFetch });
  assert.equal(res.valid, true);
  assert.equal(res.mode, 'meter');
  assert.equal(res.modelCount, 2);
  assert.equal(calls.length, 2);
  assert.ok(res.note.includes('plan quota unavailable'));
  assert.ok(res.note.includes('subscription required'));
});

test('reads GLM plan quota windows with raw Authorization and falls back to /models', async () => {
  const calls = [];
  const planFetch = async (url, init) => {
    calls.push({ url, headers: init?.headers || {} });
    if (url === 'https://open.bigmodel.cn/api/monitor/usage/quota/limit') {
      return new Response(JSON.stringify({
        code: 200,
        msg: 'ok',
        success: true,
        data: {
          level: 'pro',
          limits: [
            { type: 'CREDIT_LIMIT', unit: 6, number: 1, usage: 60000, currentValue: 6000, remaining: 54000, percentage: 10, nextResetTime: Date.now() + 5 * 24 * 3600 * 1000 },
            { type: 'CREDIT_LIMIT', unit: 3, number: 5, usage: 12000, currentValue: 1200, remaining: 10800, percentage: 10, nextResetTime: Date.now() + 3 * 3600 * 1000 },
          ],
        },
      }), { status: 200 });
    }
    return new Response('unexpected', { status: 404 });
  };
  const res = await fetchProviderQuota({ providerId: 'glm', region: 'cn', apiKey: 'glm-key', fetchImpl: planFetch });
  assert.equal(res.ok, true);
  assert.equal(res.mode, 'window');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers.Authorization, 'glm-key');
  assert.deepEqual(res.windows.map((w) => w.kind), ['rolling', 'weekly']);
  assert.equal(res.windows[0].total, 12000);
  assert.equal(res.windows[0].remaining, 10800);
  assert.equal(res.windows[1].total, 60000);
  assert.equal(res.windows[0].unit, 'credit');
  assert.deepEqual(res.breakdown, [{ key: 'plan', value: 'PRO', unit: 'text' }]);

  const fallbackCalls = [];
  const fallbackFetch = async (url) => {
    fallbackCalls.push(url);
    if (url === 'https://open.bigmodel.cn/api/monitor/usage/quota/limit') {
      return new Response(JSON.stringify({ code: 401, msg: 'unauthorized' }), { status: 401 });
    }
    if (url === 'https://open.bigmodel.cn/api/paas/v4/models') {
      return new Response(JSON.stringify({ data: [{ id: 'glm-4-plus' }, { id: 'glm-5.3' }] }), { status: 200 });
    }
    return new Response('err', { status: 500 });
  };
  const fb = await fetchProviderQuota({ providerId: 'glm', region: 'cn', apiKey: 'glm-key', fetchImpl: fallbackFetch });
  assert.equal(fb.valid, true);
  assert.equal(fb.mode, 'meter');
  assert.equal(fb.modelCount, 2);
  assert.equal(fallbackCalls.length, 2);
  assert.ok(fb.note.includes('plan quota unavailable'));
});

test('reads OpenCode Go rolling/weekly/monthly meters and verifies Zen models', async () => {
  const goFetch = async (url, init) => {
    assert.equal(url, 'https://opencode.ai/inference/go/v1/usage');
    assert.equal(init.headers.Authorization, 'Bearer oc_sk_test');
    return new Response(JSON.stringify({
      usage: {
        rolling: { status: 'ok', percent: 30, resetsAt: '2026-11-21T15:00:00.000Z' },
        weekly: { status: 'rate-limited', percent: 100, resetsAt: '2026-11-23T00:00:00.000Z' },
        monthly: { status: 'ok', percent: 50, resetsAt: '2026-12-01T00:00:00.000Z' },
      },
    }), { status: 200 });
  };
  const go = await fetchProviderQuota({ providerId: 'opencode', region: 'go', apiKey: 'oc_sk_test', fetchImpl: goFetch });
  assert.equal(go.mode, 'window');
  assert.deepEqual(go.windows.map((w) => w.kind), ['rolling', 'weekly', 'monthly']);
  assert.equal(go.windows[0].percent, 30);
  assert.equal(go.windows[0].unit, 'percent');
  assert.equal(go.windows[1].status, 'rate-limited');
  assert.ok(go.windows[2].resetsAt > 0);

  const zenFetch = async (url) => {
    assert.equal(url, 'https://opencode.ai/inference/v1/models');
    return new Response(JSON.stringify({ object: 'list', data: [{ id: 'kimi-k3' }, { id: 'glm-5.3' }] }), { status: 200 });
  };
  const zen = await fetchProviderQuota({ providerId: 'opencode', region: 'zen', apiKey: 'oc_sk_test', fetchImpl: zenFetch });
  assert.equal(zen.mode, 'meter');
  assert.equal(zen.modelCount, 2);

  const noSubFetch = async () => new Response(JSON.stringify({
    type: 'error',
    error: { type: 'EntitlementError', message: 'OpenCode Go subscription required.' },
  }), { status: 403 });
  const noSub = await fetchProviderQuota({ providerId: 'opencode', region: 'go', apiKey: 'oc_sk_test', fetchImpl: noSubFetch });
  assert.equal(noSub.ok, false);
  assert.equal(noSub.valid, false);
  assert.equal(noSub.errorCode, 'subscription_required');
  assert.equal(noSub.note, 'Subscription required');

  const endedFetch = async () => new Response(JSON.stringify({
    type: 'error',
    error: {
      type: 'EntitlementError',
      message: 'Your OpenCode Go subscription ended because its payment method needs authorization. Subscribe again at https://opencode.ai/console/wrk_test/go.',
    },
  }), { status: 403 });
  const ended = await fetchProviderQuota({ providerId: 'opencode', region: 'go', apiKey: 'oc_sk_test', fetchImpl: endedFetch });
  assert.equal(ended.errorCode, 'subscription_ended');
  assert.equal(ended.note, 'Subscription ended; update payment method');
  assert.ok(!ended.note.includes('https://'));
});

test('tries the undocumented DashScope quota endpoint then falls back to /models', async () => {
  const calls = [];
  const okFetch = async (url) => {
    calls.push(url);
    if (url === 'https://dashscope.aliyuncs.com/api/v1/account/quota') {
      return new Response(JSON.stringify({
        data: { remaining: 800000, total: 1000000, used: 200000, reset_time: '2026-12-31T00:00:00Z' },
      }), { status: 200 });
    }
    return new Response('unexpected', { status: 404 });
  };
  const res = await fetchProviderQuota({ providerId: 'qwen', region: 'cn', apiKey: 'sk-qwen', fetchImpl: okFetch });
  assert.equal(res.mode, 'window');
  assert.equal(res.windows[0].total, 1000000);
  assert.equal(res.windows[0].remaining, 800000);
  assert.equal(calls.length, 1);

  const fbCalls = [];
  const fbFetch = async (url) => {
    fbCalls.push(url);
    if (url === 'https://dashscope.aliyuncs.com/api/v1/account/quota') return new Response('not found', { status: 404 });
    if (url === 'https://dashscope.aliyuncs.com/compatible-mode/v1/models') {
      return new Response(JSON.stringify({ data: [{ id: 'qwen-plus' }] }), { status: 200 });
    }
    return new Response('err', { status: 500 });
  };
  const fb = await fetchProviderQuota({ providerId: 'qwen', region: 'cn', apiKey: 'sk-qwen', fetchImpl: fbFetch });
  assert.equal(fb.valid, true);
  assert.equal(fb.modelCount, 1);
  assert.equal(fbCalls.length, 2);
  assert.ok(fb.note.includes('account quota unavailable'));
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
  assert.equal(openaiRes.videoQuota.api, false);
  assert.equal(openaiRes.consoleUrl, 'https://platform.openai.com/usage');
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

  const ocReq = buildUpstreamChatRequest({
    providerId: 'opencode',
    region: 'go',
    apiKey: 'oc_sk_123',
    model: 'glm-5.3',
    messages: [{ role: 'user', content: 'Hi' }],
  });
  assert.equal(ocReq.url, 'https://opencode.ai/inference/go/openai/v1/chat/completions');
  assert.equal(ocReq.headers.Authorization, 'Bearer oc_sk_123');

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

test('normalizes provider-specific generation parameters and reasoning-model constraints', () => {
  const kimi = normalizeGenerationParams('kimi', 'kimi-k2.6', 2, 999999);
  assert.equal(kimi.temperature, 1);
  assert.equal(kimi.maxTokens, 32768);
  assert.equal(kimi.supportsTemperature, false);

  const reasoningReq = buildUpstreamChatRequest({
    providerId: 'openai',
    apiKey: 'sk-test',
    model: 'o4-mini',
    messages: [{ role: 'user', content: 'Hi' }],
    temperature: 2,
    maxTokens: 50000,
  });
  assert.equal(reasoningReq.body.max_completion_tokens, 32768);
  assert.ok(!Object.hasOwn(reasoningReq.body, 'temperature'));

  const normalReq = buildUpstreamChatRequest({
    providerId: 'openai',
    apiKey: 'sk-test',
    model: 'gpt-4.1',
    messages: [{ role: 'user', content: 'Hi' }],
    temperature: 0.4,
    maxTokens: 1024,
  });
  assert.equal(normalReq.body.max_completion_tokens, 1024);
  assert.equal(normalReq.body.temperature, 0.4);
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
