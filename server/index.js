import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PROVIDER_ENDPOINTS,
  ProviderValidationError,
  fetchProviderQuota,
  fetchProviderModels,
  buildUpstreamChatRequest,
  extractRateLimitHeaders,
  parseUpstreamSseChunk,
} from './providers.js';
import { syncPerksCatalog, DEFAULT_SYNC_INTERVAL_MS } from './perks-sync.js';
import { getPerkStatus } from '../src/data/perks.js';

const MAX_BODY_BYTES = 1_048_576; // 1MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

export function sanitizeSecret(text, secret) {
  let out = String(text || '');
  if (secret && typeof secret === 'string' && secret.length >= 3) {
    out = out.split(secret).join('[REDACTED]');
  }
  return out.replace(/\b(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{12,})\b/g, '[REDACTED]');
}

class PayloadTooLargeError extends Error {
  constructor() {
    super('Request body exceeds 1MB limit');
    this.status = 413;
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on('data', (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        settled = true;
        chunks.length = 0;
        req.resume();
        reject(new PayloadTooLargeError());
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new ProviderValidationError('Invalid JSON request body', 400));
      }
    });
    req.on('error', (err) => {
      if (!settled) reject(err);
    });
  });
}

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function writeSseEvent(res, eventName, data) {
  res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
}

function createRateLimiter(maxRequests = 60, windowMs = 60_000) {
  const hits = new Map();
  return function checkLimit(ip) {
    const now = Date.now();
    if (hits.size > 2000) {
      for (const [key, timestamps] of hits) {
        const active = timestamps.filter((ts) => now - ts < windowMs);
        if (active.length === 0) hits.delete(key);
        else hits.set(key, active);
      }
      while (hits.size > 2000) {
        const firstKey = hits.keys().next().value;
        hits.delete(firstKey);
      }
    }
    const list = (hits.get(ip) || []).filter((ts) => now - ts < windowMs);
    if (list.length === 0) hits.delete(ip);
    if (list.length >= maxRequests) {
      hits.set(ip, list);
      return false;
    }
    list.push(now);
    hits.set(ip, list);
    return true;
  };
}

export function createAppServer({
  distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist'),
  fetchImpl = fetch,
  rateLimitMax = 90,
  rateLimitWindowMs = 60_000,
  enableBackgroundSync = true,
  refreshCooldownMs = 60_000,
} = {}) {
  const distRoot = path.resolve(distDir);
  const checkRateLimit = createRateLimiter(rateLimitMax, rateLimitWindowMs);
  let cachedPerks = null;
  let syncInFlight = null;
  let lastForceRefreshAt = 0;

  async function getPerksSnapshot(forceRefresh = false, { bypassCooldown = false } = {}) {
    const nowMs = Date.now();
    const stale = !cachedPerks || (nowMs - Date.parse(cachedPerks.lastSyncedAt) > DEFAULT_SYNC_INTERVAL_MS);
    const cooledDown = bypassCooldown || nowMs - lastForceRefreshAt >= refreshCooldownMs;
    if (!stale && (!forceRefresh || !cooledDown)) {
      return {
        ...cachedPerks,
        perks: (cachedPerks.perks || []).map((p) => ({
          ...p,
          serverStatus: getPerkStatus(p, new Date(nowMs)),
        })),
      };
    }
    if (forceRefresh) lastForceRefreshAt = nowMs;
    if (!syncInFlight) {
      syncInFlight = syncPerksCatalog({ fetchImpl })
        .then((snap) => {
          cachedPerks = snap;
          return snap;
        })
        .finally(() => { syncInFlight = null; });
    }
    return syncInFlight;
  }

  let intervalHandle = null;
  if (enableBackgroundSync) {
    intervalHandle = setInterval(() => {
      getPerksSnapshot(true, { bypassCooldown: true }).catch(() => {});
    }, DEFAULT_SYNC_INTERVAL_MS);
    intervalHandle.unref?.();
  }

  const server = http.createServer(async (req, res) => {
    const rawPathPart = String(req.url || '/').split('?')[0];
    if (/(?:^|[\\/]|%5c)(?:\.\.|%2e%2e|%2e\.|\.%2e)(?:[\\/]|%5c|$)/i.test(rawPathPart)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    let method = 'GET';
    let pathname = '/';
    let urlObj;
    try {
      method = (req.method || 'GET').toUpperCase();
      urlObj = new URL(req.url || '/', 'http://localhost');
      pathname = urlObj.pathname;
    } catch {
      sendJson(res, 400, { ok: false, error: 'Malformed request URL' });
      return;
    }

    if (pathname.startsWith('/api/')) {
      const trustProxy = process.env.TRUST_PROXY === '1';
      const rawIp = trustProxy && req.headers['x-forwarded-for']
        ? String(req.headers['x-forwarded-for']).split(',')[0].trim()
        : String(req.socket?.remoteAddress || 'local');
      if (pathname !== '/api/health' && !checkRateLimit(rawIp)) {
        sendJson(res, 429, { ok: false, error: 'Rate limit exceeded, please retry shortly.' });
        return;
      }

      try {
        if (method === 'GET' && pathname === '/api/health') {
          sendJson(res, 200, {
            ok: true,
            stateless: true,
            providers: Object.keys(PROVIDER_ENDPOINTS),
            timestamp: new Date().toISOString(),
          });
          return;
        }

        if (method === 'GET' && pathname === '/api/perks') {
          const force = urlObj.searchParams.get('refresh') === '1';
          const snapshot = await getPerksSnapshot(force);
          sendJson(res, 200, snapshot);
          return;
        }

        if (method === 'POST' && pathname === '/api/oauth/openrouter/exchange') {
          const body = await readJsonBody(req);
          if (!body?.code || !body?.code_verifier) {
            sendJson(res, 400, { ok: false, error: 'Missing code or code_verifier' });
            return;
          }
          const orRes = await fetchImpl('https://openrouter.ai/api/v1/auth/keys', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout?.(15_000),
            body: JSON.stringify({
              code: String(body.code),
              code_verifier: String(body.code_verifier),
              code_challenge_method: String(body.code_challenge_method || 'S256'),
            }),
          });
          const data = await orRes.json().catch(() => ({}));
          if (!orRes.ok || !data?.key) {
            sendJson(res, orRes.status >= 400 ? orRes.status : 400, {
              ok: false,
              error: data?.error?.message || data?.message || 'OpenRouter key exchange failed',
            });
            return;
          }
          sendJson(res, 200, { ok: true, key: data.key });
          return;
        }

        if (method === 'POST' && pathname === '/api/models') {
          const body = await readJsonBody(req);
          const apiKey = String(req.headers['x-provider-key'] || '').trim();
          if (!apiKey) {
            sendJson(res, 400, { ok: false, error: 'Missing X-Provider-Key header' });
            return;
          }
          const result = await fetchProviderModels({
            providerId: body?.providerId,
            region: body?.region,
            apiKey,
            fetchImpl,
          });
          if (result.note) result.note = sanitizeSecret(result.note, apiKey);
          sendJson(res, 200, result);
          return;
        }

        if (method === 'POST' && pathname === '/api/quota') {
          const body = await readJsonBody(req);
          const apiKey = String(req.headers['x-provider-key'] || '').trim();
          if (!apiKey) {
            sendJson(res, 400, { ok: false, error: 'Missing X-Provider-Key header' });
            return;
          }
          const result = await fetchProviderQuota({
            providerId: body?.providerId,
            region: body?.region,
            apiKey,
            fetchImpl,
          });
          if (result.note) result.note = sanitizeSecret(result.note, apiKey);
          sendJson(res, 200, result);
          return;
        }

        if (method === 'POST' && pathname === '/api/chat') {
          const body = await readJsonBody(req);
          const apiKey = String(req.headers['x-provider-key'] || '').trim();
          if (!apiKey) {
            sendJson(res, 400, { ok: false, error: 'Missing X-Provider-Key header' });
            return;
          }
          const upstreamReq = buildUpstreamChatRequest({
            providerId: body?.providerId,
            region: body?.region,
            apiKey,
            model: body?.model,
            messages: body?.messages,
            temperature: body?.temperature,
            maxTokens: body?.maxTokens,
          });

          const abortController = new AbortController();
          const onResClose = () => {
            if (!res.writableEnded) abortController.abort();
          };
          res.on('close', onResClose);

          const upstreamRes = await fetchImpl(upstreamReq.url, {
            method: 'POST',
            headers: upstreamReq.headers,
            body: JSON.stringify(upstreamReq.body),
            signal: abortController.signal,
          });

          if (!upstreamRes.ok) {
            const errText = await upstreamRes.text().catch(() => '');
            let parsedMsg = errText;
            try {
              const errJson = JSON.parse(errText);
              parsedMsg = errJson?.error?.message || errJson?.message || errText;
            } catch {}
            sendJson(res, upstreamRes.status, {
              ok: false,
              error: sanitizeSecret(parsedMsg || `Upstream HTTP ${upstreamRes.status}`, apiKey),
            });
            return;
          }

          res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
          });
          res.flushHeaders?.();

          const rl = extractRateLimitHeaders(upstreamReq.protocol, upstreamRes.headers);
          if (rl) writeSseEvent(res, 'rateLimit', rl);

          const reader = upstreamRes.body?.getReader();
          if (!reader) {
            writeSseEvent(res, 'done', {});
            res.end();
            return;
          }

          abortController.signal.addEventListener('abort', () => {
            reader.cancel().catch(() => {});
          }, { once: true });

          const decoder = new TextDecoder();
          let buffer = '';
          let doneSent = false;
          let aggregatedUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

          const handleSseLine = (rawLine) => {
            const line = rawLine.replace(/\r$/, '');
            if (!line.startsWith('data:')) return;
            const rawData = line.slice(5).trim();
            const parsed = parseUpstreamSseChunk(upstreamReq.protocol, rawData);
            if (parsed.error) {
              writeSseEvent(res, 'error', { message: sanitizeSecret(parsed.error, apiKey) });
            }
            for (const delta of parsed.deltas) {
              writeSseEvent(res, 'delta', { text: delta });
            }
            if (parsed.usage) {
              const nextP = parsed.usage.promptTokens > 0
                ? parsed.usage.promptTokens
                : aggregatedUsage.promptTokens;
              const nextC = parsed.usage.completionTokens > 0
                ? Math.max(parsed.usage.completionTokens, aggregatedUsage.completionTokens)
                : aggregatedUsage.completionTokens;
              const computedTotal = nextP + nextC;
              const reportedTotal = Number(parsed.usage.totalTokens || 0);
              aggregatedUsage = {
                promptTokens: nextP,
                completionTokens: nextC,
                totalTokens: reportedTotal > computedTotal ? reportedTotal : computedTotal,
              };
              writeSseEvent(res, 'usage', aggregatedUsage);
            }
            if (parsed.done && !doneSent) {
              doneSent = true;
              writeSseEvent(res, 'done', { usage: aggregatedUsage });
            }
          };

          while (true) {
            const { value, done } = await reader.read();
            if (done) {
              buffer += decoder.decode();
              break;
            }
            buffer += decoder.decode(value, { stream: true });
            let nlIndex;
            while ((nlIndex = buffer.indexOf('\n')) !== -1) {
              const line = buffer.slice(0, nlIndex);
              buffer = buffer.slice(nlIndex + 1);
              handleSseLine(line);
            }
          }
          if (buffer.trim()) {
            for (const remLine of buffer.split('\n')) {
              handleSseLine(remLine);
            }
          }
          if (!doneSent) {
            writeSseEvent(res, 'done', { usage: aggregatedUsage });
          }
          res.end();
          return;
        }

        sendJson(res, 404, { ok: false, error: 'API route not found' });
      } catch (err) {
        if (err?.name === 'AbortError') {
          if (!res.writableEnded) res.end();
          return;
        }
        const status = Number(err?.status) || 500;
        const msg = sanitizeSecret(err?.message || 'Internal server error', String(req.headers['x-provider-key'] || ''));
        if (!res.headersSent) {
          sendJson(res, status, { ok: false, error: msg });
        } else if (!res.writableEnded) {
          writeSseEvent(res, 'error', { message: msg });
          res.end();
        }
      }
      return;
    }

    // Serve static files cleanly from distDir with traversal protection
    try {
      let decoded;
      try {
        decoded = decodeURIComponent(pathname);
      } catch {
        res.writeHead(400);
        res.end('Bad Request');
        return;
      }
      const cleanRel = decoded.replace(/^\/+/, '');
      let targetPath = path.resolve(distRoot, cleanRel || 'index.html');
      if (targetPath !== distRoot && !targetPath.startsWith(distRoot + path.sep)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      let stat = await fs.stat(targetPath).catch(() => null);
      if (!stat || stat.isDirectory()) {
        targetPath = path.join(distRoot, 'index.html');
        stat = await fs.stat(targetPath).catch(() => null);
      }
      if (!stat) {
        res.writeHead(404);
        res.end('Not Found (run npm run build first)');
        return;
      }
      const ext = path.extname(targetPath).toLowerCase();
      const body = await fs.readFile(targetPath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(500);
      res.end('Static asset error');
    }
  });

  server.on('close', () => {
    if (intervalHandle) clearInterval(intervalHandle);
  });

  return server;
}

const isEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
  const port = Number(process.env.PORT || 3001);
  const host = process.env.HOST || '0.0.0.0';
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`Harness-Jack server listening on http://${host}:${port}`);
  });
}
