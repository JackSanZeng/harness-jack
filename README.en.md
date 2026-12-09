# Harness-Jack

[中文](README.md) | English

![Harness-Jack agent architecture & model workbench: the shared runtime core ringed by seven Harness paradigms on a 3D stage](docs/images/00-hero.gif)

## Project Introduction

**Harness-Jack** is Jack's **Harness toolbox** — and a runnable *agent architecture & model workbench*. A Three.js stage turns the **Harness** architectures, core components, engineering practices, and reference implementations encountered in daily work into content you can explore, trace, and verify.

- **3D stage**: seven Agent Harness paradigms orbit a shared runtime core; click any installation for its architecture, supported platforms, and a live Trace sandbox.
- **Tools & ecosystem atlas**: official vector brand icons for 16 agents, hands-on GitHub skill previews, and a scheduled scan of official perks.
- **Models playground**: model proxies and direct vendors kept apart, with BYOK live balance and 5h / weekly / monthly window quotas plus a local token ledger.
- **Benchmarks & papers**: reproducible evaluation samples, direct paper reading, and a bilingual terminology dictionary.
- **Dual-theme workbench**: an independent dark cockpit skin and light studio skin, with instant Chinese/English switching for copy and terminology.

On the tech side the front end is Vite + Three.js (dual-theme PBR materials, a post-processing pipeline, and adaptive quality tiers) and the back end is a zero-dependency stateless Node proxy. API keys live only in the visitor's browser; the server never persists or logs them.

## Repository Overview

- **Architecture Notes**: Documenting Harness architectural patterns, design philosophies, and evolution across different scenarios.
- **Practical Tooling**: Archiving battle-tested scripts, configuration templates, and reusable Harness modules.
- **Engineering Insights**: Capturing lessons learned, performance tuning notes, and best practices from hands-on usage.

## Interface Preview

### 3D Runtime Overview (Seven Paradigms)

![3D Runtime Overview (Seven Paradigms)](docs/images/01-paradigms-3d.png)

### Paradigm Detail & Live Trace

![Paradigm Detail & Live Trace](docs/images/02-paradigm-detail.png)

### Tools Atlas

![Tools Atlas](docs/images/03-tools-atlas.png)

### Models Playground

![Models Playground](docs/images/04-models-playground.png)

## Structure

```text
harness-jack/
├── DESIGN.md        # Visual & Interaction Design Specification
├── index.html       # Harness-Jack Architecture & Ecosystem Workbench entry
├── public/
│   ├── logos/       # Official vector brand icons for all 16 tools
│   └── previews/    # Drop-in 16:10 output preview slots for GitHub skills
├── src/
│   ├── data/        # Paradigms, benchmarks, models, perks, skills, papers & i18n
│   ├── scene/       # Three.js 3D mechanical models & Dark/Studio-Light PBR themes
│   ├── main.js      # App state, section router, language & theme controller
│   ├── atlas.js     # Model quota, perks, benchmarks, ecosystem & papers modules
│   ├── vault.js     # Browser-local credential vault and usage ledger
│   ├── chat.js      # Single-model / A-B / offline-simulated chat workbench
│   └── style.css    # Dual independent Cockpit-Dark & Studio-Light styles
├── server/          # Stateless Node proxy, quota adapters and perks scheduler
├── tests/           # Node unit tests and HTTP/SSE integration tests
├── README.md        # Project overview & index (Chinese)
└── README.en.md     # Project overview & index (English)
```

## Local Run

```bash
npm install
npm run build
npm start
```

The default address is `http://localhost:3001`; override it with `PORT` / `HOST`. For development, run two terminals:

```bash
npm start
npm run dev
```

## Startup Quality & Performance

The landing view is a live 3D scene, so the quality tier is picked from your GPU on startup: higher tiers look finer and cost more to render.

| Tier | Internal render scale | Post-processing | Typical machine |
| --- | --- | --- | --- |
| `high` | capped by a pixel budget (up to ~1.75×) | 4× MSAA + GTAO + Bloom | Discrete GPU |
| `medium` | ~1.25× | FXAA + Bloom | Discrete GPU, hi-DPI screens |
| `low` | 1× | FXAA only | Integrated graphics |
| `minimal` | 0.75× | FXAA only | Integrated / software rendering / low-end machines |

- **Integrated GPUs step down automatically**: on Intel integrated graphics or software rendering the scene starts at `low`; if the average frame time stays over budget it drops to `minimal`, trading sharpness for smoothness.
- **The tier is decided about 1–2 seconds after startup**; the first shader compiles do not count against it.
- **Pin a tier manually**: append `?quality=high` / `medium` / `low` / `minimal` to the URL.
- **Hi-DPI and 4K screens** are better served by `?quality=medium`: at `high` the scene renders roughly 3.6 million pixels.
- The three `THREE.WebGLProgram ... warning` lines in the console come from the bundled FXAA shader under D3D. They are compiler warnings, not errors, and do not affect rendering.

## Model Quota and Chat

- API keys stay in the visitor's browser `localStorage`; the server never persists or logs them.
- The model playground separates **model proxies** from **direct vendors**, with OpenRouter, OpenCode, and 10 direct providers.
- Quota cards show official balance, 5h / weekly / monthly windows, key limits, daily/weekly/monthly spend, and the local token ledger.
- MiniMax, GLM, and OpenCode Go windows use official or official-client-equivalent endpoints. Qwen tries an undocumented account-quota endpoint and falls back to `/models` validation.
- DeepSeek / Kimi / StepFun currently expose balance only through their Key APIs; the UI does not invent weekly or monthly windows.
- Video-generation quota has no general official Key API, so the UI explicitly marks it as console-only and links to the provider console.
- `/api/chat` streams OpenAI-compatible, Anthropic, Gemini, and OpenCode responses; offline simulation works without a key.

## Main API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check and provider list |
| POST | `/api/quota` | BYOK live quota lookup |
| POST | `/api/chat` | SSE streaming chat proxy |
| POST | `/api/oauth/openrouter/exchange` | OpenRouter PKCE key exchange |
| GET | `/api/perks` | Perks catalog and 3-hour scheduler snapshot |
