# Harness-Jack

中文 | [English](README.en.md)

Jack 的 **Harness 工具箱**，用于记录、整理和沉淀日常接触与使用过的 **Harness** 架构设计、核心组件、工程实践及相关代码实现。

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