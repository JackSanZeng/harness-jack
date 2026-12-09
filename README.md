# Harness-Jack

中文 | [English](README.en.md)

![Harness-Jack 智能体架构与模型工作台：3D 装置展台上的共享运行时核心与七种 Harness 范式](docs/images/00-hero.gif)

## 项目介绍

**Harness-Jack** 是 Jack 的 **Harness 工具箱**，同时也是一个可直接运行的「智能体架构与模型工作台」：用 Three.js 搭出一座 3D 装置展台，把日常接触与使用过的 **Harness** 架构设计、核心组件、工程实践及相关代码实现，沉淀成可交互、可追溯、可验证的内容。

- **3D 装置展台**：七种 Agent Harness 范式环绕共享运行时核心排布，点击任意装置即可进入详情，查看架构原理、支持平台与实时 Trace 沙箱。
- **工具与生态图谱**：收录 16 款智能体的官方品牌矢量图标、GitHub 技能生态实测预览，以及官方福利的定时巡检。
- **模型乐园**：区分模型代理与厂商直连，按 BYOK 实时查询余额与 5h / 周 / 月窗口额度，并维护本机 Token 账本。
- **测试样例与论文直读**：提供可复跑的评测样例、学术论文直读与中英双语术语词典。
- **双主题工作台**：暗色 cockpit 与浅色 studio 两套独立视觉体系，页面文案与术语在中英之间即时切换。

技术上前端为 Vite + Three.js（明暗双主题 PBR 材质、后期管线与自适应画质），后端是零依赖的无状态 Node 代理。API Key 只保存在访客浏览器本地，服务端不落盘、不记录。

## 仓库定位

- **架构记录**：梳理不同场景下的 Harness 架构方案、设计思路与演进脉络
- **实践沉淀**：保存验证过的工具脚本、模板配置与可复用模块
- **经验总结**：记录使用过程中的踩坑、调优与最佳实践

## 界面预览

### 3D 运行时总览（七种范式）

![3D 运行时总览（七种范式）](docs/images/01-paradigms-3d.png)

### 范式原理与实时 Trace 详情

![范式原理与实时 Trace 详情](docs/images/02-paradigm-detail.png)

### 工具图谱

![工具图谱](docs/images/03-tools-atlas.png)

### 模型乐园

![模型乐园](docs/images/04-models-playground.png)

## 目录规划

```text
harness-jack/
├── DESIGN.md        # 视觉与交互设计规范（简单 · 实用 · 高级感）
├── index.html       # Harness-Jack 智能体架构与生态工作台入口
├── public/
│   ├── logos/       # 16 款智能体官方品牌矢量图标
│   └── previews/    # GitHub 技能生态实测效果图展位目录
├── src/
│   ├── data/        # 范式 / 测试样例 / 模型 / 福利 / 技能生态 / 论文 / 双语词典
│   ├── scene/       # Three.js 三维装置建模、PBR 材质与明暗双主题光影
│   ├── main.js      # 应用主逻辑、栏目路由与双语/主题控制
│   ├── atlas.js     # 模型额度、福利、样例、生态与论文交互控制
│   ├── vault.js     # 浏览器本地凭据保险箱与用量账本
│   ├── chat.js      # 单模型 / A-B / 离线仿真对话工作台
│   └── style.css    # 明 / 暗两套独立视觉主题样式
├── server/          # 无状态 Node 代理、额度适配与福利定时巡检
├── tests/           # Node 单元测试与 HTTP/SSE 集成测试
├── README.md        # 项目介绍与索引（中文）
└── README.en.md     # Project overview & index (English)
```

## 本地运行

```bash
npm install
npm run build
npm start
```

默认地址为 `http://localhost:3001`，可用 `PORT` / `HOST` 环境变量覆盖。开发时可开两个终端：

```bash
npm start
npm run dev
```

## 启动画质与性能

首页是实时 3D 场景，画质档位在启动时按显卡自动选择：档位越高画面越细腻，渲染开销也越大。

| 档位 | 内部渲染倍率 | 后期特效 | 适用场景 |
| --- | --- | --- | --- |
| `high` | 按像素预算封顶（最高约 1.75×） | MSAA 4× + GTAO + Bloom | 独立显卡 |
| `medium` | 约 1.25× | FXAA + Bloom | 独立显卡、高分屏 |
| `low` | 1× | 仅 FXAA | 集成显卡 |
| `minimal` | 0.75× | 仅 FXAA | 集显 / 软件渲染 / 低配机器 |

- **集显会自动降档**：检测到 Intel 核显或软件渲染时直接从 `low` 起步；运行中若平均帧时间仍超标，会自动再降到 `minimal`，优先保证流畅。
- **启动后约 1–2 秒完成评估**，最初几帧的着色器编译不计入判定。
- **手动指定档位**：在地址后加 `?quality=high` / `medium` / `low` / `minimal` 即可锁定。
- **高分屏（4K、150% 缩放）**建议用 `?quality=medium`：`high` 档此时要渲染约 360 万像素，开销不小。
- 控制台中 3 条 `THREE.WebGLProgram ... warning` 来自内置 FXAA 着色器在 D3D 下的编译提示，属 warning 级，不影响画面。

## 模型额度与对话

- API Key 仅保存在访客浏览器 `localStorage`，服务端不落盘、不记录。
- 模型乐园区分 **模型代理** 与 **厂商直连**，支持 OpenRouter、OpenCode 及 10 家直连厂商。
- 额度展示包括官方余额、5h / 周 / 月窗口、Key 限额、日/周/月用量及本机 Token 账本。
- MiniMax、GLM、OpenCode Go 的窗口额度来自官方或官方客户端同源接口；Qwen 使用未文档化账户配额端点，失败时自动回退到 `/models` 验活。
- DeepSeek / Kimi / StepFun 当前 Key 接口只提供余额，不伪造周/月窗口。
- 视频生成额度目前没有通用官方 Key 查询接口，页面会明确标注“控制台可查”并提供入口。
- `/api/chat` 支持 OpenAI 兼容、Anthropic、Gemini 与 OpenCode 流式对话；无 Key 时可运行离线仿真。

## 主要 API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查与厂商清单 |
| POST | `/api/quota` | BYOK 实时额度查询 |
| POST | `/api/chat` | SSE 流式对话代理 |
| POST | `/api/oauth/openrouter/exchange` | OpenRouter PKCE Key 交换 |
| GET | `/api/perks` | 福利目录与 3 小时定时巡检快照 |