import { modelFamilies } from './data/models.js';
import { getModelParamProfile, normalizeModelParams } from './data/model-params.js';
import { benchmarks, benchmarkScopeLabels } from './data/benchmarks.js';
import { getLang, onLangChange, pick, uiText } from './data/i18n.js';
import { runLiveChatStream, runSimulatedStream, extractPreviewMarkup } from './chat-engine.js';

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function estimateTokens(text) {
  return Math.max(1, Math.ceil(String(text || '').length * 0.45));
}

function buildSandboxPreviewSrcdoc(markup, type) {
  const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; font-src data:; media-src data:;">`;
  const bodyStyle = type === 'svg'
    ? 'margin:0;padding:8px;display:flex;justify-content:center;align-items:center;background:transparent;overflow:hidden;'
    : 'margin:0;padding:12px;background:transparent;overflow:auto;';
  const htmlDoc = `<!doctype html><html><head>${csp}<style>body{${bodyStyle}}</style></head><body>${markup}</body></html>`;
  return escapeHtml(htmlDoc);
}

function buildModelOptions() {
  return modelFamilies.map((m) => ({
    key: m.id,
    providerId: m.providerId,
    familyId: m.id,
    label: m.name,
    labelEn: m.nameEn,
    defaultModel: (m.apiModels && m.apiModels[0]) || m.lineup[0],
    apiModels: Array.isArray(m.apiModels) ? m.apiModels : [],
    supportsLive: m.authMode !== 'simulation_only',
    paramProfile: getModelParamProfile(m.id),
  }));
}

function getModelChoices(meta, cred, chosenModel) {
  const platformModels = Array.isArray(cred?.models) ? cred.models : [];
  const fallbackModels = Array.isArray(meta.apiModels) ? meta.apiModels : [];
  const base = platformModels.length > 0
    ? platformModels
    : fallbackModels.length > 0
      ? fallbackModels
      : [meta.defaultModel].filter(Boolean);
  return [...new Set([...base, chosenModel].filter(Boolean))];
}

function formatMessageText(text) {
  return escapeHtml(text).replace(/\n/g, '<br />');
}

export function createChatWorkbench({ vault, onOpenConnectModal, onNavigateModels } = {}) {
  const host = document.querySelector('#chat-workbench');
  if (!host) {
    return { openWith() {}, abortActiveStreams() {} };
  }

  const options = buildModelOptions();
  const casualBenchmarks = benchmarks.filter((b) => b.kind === 'casual');
  const sampleGroups = [
    { scope: 'model', items: casualBenchmarks.filter((b) => b.testScope === 'model') },
    { scope: 'harness', items: casualBenchmarks.filter((b) => b.testScope === 'harness') },
  ];

  function createSlot(key) {
    const meta = options.find((option) => option.key === key) || options[0];
    return { key: meta.key, customModel: '', ...normalizeModelParams(meta.paramProfile) };
  }

  let mode = 'single'; // 'single' | 'compare' | 'sim'
  let slotA = createSlot('claude-fable');
  let slotB = createSlot('deepseek-v4');
  let systemPrompt = '';
  let threads = { A: [], B: [] };
  let isStreaming = false;
  let activeControllers = [];
  let runEpoch = 0;

  function abortActiveStreams() {
    runEpoch += 1;
    activeControllers.forEach((c) => {
      try { c.abort(); } catch {}
    });
    activeControllers = [];
    isStreaming = false;
  }

  function resolveSlotConfig(slot) {
    const meta = options.find((o) => o.key === slot.key) || options[0];
    const cred = meta.providerId ? vault.getCredential(meta.providerId) : null;
    const credCustom = meta.key === 'openrouter' || meta.familyId !== 'grok-4' ? cred?.customModel : '';
    const chosenModel = (slot.customModel || credCustom || meta.defaultModel || '').trim();
    const hasKey = Boolean(cred?.apiKey) && meta.supportsLive;
    const params = normalizeModelParams(meta.paramProfile, slot);
    return { meta, cred, chosenModel, hasKey, params };
  }

  function renderTelemetry(msg) {
    if (!msg.telemetry) return '';
    const isEn = getLang() === 'en';
    const { ttftMs, elapsedMs, usage, simulated } = msg.telemetry;
    const tokTotal = usage?.totalTokens || ((usage?.promptTokens || 0) + (usage?.completionTokens || 0));
    const tps = elapsedMs && usage?.completionTokens
      ? Math.max(1, Math.round((usage.completionTokens / Math.max(0.05, elapsedMs / 1000)) * 10) / 10)
      : null;
    const parts = [];
    parts.push(`<span class="chat-mode-tag ${simulated ? 'is-sim' : 'is-live'}">${simulated ? (isEn ? 'SIMULATED' : '仿真推演') : (isEn ? 'LIVE API' : '真实响应')}</span>`);
    if (ttftMs !== undefined) parts.push(`TTFT ${ttftMs}ms`);
    if (elapsedMs !== undefined) parts.push(`${elapsedMs}ms`);
    if (tps) parts.push(`${tps} tok/s`);
    if (tokTotal) parts.push(`${tokTotal} tok (${usage.promptTokens || 0}↑ / ${usage.completionTokens || 0}↓)`);
    return `<div class="chat-telemetry">${parts.join(' · ')}</div>`;
  }

  function renderThreadColumn(paneId, slot) {
    const lang = getLang();
    const isEn = lang === 'en';
    const t = uiText[lang];
    const { meta, chosenModel, hasKey } = resolveSlotConfig(slot);
    const title = pick(meta.label, meta.labelEn);
    const list = threads[paneId];
    const willSimulate = mode === 'sim' || !hasKey;
    const statusBadge = willSimulate
      ? `<span class="chat-conn-pill is-sim">${isEn ? 'Simulation Mode' : '仿真模式 (无 Key)'}</span>`
      : `<span class="chat-conn-pill is-live">${isEn ? 'Live Key Ready' : '真实 Key 就绪'}</span>`;

    const msgsHtml = list.length === 0
      ? `
        <div class="chat-empty-pane">
          <p>${isEn
            ? `Ready to test ${escapeHtml(title)} (${escapeHtml(chosenModel)}). Type below or pick a quick sample prompt on the left.`
            : `已选 ${escapeHtml(title)}（${escapeHtml(chosenModel)}）。在下方输入对话，或点击左侧「快捷样例」发起测试。`}</p>
        </div>
      `
      : list.map((msg, idx) => {
        const isAssistant = msg.role === 'assistant';
        const preview = isAssistant && !msg.error ? extractPreviewMarkup(msg.content) : null;
        const showPreview = msg.showPreview !== false;
        return `
          <div class="chat-msg is-${msg.role} ${msg.error ? 'is-error' : ''}" data-msg-index="${idx}">
            <div class="chat-msg-head">
              <strong>${msg.role === 'user' ? (isEn ? 'YOU' : '你') : escapeHtml(msg.modelLabel)}</strong>
              ${msg.streaming ? `<span class="trace-live-dot"></span>` : ''}
            </div>
            <div class="chat-msg-body">${formatMessageText(msg.content || (msg.streaming ? '…' : ''))}</div>
            ${preview ? `
              <div class="chat-preview-block" data-preview-type="${preview.type}">
                <div class="chat-preview-bar">
                  <span>${preview.type === 'svg' ? 'SVG' : 'HTML'}${msg.streaming ? ' · LIVE' : ''}</span>
                  <button type="button" class="mini-action-btn is-sim" data-toggle-preview="${paneId}:${idx}">
                    ${showPreview ? (isEn ? 'Hide Preview' : '隐藏预览') : (isEn ? 'Live Preview' : '实时预览')}
                  </button>
                </div>
                ${showPreview ? `<div class="chat-preview-canvas"><iframe class="chat-preview-frame" sandbox="" referrerpolicy="no-referrer" srcdoc="${buildSandboxPreviewSrcdoc(preview.markup, preview.type)}" title="${preview.type === 'svg' ? 'SVG' : 'HTML'} Preview"></iframe></div>` : ''}
              </div>
            ` : ''}
            ${isAssistant ? renderTelemetry(msg) : ''}
          </div>
        `;
      }).join('');

    return `
      <div class="chat-pane" data-pane="${paneId}">
        <div class="chat-pane-head">
          <div>
            <strong>${paneId === 'A' ? (mode === 'compare' ? 'MODEL A · ' : '') : 'MODEL B · '}${escapeHtml(title)}</strong>
            <small>${escapeHtml(chosenModel)}</small>
          </div>
          <div class="chat-pane-actions">
            ${statusBadge}
            ${!hasKey && meta.supportsLive ? `
              <button type="button" class="mini-action-btn" data-chat-bind="${meta.key}">
                ${isEn ? 'Bind Key' : '去接入'}
              </button>
            ` : ''}
          </div>
        </div>
        <div class="chat-messages" id="chat-messages-${paneId}">${msgsHtml}</div>
      </div>
    `;
  }

  function renderSlotSelector(paneId, slot) {
    const lang = getLang();
    const isEn = lang === 'en';
    const credSummary = (opt) => {
      if (!opt.supportsLive) return isEn ? '[Sim]' : '[仿真]';
      const has = Boolean(opt.providerId && vault.getCredential(opt.providerId)?.apiKey);
      return has ? '✓' : '○';
    };
    const { meta, cred, chosenModel, params } = resolveSlotConfig(slot);
    const profile = meta.paramProfile;
    const modelChoices = getModelChoices(meta, cred, chosenModel);
    return `
      <div class="chat-slot-group">
        <label class="chat-field-label">${paneId === 'A' ? (mode === 'compare' ? 'Model A' : (isEn ? 'Target Model' : '测试模型')) : 'Model B'}</label>
        <select class="chat-select" data-slot-select="${paneId}">
          ${options.map((o) => `
            <option value="${o.key}" ${o.key === slot.key ? 'selected' : ''}>
              ${credSummary(o)} ${pick(o.label, o.labelEn)}
            </option>
          `).join('')}
        </select>
        <select class="chat-select" data-slot-model="${paneId}" aria-label="${isEn ? 'Model ID' : '模型 ID'}">
          ${modelChoices.map((modelId) => `<option value="${escapeHtml(modelId)}" ${modelId === chosenModel ? 'selected' : ''}>${escapeHtml(modelId)}</option>`).join('')}
        </select>
        <div class="chat-param-grid">
          <label class="chat-param-field">
            <span>Temp</span>
            <input type="range" min="${profile.minTemperature}" max="${profile.maxTemperature}" step="0.1" value="${params.temperature}" data-slot-temp="${paneId}" ${profile.supportsTemperature === false ? 'disabled' : ''} />
            <output data-slot-temp-out="${paneId}">${params.temperature}</output>
          </label>
          <label class="chat-param-field">
            <span>Max tok</span>
            <input type="number" min="1" max="${profile.maxTokenLimit}" step="1" value="${params.maxTokens}" data-slot-max="${paneId}" />
          </label>
        </div>
      </div>
    `;
  }

  function render() {
    const lang = getLang();
    const isEn = lang === 'en';
    const t = uiText[lang];
    document.querySelector('#chat-kicker').textContent = t.chatKicker;
    document.querySelector('#chat-title-main').textContent = t.chatTitleMain;
    document.querySelector('#chat-title-accent').textContent = t.chatTitleAccent;
    document.querySelector('#chat-subtitle').textContent = t.chatSubtitle;

    const currentPrompt = host.querySelector('#chat-prompt-input')?.value || '';

    host.innerHTML = `
      <div class="chat-layout">
        <aside class="chat-sidebar">
          <div class="chat-side-block">
            <p class="section-label">${isEn ? 'WORKBENCH MODE' : '模式切换'}</p>
            <div class="chat-mode-switch" role="group">
              <button type="button" class="${mode === 'single' ? 'active' : ''}" data-chat-mode="single">${t.chatModeSingle}</button>
              <button type="button" class="${mode === 'compare' ? 'active' : ''}" data-chat-mode="compare">${t.chatModeCompare}</button>
              <button type="button" class="${mode === 'sim' ? 'active' : ''}" data-chat-mode="sim">${t.chatModeSim}</button>
            </div>
          </div>

          <div class="chat-side-block">
            ${renderSlotSelector('A', slotA)}
            ${mode === 'compare' ? renderSlotSelector('B', slotB) : ''}
          </div>

          <div class="chat-side-block">
            <p class="section-label">${t.chatSampleLabel}</p>
            ${sampleGroups.map((group) => group.items.length > 0 ? `
              <div class="chat-sample-group">
                <p class="chat-sample-kind">${benchmarkScopeLabels[lang][group.scope]}</p>
                <div class="chat-samples-list">
                  ${group.items.map((b) => `
                    <button type="button" class="chat-sample-btn" data-chat-sample="${b.id}">
                      ${pick(b.title, b.titleEn)}
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : '').join('')}
          </div>

          <div class="chat-side-block">
            <label class="chat-field-label">${isEn ? 'System Prompt (Optional)' : 'System Prompt (可选)'}</label>
            <textarea id="chat-system-input" class="chat-textarea" rows="2" placeholder="${isEn ? 'e.g. Concise senior architect...' : '例如：你是严谨的架构师，直接给要点...'}">${escapeHtml(systemPrompt)}</textarea>
          </div>

          <div class="chat-side-actions">
            <button type="button" class="mini-action-btn" id="chat-clear-btn">${t.chatClearBtn}</button>
            <button type="button" class="mini-action-btn" id="chat-manage-keys-btn">${isEn ? 'Manage Keys' : '管理 Key / 额度'}</button>
          </div>
        </aside>

        <div class="chat-main">
          <div class="chat-panes ${mode === 'compare' ? 'is-compare' : ''}">
            ${renderThreadColumn('A', slotA)}
            ${mode === 'compare' ? renderThreadColumn('B', slotB) : ''}
          </div>
          <div class="chat-composer">
            <textarea id="chat-prompt-input" rows="2" placeholder="${isEn ? 'Ask any question, test coding prompts, or paste an SVG prompt... (Ctrl+Enter to send)' : '输入对话内容、对比测试题或 SVG 动图需求…（Ctrl/⌘ + Enter 发送）'}">${escapeHtml(currentPrompt)}</textarea>
            <div class="chat-composer-actions">
              ${isStreaming
                ? `<button type="button" class="sim-run-btn is-stop" id="chat-stop-btn">■ ${t.chatStopBtn}</button>`
                : `<button type="button" class="sim-run-btn" id="chat-send-btn">▶ ${t.chatRunBtn}</button>`}
            </div>
          </div>
        </div>
      </div>
    `;

    ['A', 'B'].forEach((paneId) => {
      const box = host.querySelector(`#chat-messages-${paneId}`);
      if (box) box.scrollTop = box.scrollHeight;
    });
  }

  function updatePaneDom(paneId) {
    const paneEl = host.querySelector(`[data-pane="${paneId}"]`);
    if (!paneEl) {
      render();
      return;
    }
    const slot = paneId === 'A' ? slotA : slotB;
    const temp = document.createElement('div');
    temp.innerHTML = renderThreadColumn(paneId, slot).trim();
    const freshPane = temp.firstElementChild;
    paneEl.replaceWith(freshPane);
    const box = freshPane.querySelector(`#chat-messages-${paneId}`);
    if (box) box.scrollTop = box.scrollHeight;
  }

  function patchStreamingDelta(paneId, msgIndex, msgObj) {
    const paneEl = host.querySelector(`[data-pane="${paneId}"]`);
    const msgEl = paneEl?.querySelector(`[data-msg-index="${msgIndex}"]`);
    const bodyEl = msgEl?.querySelector('.chat-msg-body');
    if (!bodyEl) {
      updatePaneDom(paneId);
      return;
    }
    bodyEl.innerHTML = formatMessageText(msgObj.content || '…');
    const preview = extractPreviewMarkup(msgObj.content);
    const block = msgEl.querySelector('.chat-preview-block');
    if (!preview) {
      block?.remove();
    } else if (!block || block.dataset.previewType !== preview.type) {
      updatePaneDom(paneId);
      return;
    } else {
      const frame = block.querySelector('.chat-preview-frame');
      if (frame) frame.srcdoc = buildSandboxPreviewSrcdoc(preview.markup, preview.type);
      const label = block.querySelector('.chat-preview-bar > span');
      if (label) label.textContent = `${preview.type === 'svg' ? 'SVG' : 'HTML'} · LIVE`;
    }
    const box = paneEl.querySelector(`#chat-messages-${paneId}`);
    if (box) box.scrollTop = box.scrollHeight;
  }

  async function runSinglePane(paneId, slot, promptText, controller, epoch) {
    const { meta, cred, chosenModel, hasKey, params } = resolveSlotConfig(slot);
    const useLive = mode !== 'sim' && hasKey;

    const priorHistory = threads[paneId]
      .filter((m) => !m.error && !m.streaming)
      .map((m) => ({ role: m.role, content: m.content }));

    const historyMessages = [];
    if (systemPrompt.trim()) {
      historyMessages.push({ role: 'system', content: systemPrompt.trim() });
    }
    priorHistory.forEach((m) => historyMessages.push(m));
    historyMessages.push({ role: 'user', content: promptText });

    threads[paneId].push({ role: 'user', content: promptText });
    const assistantMsg = {
      role: 'assistant',
      modelLabel: `${pick(meta.label, meta.labelEn)} · ${chosenModel}`,
      content: '',
      streaming: true,
      showPreview: true,
      error: false,
      telemetry: null,
    };
    const msgIndex = threads[paneId].push(assistantMsg) - 1;
    updatePaneDom(paneId);

    const startedAt = performance.now();
    let ttftMs;
    let lastRateLimit = null;

    const finalize = (extra = {}) => {
      assistantMsg.streaming = false;
      const elapsedMs = Math.round(performance.now() - startedAt);
      const usage = extra.usage || assistantMsg.telemetry?.usage || (useLive
        ? {
            promptTokens: estimateTokens(promptText),
            completionTokens: estimateTokens(assistantMsg.content),
            totalTokens: estimateTokens(promptText) + estimateTokens(assistantMsg.content),
          }
        : null);
      assistantMsg.telemetry = {
        ttftMs: ttftMs ?? elapsedMs,
        elapsedMs,
        usage,
        simulated: Boolean(extra.simulated),
      };
      if (useLive && meta.providerId) {
        vault.recordChatUsage(meta.providerId, {
          promptTokens: usage?.promptTokens || 0,
          completionTokens: usage?.completionTokens || 0,
          rateLimit: lastRateLimit,
        });
      }
      if (epoch === runEpoch) updatePaneDom(paneId);
    };

    const handleAbort = () => {
      assistantMsg.streaming = false;
      if (!assistantMsg.content.endsWith('[已中止]')) {
        assistantMsg.content += assistantMsg.content ? '\n[已中止]' : '[已中止]';
      }
      updatePaneDom(paneId);
    };

    if (!useLive) {
      await runSimulatedStream({
        modelLabel: `${pick(meta.label, meta.labelEn)} (${chosenModel})`,
        familyId: meta.familyId,
        prompt: promptText,
        signal: controller.signal,
        onDelta: (chunk) => {
          if (epoch !== runEpoch) return;
          if (ttftMs === undefined) ttftMs = Math.round(performance.now() - startedAt);
          assistantMsg.content += chunk;
          patchStreamingDelta(paneId, msgIndex, assistantMsg);
        },
        onUsage: (u) => {
          assistantMsg.telemetry = { ...assistantMsg.telemetry, usage: u, simulated: true };
        },
        onDone: ({ usage }) => finalize({ usage, simulated: true }),
        onAbort: handleAbort,
      });
      return;
    }

    await runLiveChatStream({
      providerId: meta.providerId,
      region: cred?.region,
      apiKey: cred.apiKey,
      model: chosenModel,
      messages: historyMessages,
      temperature: params.temperature,
      maxTokens: params.maxTokens,
      signal: controller.signal,
      onDelta: (chunk) => {
        if (epoch !== runEpoch) return;
        if (ttftMs === undefined) ttftMs = Math.round(performance.now() - startedAt);
        assistantMsg.content += chunk;
        patchStreamingDelta(paneId, msgIndex, assistantMsg);
      },
      onRateLimit: (rl) => {
        lastRateLimit = rl;
      },
      onUsage: (u) => {
        assistantMsg.telemetry = { ...assistantMsg.telemetry, usage: u, simulated: false };
      },
      onError: (msg) => {
        assistantMsg.error = true;
        assistantMsg.streaming = false;
        assistantMsg.content = `Error: ${msg}`;
        if (epoch === runEpoch) updatePaneDom(paneId);
      },
      onAbort: handleAbort,
      onDone: ({ usage }) => {
        if (!assistantMsg.error) finalize({ usage, simulated: false });
      },
    });
  }

  async function handleSend() {
    const input = host.querySelector('#chat-prompt-input');
    const text = (input?.value || '').trim();
    if (!text || isStreaming) return;
    input.value = '';
    abortActiveStreams();
    const myEpoch = runEpoch;
    isStreaming = true;
    render();
    const freshInput = host.querySelector('#chat-prompt-input');
    if (freshInput) freshInput.value = '';

    const ctrlA = new AbortController();
    activeControllers = [ctrlA];
    const tasks = [runSinglePane('A', slotA, text, ctrlA, myEpoch)];
    if (mode === 'compare') {
      const ctrlB = new AbortController();
      activeControllers.push(ctrlB);
      tasks.push(runSinglePane('B', slotB, text, ctrlB, myEpoch));
    }

    await Promise.allSettled(tasks);
    if (myEpoch === runEpoch) {
      isStreaming = false;
      activeControllers = [];
      render();
    }
  }

  host.addEventListener('click', (event) => {
    const modeBtn = event.target.closest('[data-chat-mode]');
    if (modeBtn) {
      abortActiveStreams();
      mode = modeBtn.dataset.chatMode;
      render();
      return;
    }

    const sampleBtn = event.target.closest('[data-chat-sample]');
    if (sampleBtn) {
      const item = benchmarks.find((b) => b.id === sampleBtn.dataset.chatSample);
      const box = host.querySelector('#chat-prompt-input');
      if (item && box) {
        box.value = pick(item.prompt, item.promptEn);
        box.focus();
      }
      return;
    }

    const bindBtn = event.target.closest('[data-chat-bind]');
    if (bindBtn) {
      onOpenConnectModal?.(bindBtn.dataset.chatBind);
      return;
    }

    const togglePreviewBtn = event.target.closest('[data-toggle-preview]');
    if (togglePreviewBtn) {
      const [paneId, idxStr] = togglePreviewBtn.dataset.togglePreview.split(':');
      const msg = threads[paneId]?.[Number(idxStr)];
      if (msg) {
        msg.showPreview = msg.showPreview === false;
        updatePaneDom(paneId);
      }
      return;
    }

    if (event.target.closest('#chat-send-btn')) {
      handleSend();
      return;
    }
    if (event.target.closest('#chat-stop-btn')) {
      abortActiveStreams();
      render();
      return;
    }
    if (event.target.closest('#chat-clear-btn')) {
      abortActiveStreams();
      threads = { A: [], B: [] };
      render();
      return;
    }
    if (event.target.closest('#chat-manage-keys-btn')) {
      onNavigateModels?.();
    }
  });

  host.addEventListener('change', (event) => {
    const modelSelect = event.target.closest('[data-slot-model]');
    if (modelSelect) {
      const pane = modelSelect.dataset.slotModel;
      if (pane === 'A') slotA.customModel = modelSelect.value;
      else slotB.customModel = modelSelect.value;
      return;
    }
    const selectEl = event.target.closest('[data-slot-select]');
    if (selectEl) {
      abortActiveStreams();
      const pane = selectEl.dataset.slotSelect;
      if (pane === 'A') slotA = createSlot(selectEl.value);
      else slotB = createSlot(selectEl.value);
      const providerId = options.find((option) => option.key === selectEl.value)?.providerId;
      if (providerId) vault.refreshModels?.(providerId);
      render();
    }
  });

  host.addEventListener('input', (event) => {
    if (event.target.id === 'chat-system-input') {
      systemPrompt = event.target.value;
      return;
    }
    const tempInput = event.target.closest('[data-slot-temp]');
    if (tempInput) {
      const pane = tempInput.dataset.slotTemp;
      const slot = pane === 'A' ? slotA : slotB;
      const meta = options.find((option) => option.key === slot.key) || options[0];
      const params = normalizeModelParams(meta.paramProfile, { ...slot, temperature: Number(tempInput.value) });
      slot.temperature = params.temperature;
      const out = host.querySelector(`[data-slot-temp-out="${pane}"]`);
      if (out) out.textContent = String(params.temperature);
      return;
    }
    const maxInput = event.target.closest('[data-slot-max]');
    if (maxInput) {
      const pane = maxInput.dataset.slotMax;
      const slot = pane === 'A' ? slotA : slotB;
      const meta = options.find((option) => option.key === slot.key) || options[0];
      const params = normalizeModelParams(meta.paramProfile, { ...slot, maxTokens: Number(maxInput.value) });
      slot.maxTokens = params.maxTokens;
    }
  });

  host.addEventListener('keydown', (event) => {
    if (event.target.id === 'chat-prompt-input' && (event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      handleSend();
    }
  });

  vault?.onChange(() => {
    if (!document.querySelector('#chat-view')?.hidden && !isStreaming) {
      render();
    }
  });
  onLangChange(render);

  render();

  return {
    openWith({ familyId, prompt, nextMode } = {}) {
      abortActiveStreams();
      if (nextMode) mode = nextMode;
      if (familyId && options.some((o) => o.key === familyId)) {
        slotA = createSlot(familyId);
      }
      const providerIds = new Set([slotA, slotB].map((slot) => options.find((option) => option.key === slot.key)?.providerId).filter(Boolean));
      providerIds.forEach((providerId) => vault.refreshModels?.(providerId));
      render();
      if (prompt) {
        const box = host.querySelector('#chat-prompt-input');
        if (box) box.value = prompt;
      }
    },
    abortActiveStreams,
  };
}
