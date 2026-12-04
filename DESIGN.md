# Harness-Jack · 艺术版架构设计规范与交付检查清单 (Design & Quality Spec)

> **设计北极星：去塑料感 · 美术馆策展级质感 · 实用可推演 (Archival Monograph · Editorial Craft · Live Utility)**  
> 拒绝千篇一律的“冷青白 + 大圆角 + 玻璃气泡”SaaS 模板感，将 **Harness-Jack** 塑造为一座兼具 **美术馆精装建筑图录（Monograph）** 与 **精密仪器交互沙箱** 的长效工作台。

---

## 1. 视觉美学重构（消除“塑料感”的五大支点）

1. **品牌徽标：带显式 `HJ` 建筑字母的精密星盘印章 (`Harness·Jack Seal`)**
   - 摒弃厚重圆角 App 图标块；采用无底框开放式几何星盘印章（`public/brand/harness-jack-logo.svg`）：由古铜象限弧、四向微刻度线、显式 `H` 支柱 + 带底勾的建筑 `J` 字形与朱砂红点睛印泥（`#b5452e`）构成，随明暗主题自动适配。
2. **纸感与材质温度（京都墨色 × 暖石灰纸 × 普鲁士青 × 朱砂印泥）**
   - **默认浅色（Archival Limestone）**：采用棉浆宣纸暖白基底（`#f6f3ec → #e6dfd2`），叠加 `3.2%` 柔和纸纤维微噪点纹理（`.paper-grain`），配合深墨字色（`#161513`）、普鲁士松青（`#1a4b5c`）、工坊朱砂印泥（`--seal: #b5452e`）与哑光古铜（`#966f3a`）。
   - **3D 材质同步策展化**：浅色 3D 装置采用暖石膏陶瓷底座、哑光拉丝黄铜饰圈、外环四向罗盘刻度与柔和暖色环境阴影（`#2b241c`），彻底摆脱高亮塑料球质感。
   - **暗色模式（Obsidian Gallery）**：深黑曜石底（`#0c0d0f`）+ 象牙白墨色（`#eee9e0`）+ 香槟铜与朱砂信号点缀，由顶栏单个日/月图标切换。
3. **画廊级字体排印体系 (Editorial Typography)**
   - **展示大标题**：`Cormorant Garamond` + `Newsreader` + `Noto Serif SC`（高对比衬线体，配合斜体强调词与 `-0.02em` 紧凑字距，营造艺术画册般的呼吸感）。
   - **正文与控件**：`Plus Jakarta Sans` + `Noto Sans SC`（字重克制，行高 `1.75–1.9`）。
   - **图版编号、命令与 Trace**：`JetBrains Mono`（`PLATE I–VII`、latency/tokens、`<kbd>` 键帽）。
4. **锐利建筑细线与克制圆角 (Architectural Geometry)**
   - 全局卡片、抽屉、按钮统一收束至 `2px–3px` 锐利建筑倒角，以 `1px` 细结构线（`--line`）与顶部微动色条表达交互状态，杜绝廉价大圆角气泡与重阴影。
5. **无界 3D 构图与真中心旋转轴**
   - 3D 画布始终保持 100% 全视口无拼缝；通过 `camera.setViewOffset(...)` 实现桌面端“左文右图”视觉构图，同时把 `OrbitControls.target` 严格锁定在中央共享运行时原点 `(0, 0.1, 0)`，确保左键拖动永远绕正中心如精密转盘般平稳旋转，并支持右键自由平移舞台。

---

## 2. 色彩与材质令牌 (Design Tokens)

| 语义角色 | CSS 令牌 | 美术馆暖纸 (Light · 默认) | 暗室画廊 (Dark) | 用途说明 |
| :--- | :--- | :--- | :--- | :--- |
| 画布基底 | `--abyss` / `--app-bg` | 暖棉纸渐变 `#f6f3ec → #e6dfd2` | `#0c0d0f` | 全局背景与 3D 透明承托层 |
| 主墨色 | `--bone` | `#161513` | `#eee9e0` | 大标题、主按钮实底、强焦点 |
| 正文与次级 | `--text-soft` / `--muted` | `#59544c` / `#6c665c` | `#a59f95` / `#8a857c` | 正文叙述、图版说明与编号 |
| 主建筑色 | `--cyan` | `#1a4b5c`（普鲁士松青） | `#6ab4c4` | 关键链接、Trace 阶段、场景筛选 |
| 朱砂点睛 | `--seal` | `#b5452e`（工坊朱砂印泥） | `#df7259` | `HJ` 印章 focal dot、导航激活线、紧急标识 |
| 古铜金属 | `--amber` | `#966f3a`（哑光拉丝黄铜） | `#c9a66b` | `PLATE` 眉标、有效期、3D 金属饰圈 |
| 结构细线 | `--line` / `--line-strong` | `rgba(24,23,21,0.11 / 0.22)` | `rgba(236,231,222,0.12 / 0.26)` | 顶栏、图版网格、表格与卡片边框 |

---

## 3. 信息架构与后续扩展契约 (Extensibility Architecture)

系统按 **八大图版（Plates I–VIII）** 与独立模块解耦，后续新增内容只需按数据契约追加记录，无需改动布局骨架：

| 图版 | 数据文件 | 核心渲染模块 | 扩展方式 |
| :--- | :--- | :--- | :--- |
| `PLATE I` 范式 & 3D 沙箱 | `src/data/paradigms.js` | `src/scene/universe.js` + `src/simulator.js` | 为范式追加 `platforms`（严格核对后挂接 `tool.id`）或扩展 `buildTracePlan()` 推演器 |
| `PLATE II` 工具图谱 & 手册 | `src/data/tools.js` + `src/data/cheatsheets.js` | `src/tools.js` + `src/manual.js` | 新增工具时同步补全 `logos.js` 产品原标、`cheatsheets.js` 命令与跨平台快捷键 |
| `PLATE III` 模型乐园 & Vault | `src/data/models.js` + `src/vault.js` | `src/atlas.js` | 追加模型家族（**严禁**强行绑定单一 3D 范式；支持个人 BYOK / OpenRouter OAuth & 零消耗额度校验） |
| `PLATE IV` 测试样例 | `src/data/benchmarks.js` | `src/atlas.js` | 区分 `casual`（小白测试）与 `official`（专业实测）及 `scenario`（四大应用场景） |
| `PLATE V` 技能生态 | `src/data/ecosystem.js` | `src/atlas.js` | 每条 Skill 必填 `before` / `after` 效果对比与 `samplePrompt` |
| `PLATE VI` 学术论文 | `src/data/ecosystem.js` | `src/atlas.js` + `src/reader.js` | arXiv 论文附 `arxivId` 直接内置 PDF/HTML 原文直读；长篇工程文附 `fullDigest` 结构化精读 |
| `PLATE VII` 福利活动 | `src/data/perks.js` + `server/perks-sync.js` | `src/atlas.js` | 每条活动**必填** `validFrom`、`validUntil`、`evidence` 及一手 `sourceUrl` / 实拍图，支持服务端 3 小时定时同步 `:free` 名单 |
| `PLATE VIII` 真机对话台 | `src/chat.js` + `src/chat-engine.js` | `server/index.js` (`/api/chat`) | 无状态 SSE 代理支持单模型对话、双模型 A/B 横评、SVG 安全预览与带水印离线仿真 |

---

## 4. 交付前资产与质量检查清单 (Pre-Release Verification Checklist)

> **铁律**：任何涉及图标、模型阵容、福利活动、概念关系或界面改动的提交，发布前必须逐条核验以下 7 项：

1. **产品 Logo 归属铁律（严禁母公司替身）**：
   - **绝对禁止**用母公司或集团商标替代具体子产品 Logo（例如：禁止用字节跳动代替 Coze、禁止用火山引擎通用标代替 HiAgent、禁止用阿里巴巴代替 AgentScope、禁止用 Meta 无限环代替 Muse）。
   - 必须从本地客户端安装目录、产品官方 GitHub 仓库、官方 App Store 或产品官网获取一手产品标识，并**人工目视核验（`read_file` 预览图片）**无误、在浅色与深色模式下均清晰可辨后方可入库。
   - 若某产品官网头像发生品牌换新（如豆包工作更新为「豆姐」头像、Muse 卡通形象 Jolly），须以最新官方页面/客户端实拍为准及时同步。
2. **模型家族时效性核验**：
   - 严禁依赖过时记忆编写模型型号，必须检索一手官方发布核对最新系列（如 Anthropic `Claude Fable 5.2 / Mythos 5.2 / 5.5`、MiniMax `M4 / M3.1 Flash / M2.7`、StepFun `Step 5` 等），未公开版本号明确标注「未公开」。
3. **概念依赖方向校验（模型 vs 范式 vs 平台）**：
   - 底层模型与 Harness 范式解耦：**模型页不绑定单一 3D 范式**；而在 **3D 范式详情中列出经逐一核对支持该范式的代表平台与工具**。
4. **中文术语纯度检查**：
   - 中文模式下分类与表单统一使用地道中文：**编码**（非 Coding）、**办公**、**个人助手**（非 Personal Agent）、**智能体平台**（非 Agent 平台）、**开发框架**；产品名不擅自添加多余母公司前缀（如直接使用 `Muse` 而非 `Meta Muse`）。
5. **福利活动可溯源性检查**：
   - 每条福利必须明确标注 **依据来源（官方链接或客户端实拍凭证）**、**适用平台** 与 **明确起止有效期**，状态徽章依据时间自动判断（进行中 / 即将截止 / 已截止 / 官方长期有效）。
6. **测试样例与技能对比实用性检查**：
   - 测试样例需明确区分 **官方权威评测（附评分指标、评价机制与官方榜单链接）** 与 **大白话实测（小白口吻短句，支持直接投喂 3D 范式沙箱模拟 Trace）**；技能生态须清晰呈现 **挂载前 vs 挂载后（Before / After）** 效果对比。
7. **3D 交互与构建零报错验证**：
   - 确认 3D 全景左键围绕正中心 `(0, 0.1, 0)` 平稳旋转、右键可平移、全视口无垂直拼缝；执行 `npm run build` 确认 0 警告/0 错误后再提交推送。
