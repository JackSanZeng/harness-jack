# Harness-Jack · Runtime Calibration Bench

> **Design north star:** a precise, quiet instrument panel around one live 3D machine.  
> **Audience:** developers and evaluators comparing Agent runtimes, tools, and models.  
> **Primary job:** explore architectures, inspect real capabilities, and run model tests without decorative friction.

## 1. Visual Direction

The interface is a **runtime calibration bench**, not an editorial magazine or a generic SaaS dashboard.

- The 3D runtime apparatus is the single memorable element.
- Surrounding UI stays cool, compact, and instrumental.
- Structure communicates state: active route, live quota, test scope, and trace state.
- Decoration that does not explain the system is removed.

Explicitly avoided:

- warm cream paper + high-contrast serif + terracotta accent
- tracked all-caps eyebrows above every section
- `PLATE I–VIII` numbering as decoration
- broadsheet hairline grids and newspaper-like columns
- identical rounded cards with hover lift and soft shadows
- monospace labels for non-code metadata
- arrows appended to every button or link

## 2. Color Tokens

| Role | Light | Dark | Hex family |
| --- | --- | --- | --- |
| Canvas | Mineral Mist | Deep Slate | `#E7EDF0` / `#141B22` |
| Surface | Porcelain | Instrument Panel | `#F7F9FA` / `#1D2730` |
| Ink | Graphite | Ice White | `#17242B` / `#E8F0F4` |
| Secondary | Slate | Blue Grey | `#64747E` / `#94A6B2` |
| Brand / primary action | Brand Gold | Signal Gold | `#C98512` / `#F2C14E` |
| Technical accent | Blueprint | Periwinkle | `#2D5BFF` / `#7FA3FF` |
| Live / attention | Signal Amber | Signal Amber | `#F2B544` / `#F2C14E` |
| Success | Jade | Mint | `#2E8B72` / `#6BD0B0` |
| Danger | Red | Coral | `#D64545` / `#FF7B72` |

Rules:

- Dark mode is charcoal blue, never pure black.
- **Brand gold (`--brand`) is the single accent for identity and primary actions**: the `JACK` wordmark, the primary CTA button, and the hero eyebrow marker. A blue brand mark is never shipped.
- Blueprint/periwinkle is a technical accent only — trace data, telemetry, model links. It never carries the brand.
- Live/attention states use the seal tone (`--seal`), so brand gold stays unambiguous.
- Borders separate functional regions; shadows are only for floating panels.

## 3. Typography

- **Display / UI:** Space Grotesk + Noto Sans SC
- **Body:** Source Sans 3 + Noto Sans SC
- **Code / Trace only:** IBM Plex Mono

Type rules:

- Sentence case for navigation, labels, and actions.
- No all-caps metadata labels.
- Headlines use one weight and color; no single-word italic accent.
- Body line length stays below ~80 characters.
- Mono is reserved for commands, model IDs, tokens, and trace payloads.

## 4. Layout System

### Home

- Full-viewport 3D apparatus remains the hero.
- Left-aligned headline and one short explanatory sentence.
- One primary action: enter the runtime.
- Bottom HUD is a compact paradigm switcher, not a numbered timeline.

### Paradigm detail

- Floating 440px instrument panel with 16px radius.
- Title, concise summary, segmented view switch, meters, and supported platforms.
- No top accent bar, all-caps code line, or decorative numbering.

### Atlas pages

- Maximum content width: 1280px.
- Tools and models use two-column roster rows rather than identical marketing cards.
- Benchmarks, perks, ecosystem, and papers use quieter modular panels.
- Filters are pill controls; counts use plain sentence case.

### Chat

- Two-column workbench: parameters on the left, live output on the right.
- Model-only and Harness + model samples are visibly separated.
- HTML/SVG preview stays inside an empty-sandbox iframe with a restrictive CSP.

## 5. Motion

- Ambient motion is limited to the 3D machine.
- UI motion only follows user actions: opening, switching, expanding, confirming.
- No card hover lift, top-edge sweep, or section-by-section fade-in.
- `prefers-reduced-motion` disables non-essential animation.

## 6. Component Rules

- Panels: 16px radius.
- Cards and roster rows: 12px radius.
- Buttons and inputs: 8px radius.
- Filters and status chips: pill shape.
- Progress bars: 6px height with rounded ends.
- Focus: visible 1.5px blueprint outline with offset.
- Errors: concise cause + next action, never raw upstream URLs.

## 7. Information Architecture

| Section | Purpose |
| --- | --- |
| 范式 | Interactive 3D runtime architectures and live traces |
| 工具 | CLI, desktop tools, platforms, and frameworks |
| 模型 | Direct vendors, model proxies, quota, and key access |
| 样例 | Model-only tests and Harness + model tests |
| 生态 | Installable skills with before/after evidence |
| 论文 | In-app paper reader and structured digests |
| 福利 | Source-verified offers with validity windows |
| 对话 | Single-model, A/B, simulation, and HTML/SVG preview |

## 8. Quality Checklist

1. **Product identity:** use the actual product logo from the local client, official repository, or official site. Never substitute a parent-company mark.
2. **Model freshness:** verify model IDs and families against official sources.
3. **Concept boundaries:** models are inference engines; Harness paradigms and tools are separate layers.
4. **Language:** Chinese UI uses natural Chinese labels; product names stay intact.
5. **Perks:** every offer has a source, platform, validity window, and automatic expiry state.
6. **Tests:** distinguish model-only output quality from Harness execution ability.
7. **Security:** visitor keys remain browser-local; previews remain sandboxed; upstream errors are scrubbed.
8. **Responsive:** verify desktop, tablet, and mobile; keep keyboard focus visible.
9. **Build:** run the full test suite and production build before release.
