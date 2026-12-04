export const toolCheatsheets = {
  'google-antigravity': {
    docUrl: 'https://antigravity.google',
    commands: [
      { cmd: 'curl -fsSL https://antigravity.google/cli/install.sh | bash', desc: '安装或更新 Google Antigravity CLI (macOS / Linux)', descEn: 'Install or update Antigravity CLI (macOS / Linux)' },
      { cmd: 'agy', desc: '在当前项目目录启动交互式终端智能体', descEn: 'Launch interactive terminal agent in current workspace' },
      { cmd: 'agy --version', desc: '查看当前安装的 agy CLI 版本号', descEn: 'Print installed `agy` CLI version' },
      { cmd: 'agy acp', desc: '以 ACP 协议模式启动，支持会话分叉与编辑器集成', descEn: 'Start in ACP mode with session forking & IDE integration' },
      { cmd: '/model  /plan  /compact  /plugin', desc: '会话内斜杠指令：切模型、进入规划模式、压缩上下文、管理插件', descEn: 'In-session slash commands: model switcher, plan mode, compact & plugins' },
    ],
    shortcuts: [
      { action: '打开 / 聚焦 Agent 侧边栏', actionEn: 'Focus Agent Panel', mac: '⌘ L', win: 'Ctrl + L', platform: 'IDE' },
      { action: '行内代码生成与修改', actionEn: 'Inline Code Edit', mac: '⌘ I', win: 'Ctrl + I', platform: 'IDE' },
      { action: '打开命令面板', actionEn: 'Command Palette', mac: '⌘ ⇧ P', win: 'Ctrl + Shift + P', platform: 'IDE' },
      { action: '终端内打开快捷目录 / 模型切换', actionEn: 'Slash Commands & Model Switch', mac: '/model', win: '/model', platform: 'CLI' },
      { action: '中断当前生成轮次', actionEn: 'Interrupt Active Turn', mac: 'Esc', win: 'Esc', platform: 'IDE / CLI' },
    ],
  },
  'claude-desktop': {
    docUrl: 'https://docs.anthropic.com/en/docs/claude-code/cli-reference',
    commands: [
      { cmd: 'npm i -g @anthropic-ai/claude-code', desc: '全局安装或升级 Claude Code CLI', descEn: 'Install or upgrade Claude Code CLI globally' },
      { cmd: 'claude', desc: '启动交互式编码智能体会话', descEn: 'Start interactive Claude Code session' },
      { cmd: 'claude -p "解释这个目录结构"', desc: '非交互式单次打印模式（适合脚本与管道）', descEn: 'Headless print mode for scripts and CI pipes' },
      { cmd: 'claude -c / claude -r', desc: '继续上次会话（--continue）或选择历史会话恢复（--resume）', descEn: 'Continue last session or pick a past session to resume' },
      { cmd: 'claude mcp add --web <name> <url>', desc: '向当前环境添加远程 MCP 工具服务器', descEn: 'Register a remote MCP server' },
      { cmd: '/compact  /clear  /cost  /mcp', desc: '压缩上下文、清空会话、查看 Token 账单与 MCP 状态', descEn: 'Compact context, reset session, inspect token spend & MCP status' },
    ],
    shortcuts: [
      { action: '切换权限模式 / Plan 模式', actionEn: 'Cycle Permission / Plan Mode', mac: '⇧ Tab', win: 'Shift + Tab', platform: 'CLI' },
      { action: '回退检查点（撤销上次修改）', actionEn: 'Rewind Checkpoint / Undo', mac: 'Esc Esc', win: 'Esc Esc', platform: 'CLI' },
      { action: '桌面端全局快捷唤起', actionEn: 'Desktop Quick Entry', mac: '⌥ Space', win: 'Alt + Space', platform: 'Desktop' },
      { action: '输入换行而不发送', actionEn: 'Insert Newline', mac: '⇧ Enter / ⌥ Enter', win: 'Shift + Enter', platform: 'CLI / Desktop' },
      { action: '中断当前执行 / 退出', actionEn: 'Cancel Turn / Exit', mac: '⌃ C', win: 'Ctrl + C', platform: 'CLI' },
    ],
  },
  chatgpt: {
    docUrl: 'https://github.com/openai/codex',
    commands: [
      { cmd: 'npm install -g @openai/codex', desc: '全局安装 OpenAI 开源 Codex CLI', descEn: 'Install open-source OpenAI Codex CLI' },
      { cmd: 'codex', desc: '在当前仓库启动交互式 Codex 沙箱代理', descEn: 'Launch interactive sandboxed Codex agent' },
      { cmd: 'codex --full-auto "修复单测"', desc: '沙箱内全自动执行编码与测试验证', descEn: 'Run autonomously inside local sandbox' },
      { cmd: 'codex exec "生成发布日志"', desc: '非交互式执行并将结果输出到标准输出', descEn: 'Non-interactive execution for automation' },
      { cmd: 'codex --version', desc: '查看当前 Codex CLI 版本号', descEn: 'Check installed Codex CLI version' },
    ],
    shortcuts: [
      { action: '桌面端随时唤起悬浮条', actionEn: 'Desktop Quick Overlay', mac: '⌥ Space', win: 'Alt + Space', platform: 'Desktop' },
      { action: '新建对话 / 新线程', actionEn: 'New Chat / Thread', mac: '⌘ ⇧ O', win: 'Ctrl + Shift + O', platform: 'Desktop / Web' },
      { action: '全局搜索历史对话', actionEn: 'Search Conversations', mac: '⌘ K', win: 'Ctrl + K', platform: 'Desktop / Web' },
      { action: '截图并附带到当前提问', actionEn: 'Attach Screen Capture', mac: '⌥ Space → 截图', win: 'Alt + Space → Capture', platform: 'Desktop' },
      { action: '中止 Codex 当前动作', actionEn: 'Abort Active Codex Step', mac: '⌃ C', win: 'Ctrl + C', platform: 'CLI' },
    ],
  },
  'deepseek-harness': {
    docUrl: 'https://github.com/deepseek-ai/deepseek-harness',
    commands: [
      { cmd: 'npx @deepseek-ai/dsh@latest web', desc: '零克隆一键启动 DeepSeek Harness 本地 Web 工作台 (默认 :3080)', descEn: 'Launch DeepSeek Harness local Web UI (default port 3080)' },
      { cmd: 'npx @deepseek-ai/dsh@next web', desc: '启动 next 预览通道最新版本', descEn: 'Run latest `next` release channel' },
      { cmd: 'pnpm dsh', desc: '源码构建后启动无头命令行交互模式', descEn: 'Run headless CLI mode from cloned workspace' },
      { cmd: 'pnpm dsh web --port 3080', desc: '指定端口启动 Cordis 插件化 Web 控制面', descEn: 'Start Cordis Web UI on a custom port' },
    ],
    shortcuts: [
      { action: '发送消息 / 触发插件执行', actionEn: 'Send Prompt / Run Plugin', mac: '⌘ Enter', win: 'Ctrl + Enter', platform: 'Web / Desktop' },
      { action: '新建会话线程', actionEn: 'New Session', mac: '⌘ K', win: 'Ctrl + K', platform: 'Web / Desktop' },
      { action: '中止当前执行循环', actionEn: 'Stop Agent Loop', mac: 'Esc / ⌃ C', win: 'Esc / Ctrl + C', platform: 'Web / CLI' },
    ],
  },
  opencode: {
    docUrl: 'https://opencode.ai/docs',
    commands: [
      { cmd: 'npm i -g @opencode/cli@latest', desc: '安装或更新 OpenCode v2 命令行客户端', descEn: 'Install or update OpenCode v2 CLI' },
      { cmd: 'curl -fsSL https://opencode.ai/v2/install | bash', desc: '使用官方独立安装脚本安装（macOS / Linux）', descEn: 'Install standalone binary via official script' },
      { cmd: 'opencode', desc: '启动连接后台服务的终端 TUI 界面', descEn: 'Launch terminal TUI connected to background server' },
      { cmd: 'opencode upgrade --major', desc: '从 v1 平滑升级至 v2 后台服务架构', descEn: 'Upgrade from legacy v1 to v2 server architecture' },
      { cmd: 'opencode --version', desc: '查看当前 OpenCode CLI 版本', descEn: 'Check OpenCode CLI version' },
    ],
    shortcuts: [
      { action: '切换 Plan（只读规划）/ Build（修改）代理', actionEn: 'Toggle Plan / Build Agent', mac: 'Tab', win: 'Tab', platform: 'CLI TUI' },
      { action: '打开模型选择面板', actionEn: 'Switch Active Model', mac: '⌃ X M', win: 'Ctrl + X M', platform: 'CLI TUI' },
      { action: '新建独立会话', actionEn: 'New Session', mac: '⌃ X N', win: 'Ctrl + X N', platform: 'CLI TUI' },
      { action: '查看快捷键帮助列表', actionEn: 'Toggle Keybind Help', mac: '⌃ X H', win: 'Ctrl + X H', platform: 'CLI TUI' },
      { action: '取消当前生成', actionEn: 'Cancel Generation', mac: 'Esc / ⌃ C', win: 'Esc / Ctrl + C', platform: 'CLI TUI' },
    ],
  },
  zcode: {
    docUrl: 'https://github.com/zai-org/ZCode',
    commands: [
      { cmd: 'zcode', desc: '在当前仓库目录启动 ZCode CLI 智能体', descEn: 'Launch ZCode CLI in current repository' },
      { cmd: 'zcode --version', desc: '查看 ZCode 当前版本号', descEn: 'Check installed ZCode version' },
      { cmd: 'zcode config', desc: '配置 Z.ai API Key、默认 GLM 模型与权限策略', descEn: 'Configure API keys, default GLM model & permissions' },
    ],
    shortcuts: [
      { action: '唤起命令面板 / 切换模型', actionEn: 'Command Palette / Model', mac: '⌘ K', win: 'Ctrl + K', platform: 'Desktop' },
      { action: '新建任务对话', actionEn: 'New Coding Task', mac: '⌘ N', win: 'Ctrl + N', platform: 'Desktop' },
      { action: '中断当前工具执行', actionEn: 'Stop Tool Run', mac: '⌃ C', win: 'Ctrl + C', platform: 'CLI' },
    ],
  },
  stepcode: {
    docUrl: 'https://github.com/stepfun-ai/Step-Code',
    commands: [
      { cmd: 'curl -fsSL https://static-openapi.stepfun.com/stepcode/install.sh | bash', desc: 'macOS / Linux / WSL 官方一键安装', descEn: 'Install on macOS / Linux / WSL' },
      { cmd: 'irm https://static-openapi.stepfun.com/stepcode/install.ps1 | iex', desc: 'Windows PowerShell 官方一键安装', descEn: 'Install on Windows PowerShell' },
      { cmd: 'step', desc: '启动 StepCode 交互式终端编码会话', descEn: 'Start interactive StepCode terminal session' },
      { cmd: 'step --version', desc: '查看当前 StepCode CLI 构建版本', descEn: 'Show installed StepCode version' },
      { cmd: '/status  /usage  /mcp', desc: '查看上下文占用、Token 额度与已挂载 MCP 服务', descEn: 'Inspect context status, usage quota & MCP servers' },
    ],
    shortcuts: [
      { action: '多行输入换行', actionEn: 'Insert Newline', mac: '⇧ Enter / ⌃ J', win: 'Shift + Enter / Ctrl + J', platform: 'CLI' },
      { action: '调用斜杠命令与技能', actionEn: 'Slash Commands & Skills', mac: '/', win: '/', platform: 'CLI' },
      { action: '中断当前步骤', actionEn: 'Interrupt Step', mac: 'Esc / ⌃ C', win: 'Esc / Ctrl + C', platform: 'CLI' },
    ],
  },
  'minimax-code': {
    docUrl: 'https://github.com/MiniMax-AI/minimax-code',
    commands: [
      { cmd: 'npm i -g @minimax-ai/code@latest', desc: '全局安装 MiniMax Code CLI (`mcode`)', descEn: 'Install MiniMax Code CLI (`mcode`) globally' },
      { cmd: 'mcode', desc: '在当前项目目录进入交互式编码循环', descEn: 'Start interactive coding loop in current project' },
      { cmd: 'mcode --version', desc: '输出当前 mcode 版本号', descEn: 'Check installed `mcode` version' },
    ],
    shortcuts: [
      { action: '接受或拒绝工具执行审批', actionEn: 'Approve / Reject Tool Call', mac: 'Y / N', win: 'Y / N', platform: 'CLI' },
      { action: '终止当前任务或退出', actionEn: 'Abort Turn / Exit', mac: '⌃ C', win: 'Ctrl + C', platform: 'CLI' },
    ],
  },
  'kimi-code': {
    docUrl: 'https://github.com/MoonshotAI/kimi-code',
    commands: [
      { cmd: 'curl -fsSL https://code.kimi.com/kimi-code/install.sh | bash', desc: 'macOS / Linux 单文件原生二进制安装', descEn: 'Install single-binary CLI on macOS / Linux' },
      { cmd: 'irm https://code.kimi.com/kimi-code/install.ps1 | iex', desc: 'Windows PowerShell 原生二进制安装', descEn: 'Install single-binary CLI on Windows' },
      { cmd: 'kimi', desc: '启动 Kimi Code 终端代理（自动迁移旧版 kimi-cli 配置）', descEn: 'Launch Kimi Code CLI (auto-migrates legacy config)' },
      { cmd: 'kimi --version', desc: '查看当前 Kimi Code CLI 版本号', descEn: 'Check installed Kimi Code version' },
      { cmd: '/experiments  /mcp', desc: '开关输入预测等实验特性与管理 MCP 连接', descEn: 'Toggle experimental features & manage MCP servers' },
    ],
    shortcuts: [
      { action: '采纳智能输入预测补全', actionEn: 'Accept Prompt Prediction', mac: 'Tab / →', win: 'Tab / →', platform: 'CLI' },
      { action: '多行输入换行', actionEn: 'Insert Newline', mac: '⌃ J / ⇧ Enter', win: 'Ctrl + J / Shift + Enter', platform: 'CLI / Desktop' },
      { action: '新建或切换 SSH 远程会话', actionEn: 'New Session / SSH Project', mac: '⌘ N', win: 'Ctrl + N', platform: 'Desktop' },
      { action: '中止生成', actionEn: 'Interrupt Turn', mac: 'Esc / ⌃ C', win: 'Esc / Ctrl + C', platform: 'CLI / Desktop' },
    ],
  },
  workbuddy: {
    docUrl: 'https://www.codebuddy.cn/work/',
    commands: [
      { cmd: 'npm install -g @tencent-ai/codebuddy-code', desc: '全局安装 CodeBuddy / WorkBuddy CLI', descEn: 'Install CodeBuddy CLI via npm' },
      { cmd: 'curl -fsSL https://www.codebuddy.cn/cli/install.sh | bash', desc: '安装免 Node.js 依赖原生二进制（macOS / Linux）', descEn: 'Install native binary (macOS / Linux)' },
      { cmd: 'codebuddy --serve', desc: '启动内置本地 Web UI 协作界面', descEn: 'Launch built-in local Web UI mode' },
      { cmd: 'codebuddy --version', desc: '查看当前 CLI 版本号', descEn: 'Check CLI version' },
    ],
    shortcuts: [
      { action: '唤起桌面办公工作台', actionEn: 'Open Desktop Workspace', mac: '⌥ Space', win: 'Alt + Space', platform: 'Desktop' },
      { action: '发送指令并触发任务执行', actionEn: 'Submit Task', mac: '⌘ Enter', win: 'Ctrl + Enter', platform: 'Desktop / Web' },
      { action: '回退到上一检查点', actionEn: 'Rollback Checkpoint', mac: 'Esc Esc', win: 'Esc Esc', platform: 'CLI' },
    ],
  },
  'doubao-work': {
    docUrl: 'https://www.doubao.com/download/desktop',
    commands: [
      { cmd: '无独立命令行（桌面客户端运行）', desc: '通过豆包桌面端“工作模式”调度本地浏览器、文档套件与定时 Skills', descEn: 'Desktop-first client orchestrating local browser, Office docs & scheduled skills' },
    ],
    shortcuts: [
      { action: '随时唤起桌面悬浮搜索 / 对话条', actionEn: 'Toggle Quick Search Bar', mac: '⌥ Space', win: 'Alt + Space', platform: 'Desktop' },
      { action: '划词伴随提问 / 翻译总结', actionEn: 'Selection Quick Ask', mac: '划词悬浮栏', win: '划词悬浮栏', platform: 'Desktop' },
      { action: '一键截屏提问', actionEn: 'Screenshot & Ask', mac: '⌥ A', win: 'Alt + A', platform: 'Desktop' },
    ],
  },
  muse: {
    docUrl: 'https://meta.ai',
    commands: [
      { cmd: '无独立命令行（云端 Secure VM 托管）', desc: '通过 Meta Muse App / Web / WhatsApp 触发后台常驻代理与人工审批流', descEn: 'Managed cloud VM personal agent triggered via App, Web, or WhatsApp' },
    ],
    shortcuts: [
      { action: '新建主任务或侧边子对话', actionEn: 'New Task / Side Chat', mac: '⌘ K', win: 'Ctrl + K', platform: 'Web' },
      { action: '语音直连 Muse 助理', actionEn: 'Push-to-Talk Voice', mac: 'App 语音键', win: 'App Voice Button', platform: 'Mobile' },
    ],
  },
  today: {
    docUrl: 'https://today.ai',
    commands: [
      { cmd: '无独立命令行（App / 桌面端系统集成）', desc: '通过客户端设置接入日历、邮件与外部 MCP 服务，自动执行定时简报', descEn: 'App & desktop client connecting calendar, mail & MCP connectors' },
    ],
    shortcuts: [
      { action: '快速记录灵感或指派待办', actionEn: 'Quick Capture Task', mac: '⌘ ⇧ T', win: 'Ctrl + Shift + T', platform: 'Desktop' },
      { action: '打开今日主动简报视图', actionEn: 'Open Daily Briefing', mac: '⌘ 1', win: 'Ctrl + 1', platform: 'Desktop / Mobile' },
    ],
  },
  grokbot: {
    docUrl: 'https://grok.com',
    commands: [
      { cmd: '无独立命令行（Web / Slack / Teams 集成）', desc: '在工作区直接 @BotName 分派角色任务，或通过 Routines 配置定时触发', descEn: 'Invoke named bots with `@BotName` inside Web, Slack, or Teams workspaces' },
    ],
    shortcuts: [
      { action: '新建对话 / 召唤指定 Bot', actionEn: 'New Chat / Summon Bot', mac: '⌘ J', win: 'Ctrl + J', platform: 'Web' },
      { action: '搜索历史线程与 Bot 例程', actionEn: 'Search Threads & Routines', mac: '⌘ K', win: 'Ctrl + K', platform: 'Web' },
      { action: '在协作群聊中触发角色代理', actionEn: 'Mention Role Bot', mac: '@BotName', win: '@BotName', platform: 'Slack / Teams' },
    ],
  },
  hermes: {
    docUrl: 'https://hermes-agent.nousresearch.com',
    commands: [
      { cmd: 'curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash', desc: '自动安装 Python 3.11、uv 并配置 hermes 可执行文件', descEn: 'Auto-install Python 3.11, uv & `hermes` executable' },
      { cmd: 'hermes setup', desc: '启动交互式向导配置 API Key、模型与 ~/.hermes 目录', descEn: 'Interactive wizard for providers, keys & `~/.hermes`' },
      { cmd: 'hermes', desc: '启动带持久记忆与技能自动沉淀的交互式 CLI', descEn: 'Start interactive CLI with memory & self-authored skills' },
      { cmd: 'hermes gateway setup && hermes gateway', desc: '配置并运行多平台消息网关（飞书、Telegram、Matrix 等）', descEn: 'Configure & launch multi-platform messaging gateway' },
      { cmd: 'hermes update && hermes --version', desc: '一键升级至最新稳定版并核对版本号', descEn: 'Self-update to latest release and print version' },
      { cmd: '/loop --forever  /usage  /verbose', desc: '定时常驻任务、查看 Prompt Cache 命中与输出详略开关', descEn: 'Recurring loops, cache usage bar & verbosity toggle' },
    ],
    shortcuts: [
      { action: '查看斜杠命令与技能列表', actionEn: 'List Slash Commands', mac: '/help', win: '/help', platform: 'CLI' },
      { action: '切换当前会话模型', actionEn: 'Switch Active Model', mac: '/model', win: '/model', platform: 'CLI' },
      { action: '静音 / 恢复当前通道推送', actionEn: 'Mute Channel Alerts', mac: '/mute', win: '/mute', platform: 'Gateway' },
      { action: '中断当前执行', actionEn: 'Interrupt Turn', mac: '⌃ C', win: 'Ctrl + C', platform: 'CLI' },
    ],
  },
  openclaw: {
    docUrl: 'https://openclaw.ai',
    commands: [
      { cmd: 'curl -fsSL https://openclaw.ai/install.sh | bash', desc: '使用官方脚本安装 OpenClaw 控制面（macOS / Linux / WSL2）', descEn: 'Install OpenClaw control plane via official script' },
      { cmd: 'npm install -g openclaw@latest --allow-scripts=openclaw', desc: '通过 npm 全局安装最新版 OpenClaw CLI', descEn: 'Install latest OpenClaw globally via npm' },
      { cmd: 'openclaw --version', desc: '查看当前 PATH 中的 OpenClaw 版本号', descEn: 'Print installed OpenClaw version' },
      { cmd: 'openclaw update --channel stable', desc: '将本地实例升级至 stable 稳定发布通道', descEn: 'Update local runtime on the stable channel' },
      { cmd: 'openclaw gateway start', desc: '启动常驻后台多渠道智能体网关服务', descEn: 'Start background multi-channel agent gateway' },
    ],
    shortcuts: [
      { action: '在聊天渠道查看可用指令与技能', actionEn: 'Show Commands in Chat', mac: '/help', win: '/help', platform: 'Telegram / Slack' },
      { action: '重置当前智能体会话上下文', actionEn: 'Reset Session Context', mac: '/new', win: '/new', platform: 'Chat / CLI' },
      { action: '停止后台网关或当前任务', actionEn: 'Stop Active Run', mac: '⌃ C', win: 'Ctrl + C', platform: 'CLI' },
    ],
  },
  n8n: {
    docUrl: 'https://docs.n8n.io/hosting/',
    commands: [
      { cmd: 'docker run -it --rm -p 5678:5678 -v n8n_data:/home/node/.n8n n8nio/n8n:latest', desc: '官方推荐 Docker 方式启动 n8n v3 可视化工作流引擎', descEn: 'Start n8n v3 via official Docker container' },
      { cmd: 'n8n start', desc: '本地启动 n8n 服务并打开 http://localhost:5678', descEn: 'Start local n8n server on port 5678' },
      { cmd: 'n8n export:workflow --all --output=./workflows/', desc: '批量导出全部工作流 JSON 以便 Git 版本管理', descEn: 'Export all workflows as JSON for Git versioning' },
    ],
    shortcuts: [
      { action: '添加新节点 / 搜索 AI Agent 节点', actionEn: 'Add / Search Node', mac: 'Tab', win: 'Tab', platform: 'Canvas' },
      { action: '保存当前工作流', actionEn: 'Save Workflow', mac: '⌘ S', win: 'Ctrl + S', platform: 'Canvas' },
      { action: '一键试运行当前工作流', actionEn: 'Execute Workflow', mac: '⌘ Enter', win: 'Ctrl + Enter', platform: 'Canvas' },
      { action: '画布缩放适配全图', actionEn: 'Zoom to Fit Canvas', mac: '1', win: '1', platform: 'Canvas' },
    ],
  },
  dify: {
    docUrl: 'https://docs.dify.ai',
    commands: [
      { cmd: 'git clone https://github.com/langgenius/dify.git && cd dify/docker', desc: '拉取 Dify 官方仓库并进入 Docker 部署目录', descEn: 'Clone Dify repository & enter Docker directory' },
      { cmd: 'cp .env.example .env && docker compose up -d', desc: '一键拉起 Dify v1.19 全栈服务（API / Web / Worker / Vector DB）', descEn: 'Boot full Dify stack via Docker Compose' },
      { cmd: 'docker compose pull && docker compose up -d', desc: '平滑升级至 Dify 最新官方镜像版本', descEn: 'Upgrade Dify containers to latest release' },
    ],
    shortcuts: [
      { action: '在 Workflow 画布中撤销 / 重做', actionEn: 'Undo / Redo on Canvas', mac: '⌘ Z / ⌘ ⇧ Z', win: 'Ctrl + Z / Ctrl + Shift + Z', platform: 'Web Canvas' },
      { action: '运行单步或整条工作流调试', actionEn: 'Run Workflow Preview', mac: '⌥ R', win: 'Alt + R', platform: 'Web Canvas' },
      { action: '框选并整理多个画布节点', actionEn: 'Multi-Select Nodes', mac: '⇧ + Drag', win: 'Shift + Drag', platform: 'Web Canvas' },
    ],
  },
  coze: {
    docUrl: 'https://github.com/coze-dev/coze-studio',
    commands: [
      { cmd: 'git clone https://github.com/coze-dev/coze-studio.git', desc: '克隆字节开源的 Coze Studio 仓库', descEn: 'Clone ByteDance open-source Coze Studio' },
      { cmd: 'cd coze-studio/docker && cp .env.example .env && docker compose up -d', desc: '启动 Go 微服务后端与 React 可视化工作室', descEn: 'Launch Go microservices & React studio via Docker' },
    ],
    shortcuts: [
      { action: '工作流画布撤销 / 重做', actionEn: 'Undo / Redo', mac: '⌘ Z / ⌘ ⇧ Z', win: 'Ctrl + Z / Ctrl + Y', platform: 'Web Studio' },
      { action: '快速缩放画布视野', actionEn: 'Zoom Canvas', mac: '⌘ + / ⌘ -', win: 'Ctrl + / Ctrl -', platform: 'Web Studio' },
    ],
  },
  hiagent: {
    docUrl: 'https://www.volcengine.com/product/hiagent',
    commands: [
      { cmd: 'pip install hiagent-python-sdk', desc: '安装火山引擎 HiAgent Python 生产接入 SDK', descEn: 'Install Volcengine HiAgent Python SDK' },
      { cmd: 'go get github.com/volcengine/hiagent-go-sdk', desc: '在 Go 微服务中集成 HiAgent 3.0 编排调用', descEn: 'Add HiAgent Go SDK to backend services' },
    ],
    shortcuts: [
      { action: '企业控制台画布保存与发布', actionEn: 'Save & Publish Flow', mac: '⌘ S', win: 'Ctrl + S', platform: 'Web Console' },
      { action: '调试窗口发送测试消息', actionEn: 'Send Test Prompt', mac: 'Enter', win: 'Enter', platform: 'Web Console' },
    ],
  },
  langchain: {
    docUrl: 'https://python.langchain.com/docs/introduction/',
    commands: [
      { cmd: 'pip install -U langchain langchain-openai langchain-anthropic', desc: '安装 LangChain v1.4 核心包及主流模型适配器', descEn: 'Install LangChain v1.4 core & provider adapters' },
      { cmd: 'npm i langchain @langchain/core', desc: '在 TypeScript / Node.js 项目中安装 LangChain.js', descEn: 'Install LangChain.js for TypeScript/Node' },
    ],
    shortcuts: [
      { action: '在文档站快速搜索 API 参考', actionEn: 'Quick Search Docs', mac: '⌘ K', win: 'Ctrl + K', platform: 'Web Docs' },
    ],
  },
  langgraph: {
    docUrl: 'https://langchain-ai.github.io/langgraph/',
    commands: [
      { cmd: 'pip install -U langgraph langgraph-cli', desc: '安装 LangGraph v1.2 状态图运行时与本地 Studio CLI', descEn: 'Install LangGraph runtime & local Studio CLI' },
      { cmd: 'langgraph dev', desc: '启动本地热重载 LangGraph 开发服务器并接入可视化调试', descEn: 'Start local hot-reload LangGraph dev server' },
      { cmd: 'langgraph build -t my-agent:latest', desc: '将状态图智能体打包为生产 Docker 镜像', descEn: 'Build production Docker image for your graph' },
    ],
    shortcuts: [
      { action: '在 LangGraph Studio 中单步放行中断节点', actionEn: 'Resume Interrupted Node', mac: '⌘ Enter', win: 'Ctrl + Enter', platform: 'Studio Web' },
      { action: '搜索历史 Thread 与检查点快照', actionEn: 'Search Checkpoints', mac: '⌘ K', win: 'Ctrl + K', platform: 'Studio Web' },
    ],
  },
  langsmith: {
    docUrl: 'https://docs.smith.langchain.com/',
    commands: [
      { cmd: 'pip install -U langsmith', desc: '安装框架无关的 LangSmith 链路追踪与评测 SDK', descEn: 'Install framework-agnostic LangSmith SDK' },
      { cmd: 'export LANGSMITH_TRACING=true && export LANGSMITH_API_KEY=<key>', desc: '开启环境变量即可零侵入自动采集全部 Agent Trace', descEn: 'Enable zero-code automatic Agent trace collection' },
    ],
    shortcuts: [
      { action: '在 Trace 树中上下浏览调用节点', actionEn: 'Navigate Trace Spans', mac: '↑ / ↓', win: '↑ / ↓', platform: 'Web UI' },
      { action: '展开 / 折叠节点 JSON 详情', actionEn: 'Expand / Collapse Span', mac: '→ / ←', win: '→ / ←', platform: 'Web UI' },
      { action: '全局搜索 Trace / Dataset', actionEn: 'Global Search', mac: '⌘ K', win: 'Ctrl + K', platform: 'Web UI' },
    ],
  },
  agentscope: {
    docUrl: 'https://agentscope.io',
    commands: [
      { cmd: 'pip install -U agentscope', desc: '安装阿里巴巴 AgentScope 2.0 Python 多智能体框架', descEn: 'Install Alibaba AgentScope 2.0 (Python)' },
      { cmd: 'as_studio', desc: '启动 AgentScope Studio 本地可视化监控与多代理调试台', descEn: 'Launch AgentScope Studio local monitor & UI' },
      { cmd: 'mvn dependency:get -Dartifact=io.agentscope:agentscope-core:2.0.0', desc: '引入 AgentScope Java 2.0 (Spring Boot 生产级多智能体框架)', descEn: 'Add AgentScope Java 2.0 for Spring Boot' },
    ],
    shortcuts: [
      { action: '在 AgentScope Studio 筛选日志与消息流', actionEn: 'Filter Agent Messages', mac: '⌘ F', win: 'Ctrl + F', platform: 'Studio Web' },
      { action: '中断本地 Studio 进程', actionEn: 'Stop Local Studio', mac: '⌃ C', win: 'Ctrl + C', platform: 'CLI' },
    ],
  },
};
