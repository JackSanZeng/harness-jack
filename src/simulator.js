import { getLang, pick } from './data/i18n.js';

export const quickSamples = [
  { id: 'bird-bicycle', label: '鹈鹕骑车 SVG 动图', labelEn: 'Animated Pelican SVG', prompt: '画一个鹈鹕骑自行车的动态图（用 SVG 动画，车轮会转、脚会踩踏板）', promptEn: 'Create an animated SVG of a pelican riding a bicycle with spinning wheels and pedaling legs' },
  { id: 'clean-c-drive', label: '清理 C 盘空间', labelEn: 'Clean up C: drive', prompt: '我 C 盘红了，帮我清理一下', promptEn: 'My C: drive is almost full, help me clean it up' },
  { id: 'fix-repo-bug', label: '项目报错帮我修好', labelEn: 'Fix broken project', prompt: '这个项目跑不起来报错了，帮我修好', promptEn: "This project won't start and throws an error, fix it" },
  { id: 'make-video', label: '做一分钟宣传视频', labelEn: '1-min promo video', prompt: '帮我把这个项目做个一分钟宣传视频', promptEn: 'Make a 1-minute promo video for this project' },
  { id: 'ci-watchdog', label: '盯住 PR 直到合并', labelEn: 'Watch PR until merged', prompt: '帮我盯着这个 PR，测试挂了就顺手修好，合完告诉我', promptEn: 'Watch this PR, fix tests if they break, ping me when merged' },
];

function classifyPrompt(text) {
  const s = text.toLowerCase();
  if (/鹈鹕|图|画|svg|pelican|draw|design|ui|浅色/.test(s)) return 'visual';
  if (/c\s*盘|清理|磁盘|disk|clean|c:|空间/.test(s)) return 'system';
  if (/视频|宣传|video|promo|mp4/.test(s)) return 'video';
  if (/pr|ci|盯|合并|监控|watch|merge|定时/.test(s)) return 'watchdog';
  if (/报错|bug|修|项目|代码|error|fix|test|repo/.test(s)) return 'code';
  return 'general';
}

export function buildTracePlan(paradigmId, prompt) {
  const kind = classifyPrompt(prompt);
  const clip = prompt.length > 42 ? `${prompt.slice(0, 42)}…` : prompt;

  if (paradigmId === 'augmented') {
    return {
      verdict: kind === 'general'
        ? '单次增强完成：检索+单轮生成速度快、成本最低，适合确定性问答。'
        : '架构局限提示：单次调用没有执行反馈回路，无法验证产物是否真正可运行，复杂任务建议切到「工具循环」或「评价修正」。',
      verdictEn: kind === 'general'
        ? 'Single-pass augmented reply completed with minimal latency and cost.'
        : 'Architecture note: no environment feedback loop exists here—output cannot be verified in runtime. Switch to Agent Loop or Evaluator for multi-step work.',
      spans: [
        {
          phase: 'INPUT', status: 'ok', latencyMs: 42, tokens: 68,
          title: '接收用户意图并构建 Prompt 上下文', titleEn: 'Ingest user prompt & assemble context',
          detail: `输入：“${clip}”`, detailEn: `Input: "${clip}"`,
          payload: `{ "paradigm": "augmented", "max_turns": 1, "feedback_loop": false }`,
        },
        {
          phase: 'RETRIEVE', status: 'ok', latencyMs: 185, tokens: 420,
          title: '向量检索知识库 & 注入长期记忆片段', titleEn: 'Retrieve RAG snippets & memory chunks',
          detail: '命中 3 条相关上下文（相似度 0.89），未触发外部写操作工具。', detailEn: 'Matched 3 context chunks (cosine 0.89); read-only retrieval.',
          payload: `{ "retriever": "hybrid_rag", "top_k": 3, "tools_invoked": ["kb.search"] }`,
        },
        {
          phase: 'OUTPUT', status: kind === 'general' ? 'ok' : 'warn', latencyMs: 640, tokens: 510,
          title: '单次模型推理直接交付最终回复', titleEn: 'Single-pass LLM synthesis & exit',
          detail: kind === 'general'
            ? '一次性生成完整答复，流程终止。'
            : '一次性生成建议方案/草稿后直接终止（未实跑校验结果）。',
          detailEn: kind === 'general'
            ? 'Emitted final grounded answer in one pass and terminated.'
            : 'Emitted one-shot draft and halted without running or inspecting output.',
          payload: `{ "stop_reason": "end_turn", "verified": ${kind === 'general'} }`,
        },
      ],
    };
  }

  if (paradigmId === 'workflow') {
    return {
      verdict: '固定工作流已按预设四段 DAG 节点严格执行：路径 100% 可审计，但无法在运行时临时发明新分支。',
      verdictEn: 'Executed deterministically across all 4 wired stages: fully auditable, zero dynamic branching outside pre-authored nodes.',
      spans: [
        {
          phase: 'ROUTE', status: 'ok', latencyMs: 95, tokens: 110,
          title: 'Node 01 · 意图分类与固定管线路由', titleEn: 'Node 01 · Intent router & pipeline match',
          detail: `将任务「${clip}」路由至预定义业务流水线 #WF-04。`, detailEn: `Routed "${clip}" to pre-wired pipeline #WF-04.`,
          payload: `{ "node": "router", "matched_pipeline": "WF-04", "branch": "${kind}" }`,
        },
        {
          phase: 'PROCESS', status: 'ok', latencyMs: 410, tokens: 540,
          title: 'Node 02 · 结构化提取与固定工具调用', titleEn: 'Node 02 · Structured transform & fixed connector',
          detail: '按硬编码 Schema 组装参数并调用绑定节点。', detailEn: 'Populated strict JSON schema and executed bound connector.',
          payload: `{ "node": "worker_step", "schema_valid": true, "retries": 0 }`,
        },
        {
          phase: 'CHECK', status: 'ok', latencyMs: 140, tokens: 165,
          title: 'Node 03 · 确定性规则校验器', titleEn: 'Node 03 · Deterministic schema validator',
          detail: '校验字段完整性、敏感词与格式规范全部通过。', detailEn: 'Format, policy, and required-field assertions passed.',
          payload: `{ "node": "validator", "assertions_passed": 6, "assertions_failed": 0 }`,
        },
        {
          phase: 'OUTPUT', status: 'ok', latencyMs: 120, tokens: 210,
          title: 'Node 04 · 格式化封装并写入目标出口', titleEn: 'Node 04 · Format & deliver to sink',
          detail: '沿固定轨道抵达终点，写入审计日志。', detailEn: 'Delivered output along fixed track with audit record.',
          payload: `{ "status": "COMPLETED", "deterministic": true }`,
        },
      ],
    };
  }

  if (paradigmId === 'agent-loop') {
    const tool1 = kind === 'code' ? 'shell.exec("npm run dev")'
      : kind === 'system' ? 'shell.exec("du -sh /tmp ~/.cache")'
      : kind === 'visual' ? 'fs.write("pelican.svg") && render_png()'
      : 'search.probe(query)';
    const obs1 = kind === 'code' ? '捕获真实报错：ReferenceError at src/index.js:42'
      : kind === 'system' ? '扫描发现 14.2GB 构建缓存与临时日志，已定位大文件清单'
      : kind === 'visual' ? '渲染检查发现车轮与脚踏偏移 18px，需调整坐标'
      : '拿到实时环境观察数据，据此动态决定下一步工具';
    const obs1En = kind === 'code' ? 'Captured live stderr: ReferenceError at src/index.js:42'
      : kind === 'system' ? 'Detected 14.2GB temp caches; isolated safe cleanup targets'
      : kind === 'visual' ? 'Rendered preview revealed 18px pedal misalignment'
      : 'Observed live environment state to decide next tool call';
    return {
      verdict: 'Agent 工具循环收敛完成：每一步动作均由上一步的真实环境反馈驱动，直到验证通过才停止。',
      verdictEn: 'Autonomous tool loop converged: every action adapted to real runtime observations until verification passed.',
      spans: [
        {
          phase: 'OBSERVE', status: 'ok', latencyMs: 190, tokens: 260,
          title: 'Turn 1 · 模型决策首次探测工具', titleEn: 'Turn 1 · Decide initial probe tool',
          detail: `针对「${clip}」主动发起环境探测，不靠盲猜。`, detailEn: `Initiated live probe for "${clip}" instead of guessing.`,
          payload: `{ "turn": 1, "tool_call": ${JSON.stringify(tool1)} }`,
        },
        {
          phase: 'TOOL', status: 'warn', latencyMs: 520, tokens: 480,
          title: 'Turn 1 · 回收真实环境观测（Observation）', titleEn: 'Turn 1 · Capture live tool observation',
          detail: obs1, detailEn: obs1En,
          payload: `{ "exit_code": 1, "observation_injected": true }`,
        },
        {
          phase: 'ACT', status: 'ok', latencyMs: 460, tokens: 610,
          title: 'Turn 2 · 基于反馈执行精准修正', titleEn: 'Turn 2 · Apply targeted edit based on observation',
          detail: '根据上一轮真实返回结果执行最小改动补丁。', detailEn: 'Applied minimal surgical patch guided by live stderr/output.',
          payload: `{ "turn": 2, "tool_call": "edit_file / apply_patch", "diff_lines": 14 }`,
        },
        {
          phase: 'VERIFY', status: 'ok', latencyMs: 390, tokens: 290,
          title: 'Turn 3 · 复跑验证并确认停止条件', titleEn: 'Turn 3 · Re-verify and satisfy stop condition',
          detail: '构建/测试返回退出码 0，循环自然收敛交付结果。', detailEn: 'Verification returned exit_code 0; loop terminated cleanly.',
          payload: `{ "turn": 3, "exit_code": 0, "stop_reason": "goal_verified" }`,
        },
      ],
    };
  }

  if (paradigmId === 'plan-execute') {
    return {
      verdict: '规划—执行—重规划完成：执行中遇到现实约束后没有死守旧计划，而是原地重算安全绕行路径并顺利抵达终点。',
      verdictEn: 'Plan-Execute-Replan completed: hit a real-world constraint mid-flight, recomputed a safe detour, and verified the final state.',
      spans: [
        {
          phase: 'PLAN', status: 'ok', latencyMs: 340, tokens: 430,
          title: '01 · 规划球生成初始 4 步行动路线图', titleEn: '01 · Draft initial 4-step execution roadmap',
          detail: `为「${clip}」拆解里程碑并标记高风险人工确认节点。`, detailEn: `Decomposed "${clip}" into milestones with safety checkpoints.`,
          payload: `{ "plan_v": 1, "steps": ["scan", "propose_changes", "execute", "verify"] }`,
        },
        {
          phase: 'TOOL', status: 'ok', latencyMs: 280, tokens: 290,
          title: '02 · 执行 Step 1 只读摸底收集事实', titleEn: '02 · Execute Step 1 read-only inspection',
          detail: '已采集目录占用/依赖树等基线状态。', detailEn: 'Collected baseline environment telemetry safely.',
          payload: `{ "step": 1, "mode": "read_only", "status": "ok" }`,
        },
        {
          phase: 'REPLAN', status: 'replan', latencyMs: 410, tokens: 520,
          title: '03 · 触发红色约束！暂停并重算备用航线', titleEn: '03 · Constraint hit! Pause & recompute detour',
          detail: kind === 'system'
            ? '检测到受保护系统目录与占用锁文件，自动剔除高危路径并生成安全确认清单。'
            : '执行遇到权限边界/依赖冲突，规划器作废旧步骤并生成 Plan v2 绕行方案。',
          detailEn: kind === 'system'
            ? 'Detected locked OS files; pruned unsafe targets and issued human confirmation list.'
            : 'Encountered dependency/permission blocker; invalidated stale steps and computed Plan v2.',
          payload: `{ "plan_v": 2, "detour_reason": "constraint_guard", "human_gate": "approved" }`,
        },
        {
          phase: 'OUTPUT', status: 'ok', latencyMs: 380, tokens: 340,
          title: '04 · 沿新航线完成执行与结果复核', titleEn: '04 · Execute Plan v2 & verify outcome',
          detail: '所有校验项全绿，输出前后对比报告。', detailEn: 'All post-conditions verified; delivered before/after summary.',
          payload: `{ "plan_v": 2, "status": "DELIVERED", "regressions": 0 }`,
        },
      ],
    };
  }

  if (paradigmId === 'evaluator') {
    return {
      verdict: '生成—评价—修正闭环完成：经过独立评价器 2 轮质检打分（68 → 94），将「初稿瑕疵」真正收敛为高完成度交付。',
      verdictEn: 'Generator-Critic loop converged across 2 critique rounds (score 68 → 94), eliminating draft flaws before delivery.',
      spans: [
        {
          phase: 'GENERATE', status: 'ok', latencyMs: 490, tokens: 620,
          title: 'Round 1 · 生成器产出初稿 v1', titleEn: 'Round 1 · Generator produces Draft v1',
          detail: `针对「${clip}」生成第一版结构化产物并送往渲染/测试沙箱。`, detailEn: `Synthesized Draft v1 for "${clip}" and rendered for inspection.`,
          payload: `{ "round": 1, "artifact": "draft_v1", "status": "sent_to_critic" }`,
        },
        {
          phase: 'CRITIQUE', status: 'warn', latencyMs: 360, tokens: 410,
          title: 'Round 1 · 独立评价器打分 68/100（打回返工）', titleEn: 'Round 1 · Critic scores 68/100 (Rejected)',
          detail: kind === 'visual'
            ? '视觉自检发现：前轮与车架脱节、主体比例失衡，返回具体坐标修改意见。'
            : '质量检查发现：边界条件覆盖不足与对比度偏低，附带 3 条可执行修订项。',
          detailEn: kind === 'visual'
            ? 'Visual inspection flagged detached front wheel and body proportion skew.'
            : 'Rubric flagged missing edge-case coverage and contrast issues; emitted 3 concrete fixes.',
          payload: `{ "score": 68, "threshold": 90, "action": "REVISE" }`,
        },
        {
          phase: 'REVISE', status: 'ok', latencyMs: 470, tokens: 580,
          title: 'Round 2 · 生成器按评语定点重修 v2', titleEn: 'Round 2 · Generator applies targeted revisions (v2)',
          detail: '逐条修正评价器指出的全部问题，重新渲染导出。', detailEn: 'Addressed every critique item and regenerated artifact v2.',
          payload: `{ "round": 2, "artifact": "draft_v2", "fixes_applied": 3 }`,
        },
        {
          phase: 'OUTPUT', status: 'ok', latencyMs: 260, tokens: 240,
          title: 'Round 2 · 评价器复检 94/100 通过放行', titleEn: 'Round 2 · Critic approves at 94/100',
          detail: '质量环越过阈值线，正式向用户输出最终成品。', detailEn: 'Cleared quality gate (94 ≥ 90); released final deliverable.',
          payload: `{ "score": 94, "threshold": 90, "action": "PASS" }`,
        },
      ],
    };
  }

  if (paradigmId === 'orchestrator') {
    return {
      verdict: '主控—子任务集群完成：3 个隔离子代理并行执行且上下文互不污染，端到端耗时缩短约 62%。',
      verdictEn: 'Orchestrator-Workers completed: 3 isolated subagents executed in parallel without context pollution (~62% faster wall-clock).',
      spans: [
        {
          phase: 'DISPATCH', status: 'ok', latencyMs: 240, tokens: 320,
          title: 'Lead · 现场拆解任务队列并派发 3 个 Worker', titleEn: 'Lead · Decompose goal & fan out 3 Workers',
          detail: `主控将「${clip}」拆分为 3 个独立子切片，分配隔离上下文窗口。`, detailEn: `Lead split "${clip}" into 3 independent isolated subagent contexts.`,
          payload: `{ "orchestrator": "lead", "workers_spawned": 3, "parallel": true }`,
        },
        {
          phase: 'WORKER #1', status: 'ok', latencyMs: 430, tokens: 540,
          title: 'Worker A · 资料/代码结构提取完成', titleEn: 'Worker A · Context & repo analysis done',
          detail: '独立完成核心素材与依赖梳理，仅回传精炼摘要。', detailEn: 'Extracted structured findings in isolated context; returned compact summary.',
          payload: `{ "worker": "A", "context_isolated": true, "artifact_size": "2.1KB" }`,
        },
        {
          phase: 'WORKER #2', status: 'ok', latencyMs: 460, tokens: 610,
          title: 'Worker B · 主体内容/代码生成完成', titleEn: 'Worker B · Core synthesis & assets done',
          detail: '并行生成核心交付模块，无主线程阻塞。', detailEn: 'Synthesized core deliverable slice concurrently.',
          payload: `{ "worker": "B", "context_isolated": true, "status": "ok" }`,
        },
        {
          phase: 'WORKER #3', status: 'ok', latencyMs: 390, tokens: 370,
          title: 'Worker C · 交叉核验与边界测试通过', titleEn: 'Worker C · Cross-check & verification passed',
          detail: '独立核验数据来源/排版/构建，标记 0 处致命错误。', detailEn: 'Independently verified outputs with 0 blocking defects.',
          payload: `{ "worker": "C", "checks_passed": 8, "defects": 0 }`,
        },
        {
          phase: 'SYNTH', status: 'ok', latencyMs: 290, tokens: 420,
          title: 'Lead · 汇总冲突校验并交付统一成品', titleEn: 'Lead · Merge artifacts & deliver final synthesis',
          detail: '合并三路 Worker 产物，消除冗余后一次性交付。', detailEn: 'Merged all 3 worker artifacts into a cohesive final result.',
          payload: `{ "merged_workers": 3, "wall_clock_saved": "62%" }`,
        },
      ],
    };
  }

  // persistent
  return {
    verdict: '持久目标与事件驱动完成：在等待外部事件期间休眠零空转，事件抵达后从 Checkpoint 精准续跑并遵守预算停止条件。',
    verdictEn: 'Persistent Event-Driven completed: slept at zero token cost while waiting on external webhooks, resumed from checkpoint, and exited on budget/goal stop condition.',
    spans: [
      {
        phase: 'CHECKPOINT', status: 'ok', latencyMs: 180, tokens: 240,
        title: 'T+0s · 持久化目标状态并注册事件触发器', titleEn: 'T+0s · Persist goal state & register event trigger',
        detail: `写入 Checkpoint #ck-01：「${clip}」，绑定 Webhook / Cron 唤醒源。`, detailEn: `Saved Checkpoint #ck-01 for "${clip}" with webhook & timer triggers.`,
        payload: `{ "checkpoint_id": "ck-01", "budget_cap": "$2.00", "max_retries": 3 }`,
      },
      {
        phase: 'WAIT', status: 'warn', latencyMs: 110, tokens: 0,
        title: 'T+14m · 休眠挂起等待外部事件（0 Token 消耗）', titleEn: 'T+14m · Hibernated awaiting external event (0 tokens)',
        detail: '不轮询空转；收到 CI 失败/新消息事件后自动唤醒恢复现场。', detailEn: 'Zero busy-polling; woken reactively by incoming CI/webhook event.',
        payload: `{ "state": "SLEEPING", "wake_event": "ci.check_failed", "idle_tokens": 0 }`,
      },
      {
        phase: 'RESUME', status: 'replan', latencyMs: 480, tokens: 560,
        title: 'T+14m02s · 断点续跑：拉取日志并提交定向修复', titleEn: 'T+14m02s · Resume from checkpoint & patch failure',
        detail: '从 #ck-01 恢复上下文，修复失败测试并推进至 Checkpoint #ck-02。', detailEn: 'Restored #ck-01 state, patched failing test, saved Checkpoint #ck-02.',
        payload: `{ "checkpoint_id": "ck-02", "retry_count": 1, "action": "push_fix" }`,
      },
      {
        phase: 'OUTPUT', status: 'ok', latencyMs: 170, tokens: 180,
        title: 'T+19m · 命中终止条件（CI 全绿 / 目标达成）', titleEn: 'T+19m · Goal satisfied (CI green / merged)',
        detail: '主动注销触发器、归档状态并向用户发送完结通知。', detailEn: 'Unregistered listeners, archived state, and notified user.',
        payload: `{ "status": "GOAL_COMPLETE", "triggers_cleaned": true }`,
      },
    ],
  };
}

export function createParadigmSimulator({ onPulseChange }) {
  let runToken = 0;
  let timers = [];

  function stop() {
    runToken += 1;
    timers.forEach((id) => clearTimeout(id));
    timers = [];
    onPulseChange?.(false);
  }

  function renderSimulatorUI(container, paradigm, initialPrompt = '') {
    const lang = getLang();
    const isEn = lang === 'en';
    const placeholder = isEn
      ? 'Type any task or click a sample below to simulate this paradigm...'
      : '输入任意任务，或点下方样例直接扔进此范式模拟运行与 Trace...';
    const runLabel = isEn ? 'Run Trace' : '运行模拟';
    const clearLabel = isEn ? 'Reset' : '清空';
    const sampleTitle = isEn ? 'THROW A SAMPLE PROMPT / 快速投喂测试样例' : 'QUICK THROW / 快速投喂测试样例';
    const defaultPrompt = initialPrompt || (isEn ? quickSamples[0].promptEn : quickSamples[0].prompt);

    container.innerHTML = `
      <div class="sim-box">
        <div class="sim-input-wrap">
          <textarea id="sim-prompt-input" rows="2" placeholder="${placeholder}">${defaultPrompt}</textarea>
          <div class="sim-actions-row">
            <button type="button" class="sim-run-btn" id="sim-run-btn">
              <span>▶</span><b>${runLabel}</b>
            </button>
            <button type="button" class="sim-reset-btn" id="sim-reset-btn">${clearLabel}</button>
          </div>
        </div>
        <div class="sim-samples">
          <p class="section-label">${sampleTitle}</p>
          <div class="sim-sample-pills">
            ${quickSamples.map((s) => `
              <button type="button" class="sim-sample-pill" data-sim-sample="${s.id}">
                ${isEn ? s.labelEn : s.label}
              </button>
            `).join('')}
          </div>
        </div>
        <div id="sim-trace-output" class="sim-trace-output">
          <div class="sim-empty-state">
            <span>TRACE CONSOLE READY</span>
            <p>${isEn
              ? 'Click "Run Trace" or any sample pill above to watch how this paradigm executes step by step.'
              : '点击「运行模拟」或上方任意样例，即可实时观察该范式的完整调用链、耗时、Token 与决策分支。'}</p>
          </div>
        </div>
      </div>
    `;

    const inputEl = container.querySelector('#sim-prompt-input');
    const outputEl = container.querySelector('#sim-trace-output');
    const runBtn = container.querySelector('#sim-run-btn');
    const resetBtn = container.querySelector('#sim-reset-btn');

    function executeSimulation(promptText) {
      const text = (promptText || '').trim();
      if (!text) return;
      stop();
      const myToken = runToken;
      const plan = buildTracePlan(paradigm.id, text);
      const isEnNow = getLang() === 'en';
      onPulseChange?.(true);

      let totalMs = 0;
      let totalTokens = 0;
      outputEl.innerHTML = `
        <div class="trace-header">
          <span class="trace-live-dot" id="trace-live-dot"></span>
          <strong id="trace-status-text">${isEnNow ? 'EXECUTING PARADIGM TRACE…' : '正在按当前范式实时推演…'}</strong>
          <span class="trace-metrics" id="trace-metrics">0ms · 0 tok</span>
        </div>
        <ol class="trace-timeline" id="trace-timeline"></ol>
        <div class="trace-verdict" id="trace-verdict" hidden></div>
      `;

      const timelineEl = outputEl.querySelector('#trace-timeline');
      const metricsEl = outputEl.querySelector('#trace-metrics');
      const statusEl = outputEl.querySelector('#trace-status-text');
      const dotEl = outputEl.querySelector('#trace-live-dot');
      const verdictEl = outputEl.querySelector('#trace-verdict');

      plan.spans.forEach((span, idx) => {
        const delay = idx * 460 + 180;
        const tid = setTimeout(() => {
          if (myToken !== runToken) return;
          totalMs += span.latencyMs;
          totalTokens += span.tokens;
          metricsEl.textContent = `${totalMs}ms · ${totalTokens} tok`;

          const li = document.createElement('li');
          li.className = `trace-span is-${span.status}`;
          li.innerHTML = `
            <div class="trace-span-top">
              <span class="trace-phase-tag">${span.phase}</span>
              <span class="trace-span-meta">+${span.latencyMs}ms · ${span.tokens} tok</span>
            </div>
            <strong class="trace-span-title">${pick(span.title, span.titleEn)}</strong>
            <p class="trace-span-detail">${pick(span.detail, span.detailEn)}</p>
            <details class="trace-payload">
              <summary>${isEnNow ? 'Inspect span payload' : '查看 Span 原始 Trace 数据'}</summary>
              <pre><code>${span.payload}</code></pre>
            </details>
          `;
          timelineEl.appendChild(li);
          li.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });

          if (idx === plan.spans.length - 1) {
            dotEl.classList.add('is-done');
            statusEl.textContent = isEnNow ? `TRACE COMPLETE · ${plan.spans.length} SPANS` : `全链路追踪完成 · 共 ${plan.spans.length} 个 Span`;
            verdictEl.hidden = false;
            verdictEl.innerHTML = `
              <span>${isEnNow ? 'ARCHITECTURAL VERDICT' : '范式运行评估'}</span>
              <p>${pick(plan.verdict, plan.verdictEn)}</p>
            `;
            onPulseChange?.(false);
          }
        }, delay);
        timers.push(tid);
      });
    }

    runBtn.addEventListener('click', () => executeSimulation(inputEl.value));
    inputEl.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') executeSimulation(inputEl.value);
    });
    resetBtn.addEventListener('click', () => {
      stop();
      inputEl.value = '';
      outputEl.innerHTML = `
        <div class="sim-empty-state">
          <span>TRACE CONSOLE READY</span>
          <p>${getLang() === 'en' ? 'Enter a prompt or pick a sample to run.' : '输入任务或点击上方样例开始模拟。'}</p>
        </div>
      `;
    });
    container.querySelectorAll('[data-sim-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sample = quickSamples.find((s) => s.id === btn.dataset.simSample);
        if (!sample) return;
        const text = getLang() === 'en' ? sample.promptEn : sample.prompt;
        inputEl.value = text;
        executeSimulation(text);
      });
    });

    if (initialPrompt) {
      executeSimulation(initialPrompt);
    }
  }

  return { renderSimulatorUI, stop };
}
