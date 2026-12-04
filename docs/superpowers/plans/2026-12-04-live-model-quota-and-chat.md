# Live Model Quota & Online Chat Workbench Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade Harness-Jack into an online, stateless-proxy BYOK model quota ledger (`模型` page) and interactive multi-provider / A/B / offline-simulated AI chat workbench (`对话` `PLATE VIII`), plus add Google Antigravity lead Varun Mohan (`@_mohansolo`).

**Architecture:** A single lightweight Node `>= 18` (`node:http` + native `fetch`) server in `server/` serves the built Vite `dist/` bundle alongside `/api/health`, `/api/oauth/openrouter/exchange`, `/api/quota`, and `/api/chat` SSE streaming endpoints without storing any visitor credentials on disk. Each visitor's API keys, region selections (`cn`/`intl`), and usage telemetry live exclusively in their browser's `localStorage` (`src/vault.js`), feeding both inline quota badges on `模型` cards (`src/atlas.js`) and the new `对话` (`src/chat.js`) single/A-B/simulated workbench.

**Tech Stack:** Node.js `v22` (`node:http`, `node:test`, `node:assert/strict`, native `fetch`), Vite `8.4`, Vanilla ES Modules, Three.js `0.187`.

**Spec:** [2026-12-04-live-model-quota-and-chat-design.md](file:///d:/devenv/agent-harness-3d/docs/superpowers/specs/2026-12-04-live-model-quota-and-chat-design.md)

## Global Constraints

- **Node >= 18 zero-bloat backend**: Use Node built-ins (`node:http`, `node:fs`, `node:path`, `node:crypto`, global `fetch`) — add zero unnecessary runtime dependencies to `package.json`.
- **Zero visitor key persistence on server**: Visitor keys arrive only via `X-Provider-Key` HTTPS headers, live in memory only for the duration of the upstream request, and MUST NEVER be written to disk, response errors, or logs.
- **Strict SSRF domain whitelist**: `/api/chat` and `/api/quota` reject arbitrary URLs and resolve upstream URLs strictly via `PROVIDER_ENDPOINTS` in `server/providers.js`.
- **No paid quota probes**: `claude`, `openai`, `gemini`, `glm`, `qwen` refresh quota ONLY via free `GET /models` validation; rate-limit headers are captured passively from `/api/chat` responses.
- **Full 11-card coverage without dead forms**: Direct BYOK covers `openrouter`, `deepseek`, `kimi`, `stepfun`, `minimax`, `claude`, `openai`, `gemini`, `glm`, `qwen`; `grok-4` routes via OpenRouter (`authMode: 'openrouter'`); `doubao-seed` uses simulation & official link (`authMode: 'simulation_only'`).
- **Preserve existing aesthetic & existing tests/build**: Match the existing Kyoto Ink × Warm Limestone × Prussian Slate (`#1a4b5c`) × Cinnabar (`#b5452e`) editorial styling (`2px–3px` radii), bilingual `中 / EN`, and light/dark themes.

## Review Focus

- **SVG XSS in live chat preview**: Malicious or LLM-emitted `<svg>` containing `<script>` or `on*=` attributes must be stripped/neutralized by `sanitizeSvgMarkup()` before DOM insertion.
- **Unlisted provider / malformed JSON / oversized body on public proxy**: `/api/quota` and `/api/chat` must return clean `400` / `413` JSON errors and never forward requests outside the whitelist.
- **API Key leakage in upstream 401/500 errors**: Forwarded upstream failure messages must strip any accidental key echo and never dump request headers.
- **OpenRouter OAuth PKCE edge cases**: Missing `code_verifier` or tampered `?code=` query params must fail gracefully without wiping existing vault keys.
- **A/B or simulated stream cancellation**: Switching section, clearing chat, or aborting mid-stream must immediately cancel in-flight `AbortController` / timers so late chunks never append to the wrong thread.

---

### Task 1: Provider Catalog, Endpoint Whitelist, Normalized Quota & Protocol Adapters + Catalog Fix

**Files:**
- Create: `server/providers.js`
- Create: `tests/providers.test.mjs`
- Modify: `src/data/models.js`
- Modify: `src/data/tools.js:36-40`

**Interfaces:**
- Produces in `server/providers.js`:
  - `PROVIDER_ENDPOINTS`: exported registry mapping `providerId` (`openrouter`, `deepseek`, `kimi`, `stepfun`, `minimax`, `openai`, `claude`, `gemini`, `glm`, `qwen`) -> `{ protocol, regions: { cn?, intl?, default }, defaultRegion, keyUrl, defaultModels, ... }`
  - `resolveProviderConfig(providerId, region)`: returns `{ baseUrl, protocol, providerId, region }` or throws `ProviderValidationError`
  - `fetchProviderQuota({ providerId, region, apiKey, fetchImpl })`: returns normalized `{ ok, providerId, region, mode: 'balance'|'token_plan'|'meter', valid: boolean, balance?: number, currency?: string, remainingTokens?: number, resetAt?: string, note: string, checkedAt: number }`
  - `buildUpstreamChatRequest({ providerId, region, apiKey, model, messages, temperature, maxTokens })`: returns `{ url, headers, body, protocol }`
  - `extractRateLimitHeaders(protocol, headers)` and `parseUpstreamSseChunk(protocol, rawEventData)`: returns `{ deltas: string[], usage?: { promptTokens, completionTokens, totalTokens }, done?: boolean, error?: string }`
- Modifies `src/data/models.js`: adds `providerId`, `authMode` (`'apikey'|'oauth'|'openrouter'|'simulation_only'`), `quotaMode` (`'balance'|'token_plan'|'meter'|'none'`), `regions` (for dual-region vendors), `keyUrl`, and `apiModels` (`string[]`) to all 11 model families.
- Modifies `src/data/tools.js`: adds `{ name: 'Varun Mohan', handle: '_mohansolo' }` to `google-antigravity` `xPeople`.

- [ ] **Step 1: Write the failing unit tests in `tests/providers.test.mjs`**

Test cases covering:
1. `test_rejects_unknown_provider_and_region`: verifies `resolveProviderConfig('evil.com', 'cn')` and invalid regions throw validation errors (Review Focus: SSRF/input validation).
2. `test_dual_region_resolution`: verifies `kimi`, `minimax`, `glm`, `qwen` resolve distinct verified `cn` vs `intl` official URLs (`api.moonshot.cn` vs `api.moonshot.ai`, `api.minimaxi.com` vs `api.minimax.io`, etc.).
3. `test_quota_normalization_and_no_paid_probe`: using mock `fetchImpl`, verifies `deepseek` (`/user/balance`), `kimi` (`/users/me/balance`), `openrouter` (`/credits`), `stepfun` (`/accounts`), `minimax` (`/token_plan/remains`) normalize cleanly, while `claude` and `openai` ONLY call `GET .../models` (never `POST /messages` or `POST /chat/completions`).
4. `test_protocol_adapters_and_sse_parser`: verifies `buildUpstreamChatRequest` builds correct headers/payloads for `openai-compat`, `anthropic`, and `gemini`, and `parseUpstreamSseChunk` extracts text deltas + token usage for all 3 formats.

- [ ] **Step 2: Run `node --test tests/providers.test.mjs` to verify it fails**

Run: `node --test tests/providers.test.mjs`
Expected: FAIL (`Cannot find module '.../server/providers.js'`).

- [ ] **Step 3: Implement `server/providers.js`, update `src/data/models.js` & `src/data/tools.js`**

Write `server/providers.js` with strict official endpoints, dual-region mappings, quota normalizers (`GET /models` only for `claude`/`openai`/`gemini`/`glm`/`qwen`), rate-limit header parsers, and multi-protocol chat request/SSE chunk transformers. Update all 11 entries in `src/data/models.js` with accurate `providerId`, `authMode`, `quotaMode`, `keyUrl`, `regions`, `apiModels` (explicitly setting `grok-4` to `authMode: 'openrouter'` and `doubao-seed` to `authMode: 'simulation_only'`), and add `{ name: 'Varun Mohan', handle: '_mohansolo' }` to `google-antigravity` in `src/data/tools.js`.

- [ ] **Step 4: Run `node --test tests/providers.test.mjs` to verify all pass**

Run: `node --test tests/providers.test.mjs`
Expected: 100% PASS (0 failures).

- [ ] **Step 5: Commit Task 1**

```bash
git add server/providers.js tests/providers.test.mjs src/data/models.js src/data/tools.js
git commit -m "feat: add verified provider whitelist, quota/chat adapters, model metadata, and Antigravity lead"
```

---

### Task 2: Stateless Node Proxy Server, OAuth PKCE Exchange & Vite Dev Proxy

**Files:**
- Create: `server/index.js`
- Create: `vite.config.js`
- Create: `tests/server.test.mjs`
- Modify: `package.json`

**Interfaces:**
- Consumes from `server/providers.js`: `PROVIDER_ENDPOINTS`, `resolveProviderConfig`, `fetchProviderQuota`, `buildUpstreamChatRequest`, `extractRateLimitHeaders`, `parseUpstreamSseChunk`
- Produces in `server/index.js`:
  - `createAppServer({ distDir, fetchImpl, rateLimitMax, rateLimitWindowMs })`: returns configured `http.Server` (exportable for tests, auto-started when run directly as CLI entry)
  - Routes: `GET /api/health`, `POST /api/oauth/openrouter/exchange`, `POST /api/quota`, `POST /api/chat` (SSE), and safe static file serving from `dist/` with path-traversal protection + `index.html` fallback.
- Modifies `package.json`: adds `"start": "node server/index.js"`, `"test": "node --test tests/*.test.mjs"`.
- Creates `vite.config.js`: proxies `/api` -> `http://127.0.0.1:3001`.

- [ ] **Step 1: Write failing integration tests in `tests/server.test.mjs`**

Start an ephemeral mock upstream `http.Server` + `createAppServer({ port: 0, fetchImpl: routedMockFetch })`, asserting:
1. `GET /api/health` returns `{ ok: true, providers: [...] }`.
2. `POST /api/quota` rejects missing `X-Provider-Key` (`400`), rejects unknown provider (`400`), rejects >1MB body (`413`), and strips key strings if an upstream error text echoes the secret (Review Focus).
3. `POST /api/oauth/openrouter/exchange` validates `code` + `code_verifier` and returns OpenRouter API key cleanly without persisting anything.
4. `POST /api/chat` streams normalized SSE `event: delta`, `event: rateLimit`, `event: usage`, `event: done` frames and handles rate-limiting (`429`) cleanly.

- [ ] **Step 2: Run `node --test tests/server.test.mjs` to verify it fails**

Run: `node --test tests/server.test.mjs`
Expected: FAIL (`Cannot find module '.../server/index.js'`).

- [ ] **Step 3: Implement `server/index.js`, `vite.config.js`, and update `package.json`**

Write `server/index.js` with JSON body size cap (`1MB`), in-memory sliding-window per-IP rate limiter, `X-Provider-Key` scrubbing helper (`sanitizeErrorMessage`), SSE stream pipe with client disconnect `AbortController`, and static `dist/` handler. Add `vite.config.js` and `package.json` scripts.

- [ ] **Step 4: Run `node --test tests/server.test.mjs` to verify it passes**

Run: `node --test tests/server.test.mjs`
Expected: 100% PASS.

- [ ] **Step 5: Commit Task 2**

```bash
git add server/index.js vite.config.js package.json tests/server.test.mjs
git commit -m "feat: add stateless Node proxy server for quota, OpenRouter OAuth PKCE, and SSE chat"
```

---

### Task 3: Browser Credential Vault, OpenRouter PKCE Client & Usage Ledger

**Files:**
- Create: `src/vault.js`
- Create: `tests/vault.test.mjs`

**Interfaces:**
- Produces in `src/vault.js`:
  - `createVault({ storage, fetchImpl, windowObj })` (defaults to global `localStorage`, `fetch`, `window` for browser runtime; injectable in Node tests):
    - `getCredential(providerId)` -> `{ apiKey, region, customModel, budgetUsd?, quota, usageLedger: { promptTokens, completionTokens, requests, lastRateLimit } } | null`
    - `saveKey(providerId, { apiKey, region, customModel, budgetUsd })`
    - `removeKey(providerId)` / `clearAll()`
    - `refreshQuota(providerId)` / `refreshAllQuotas()` -> calls `POST /api/quota` and updates stored quota snapshot
    - `recordChatUsage(providerId, { promptTokens, completionTokens, rateLimit })` -> increments local ledger
    - `startOpenRouterOAuth()` / `consumeOpenRouterOAuthCallback()` -> generates PKCE verifier/challenge (`crypto.subtle`), redirects to `https://openrouter.ai/auth`, exchanges `?code=` via `/api/oauth/openrouter/exchange`, strips `?code=` cleanly via `history.replaceState`
    - `exportVaultJson()` / `importVaultJson(raw)`
    - `onChange(listener)` / `getSummary()`

- [ ] **Step 1: Write failing tests in `tests/vault.test.mjs`**

Test using a minimal in-memory `storage` mock and `fetchImpl` mock:
1. `saveKey`, `removeKey`, `clearAll` isolate credentials per provider and never corrupt other keys.
2. `recordChatUsage` accurately accumulates `promptTokens`, `completionTokens`, and `requests`, plus persists `lastRateLimit`.
3. `consumeOpenRouterOAuthCallback` gracefully fails (leaving existing keys intact) when `code_verifier` is missing in storage (Review Focus: stale/tampered `?code=`), and cleanly saves the returned key + fetches credits when valid.

- [ ] **Step 2: Run `node --test tests/vault.test.mjs` to verify it fails**

Run: `node --test tests/vault.test.mjs`
Expected: FAIL (`Cannot find module '.../src/vault.js'`).

- [ ] **Step 3: Implement `src/vault.js`**

Implement browser-local credential vault, PKCE SHA-256 challenge helper, OAuth callback processor, quota fetcher, JSON import/export, and reactive listener bus.

- [ ] **Step 4: Run `node --test tests/vault.test.mjs` to verify it passes**

Run: `node --test tests/vault.test.mjs`
Expected: 100% PASS.

- [ ] **Step 5: Commit Task 3**

```bash
git add src/vault.js tests/vault.test.mjs
git commit -m "feat: add browser-local credential vault, usage ledger, and OpenRouter PKCE handler"
```

---

### Task 4: Chat Runner (Live SSE + Offline Simulator), Safe SVG Preview & A/B Comparison Logic

**Files:**
- Create: `src/chat-engine.js`
- Create: `tests/chat-sim.test.mjs`

**Interfaces:**
- Consumes: `src/vault.js` (`getCredential`, `recordChatUsage`), `/api/chat` SSE endpoint
- Produces in `src/chat-engine.js`:
  - `sanitizeSvgMarkup(rawSvg)`: extracts `<svg>...</svg>` block if present, strips `<script>`, `<foreignObject>`, `javascript:` hrefs, and `on*=` attributes (Review Focus: XSS safety).
  - `parseSseEventStream(readableStream, onEvent)`: deterministic browser `TextDecoder` SSE frame parser yielding `{ event, data }`.
  - `runSimulatedStream({ modelLabel, familyId, prompt, onDelta, onDone, signal })`: produces realistic, watermarked (`[SIMULATED TEST · 非真实模型推理]`) streaming response + TTFT / tok/s / usage telemetry; respects `AbortSignal` immediately when aborted (Review Focus).
  - `runLiveChatStream({ providerId, region, apiKey, model, messages, temperature, maxTokens, fetchImpl, signal, onDelta, onUsage, onRateLimit, onDone, onError })`: streams via `/api/chat` and handles clean aborts.

- [ ] **Step 1: Write failing tests in `tests/chat-sim.test.mjs`**

Tests:
1. `sanitizeSvgMarkup` extracts clean `<svg>` shapes and strips `<script>alert(1)</script>` and `onload="evil()"` attributes (Review Focus).
2. `parseSseEventStream` parses multi-line `event: delta\ndata: {...}\n\n` frames split across arbitrary chunk boundaries.
3. `runSimulatedStream` emits watermarked simulation text + telemetry AND stops immediately with zero further `onDelta`/`onDone` callbacks when `AbortController.abort()` is called mid-stream (Review Focus).

- [ ] **Step 2: Run `node --test tests/chat-sim.test.mjs` to verify it fails**

Run: `node --test tests/chat-sim.test.mjs`
Expected: FAIL (`Cannot find module '.../src/chat-engine.js'`).

- [ ] **Step 3: Implement `src/chat-engine.js`**

Implement SSE parser, safe SVG extractor/sanitizer, offline realistic simulator (including a runnable SVG pelican animation snippet when prompted on simulation so users can test the preview pane directly!), and live `/api/chat` fetch streamer.

- [ ] **Step 4: Run `node --test tests/chat-sim.test.mjs` to verify it passes**

Run: `node --test tests/chat-sim.test.mjs`
Expected: 100% PASS.

- [ ] **Step 5: Commit Task 4**

```bash
git add src/chat-engine.js tests/chat-sim.test.mjs
git commit -m "feat: add SSE chat runner, offline model simulator, and XSS-safe SVG preview parser"
```

---

### Task 5: Wire Live Quota UI (`模型`), Key Connect Drawer (`直跳 Key 页`), and `对话` (`PLATE VIII`) Workbench

**Files:**
- Create: `src/chat.js` (DOM controller for `#chat-view` single chat / A-B dual comparison / simulation / benchmark prompt loader / SVG live toggle / abort & clear)
- Modify: `index.html` (add `对话` 8th nav item, vault bar in `#models-view`, new `#chat-view` section)
- Modify: `src/data/i18n.js` (add bilingual strings for vault bar, key modal, quota statuses, and `PLATE VIII` chat workbench)
- Modify: `src/atlas.js` (render `.model-vault-bar` summary/actions, inline live quota status badge on each model card, "Connect / Bind Key" drawer with direct **`直达官方获取 Key ↗`**, `国内站 / 国际站` region toggle, OpenRouter OAuth button, and "Open Chat Test →" deep-link callback)
- Modify: `src/main.js` (register `chat` view, initialize `vault` + consume OAuth callback on load, wire `onOpenChat` from `atlas.js` to open `对话` pre-selected with that model/family)
- Modify: `src/style.css` (style `.model-vault-bar`, `.model-quota-pill`, `.connect-drawer-*`, `#chat-view` 2-column workbench & A/B split panes, telemetry bar, SVG preview frame in Kyoto Ink × Warm Limestone aesthetic; adjust nav spacing so 8 items fit cleanly on desktop)
- Modify: `DESIGN.md` (document `PLATE VIII` and BYOK stateless proxy contract)

- [ ] **Step 1: Update `index.html` and `src/data/i18n.js`**

Add 8th top-bar button `对话` (`data-section="chat"`), `<div id="models-vault-bar"></div>` inside `#models-view`, and `<section id="chat-view" class="tools-view atlas-view" ... hidden></section>` matching the existing `tools-shell` pattern, plus all ZH/EN UI strings in `src/data/i18n.js`.

- [ ] **Step 2: Create `src/chat.js` and wire `src/vault.js` into `src/atlas.js` and `src/main.js`**

Implement `createChatWorkbench({ vault, onNavigateModels })` in `src/chat.js`:
- Sidebar: Mode switch (`单模型对话` / `A/B 双模型对照` / `离线仿真测试`), Model A & Model B selectors showing real-time connected vs simulation status + custom Model ID input, quick sample prompt loader (preloaded with `benchmarks.js` beginner prompts like animated SVG pelican), `System Prompt` + `Temperature` controls.
- Main stage: Clean editorial message stream (or 2-column side-by-side stream in A/B mode), stop generation button (`AbortController`), SVG render toggle (`预览 SVG 效果` using sanitized `sanitizeSvgMarkup`), and per-reply telemetry strip (`TTFT`, `tok/s`, `Tokens`, `Live / Simulated`).
- In `src/atlas.js`: render vault summary bar + per-card live quota badges (`¥48.20 余额` / `剩余 1.85M tok` / `已连通 · 本次 12.4k tok` / `未接入`) + connect drawer with direct `keyUrl` jump link + region selector (`国内站 / 国际站`) + OpenRouter PKCE OAuth button + `打开对话测试 →` button.

- [ ] **Step 3: Style everything cleanly in `src/style.css` and update `DESIGN.md`**

Ensure 8 nav tabs fit on one line across desktop viewports (`>= 961px`) and degrade gracefully on mobile, cards remain crisp `2px–3px` archival hairlines, and both Light & Dark themes have strong contrast across chat bubbles, code blocks, SVG preview box, and quota pills.

- [ ] **Step 4: Run `npm test` and `npm run build`**

Run: `npm test; npm run build`
Expected: All `node --test` tests pass and `vite build` succeeds with 0 errors.

- [ ] **Step 5: Commit Task 5**

```bash
git add index.html DESIGN.md src/
git commit -m "feat: integrate live quota vault in Models and PLATE VIII Chat & Simulation Workbench"
```

---

### Task 6: Live Full-Stack Self-Verification, Preview Server Refresh & Push to GitHub

**Files:**
- Modify: none (verification & deployment verification)

- [ ] **Step 1: Run complete unit/integration test suite + production build**

Run: `npm test; npm run build`
Expected: All `tests/*.test.mjs` pass and `dist/` builds cleanly.

- [ ] **Step 2: Start `node server/index.js` on a test port and run live HTTP/SSE end-to-end verification**

Verify via PowerShell `Invoke-WebRequest` / `curl.exe` against the running `node server/index.js`:
1. `GET /` serves built `dist/index.html` containing `对话` & `Varun Mohan`? Verify UI bundle & HTML served with `200 OK` and correct `Content-Type`.
2. `GET /api/health` returns `200 OK` JSON listing all supported providers.
3. `POST /api/quota` without key returns `400` JSON (no stack trace); with unknown provider returns `400` SSRF block error.
4. `POST /api/chat` with `doubao` or invalid provider returns clean `400` JSON.
Cleanly stop the temporary test server process afterward!

- [ ] **Step 3: Update local preview daemon & push to GitHub**

Restart or let `dist/` update for local inspection (start `node server/index.js` or update preview), verify `git status --short` is clean, push via `git -c http.version=HTTP/1.1 push origin main`, and verify remote SHA via `git ls-remote origin refs/heads/main`.
