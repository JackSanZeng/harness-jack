import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { createAppServer } from '../server/index.js';
import { syncPerksCatalog } from '../server/perks-sync.js';

function startServer(options = {}) {
  return new Promise((resolve) => {
    const server = createAppServer(options);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

test('syncPerksCatalog pulls live OpenRouter :free models and tags verification state', async () => {
  const mockFetch = async (url) => {
    assert.equal(url, 'https://openrouter.ai/api/v1/models');
    return new Response(JSON.stringify({
      data: [
        { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1 Free', context_length: 131072, pricing: { prompt: '0', completion: '0' } },
        { id: 'openai/gpt-4.1', name: 'GPT 4.1', context_length: 1000000, pricing: { prompt: '0.000002', completion: '0.000008' } },
      ],
    }), { status: 200 });
  };
  const snap = await syncPerksCatalog({ fetchImpl: mockFetch, now: new Date('2026-12-04T12:00:00+08:00') });
  assert.equal(snap.liveSynced, true);
  assert.ok(snap.freeModels.length >= 1);
  assert.equal(snap.freeModels[0].id, 'deepseek/deepseek-r1:free');
  const orPerk = snap.perks.find((p) => p.id === 'openrouter-free-models');
  assert.ok(orPerk.liveFreeModels.includes('deepseek/deepseek-r1:free'));
});

test('server handles health, SSRF/key validation, error scrubbing, OAuth exchange, quota, perks, SSE chat & rate limits', async () => {
  const secretKey = 'sk-super-secret-xyz-999';
  const mockFetch = async (url, init) => {
    if (url === 'https://openrouter.ai/api/v1/auth/keys') {
      const body = JSON.parse(init.body);
      return new Response(JSON.stringify({ key: `sk-or-v1-${body.code}` }), { status: 200 });
    }
    if (url === 'https://api.deepseek.com/user/balance') {
      return new Response(JSON.stringify({ error: { message: `Invalid key ${secretKey}` } }), { status: 401 });
    }
    if (url === 'https://api.openai.com/v1/chat/completions') {
      const sse = [
        'data: {"choices":[{"delta":{"content":"Hello "}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"world"}}],"usage":{"prompt_tokens":12,"completion_tokens":2,"total_tokens":14}}\n\n',
        'data: [DONE]\n\n',
      ].join('');
      return new Response(sse, {
        status: 200,
        headers: {
          'content-type': 'text/event-stream',
          'x-ratelimit-remaining-requests': '99',
          'x-ratelimit-remaining-tokens': '50000',
        },
      });
    }
    if (url === 'https://openrouter.ai/api/v1/models') {
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    }
    return new Response('not mocked', { status: 404 });
  };

  const srv = await startServer({
    distDir: path.resolve('dist'),
    fetchImpl: mockFetch,
    rateLimitMax: 12,
    rateLimitWindowMs: 60_000,
  });

  try {
    // 1. /api/health
    const health = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(health.status, 200);
    const healthJson = await health.json();
    assert.equal(healthJson.ok, true);
    assert.ok(Array.isArray(healthJson.providers));

    // 2. /api/quota missing key -> 400; unlisted provider -> 400
    const noKey = await fetch(`${srv.baseUrl}/api/quota`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerId: 'deepseek' }),
    });
    assert.equal(noKey.status, 400);

    const badProv = await fetch(`${srv.baseUrl}/api/quota`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Provider-Key': 'abc' },
      body: JSON.stringify({ providerId: 'http://169.254.169.254' }),
    });
    assert.equal(badProv.status, 400);

    // 3. /api/quota scrubs key echo in upstream error
    const scrubbed = await fetch(`${srv.baseUrl}/api/quota`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Provider-Key': secretKey },
      body: JSON.stringify({ providerId: 'deepseek' }),
    });
    const scrubbedJson = await scrubbed.json();
    assert.equal(scrubbedJson.valid, false);
    assert.ok(!scrubbedJson.note.includes(secretKey), 'secretKey must never leak in error note');

    // 4. OpenRouter OAuth exchange
    const oauth = await fetch(`${srv.baseUrl}/api/oauth/openrouter/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'auth123', code_verifier: 'ver456', code_challenge_method: 'S256' }),
    });
    assert.equal(oauth.status, 200);
    const oauthJson = await oauth.json();
    assert.equal(oauthJson.key, 'sk-or-v1-auth123');

    // 5. /api/chat SSE stream
    const chatRes = await fetch(`${srv.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Provider-Key': 'sk-test' },
      body: JSON.stringify({
        providerId: 'openai',
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'hi' }],
      }),
    });
    assert.equal(chatRes.status, 200);
    const sseText = await chatRes.text();
    assert.ok(sseText.includes('event: rateLimit'));
    assert.ok(sseText.includes('event: delta'));
    assert.ok(sseText.includes('Hello '));
    assert.ok(sseText.includes('world'));
    assert.ok(sseText.includes('event: usage'));
    assert.ok(sseText.includes('event: done'));

    // 6. /api/perks
    const perksRes = await fetch(`${srv.baseUrl}/api/perks`);
    assert.equal(perksRes.status, 200);
    const perksJson = await perksRes.json();
    assert.ok(Array.isArray(perksJson.perks));

    // 7. Oversized body (>1MB) -> 413
    const big = await fetch(`${srv.baseUrl}/api/quota`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Provider-Key': 'x' },
      body: 'a'.repeat(1_050_000),
    });
    assert.equal(big.status, 413);
  } finally {
    await srv.close();
  }
});
