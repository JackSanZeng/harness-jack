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
    if (url === 'https://api.openai.com/v1/models') {
      return new Response(JSON.stringify({ data: [{ id: 'gpt-4.1' }, { id: 'o4-mini' }] }), { status: 200 });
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

    // 3b. /api/models returns the live platform catalog
    const modelsRes = await fetch(`${srv.baseUrl}/api/models`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Provider-Key': 'sk-test' },
      body: JSON.stringify({ providerId: 'openai' }),
    });
    const modelsJson = await modelsRes.json();
    assert.equal(modelsRes.status, 200);
    assert.equal(modelsJson.ok, true);
    assert.deepEqual(modelsJson.models, ['gpt-4.1', 'o4-mini']);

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

    // 8. Malformed JSON -> 400, prototype lookup -> 400, static traversal -> 403
    const badJson = await fetch(`${srv.baseUrl}/api/quota`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Provider-Key': 'sk-valid' },
      body: '{invalid-json',
    });
    assert.equal(badJson.status, 400);

    const protoLookup = await fetch(`${srv.baseUrl}/api/quota`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Provider-Key': 'sk-valid' },
      body: JSON.stringify({ providerId: 'toString' }),
    });
    assert.equal(protoLookup.status, 400);

    const traversalStatus = await new Promise((resolve, reject) => {
      const url = new URL(srv.baseUrl);
      const req = http.request({ hostname: url.hostname, port: url.port, path: '/%2e%2e/package.json', method: 'GET' }, (r) => {
        r.resume();
        resolve(r.statusCode);
      });
      req.on('error', reject);
      req.end();
    });
    assert.equal(traversalStatus, 403);

    // 9. Malformed URL -> 400 without crashing server
    const malformedStatus = await new Promise((resolve, reject) => {
      const url = new URL(srv.baseUrl);
      const req = http.request({ hostname: url.hostname, port: url.port, path: '//', method: 'GET' }, (r) => {
        r.resume();
        resolve(r.statusCode);
      });
      req.on('error', reject);
      req.end();
    });
    assert.equal(malformedStatus, 400);

    // 10. Rate limit triggers 429 cleanly after exceeding rateLimitMax (12)
    let got429 = false;
    for (let i = 0; i < 6; i += 1) {
      const r = await fetch(`${srv.baseUrl}/api/perks`);
      if (r.status === 429) {
        got429 = true;
        break;
      }
    }
    assert.equal(got429, true);
  } finally {
    await srv.close();
  }
});

test('server accurately sums Anthropic usage across events and propagates res close aborts', async () => {
  let upstreamAborted = false;
  const mockFetch = async (url, init) => {
    if (url === 'https://api.anthropic.com/v1/messages') {
      const body = JSON.parse(init.body);
      if (body.model === 'abort-test') {
        return new Response(new ReadableStream({
          start(controller) {
            const encoder = new TextEncoder();
            controller.enqueue(encoder.encode('event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"first"}}\n\n'));
            init.signal?.addEventListener('abort', () => {
              upstreamAborted = true;
              try { controller.close(); } catch {}
            });
          },
          cancel() {
            upstreamAborted = true;
          },
        }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
      }
      const sse = [
        'event: message_start\ndata: {"type":"message_start","message":{"usage":{"input_tokens":10,"output_tokens":1}}}\n\n',
        'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Claude OK"}}\n\n',
        'event: message_delta\ndata: {"type":"message_delta","usage":{"output_tokens":25}}\n\n',
        'event: message_stop\ndata: {"type":"message_stop"}',
      ].join('');
      return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }
    return new Response('{}', { status: 404 });
  };

  const srv = await startServer({
    distDir: path.resolve('dist'),
    fetchImpl: mockFetch,
    enableBackgroundSync: false,
  });

  try {
    // 1. Anthropic input_tokens + output_tokens summation + non-newline EOF chunk flush
    const res = await fetch(`${srv.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Provider-Key': 'sk-ant-key' },
      body: JSON.stringify({
        providerId: 'claude',
        model: 'claude-sonnet-4-20250514',
        messages: [{ role: 'user', content: 'hi' }],
      }),
    });
    const text = await res.text();
    assert.ok(text.includes('Claude OK'));
    assert.ok(text.includes('"promptTokens":10,"completionTokens":25,"totalTokens":35'));

    // 2. Client closing response aborts upstream SSE fetch
    const clientCtrl = new AbortController();
    const pendingRes = await fetch(`${srv.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Provider-Key': 'sk-ant-key' },
      signal: clientCtrl.signal,
      body: JSON.stringify({
        providerId: 'claude',
        model: 'abort-test',
        messages: [{ role: 'user', content: 'hang' }],
      }),
    });
    const reader = pendingRes.body.getReader();
    await reader.read();
    clientCtrl.abort();
    await reader.cancel().catch(() => {});
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(upstreamAborted, true);
  } finally {
    await srv.close();
  }
});
