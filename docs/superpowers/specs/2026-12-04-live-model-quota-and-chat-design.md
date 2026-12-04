# Harness-Jack · 实时模型额度账本与在线对话测试工作台设计方案

> **日期**：2026-12-04  
> **状态**：待审阅确认（方案 A：无状态 Node 代理 + 浏览器本地凭据保险箱 + 独立 `对话` 工作台）  
> **工作规模**：中大型全栈功能扩展（在现有纯前端 Vite + Three.js 基础上新增无状态后端服务、`模型` 实时接入与额度面板、`对话` A/B 测试与离线仿真工作台，并补充 Google Antigravity 负责人 `Varun Mohan (@_mohansolo)`）。

---

## 1. 意图与目标 (Intent & Goals)

将 **Harness-Jack** 从静态交互图册升级为**可公开访问、各访客自用自己账号与 Key 的在线 AI 模型额度监控与对话评测工作台**：
1. **多模型账号接入与实时额度可视**：访客在 `模型` 页即可一键连接 **OpenRouter（OAuth PKCE）** 或绑定 **DeepSeek / Kimi (Moonshot) / StepFun / MiniMax / Claude / OpenAI / Gemini / Z.ai (GLM) / Qwen (百炼)** 等厂商 API Key，实时查看每家可用状态、真实账户余额/套餐余量或实时会话消耗账本。
2. **真实流式对话 + 基础仿真模型测试平台**：顶栏新增 **`对话`（`PLATE VIII · DIALOGUE & BENCH`）** 工作台，既支持对任意已接入模型发起真实 SSE 流式对话与 **A/B 双模型同题并排对照**，也支持在无 Key 时运行**离线仿真测试模式（模拟首字延迟 TTFT、流式生成速度 tok/s、预估费用与工具调用 Trace）**，同时支持从 `模型` / `样例` 页面一键带入预设题目开跑。
3. **顺带信息勘误**：在 `src/data/tools.js` 中为 `Google Antigravity` 补充联合负责人 **`Varun Mohan (@_mohansolo)`**。

### 非目标与反目标 (Non-Goals & Anti-Goals)
- **非多租户 SaaS**：不建设用户注册/密码登录系统，不在服务器磁盘或数据库存储任何访客的 API Key。
- **不替访客垫付算力**：线上小服务器仅提供静态资源托管与无状态跨域转发；严禁在公开端点中使用站长个人硬编码 Key 为匿名访客兜底买单。
- **不做虚假“官方已认证”误导**：对于官方确实未开放余额直查 API 的厂商，必须明确区分“官方实时余额”与“本地会话估算消耗”，绝不伪造余额数字。

---

## 2. 关键约束与安全边界 (Constraints & Security)

1. **访客绝对隔离与零落盘**：
   - 所有 API Key、OpenRouter OAuth 返回的 Key 与对话历史仅保存在**访客自己浏览器的 `localStorage`**（支持一键导出 JSON 备份与一键全部清空 `Clear All Credentials`）。
   - 向后端 `/api/*` 发请求时，Key 通过 HTTPS 请求头（如 `Authorization` 或 `X-Provider-Key`）过路服务端内存，**转发完成后立即丢弃，严禁写入日志、错误堆栈或磁盘**。
2. **防 SSRF 与严格域名白名单（含双区官方域名）**：
   - 公开的 `/api/chat` 与 `/api/quota` 绝不接受任意前端传入的 URL；后端在 `server/providers.js` 维护强校验的 `PROVIDER_ENDPOINTS` 白名单映射，仅允许向以下 9 家核心可个人直连厂商（含双区官方域名）发起出站请求（`xAI` 走 OpenRouter 统一路由，`Doubao Seed` 暂不做直连代理）：
     - `openrouter`: `https://openrouter.ai/api/v1`
     - `deepseek`: `https://api.deepseek.com`
     - `kimi`: `cn` → `https://api.moonshot.cn/v1` ｜ `intl` → `https://api.moonshot.ai/v1`
     - `stepfun`: `https://api.stepfun.com/v1`
     - `minimax`: `cn` → `https://api.minimaxi.com/v1` ｜ `intl` → `https://api.minimax.io/v1`
     - `claude`: `https://api.anthropic.com/v1`
     - `openai`: `https://api.openai.com/v1`
     - `gemini`: `https://generativelanguage.googleapis.com/v1beta`
     - `glm`: `cn` → `https://open.bigmodel.cn/api/paas/v4` ｜ `intl` → `https://api.z.ai/api/paas/v4`
     - `qwen`: `cn` → `https://dashscope.aliyuncs.com/compatible-mode/v1` ｜ `intl` → `https://dashscope-intl.aliyuncs.com/compatible-mode/v1`
3. **轻量化可部署于线上小服务器**：
   - 运行时仅需单进程 **Node.js（`>= 18` 原生 `fetch` + `node:http`）**，生产环境由该进程同时托管 `dist/` 静态页面与 `/api/*` 接口，内存占用 `< 100MB`；并附上基础单 IP 频率限制（防恶意刷代理）及 `start` 启动脚本。
   - 本地开发时在 `vite.config.js` 配置 `/api` 代理至后端开发端口，保持 `npm run dev` 一致体验。

---

## 3. 总体架构方案（已选定：方案 A）

> **备选对比**：曾评估「方案 B：签名加密 Cookie + 右侧抽屉」，因 Cookie 有 `4KB` 容量上限难以容纳多家厂商凭证与对话记录、且半屏抽屉不适合双模型并排对比评测，故双方已选定 **方案 A**。

### 3.1 后端服务 (`server/index.js` + `server/providers.js`)

| 路由 | 方法 | 职责与协议 |
| :--- | :--- | :--- |
| `/api/health` | `GET` | 健康检查，返回支持厂商清单与在线状态 |
| `/api/oauth/openrouter/exchange` | `POST` | 接收前端 PKCE `code` + `code_verifier` + `code_challenge_method`，向 `https://openrouter.ai/api/v1/auth/keys` 换取访客专属 OpenRouter API Key（原样透传给前端保存，服务端不留存） |
| `/api/quota` | `POST` | 接收 `{ providerId, region? }` 与请求头 `X-Provider-Key`，调用各厂商真实余额接口或免费 `/models` 验活探针，统一返回归一化额度 JSON |
| `/api/chat` | `POST` | 接收 `{ providerId, region?, model, messages, temperature, maxTokens }` 与 `X-Provider-Key`，自动适配 OpenAI 兼容协议 / Anthropic Messages API / Google Gemini `streamGenerateContent`，以统一 **SSE 格式**向前端推送 `delta`、`usage`、`rateLimit`、`done`、`error` 事件 |
| `*` (Static Fallback) | `GET` | 生产模式下直接静态托管 `dist/` 目录文件并处理 SPA 回退 |

#### 3.2 各厂商接入入口（直跳个人 Key 页 / OAuth）、双区端点与额度适配表

第一版**聚焦个人账号接入（去掉企业 Admin Key，绝不向 Anthropic/OpenAI 发扣费探针）**。每个直连厂商弹窗均提供 **`直达官方获取 Key ↗`** 按钮；双区厂商额外提供 **`国内站 / 国际站`** 端点切换。

| 厂商 ID (`providerId`) | 连接方式与 Key 直达页 (`keyUrl`) | 真实余额 / 免费验活接口 | 降级与会话账本规则 | 默认实测模型 ID 举例 |
| :--- | :--- | :--- | :--- | :--- |
| `openrouter` | **一键 OAuth PKCE** 或直跳 `openrouter.ai/settings/keys` | `GET /api/v1/credits` + `/api/v1/auth/key` | 精确返回美元总额度与已用额度 | `anthropic/claude-sonnet-4`, `deepseek/deepseek-r1:free`, `x-ai/grok-4` |
| `deepseek` | 粘贴个人 Key · 直跳 `platform.deepseek.com/api_keys` | `GET /user/balance` | 直接返回账户可用余额（CNY/USD） | `deepseek-chat`, `deepseek-reasoner` |
| `kimi` | 个人 Key + `国内/国际` · 直跳 `platform.moonshot.cn/console/api-keys` | `GET /users/me/balance` | 直接返回可用余额与代金券余额 | `kimi-k2-0905-preview`, `moonshot-v1-auto` |
| `stepfun` | 粘贴个人 Key · 直跳 `platform.stepfun.com/interface-key` | `GET /accounts` | 返回账户余额及套餐状态 | `step-2-16k`, `step-1o-turbo-vision`（可手填新 ID） |
| `minimax` | 个人 Key + `国内/国际` · 直跳 `platform.minimaxi.com/user-center/basic-information/interface-key` | `GET /token_plan/remains` | 返回 Token 套餐余量；失败时回退免费验活 | `MiniMax-Text-01`（支持手填自定义 Model ID） |
| `openai` | 粘贴个人 Key · 直跳 `platform.openai.com/api-keys` | **免费 `GET /models` 验活**（绝不发扣费试探请求） | 聊天响应时顺带读取 `x-ratelimit-*` 并累计本地 Token 账本 | `gpt-4.1`, `o4-mini`（可手填最新模型 ID） |
| `claude` | 粘贴个人 Key · 直跳 `console.anthropic.com/settings/keys` | **免费 `GET /v1/models` 验活**（仅耗 0 Token） | 聊天响应时顺带读取 `anthropic-ratelimit-*` 并累计本地 Token 账本 | `claude-sonnet-4-20250514`（可手填最新模型 ID） |
| `gemini` | 粘贴个人 Key · 直跳 `aistudio.google.com/apikey` | 免费 `GET /v1beta/models` 验活 | 显示每日免费配额参考与本地已用 Token 计数 | `gemini-2.5-flash`, `gemini-2.5-pro` |
| `glm` | 个人 Key + `国内/国际` · 直跳 `open.bigmodel.cn/usercenter/apikeys` | 免费 `GET /models` 验活 | 记录本地会话 Token 消耗与状态 | `glm-4-plus`（支持手填自定义 ID） |
| `qwen` | 个人 Key + `国内/国际` · 直跳 `bailian.console.aliyun.com/?apiKey=1#/api-key` | 免费 `GET /models` 验活 | 记录本地会话 Token 消耗与状态 | `qwen-plus`（支持手填自定义 ID） |

**`模型` 页其余 2 张卡片处理规则（全量 11 张卡零悬空）**：
- **`grok-4` (xAI)**：`authMode: 'openrouter'` — 若访客已通过 OpenRouter OAuth/Key 连接，可直接在对话台以 `x-ai/...` 模型实时对话；否则支持离线仿真模式与跳转 `grok.com`。
- **`doubao-seed` (ByteDance Seed)**：`authMode: 'simulation_only'` — 第一版暂不接入火山方舟直连 Key，卡片清晰标注「支持离线仿真对比 / 官方平台体验」，避免无用表单。

> 注：由于前沿模型 API ID 迭代快，每个厂商除预置可选下拉列表外，**均支持直接输入任意自定义 Model ID**，确保与你手头新出的模型（如 Claude Fable / Step 5 / MiniMax M4）第一时间无缝对接。

---

## 4. 前端体验与界面设计 (`模型` 额度面板 + `对话` 平台)

遵循现有的 **「京都墨色 × 暖石灰棉纸 × 普鲁士松青 × 朱砂印泥」** 艺术画册级视觉规范（`2px–3px` 建筑细线，零塑料感气泡），做两处无缝集成：

### 4.1 `模型` 页（`PLATE III`）升级：实时接入与额度总览
1. **顶部紧凑条「连接账户与实时额度总览」（`.model-vault-bar`）**：
   - 左侧展示汇总状态：`已连通 X 家 · OpenRouter $xx.xx · DeepSeek ¥xx.xx · 本会话累计 xx tok`。
   - 右侧提供三个极简动作：`一键连 OpenRouter (OAuth)`、`管理 Key 保险箱`、`刷新全部额度`、`一键清空本地凭据`。
2. **每张模型家族卡片内嵌实时额度徽标**：
   - 未连接：显示淡雅标签 `未接入 · 点此绑定或 OAuth`，点击「连接」即弹出紧凑授权抽屉（支持粘贴 Key 并立即通过 `/api/quota` 验活拉余额，或启动 OpenRouter PKCE 跳转）。
   - 已连接（有官方余额 API）：直接显示实测数字（如 **`¥48.20 余额`** 或 **`剩余 1,850,000 tok`**）+ 绿色在线圆点 + 刷新的小箭头。
   - 已连接（无官方余额 API）：显示 **`已连通 · 本次已用 12.4k tok`**，点击进抽屉可查看速率限制头或设置自定义预算上限进度条。
   - 卡片底部新增快捷按钮 **`打开对话测试 →`**，直接带上该厂商/模型跳入 `对话` 工作台。

### 4.2 新增 `对话` 页（`PLATE VIII · DIALOGUE & SIMULATOR`）
顶栏导航扩展为 8 项：`范式 · 工具 · 模型 · 样例 · 生态 · 论文 · 福利 · 对话`（若宽度偏紧则在中等屏幕收紧水平间距保证单行不换行）。
1. **工作区布局（两栏精密工作台）**：
   - **左侧参数边栏（`280px`）**：
     - 模式切换：**`单模型对话`** | **`A/B 双模型对照`** | **`离线仿真模式 (无需 Key)`**；
     - 模型 A（及对比时的模型 B）选择器（按接入状态排序，高亮已绑 Key 模型，并允许手动覆盖 Model ID）；
     - 快捷投喂抽屉：一键载入 `样例` 页的小白测试/专业实测题（如「画一个鹈鹕骑自行车的动态图（SVG 动画）」）；
     - 基础调节参数：`System Prompt`、`Temperature`、`Max Tokens` 与「清空对话」。
   - **右侧主对话舞台**：
     - 统一渲染流式 Markdown / 代码块 / **实时 SVG 预览切换**（如果回复包含 `<svg>...</svg>` 代码，提供一键「预览渲染效果」切换框，直接验证类似“鹈鹕骑自行车 SVG 动图”的输出！）；
     - 每条回复底部标注精密 Telemetry：`TTFT (首字延迟 ms)` · `总耗时` · `吞吐速度 (tok/s)` · `Prompt / Completion Tokens`；并实时累加回写到前端额度账本。
2. **基础仿真模型测试模式 (Simulation Mode)**：
   - 当选中模型未填 API Key 或用户主动切到「仿真测试」时，本地确定性/概率仿真引擎根据该模型家族公开的典型推理风格与吞吐参数（如推理型长链 vs 极速 Flash 型），以真实流式节拍逐字吐出响应文本与 Telemetry（明确加注 **`[SIMULATED TEST · 非真实模型推理]`** 水印，绝不冒充真实输出），方便无 Key 状态下体验对比平台流程、验证 UI 渲染与测算不同思考深度下的 Token 开销规律。

---

## 5. 目录与文件改动规划

- **新增后端目录 `server/`**：
  - `server/index.js`：原生 Node HTTP 服务（托管 `dist/`、实现 `/api/health`、`/api/oauth/openrouter/exchange`、`/api/quota`、`/api/chat` 与轻量内存限流）。
  - `server/providers.js`：各厂商官方端点白名单、请求体/响应头转换器（OpenAI / Anthropic / Gemini / 国产平台）、余额接口适配器。
- **工程配置调整**：
  - `package.json`：新增 `"start": "node server/index.js"` 与 `"dev:full"` 脚本（不破坏现有 `npm run build`）。
  - `vite.config.js`：新增开发期 `/api` 代理配置指向 `http://localhost:3001`。
- **前端新增模块**：
  - `src/vault.js`：访客浏览器本地凭据管理（`localStorage` 读写、OpenRouter PKCE URL 生成与回调捕获、会话消耗账本、`quota` 拉取与缓存）。
  - `src/chat.js`：`对话` 工作台 UI、SSE 流式消费、A/B 双栏并排评测、SVG 回复安全预览及离线仿真引擎。
- **现有前端文件接入**：
  - `src/data/tools.js`：为 `google-antigravity` 增补 `Varun Mohan (@_mohansolo)`。
  - `src/data/models.js`：补充每家模型对应的 `providerId`、`authMode`（`oauth | apikey`）、`quotaMode`（`balance | token_plan | meter`）及实测常用 API model IDs。
  - `index.html`、`src/data/i18n.js`、`src/atlas.js`、`src/main.js`、`src/style.css`、`DESIGN.md`：接入 `模型` 实时额度 UI、`对话` 整页工作台与双语标签。

---

## 6. 已作出的工程补充决定与留待实施的细节
- **审阅期间同步做好的架构拍板（已写入规范，供核对）**：
  1. **零扣费验活原则**：`claude` 与 `openai` 刷新额度时严格仅请求免费 `/models` 接口，绝不发送会消耗余额的试探消息；`RPM/TPM` 限流响应头仅在真实 `/api/chat` 对话返回时顺带捕获更新。
  2. **双区官方端点兼容**：为 `kimi`、`minimax`、`qwen`、`glm` 默认支持在 Key 面板切换 `国内站 / 国际站` 官方域名，避免海外版 Key 鉴权失败。
  3. **默认构建由实施者决定的工程细节**：服务端与 Vite 代理默认端口（`PORT=3001` 或环境变量注入）、SSE 心跳防断流与单 IP 限流阈值、浏览器端凭据导出加密格式。

---

## 7. 构建后自测验收基准 (Verification Plan)
1. **构建校验**：`npm run build` 0 错误输出 `dist/`，且保留原有 3D 与七大图版功能完整无回退。
2. **后端路由与安全自动化测试**（Node `node --test`）：
   - SSRF 白名单拦截、缺失 Key 报错（不泄漏内部堆栈或 Key）；
   - OpenRouter OAuth 交换 / 各厂商额度适配器（Mock 上游 HTTP 响应校验归一化格式）；
   - Chat SSE 代理在 OpenAI / Anthropic / Gemini 三种协议间的流式转换、错误透传及离线仿真引擎断言。
3. **联调冒烟测试**：启动 `node server/index.js` 本地实例，实测 `/api/health`、`dist/` 静态托管、浏览器端页面交互与模拟对话/额度刷新无控制台报错。
