# Harness-Jack

[中文](README.md) | English

**Jack's Harness Toolbox** — A curated repository for documenting, organizing, and distilling **Harness** architectures, core components, and engineering practices encountered and applied in real-world workflows.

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
