import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeSvgMarkup,
  sanitizeHtmlMarkup,
  extractPreviewMarkup,
  parseSseEventStream,
  runSimulatedStream,
  runLiveChatStream,
} from '../src/chat-engine.js';

test('sanitizeSvgMarkup extracts SVG and neutralizes XSS vectors cleanly', () => {
  const dirtyReply = [
    'Here is your animated pelican SVG:',
    '```svg',
    '<svg viewBox="0 0 200 100" onload="alert(1)"><script>fetch("https://evil.com")</script><foreignObject>bad</foreignObject><a href="javascript:alert(2)"><circle cx="50" cy="50" r="20" onclick="hack()"/></a><animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="2s" repeatCount="indefinite"/></svg>',
    '```',
  ].join('\n');

  const safe = sanitizeSvgMarkup(dirtyReply);
  assert.ok(safe && safe.startsWith('<svg') && safe.endsWith('</svg>'));
  assert.ok(!safe.toLowerCase().includes('<script'));
  assert.ok(!safe.toLowerCase().includes('<foreignobject'));
  assert.ok(!safe.toLowerCase().includes('onload='));
  assert.ok(!safe.toLowerCase().includes('onclick='));
  assert.ok(!safe.toLowerCase().includes('javascript:'));
  assert.ok(safe.includes('<animateTransform'));
  assert.equal(sanitizeSvgMarkup('Plain text with no svg tag'), null);
});

test('sanitizes HTML previews and detects SVG/HTML markup for live rendering', () => {
  const dirtyHtml = [
    '```html',
    '<!doctype html><html><head><style>@import url(https://evil.com/x.css); body{color:red}</style></head><body onload="alert(1)">',
    '<script>fetch("https://evil.com")</script><iframe src="https://evil.com"></iframe>',
    '<div style="background:url(javascript:alert(2))" onclick="hack()"><h1>Hello</h1><img src="x" onerror="alert(3)"></div>',
    '</body></html>',
    '```',
  ].join('\n');
  const safe = sanitizeHtmlMarkup(dirtyHtml);
  assert.ok(safe && safe.includes('<h1>Hello</h1>'));
  assert.ok(!safe.toLowerCase().includes('<script'));
  assert.ok(!safe.toLowerCase().includes('<iframe'));
  assert.ok(!safe.toLowerCase().includes('onload'));
  assert.ok(!safe.toLowerCase().includes('onclick'));
  assert.ok(!safe.toLowerCase().includes('onerror'));
  assert.ok(!safe.toLowerCase().includes('javascript:'));
  assert.ok(!safe.toLowerCase().includes('@import'));

  const svgPreview = extractPreviewMarkup('```svg\n<svg viewBox="0 0 10 10"><circle r="5"/></svg>\n```');
  assert.equal(svgPreview.type, 'svg');
  const htmlPreview = extractPreviewMarkup('```html\n<div><p>Preview</p></div>\n```');
  assert.equal(htmlPreview.type, 'html');
  assert.equal(extractPreviewMarkup('plain text'), null);
});

test('parseSseEventStream decodes split multi-chunk SSE frames accurately', async () => {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode('event: rateLimit\ndata: {"requestsRemaining":50}\n\nevent: del'));
      controller.enqueue(encoder.encode('ta\ndata: {"text":"Hi "}\n\n'));
      controller.enqueue(encoder.encode('event: usage\ndata: {"promptTokens":10,"completionTokens":5,"totalTokens":15}\n\nevent: done\ndata: {}\n\n'));
      controller.close();
    },
  });
  const events = [];
  await parseSseEventStream(stream, (evt) => events.push(evt));
  assert.deepEqual(events.map((e) => e.event), ['rateLimit', 'delta', 'usage', 'done']);
  assert.equal(events[1].data.text, 'Hi ');
  assert.equal(events[2].data.totalTokens, 15);
});

test('runSimulatedStream includes explicit watermark and stops cleanly on AbortController abort', async () => {
  const controller = new AbortController();
  const chunks = [];
  let doneCount = 0;

  // Run full simulation without abort
  await runSimulatedStream({
    modelLabel: 'DeepSeek V4-Pro',
    familyId: 'deepseek-v4',
    prompt: '画一个鹈鹕骑自行车的动态图（用 SVG 动画）',
    chunkDelayMs: 2,
    onDelta: (t) => chunks.push(t),
    onDone: () => { doneCount += 1; },
  });
  const full = chunks.join('');
  assert.ok(full.includes('[SIMULATED TEST'));
  assert.ok(full.includes('<svg'));
  assert.equal(doneCount, 1);

  // Abort mid-stream
  const abortedChunks = [];
  let abortedDone = 0;
  let abortedFlag = false;
  await runSimulatedStream({
    modelLabel: 'Claude Fable 5.2',
    familyId: 'claude-fable',
    prompt: 'Explain harnesses',
    chunkDelayMs: 5,
    signal: controller.signal,
    onDelta: (t) => {
      abortedChunks.push(t);
      controller.abort();
    },
    onDone: () => { abortedDone += 1; },
    onAbort: () => { abortedFlag = true; },
  });
  assert.equal(abortedChunks.length, 1);
  assert.equal(abortedDone, 0);
  assert.equal(abortedFlag, true);
});

test('runLiveChatStream streams /api/chat SSE and forwards usage + rateLimit callbacks', async () => {
  const mockFetch = async (url, init) => {
    assert.equal(url, '/api/chat');
    assert.equal(init.headers['X-Provider-Key'], 'sk-live-key');
    const sse = [
      'event: rateLimit\ndata: {"requestsRemaining":18}\n\n',
      'event: delta\ndata: {"text":"Live reply"}\n\n',
      'event: usage\ndata: {"promptTokens":15,"completionTokens":7,"totalTokens":22}\n\n',
      'event: done\ndata: {"usage":{"promptTokens":15,"completionTokens":7,"totalTokens":22}}\n\n',
    ].join('');
    return new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  };

  let text = '';
  let capturedUsage = null;
  let capturedRl = null;
  await runLiveChatStream({
    providerId: 'openai',
    apiKey: 'sk-live-key',
    model: 'gpt-4.1',
    messages: [{ role: 'user', content: 'test' }],
    fetchImpl: mockFetch,
    onDelta: (d) => { text += d; },
    onUsage: (u) => { capturedUsage = u; },
    onRateLimit: (rl) => { capturedRl = rl; },
  });
  assert.equal(text, 'Live reply');
  assert.equal(capturedUsage.totalTokens, 22);
  assert.equal(capturedRl.requestsRemaining, 18);
});

test('sanitizeSvgMarkup blocks slash-attrs, nested tags, entities, animate-href, and HTML breakouts', () => {
  const nasty = [
    '<svg/onload=alert(1)>',
    '<sc<script></script>ript>alert(2)</script >',
    '<foreignObject><div>evil</div></foreignObject>',
    '<img/src=x/onerror=alert(3)>',
    '<a href="&#106;avascript:alert(4)"><text>click</text></a>',
    '<animate attributeName="href" values="javascript:alert(5)" />',
    '<circle cx="10" cy="10" r="5" fill="#1a4b5c"/>',
    '</svg>',
  ].join('');
  const clean = sanitizeSvgMarkup(nasty);
  assert.ok(clean && clean.startsWith('<svg') && clean.endsWith('</svg>'));
  assert.ok(!clean.toLowerCase().includes('onload'));
  assert.ok(!clean.toLowerCase().includes('onerror'));
  assert.ok(!clean.toLowerCase().includes('<script'));
  assert.ok(!clean.toLowerCase().includes('foreignobject'));
  assert.ok(!clean.toLowerCase().includes('javascript:'));
  assert.ok(!clean.toLowerCase().includes('attributename="href"'));
  assert.ok(clean.includes('<circle'));
});

test('parseSseEventStream supports CRLF frames and runLiveChatStream invokes onAbort cleanly', async () => {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(c) {
      c.enqueue(encoder.encode('event: delta\r\ndata: {"text":"CRLF"}\r\n\r\nevent: done\r\ndata: {}\r\n\r\n'));
      c.close();
    },
  });
  const evts = [];
  await parseSseEventStream(stream, (e) => evts.push(e));
  assert.equal(evts[0].data.text, 'CRLF');

  const ctrl = new AbortController();
  let aborted = false;
  let errored = false;
  await runLiveChatStream({
    providerId: 'openai',
    apiKey: 'sk-live',
    model: 'gpt-4.1',
    messages: [{ role: 'user', content: 'hi' }],
    signal: ctrl.signal,
    fetchImpl: async () => {
      ctrl.abort();
      throw Object.assign(new Error('aborted'), { name: 'AbortError' });
    },
    onAbort: () => { aborted = true; },
    onError: () => { errored = true; },
  });
  assert.equal(aborted, true);
  assert.equal(errored, false);
});
