import { benchmarks, benchmarkTypeFilters, benchmarkScenarioFilters, benchmarkScopeLabels } from './data/benchmarks.js';
import { skills, skillCategories, papers, paperCategories } from './data/ecosystem.js';
import { buildSkillCreatorCopyText } from './data/anthropic-skill-creator.js';
import { buildAnthropicSkillCopyText } from './data/anthropic-official-skills.js';
import { modelFamilies, modelCategories } from './data/models.js';
import { perks, perkCategories, getPerkStatus } from './data/perks.js';
import { paradigms } from './data/paradigms.js';
import { renderToolLogo } from './data/logos.js';
import { getLang, onLangChange, pick, uiText } from './data/i18n.js';
import { buildQuotaMeters, formatQuotaError, formatQuotaSummary } from './quota-format.js';
import { getPerksSyncDelay } from './perks-sync.js';

function copyTextWithFeedback(button, text) {
  const original = button.textContent;
  const doneLabel = uiText[getLang()].copiedBtn;
  navigator.clipboard?.writeText(text).catch(() => {});
  button.textContent = doneLabel;
  button.classList.add('is-copied');
  setTimeout(() => {
    button.classList.remove('is-copied');
    button.textContent = original;
  }, 1500);
}

function renderBeforeAfterCompare(skill, expanded = false) {
  if (!skill.before && !skill.after) return '';
  const isEn = getLang() === 'en';
  const beforeText = pick(skill.before, skill.beforeEn);
  const afterText = pick(skill.after, skill.afterEn);
  const samplePrompt = pick(skill.samplePrompt, skill.samplePromptEn);
  const matchedBench = benchmarks.find((b) => b.id === skill.sampleBenchmarkId);
  const paradigmId = matchedBench?.paradigmId || 'evaluator';

  return `
    <div class="skill-compare-box ${expanded ? 'is-expanded' : ''}">
      <div class="skill-compare-head">
        <span class="compare-kicker">${isEn ? 'BEFORE vs AFTER SKILL' : '挂载前 / 挂载后 效果对比'}</span>
        ${samplePrompt ? `
          <button type="button" class="compare-sim-btn" data-simulate-prompt="${encodeURIComponent(samplePrompt)}" data-simulate-paradigm="${paradigmId}">
            ▶ ${isEn ? 'Simulate Sample' : '用样例模拟效果'}
          </button>
        ` : ''}
      </div>
      ${samplePrompt ? `<p class="compare-sample-ref">${isEn ? 'Sample:' : '测试样例：'}“${samplePrompt}”</p>` : ''}
      <div class="skill-compare-grid">
        <div class="compare-col is-before">
          <div class="compare-col-top">
            <span>BEFORE · ${isEn ? 'Raw Agent' : '使用前（裸跑）'}</span>
            ${skill.beforeMetric ? `<i>${skill.beforeMetric}</i>` : ''}
          </div>
          <p>${beforeText}</p>
        </div>
        <div class="compare-col is-after">
          <div class="compare-col-top">
            <span>AFTER · + ${skill.name}</span>
            ${skill.afterMetric ? `<i>${skill.afterMetric}</i>` : ''}
          </div>
          <p>${afterText}</p>
        </div>
      </div>
    </div>
  `;
}

function renderSkillSource(skill, isEn) {
  if (!skill.source) return '';
  const source = skill.source;
  return `
    <div class="skill-source-box">
      <div class="skill-source-head">
        <span>${isEn ? 'OFFICIAL SOURCE' : '官方出处'}</span>
        <a href="${source.originalUrl}" target="_blank" rel="noopener noreferrer">${isEn ? 'Pinned original' : '固定版本原文'} ↗</a>
      </div>
      <p><strong>${source.publisher}</strong> · <code>${source.path}</code></p>
      <p class="skill-source-meta">commit <code>${source.commit.slice(0, 7)}</code> · ${source.commitDate} · ${source.license}</p>
      <p class="skill-source-note">${isEn ? source.translationNoteEn : source.translationNote}</p>
    </div>
  `;
}

function renderSkillBilingualGuide(skill, isEn) {
  if (!skill.guide?.length) return '';
  return `
    <section class="skill-bilingual" aria-label="${isEn ? 'Bilingual skill guide' : 'Skill 中英对照指南'}">
      <div class="skill-bilingual-heading">
        <div>
          <p class="section-label">${isEn ? 'EMBEDDED GUIDE' : '内嵌对照指南'}</p>
          <h3>${isEn ? 'Official core guide · English / 中文' : '官方核心指南 · English / 中文'}</h3>
        </div>
        <button type="button" class="mini-action-btn" data-copy-skill-guide="${skill.id}">${isEn ? 'Copy bilingual guide' : '复制中英对照'}</button>
      </div>
      ${skill.guide.map((section, index) => `
        <article class="skill-bilingual-section">
          <div class="skill-bilingual-title">
            <span>${String(index + 1).padStart(2, '0')}</span>
            <h4>${section.title}</h4>
            <p>${section.titleEn}</p>
          </div>
          <div class="skill-bilingual-grid">
            <div class="skill-bilingual-col is-en">
              <span class="skill-lang-label">EN · ${isEn ? 'Official excerpt' : '官方原文摘录'}</span>
              <p>${section.en}</p>
            </div>
            <div class="skill-bilingual-col is-zh">
              <span class="skill-lang-label">中文 · ${isEn ? 'Learning translation' : '学习用译文'}</span>
              <p>${section.zh}</p>
            </div>
          </div>
        </article>
      `).join('')}
    </section>
  `;
}

function escapeAttr(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatQuotaPill(item, cred, lang) {
  const isEn = lang === 'en';
  if (item.authMode === 'simulation_only') {
    return { cls: 'is-sim', text: isEn ? 'Simulation Only' : '仅离线推演' };
  }
  if (!cred?.apiKey) {
    return { cls: 'is-idle', text: isEn ? 'Unbound · Click to Bind' : '未接入 · 点击绑 Key' };
  }
  const q = cred.quota;
  if (q && q.valid === false) {
    return { cls: 'is-warn', text: formatQuotaError(q, lang) };
  }
  if (q?.valid) {
    const hasMeters = buildQuotaMeters(q, lang).length > 0;
    return { cls: 'is-live', text: hasMeters ? (isEn ? 'Synced' : '已同步') : formatQuotaSummary(q, lang) };
  }
  return { cls: 'is-live', text: isEn ? 'Key Saved Locally' : '已存本地 Key' };
}

function renderQuotaMeters(quota, lang) {
  const meters = buildQuotaMeters(quota, lang);
  if (meters.length === 0) return '';
  return `<div class="quota-meter-list">${meters.map((meter) => {
    const tone = meter.limited ? 'is-danger' : (meter.percent !== null && meter.percent >= 80 ? 'is-warn' : '');
    const width = meter.unlimited ? 100 : Math.max(0, Math.min(100, meter.percent || 0));
    const value = meter.unlimited ? '∞' : (meter.percent === null ? '—' : `${Math.round(meter.percent)}%`);
    return `<div class="quota-meter-row ${tone}">
      <span class="quota-meter-label">${escapeAttr(meter.label)}</span>
      <span class="quota-meter-track" role="progressbar" aria-label="${escapeAttr(meter.label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${meter.unlimited ? 100 : Math.round(width)}"><i style="width:${width}%"></i></span>
      <span class="quota-meter-value">${value}</span>
    </div>`;
  }).join('')}</div>`;
}

function renderQuotaDetails(cred, lang) {
  const q = cred?.quota;
  if (!q?.valid) return '';
  const meters = renderQuotaMeters(q, lang);
  const balance = q.balance !== null && q.balance !== undefined
    ? `<span class="quota-balance-line">${lang === 'en' ? 'Balance' : '余额'} ${escapeAttr(q.balance)} ${escapeAttr(q.currency || '')}</span>`
    : '';
  const resetCards = q.resetCards !== null && q.resetCards !== undefined
    ? `<span class="quota-balance-line">${lang === 'en' ? 'Reset cards' : '重置卡'} ${escapeAttr(q.resetCards)}</span>`
    : '';
  return meters || balance || resetCards ? `<div class="model-quota-details">${meters}${balance}${resetCards}</div>` : '';
}

export function createAtlasModules({
  vault,
  onJumpParadigm,
  onSimulateBenchmark,
  onOpenPaperReader,
  onOpenSharedDrawer,
  onOpenChat,
} = {}) {
  const modal = document.querySelector('#tool-modal');
  const detail = document.querySelector('#tool-detail-content');
  let modelCat = 'all';
  let perkCat = 'all';
  let benchType = 'all';
  let benchScenario = 'all';
  let ecoCat = 'all';
  let paperCat = 'all';
  let activeDrawer = null;
  let perksSyncState = {
    loading: false,
    lastSyncedAt: null,
    nextSyncAt: null,
    intervalHours: 3,
    liveSynced: false,
    freeModels: [],
    perks: null,
    error: null,
  };
  let perksSyncTimer = null;

  function schedulePerksSync() {
    if (perksSyncTimer) clearTimeout(perksSyncTimer);
    const delay = perksSyncState.error ? 60_000 : getPerksSyncDelay(perksSyncState.nextSyncAt);
    perksSyncTimer = setTimeout(() => {
      perksSyncTimer = null;
      syncLivePerks({ refresh: Boolean(perksSyncState.error) || !perksSyncState.liveSynced }).catch(() => {});
    }, delay);
  }

  async function syncLivePerks({ refresh = false } = {}) {
    if (perksSyncState.loading || typeof fetch !== 'function') return;
    if (perksSyncTimer) clearTimeout(perksSyncTimer);
    perksSyncTimer = null;
    perksSyncState = { ...perksSyncState, loading: true, error: null };
    renderPerks();
    try {
      const res = await fetch(`/api/perks${refresh ? '?refresh=1' : ''}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      perksSyncState = {
        loading: false,
        lastSyncedAt: json.lastSyncedAt || new Date().toISOString(),
        nextSyncAt: json.nextSyncAt || null,
        intervalHours: json.intervalHours || 3,
        liveSynced: Boolean(json.liveSynced),
        freeModels: Array.isArray(json.freeModels) ? json.freeModels : [],
        perks: Array.isArray(json.perks) ? json.perks : null,
        error: json.syncError || null,
      };
    } catch (err) {
      perksSyncState = { ...perksSyncState, loading: false, error: err?.message || 'Offline' };
    }
    schedulePerksSync();
    renderPerks();
    if (!modal.hidden && activeDrawer?.type === 'perk') {
      openPerkDrawer(activeDrawer.id);
    }
  }

  const modelLogoMap = {
    'gemini-4': 'gemini',
    'glm-5': 'zhipu',
    'kimi-k3': 'kimi',
    'doubao-seed': 'doubao-work',
    'step-5': 'stepcode',
  };

  function renderModelsVaultBar() {
    const bar = document.querySelector('#models-vault-bar');
    if (!bar || !vault) return;
    const lang = getLang();
    const isEn = lang === 'en';
    const t = uiText[lang];
    const summary = vault.getSummary();
    const orCred = vault.getCredential('openrouter');
    const dsCred = vault.getCredential('deepseek');
    const kmCred = vault.getCredential('kimi');

    const chips = [
      `<span class="vault-stat-chip"><b>${t.vaultConnectedLabel}</b> ${summary.connectedCount}</span>`,
      `<span class="vault-stat-chip"><b>${t.vaultSessionTokensLabel}</b> ${summary.sessionTokens.toLocaleString()}</span>`,
    ];
    if (orCred?.quota?.balance !== undefined && orCred.quota.balance !== null) {
      chips.push(`<span class="vault-stat-chip is-live">OpenRouter $${escapeAttr(orCred.quota.balance)}</span>`);
    }
    if (dsCred?.quota?.balance !== undefined && dsCred.quota.balance !== null) {
      chips.push(`<span class="vault-stat-chip is-live">DeepSeek ¥${escapeAttr(dsCred.quota.balance)}</span>`);
    }
    if (kmCred?.quota?.balance !== undefined && kmCred.quota.balance !== null) {
      chips.push(`<span class="vault-stat-chip is-live">Kimi ¥${escapeAttr(kmCred.quota.balance)}</span>`);
    }

    bar.innerHTML = `
      <div class="vault-bar-stats">${chips.join('')}</div>
      <div class="vault-bar-actions">
        <button type="button" class="mini-action-btn is-sim" id="vault-or-oauth-btn">${t.vaultConnectOpenRouterBtn}</button>
        <button type="button" class="mini-action-btn" id="vault-refresh-all-btn">${t.vaultRefreshAllBtn}</button>
        <button type="button" class="mini-action-btn" id="vault-export-btn">${t.vaultExportBtn}</button>
        <button type="button" class="mini-action-btn" id="vault-import-btn">${isEn ? 'Import' : '导入'}</button>
        <input type="file" id="vault-import-input" accept="application/json" hidden />
        ${summary.connectedCount > 0 ? `<button type="button" class="mini-action-btn" id="vault-clear-btn">${t.vaultClearBtn}</button>` : ''}
      </div>
    `;
  }

  function renderModels() {
    const lang = getLang();
    const t = uiText[lang];
    const cats = modelCategories[lang];
    document.querySelector('#models-kicker').textContent = t.modelsKicker;
    document.querySelector('#models-title-main').textContent = t.modelsTitleMain;
    document.querySelector('#models-title-accent').textContent = t.modelsTitleAccent;
    document.querySelector('#models-subtitle').textContent = t.modelsSubtitle;
    renderModelsVaultBar();

    document.querySelector('#models-filters').innerHTML = Object.entries(cats).map(([k, v]) => `
      <button class="${modelCat === k ? 'active' : ''}" data-model-cat="${k}" aria-pressed="${modelCat === k}">${v}</button>
    `).join('');

    const list = modelFamilies.filter((m) => {
      if (modelCat === 'all') return true;
      if (modelCat === 'proxy') return m.accessType === 'proxy';
      if (modelCat === 'direct') return m.accessType === 'direct';
      if (modelCat === 'quota') {
        const cred = m.providerId && vault ? vault.getCredential(m.providerId) : null;
        return cred && cred.quota && cred.quota.valid;
      }
      if (modelCat === 'open') return m.openWeight;
      return m.region === modelCat;
    });
    document.querySelector('#models-count').textContent = `${String(list.length).padStart(2, '0')} FAMILIES`;

    document.querySelector('#models-grid').innerHTML = list.map((item) => {
      const name = pick(item.name, item.nameEn);
      const logoKey = modelLogoMap[item.id] || item.logoId;
      const cred = item.providerId && vault ? vault.getCredential(item.providerId) : null;
      const pill = formatQuotaPill(item, cred, lang);
      return `
        <article class="model-card" style="--tool-color: ${item.color}" data-model-id="${item.id}">
          <div class="tool-card-top">
            <span class="tool-mark tool-logo-box" aria-hidden="true">${renderToolLogo(logoKey, item.vendor.slice(0, 2))}</span>
            <span class="tool-top-right">
              <span class="tool-chip ${item.accessType === 'proxy' ? 'tool-chip-oss' : ''}">${item.accessType === 'proxy' ? (lang === 'en' ? 'PROXY' : '模型代理') : (lang === 'en' ? 'DIRECT' : '厂商直连')}</span>
              <span class="tool-chip">CTX ${item.context}</span>
            </span>
          </div>
          <div class="model-card-head">
            <p class="model-vendor">${item.vendor}</p>
            <h3>${name}</h3>
          </div>
          <div class="model-quota-row">
            <span class="model-quota-pill ${pill.cls}">${escapeAttr(pill.text)}</span>
            ${renderQuotaDetails(cred, lang)}
          </div>
          <div class="model-chip-list">
            ${item.lineup.slice(0, 3).map((m) => `<span class="model-support-chip">${m}</span>`).join('')}
          </div>
          <div class="model-card-footer">
            <div class="model-card-actions">
              ${item.authMode !== 'simulation_only'
                ? `<button type="button" class="mini-action-btn" data-connect-model="${item.id}">${t.vaultConnectBtn}</button>`
                : ''}
              <button type="button" class="mini-action-btn is-sim" data-chat-model="${item.id}">${t.vaultOpenChatBtn}</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderPerks() {
    const lang = getLang();
    const isEn = lang === 'en';
    const t = uiText[lang];
    const cats = perkCategories[lang];
    document.querySelector('#perks-kicker').textContent = t.perksKicker;
    document.querySelector('#perks-title-main').textContent = t.perksTitleMain;
    document.querySelector('#perks-title-accent').textContent = t.perksTitleAccent;
    document.querySelector('#perks-subtitle').textContent = t.perksSubtitle;

    const syncBar = document.querySelector('#perks-sync-bar');
    if (syncBar) {
      const syncedLabel = perksSyncState.lastSyncedAt
        ? new Date(perksSyncState.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '--:--';
      const nextSyncLabel = perksSyncState.nextSyncAt
        ? new Date(perksSyncState.nextSyncAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '--:--';
      const statusText = perksSyncState.loading
        ? (isEn ? 'Syncing live perks catalog...' : '正在巡检最新福利与 :free 模型...')
        : perksSyncState.liveSynced
          ? (isEn
            ? `3h Server Sync Active · Last ${syncedLabel} · Next ${nextSyncLabel} · ${perksSyncState.freeModels.length} live :free models`
            : `后端 ${perksSyncState.intervalHours}h 定时巡检 · 最近 ${syncedLabel} · 下次 ${nextSyncLabel} · 已核实 ${perksSyncState.freeModels.length} 个 :free 模型`)
          : (isEn
            ? `Local Verified Catalog (Sync Standby · ${escapeAttr(perksSyncState.error || 'Static')})`
            : `已加载本地核验档（实时同步待机：${escapeAttr(perksSyncState.error || 'Static')}）`);
      syncBar.innerHTML = `
        <span class="perks-sync-status">${statusText}</span>
        <button type="button" class="mini-action-btn" id="perks-sync-btn" ${perksSyncState.loading ? 'disabled' : ''}>
          ${t.perksSyncRefresh}
        </button>
      `;
    }

    document.querySelector('#perks-filters').innerHTML = Object.entries(cats).map(([k, v]) => `
      <button class="${perkCat === k ? 'active' : ''}" data-perk-cat="${k}" aria-pressed="${perkCat === k}">${v}</button>
    `).join('');

    const sourceList = perksSyncState.perks || perks;
    const list = sourceList.filter((p) => perkCat === 'all' || p.category === perkCat);
    document.querySelector('#perks-count').textContent = `${String(list.length).padStart(2, '0')} 个活动`;

    document.querySelector('#perks-grid').innerHTML = list.map((perk) => {
      const status = perk.serverStatus || getPerkStatus(perk);
      const statusText = lang === 'en' ? status.en : status.zh;
      const title = pick(perk.title, perk.titleEn);
      const reward = pick(perk.reward, perk.rewardEn);
      const platform = pick(perk.platform, perk.platformEn);
      const validFrom = pick(perk.validFrom, perk.validFromEn);
      const validUntil = pick(perk.validUntil, perk.validUntilEn);
      const evidence = pick(perk.evidence, perk.evidenceEn);
      const liveModels = Array.isArray(perk.liveFreeModels) ? perk.liveFreeModels : [];

      return `
        <article class="perk-card" style="--tool-color: ${perk.color}" data-perk-id="${perk.id}">
          <div class="tool-card-top">
            <span class="tool-mark tool-logo-box" aria-hidden="true">${renderToolLogo(perk.logoId, 'PK')}</span>
            <span class="tool-top-right">
              <span class="perk-status-pill is-${status.code}">${statusText}</span>
            </span>
          </div>
          <div class="perk-card-head">
            <p class="perk-badge-kicker">${pick(perk.badge, perk.badgeEn)}</p>
            <h3>${title}</h3>
            <p class="perk-reward-figure">${reward}</p>
          </div>
          <dl class="perk-meta-list">
            <div><dt>${t.perkPlatformLabel}</dt><dd>${platform}</dd></div>
            <div><dt>${t.perkValidityLabel}</dt><dd><code>${validFrom}</code> → <code>${validUntil}</code></dd></div>
          </dl>
          ${liveModels.length > 0 ? `
            <div class="perk-free-pills">
              ${liveModels.slice(0, 6).map((id) => `<span class="model-support-chip">${escapeAttr(id)}</span>`).join('')}
            </div>
          ` : ''}
          ${perk.proofImage ? `
            <figure class="perk-proof-thumb">
              <img src="${perk.proofImage}" alt="${title}" loading="lazy" />
              <figcaption>${lang === 'en' ? 'Verified in-app screenshot' : '实拍活动弹窗凭证（点击查看高清详情）'}</figcaption>
            </figure>
          ` : ''}
          <div class="perk-evidence-note">
            <span>${t.perkEvidenceLabel}</span>
            <p>${evidence}</p>
          </div>
          <div class="eco-card-footer">
            <a class="mini-action-btn" href="${perk.sourceUrl}" target="_blank" rel="noopener noreferrer">${t.perkSourceBtn}</a>
            <button type="button" class="bench-detail-trigger" data-open-perk="${perk.id}">
              <span>${lang === 'en' ? 'Details' : '领取详情'}</span>
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderBenchmarks() {
    const lang = getLang();
    const t = uiText[lang];
    const typeFilters = benchmarkTypeFilters[lang];
    const scenarioFilters = benchmarkScenarioFilters[lang];

    document.querySelector('#bench-kicker').textContent = t.benchKicker;
    document.querySelector('#bench-title-main').textContent = t.benchTitleMain;
    document.querySelector('#bench-title-accent').textContent = t.benchTitleAccent;
    document.querySelector('#bench-subtitle').textContent = t.benchSubtitle;

    document.querySelector('#bench-filters').innerHTML = Object.entries(typeFilters).map(([k, v]) => `
      <button class="${benchType === k ? 'active' : ''}" data-bench-type="${k}" aria-pressed="${benchType === k}">${v}</button>
    `).join('');

    document.querySelector('#bench-scenarios').innerHTML = Object.entries(scenarioFilters).map(([k, v]) => `
      <button class="${benchScenario === k ? 'active' : ''}" data-bench-scenario="${k}" aria-pressed="${benchScenario === k}">${v}</button>
    `).join('');

    const list = benchmarks.filter((b) => {
      const okType = benchType === 'all' || b.kind === benchType;
      const okScenario = benchScenario === 'all' || b.scenario === benchScenario;
      return okType && okScenario;
    });
    document.querySelector('#bench-count').textContent = `${String(list.length).padStart(2, '0')} ITEMS`;

    document.querySelector('#bench-grid').innerHTML = list.map((item) => {
      const title = pick(item.title, item.titleEn);
      const pLabel = pick(item.paradigmLabel, item.paradigmLabelEn);
      const scenarioLabel = scenarioFilters[item.scenario] || '';
      const isOfficial = item.kind === 'official';

      if (item.kind === 'sample') {
        const prompt = pick(item.prompt, item.promptEn);
        return `
          <article class="bench-card is-sample" style="--tool-color: ${item.color}" data-bench-id="${item.id}">
            <div class="bench-card-head">
              <span class="bench-type-tag is-sample">${t.benchTypeSample} · ${item.code}</span>
              <span class="bench-scenario-pill">${scenarioLabel}</span>
            </div>
            <h3 class="bench-card-title">${title}</h3>
            <blockquote class="bench-prompt-box sample-prompt-box">“${prompt}”</blockquote>
            <div class="sample-media-block">
              <p class="section-label">${t.benchReferenceLabel}</p>
              ${item.references?.length ? `
                <div class="sample-reference-strip">
                  ${item.references.map((ref) => `
                    <figure class="sample-reference-item">
                      <img src="${ref.url}" alt="${pick(ref.label, ref.labelEn)}" loading="lazy" />
                      <figcaption>${pick(ref.label, ref.labelEn)}</figcaption>
                    </figure>
                  `).join('')}
                </div>
              ` : `<p class="sample-empty-media">${lang === 'en' ? 'No reference asset — text-to-video sample.' : '无参考素材 — 纯文生视频样例。'}</p>`}
            </div>
            <div class="sample-media-block">
              <p class="section-label">${t.benchOutputLabel}</p>
              <video class="sample-output-video" controls preload="none" playsinline src="${item.outputUrl}"></video>
            </div>
            <div class="bench-card-actions">
              <button type="button" class="mini-action-btn" data-copy-prompt="${item.id}">${t.copyBtn}</button>
              <div class="bench-right-actions">
                <a class="eco-ext-link" href="${item.officialUrl}" target="_blank" rel="noopener noreferrer">${t.benchOfficialDocBtn}</a>
                <button type="button" class="bench-detail-trigger" data-open-bench="${item.id}">${t.benchSampleDetailBtn}</button>
              </div>
            </div>
          </article>
        `;
      }

      if (isOfficial) {
        const metric = pick(item.metric, item.metricEn);
        const evalMethod = pick(item.evalMethod, item.evalMethodEn);
        return `
          <article class="bench-card is-official" style="--tool-color: ${item.color}" data-bench-id="${item.id}">
            <div class="bench-card-head">
              <span class="bench-type-tag is-official">${t.benchTypeOfficial} · ${item.org}</span>
              <span class="bench-scenario-pill">${scenarioLabel}</span>
            </div>
            <h3 class="bench-card-title">${title}</h3>
            <div class="bench-official-metric">
              <span>${t.benchOfficialMetric}</span>
              <strong>${metric}</strong>
            </div>
            <p class="bench-official-method">${evalMethod}</p>
            <div class="bench-card-actions">
              <a class="mini-action-btn" href="${item.officialUrl}" target="_blank" rel="noopener noreferrer">${t.benchOfficialBtn}</a>
              <div class="bench-right-actions">
                <button type="button" class="paradigm-jump-chip" data-jump-paradigm="${item.paradigmId}" title="${t.jumpParadigm}">${pLabel}</button>
                <button type="button" class="bench-detail-trigger" data-open-bench="${item.id}">
                  <span>${lang === 'en' ? 'Protocol' : '细则'}</span>
                </button>
              </div>
            </div>
          </article>
        `;
      }

      const prompt = pick(item.prompt, item.promptEn);
      return `
        <article class="bench-card is-casual" style="--tool-color: ${item.color}" data-bench-id="${item.id}">
          <div class="bench-card-head">
            <span class="bench-type-tag is-casual">${t.benchTypeCasual} · ${item.code}</span>
            <span class="bench-scope-pill is-${item.testScope}">${benchmarkScopeLabels[lang][item.testScope] || ''}</span>
            <span class="bench-scenario-pill">${scenarioLabel}</span>
          </div>
          <h3 class="bench-card-title">${title}</h3>
          <blockquote class="bench-prompt-box">“${prompt}”</blockquote>
          <div class="bench-card-actions">
            <button type="button" class="mini-action-btn" data-copy-prompt="${item.id}">${t.copyBtn}</button>
            <div class="bench-right-actions">
              <button type="button" class="paradigm-jump-chip" data-jump-paradigm="${item.paradigmId}" title="${t.jumpParadigm}">${pLabel}</button>
              <button type="button" class="bench-detail-trigger" data-open-bench="${item.id}">${lang === 'en' ? 'Details' : '详情'}</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderEcosystem() {
    const lang = getLang();
    const t = uiText[lang];
    const cats = skillCategories[lang];
    document.querySelector('#eco-kicker').textContent = t.ecoKicker;
    document.querySelector('#eco-title-main').textContent = t.ecoTitleMain;
    document.querySelector('#eco-title-accent').textContent = t.ecoTitleAccent;
    document.querySelector('#eco-subtitle').textContent = t.ecoSubtitle;

    document.querySelector('#eco-filters').innerHTML = Object.entries(cats).map(([k, v]) => `
      <button class="${ecoCat === k ? 'active' : ''}" data-eco-cat="${k}" aria-pressed="${ecoCat === k}">${v}</button>
    `).join('');

    const list = skills.filter((s) => ecoCat === 'all' || s.category === ecoCat);
    document.querySelector('#eco-count').textContent = `${String(list.length).padStart(2, '0')} SKILLS`;
    document.querySelector('#eco-grid').innerHTML = list.map((skill, idx) => {
      const tagline = pick(skill.tagline, skill.taglineEn);
      const effect = pick(skill.effect, skill.effectEn);
      return `
        <article class="eco-card" style="--tool-color: ${skill.color}" data-skill-id="${skill.id}">
          <div class="eco-card-top">
            <div>
              <span class="eco-badge">${skill.badge}</span>
              <h3>${skill.name}</h3>
              <p class="eco-repo">github.com/${skill.repo}</p>
            </div>
            <span class="tool-number">${String(idx + 1).padStart(2, '0')}</span>
          </div>
          <p class="eco-tagline">${tagline}</p>
          <p class="eco-effect">${effect}</p>
          ${skill.source ? `<p class="eco-source-mark">${lang === 'en' ? 'Source' : '出处'} · ${skill.source.publisher} · ${skill.source.commitDate} · ${skill.source.license}</p>` : ''}
          ${renderBeforeAfterCompare(skill, false)}
          <div class="eco-card-footer">
            <button type="button" class="mini-action-btn" data-copy-skill="${skill.id}">${t.copyInstallBtn}</button>
            <div class="eco-footer-links">
              <a href="${skill.url}" target="_blank" rel="noopener noreferrer" class="eco-ext-link">GitHub</a>
              <button type="button" class="bench-detail-trigger" data-open-skill="${skill.id}">${lang === 'en' ? 'Details' : '详情'}</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderPapers() {
    const lang = getLang();
    const t = uiText[lang];
    const cats = paperCategories[lang];
    document.querySelector('#papers-kicker').textContent = t.papersKicker;
    document.querySelector('#papers-title-main').textContent = t.papersTitleMain;
    document.querySelector('#papers-title-accent').textContent = t.papersTitleAccent;
    document.querySelector('#papers-subtitle').textContent = t.papersSubtitle;

    document.querySelector('#papers-filters').innerHTML = Object.entries(cats).map(([k, v]) => `
      <button class="${paperCat === k ? 'active' : ''}" data-paper-cat="${k}" aria-pressed="${paperCat === k}">${v}</button>
    `).join('');

    const list = papers.filter((p) => paperCat === 'all' || p.category === paperCat);
    document.querySelector('#papers-count').textContent = `${String(list.length).padStart(2, '0')} PAPERS`;
    document.querySelector('#papers-grid').innerHTML = list.map((paper) => {
      const summary = pick(paper.summary, paper.summaryEn);
      const takeaway = pick(paper.takeaway, paper.takeawayEn);
      const matchedParadigm = paradigms.find((item) => item.id === paper.paradigmId);
      const pName = matchedParadigm ? pick(matchedParadigm.short, matchedParadigm.shortEn) : '';
      return `
        <article class="paper-card" style="--tool-color: ${paper.color}" data-paper-id="${paper.id}">
          <div class="paper-meta-top">
            <span class="paper-venue">${paper.year} · ${paper.venue}</span>
            ${pName ? `<button type="button" class="paradigm-jump-chip" data-jump-paradigm="${paper.paradigmId}">${pName}</button>` : ''}
          </div>
          <h3 class="paper-title">${paper.title}</h3>
          <p class="paper-authors">${paper.authors}</p>
          <p class="paper-summary">${summary}</p>
          <div class="paper-takeaway">
            <span>${t.paperTakeawayLabel}</span>
            <p>${takeaway}</p>
          </div>
          <div class="paper-footer">
            <button type="button" class="mini-action-btn is-sim" data-read-paper="${paper.id}">
              ${t.readPaperBtn}
            </button>
            <a class="eco-ext-link" href="${paper.url}" target="_blank" rel="noopener noreferrer">${paper.arxivId ? `arXiv:${paper.arxivId}` : 'Origin'}</a>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderDrawerQuotaSummary(cred, lang) {
    if (!cred?.quota && !cred?.usageLedger?.requests) return '';
    const isEn = lang === 'en';
    const q = cred.quota || {};
    const ledger = cred.usageLedger || {};
    const meters = q.valid ? renderQuotaMeters(q, lang) : '';
    const lines = [];
    if (q.valid === false) {
      lines.push(formatQuotaError(q, lang));
    } else if (q.valid) {
      if (q.balance !== null && q.balance !== undefined) {
        lines.push(`${isEn ? 'Balance' : '余额'} ${q.balance} ${q.currency || ''}`.trim());
      } else if (!meters && q.modelCount !== null && q.modelCount !== undefined) {
        lines.push(`${isEn ? 'Connected' : '已连接'} · ${q.modelCount} ${isEn ? 'models' : '模型'}`);
      }
      if (q.videoQuota?.api === false) lines.push(isEn ? 'Video · Console only' : '视频 · 控制台可查');
      if (q.resetCards !== null && q.resetCards !== undefined) {
        lines.push(`${isEn ? 'Reset cards' : '重置卡'} ${q.resetCards}`);
      }
    }
    const totalTok = (ledger.promptTokens || 0) + (ledger.completionTokens || 0);
    if (ledger.requests || totalTok) {
      lines.push(`${isEn ? 'Local usage' : '本机用量'} ${ledger.requests || 0} req · ${totalTok.toLocaleString()} tok`);
    }
    const consoleLink = q.consoleUrl
      ? `<a class="mini-action-btn" href="${escapeAttr(q.consoleUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? 'Open Console' : '打开控制台'}</a>`
      : '';
    return meters || lines.length > 0 || consoleLink
      ? `<div class="vault-drawer-status">${meters}${lines.map((line) => `<div>${escapeAttr(line)}</div>`).join('')}${consoleLink}</div>`
      : '';
  }

  function openModelDrawer(id) {
    const item = modelFamilies.find((m) => m.id === id);
    if (!item) return;
    activeDrawer = { type: 'model', id };
    onOpenSharedDrawer?.();
    const lang = getLang();
    const isEn = lang === 'en';
    const t = uiText[lang];
    const logoKey = modelLogoMap[item.id] || item.logoId;
    const cred = item.providerId && vault ? vault.getCredential(item.providerId) : null;
    if (cred?.apiKey && !cred.models?.length) vault.refreshModels?.(item.providerId);

    let connectBlock = '';
    if (item.authMode === 'simulation_only') {
      connectBlock = `
        <div class="vault-connect-box">
          <p class="section-label">离线测试</p>
          <p class="vault-sim-note">${isEn
            ? 'This family currently runs in zero-cost offline simulation mode (no external key required).'
            : '该模型家族当前采用零消耗离线推演模式（无需填写密钥，可直接进入「对话」工作台试跑模拟链路）。'}</p>
          <div class="vault-btn-row">
            <button type="button" class="tool-official" data-chat-model="${item.id}">${t.vaultOpenChatBtn}</button>
          </div>
        </div>
      `;
    } else {
      const regionHtml = item.regions ? `
        <label class="vault-field">
          <span>${t.vaultRegionLabel}</span>
          <select id="vault-region-select" class="vault-input">
            ${Object.entries(item.regions).map(([rk, rv]) => `
              <option value="${rk}" ${(cred?.region || item.defaultRegion || 'cn') === rk ? 'selected' : ''}>${rv}</option>
            `).join('')}
          </select>
        </label>
      ` : '';
      const oauthBtn = item.authMode === 'openrouter' || item.providerId === 'openrouter'
        ? `<button type="button" class="mini-action-btn is-sim" data-drawer-or-oauth="true">${t.vaultConnectOpenRouterBtn}</button>`
        : '';

      connectBlock = `
        <div class="vault-connect-box">
          <div class="vault-connect-head">
            <p class="section-label">个人 Key</p>
            <div class="vault-head-links">
              ${oauthBtn}
              <a class="mini-action-btn" href="${item.keyUrl || item.url}" target="_blank" rel="noopener noreferrer">${t.vaultDirectGetKey}</a>
            </div>
          </div>
          ${regionHtml}
          <label class="vault-field">
            <span>${item.providerId === 'openrouter' ? 'OpenRouter API Key' : `${item.vendor} API Key`}</span>
            <div class="vault-key-row">
              <input type="password" id="vault-key-input" class="vault-input" value="${escapeAttr(cred?.apiKey || '')}" placeholder="${t.vaultKeyPlaceholder}" autocomplete="off" />
              <button type="button" class="mini-action-btn" id="vault-reveal-key" aria-label="Toggle visibility">${isEn ? 'Show' : '显示'}</button>
            </div>
          </label>
          <label class="vault-field">
            <span>${isEn ? 'Default Model ID' : '默认调试模型 ID'}</span>
            <input type="text" id="vault-custom-model-input" class="vault-input" list="vault-model-options-${item.id}" value="${escapeAttr(cred?.customModel || '')}" placeholder="${escapeAttr((item.apiModels && item.apiModels[0]) || t.vaultCustomModelPlaceholder)}" />
            <datalist id="vault-model-options-${item.id}">
              ${(cred?.models?.length ? cred.models : (item.apiModels || [])).map((modelId) => `<option value="${escapeAttr(modelId)}"></option>`).join('')}
            </datalist>
          </label>
          <div id="vault-drawer-quota-host">${renderDrawerQuotaSummary(cred, lang)}</div>
          <div class="vault-btn-row">
            <button type="button" class="tool-official" id="vault-save-btn" data-provider-id="${item.providerId}" data-model-id="${item.id}">${t.vaultSaveQuotaBtn}<span aria-hidden="true">✓</span></button>
            <button type="button" class="mini-action-btn is-sim" data-chat-model="${item.id}">${t.vaultOpenChatBtn}</button>
            ${cred?.apiKey ? `<button type="button" class="mini-action-btn" id="vault-remove-btn" data-provider-id="${item.providerId}">${t.vaultRemoveBtn}</button>` : ''}
          </div>
        </div>
      `;
    }

    detail.innerHTML = `
      <div class="tool-detail-mark tool-logo-box" style="--tool-color: ${item.color}" aria-hidden="true">${renderToolLogo(logoKey, item.vendor.slice(0, 2))}</div>
      <p class="detail-code" style="--active-color: ${item.color}">${item.vendor.toUpperCase()} · CTX ${item.context}</p>
      <h2 id="tool-detail-title">${pick(item.name, item.nameEn)}</h2>
      ${connectBlock}
      <div class="tool-models-section" style="margin-top: 20px">
        <p class="section-label">${t.modelLineupLabel}</p>
        <div class="model-chip-list">
          ${item.lineup.slice(0, 5).map((m) => `<span class="model-support-chip">${m}</span>`).join('')}
        </div>
      </div>
      <div class="tool-links-row">
        <a class="tool-official" href="${item.url}" target="_blank" rel="noopener noreferrer">${t.visitPlayground}</a>
      </div>
    `;
    modal.hidden = false;
  }

  function openPerkDrawer(id) {
    const sourceList = perksSyncState.perks || perks;
    const perk = sourceList.find((p) => p.id === id);
    if (!perk) return;
    activeDrawer = { type: 'perk', id };
    onOpenSharedDrawer?.();
    const lang = getLang();
    const t = uiText[lang];
    const status = perk.serverStatus || getPerkStatus(perk);
    const statusText = lang === 'en' ? status.en : status.zh;
    const liveModels = Array.isArray(perk.liveFreeModels) ? perk.liveFreeModels : [];

    detail.innerHTML = `
      <div class="tool-detail-mark tool-logo-box" style="--tool-color: ${perk.color}" aria-hidden="true">${renderToolLogo(perk.logoId, 'PK')}</div>
      <p class="detail-code" style="--active-color: ${perk.color}">${pick(perk.badge, perk.badgeEn)} · ${statusText}</p>
      <h2 id="tool-detail-title">${pick(perk.title, perk.titleEn)}</h2>
      <p class="perk-reward-figure is-drawer">${pick(perk.reward, perk.rewardEn)}</p>
      <dl class="tool-spec-grid" style="margin-top: 18px">
        <div class="tool-spec-item">
          <dt>${t.perkPlatformLabel}</dt>
          <dd>${pick(perk.platform, perk.platformEn)}</dd>
        </div>
        <div class="tool-spec-item">
          <dt>${t.perkValidityLabel}</dt>
          <dd><code>${pick(perk.validFrom, perk.validFromEn)}</code> → <code>${pick(perk.validUntil, perk.validUntilEn)}</code></dd>
        </div>
      </dl>
      ${liveModels.length > 0 ? `
        <div class="tool-models-section" style="margin-top: 18px">
          <p class="section-label">LIVE :FREE MODELS</p>
          <div class="model-chip-list">
            ${liveModels.map((mId) => `<span class="model-support-chip">${escapeAttr(mId)}</span>`).join('')}
          </div>
        </div>
      ` : ''}
      ${perk.proofImage ? `
        <figure class="perk-proof-full">
          <img src="${perk.proofImage}" alt="${pick(perk.title, perk.titleEn)}" />
        </figure>
      ` : ''}
      <div class="tool-scenario">
        <p class="section-label">${t.perkEvidenceLabel}</p>
        <p>${pick(perk.evidence, perk.evidenceEn)}</p>
      </div>
      <div class="tool-scenario">
        <p class="section-label">${t.perkClaimLabel}</p>
        <p>${pick(perk.howToClaim, perk.howToClaimEn)}</p>
      </div>
      <div class="tool-links-row">
        <a class="tool-official" href="${perk.sourceUrl}" target="_blank" rel="noopener noreferrer">${pick(perk.sourceLabel, perk.sourceLabelEn)}</a>
      </div>
    `;
    modal.hidden = false;
  }

  function openBenchmarkDrawer(id) {
    const item = benchmarks.find((b) => b.id === id);
    if (!item) return;
    activeDrawer = { type: 'bench', id };
    onOpenSharedDrawer?.();
    const lang = getLang();
    const t = uiText[lang];
    const title = pick(item.title, item.titleEn);
    const pLabel = pick(item.paradigmLabel, item.paradigmLabelEn);
    const checks = pick(item.checkpoints, item.checkpointsEn);
    const pitfall = pick(item.pitfall, item.pitfallEn);

    if (item.kind === 'sample') {
      const prompt = pick(item.prompt, item.promptEn);
      detail.innerHTML = `
        <p class="detail-code" style="--active-color: ${item.color}">${t.benchTypeSample} · ${item.code} · ${item.sourceLabel}</p>
        <h2 id="tool-detail-title">${title}</h2>
        <div class="drawer-prompt-block" style="--tool-color: ${item.color}">
          <p class="section-label">${t.benchPromptLabel}</p>
          <blockquote>“${prompt}”</blockquote>
          <button type="button" class="mini-action-btn" data-copy-prompt="${item.id}">${t.copyBtn}</button>
        </div>
        <div class="tool-scenario">
          <p class="section-label">${t.benchReferenceLabel}</p>
          ${item.references?.length ? `
            <div class="sample-reference-grid">
              ${item.references.map((ref) => `
                <figure class="sample-reference-item">
                  <img src="${ref.url}" alt="${pick(ref.label, ref.labelEn)}" loading="lazy" />
                  <figcaption>${pick(ref.label, ref.labelEn)}</figcaption>
                </figure>
              `).join('')}
            </div>
          ` : `<p>${lang === 'en' ? 'No reference asset — this is a text-to-video sample.' : '无参考素材 — 这是一个纯文生视频样例。'}</p>`}
        </div>
        <div class="tool-scenario">
          <p class="section-label">${t.benchOutputLabel}</p>
          <video class="sample-output-video is-drawer" controls preload="none" playsinline src="${item.outputUrl}"></video>
        </div>
        <div class="sample-source-note">
          <p class="section-label">${t.benchSampleNoteLabel}</p>
          <p>${lang === 'en' ? item.mediaNoteEn : item.mediaNote}</p>
        </div>
        <div class="tool-links-row">
          <a class="tool-official" href="${item.officialUrl}" target="_blank" rel="noopener noreferrer">${t.benchOfficialDocBtn} ↗</a>
          <a class="tool-official" href="${item.outputUrl}" target="_blank" rel="noopener noreferrer">${lang === 'en' ? 'Open output video' : '打开成品视频'} ↗</a>
        </div>
      `;
    } else if (item.kind === 'official') {
      detail.innerHTML = `
        <p class="detail-code" style="--active-color: ${item.color}">${t.benchTypeOfficial} · ${item.org}</p>
        <h2 id="tool-detail-title">${title}</h2>
        <div class="drawer-prompt-block" style="--tool-color: ${item.color}">
          <p class="section-label">${t.benchOfficialMetric}</p>
          <blockquote>${pick(item.metric, item.metricEn)}</blockquote>
        </div>
        <div class="tool-scenario">
          <p class="section-label">${t.benchOfficialMethod}</p>
          <p>${pick(item.evalMethod, item.evalMethodEn)}</p>
        </div>
        <div class="tool-capabilities" style="margin-top: 20px">
          <p class="section-label">${t.benchCheckLabel}</p>
          <ol>${checks.map((c, idx) => `<li><span>0${idx + 1}</span>${c}</li>`).join('')}</ol>
        </div>
        <div class="tool-scenario">
          <p class="section-label">${t.benchPitfallLabel}</p>
          <p>${pitfall}</p>
        </div>
        <div class="tool-links-row">
          <a class="tool-official" href="${item.officialUrl}" target="_blank" rel="noopener noreferrer">${t.benchOfficialBtn}</a>
          <button type="button" class="tool-official tool-official-secondary" data-jump-paradigm="${item.paradigmId}">${t.jumpParadigm} (${pLabel})</button>
        </div>
      `;
    } else {
      const prompt = pick(item.prompt, item.promptEn);
      detail.innerHTML = `
        <p class="detail-code" style="--active-color: ${item.color}">${t.benchTypeCasual} · ${item.code} · ${pLabel}</p>
        <h2 id="tool-detail-title">${title}</h2>
        <div class="drawer-prompt-block" style="--tool-color: ${item.color}">
          <p class="section-label">${t.benchPromptLabel}</p>
          <blockquote>“${prompt}”</blockquote>
          <button type="button" class="mini-action-btn" data-copy-prompt="${item.id}">${t.copyBtn}</button>
        </div>
        <div class="tool-capabilities">
          <p class="section-label">${t.benchCheckLabel}</p>
          <ol>${checks.map((c, idx) => `<li><span>0${idx + 1}</span>${c}</li>`).join('')}</ol>
        </div>
        <div class="tool-scenario">
          <p class="section-label">${t.benchPitfallLabel}</p>
          <p>${pitfall}</p>
        </div>
        <div class="tool-links-row">
          <button type="button" class="tool-official" data-jump-paradigm="${item.paradigmId}">${t.jumpParadigm} (${pLabel})</button>
        </div>
      `;
    }
    modal.hidden = false;
  }

  function openSkillDrawer(id) {
    const skill = skills.find((s) => s.id === id);
    if (!skill) return;
    activeDrawer = { type: 'skill', id };
    onOpenSharedDrawer?.();
    const t = uiText[getLang()];
    const isEn = getLang() === 'en';
    const tagline = pick(skill.tagline, skill.taglineEn);
    const effect = pick(skill.effect, skill.effectEn);

    detail.innerHTML = `
      <p class="detail-code" style="--active-color: ${skill.color}">${skill.badge} · GITHUB SKILL</p>
      <h2 id="tool-detail-title">${skill.name}</h2>
      <p class="tool-detail-tagline">${tagline}</p>
      <div class="drawer-install-block">
        <p class="section-label">${t.ecoInstallLabel}</p>
        <div class="install-cmd-bar">
          <code>${skill.installCmd}</code>
          <button type="button" class="mini-action-btn" data-copy-skill="${skill.id}">${t.copyInstallBtn}</button>
        </div>
      </div>
      <div class="tool-scenario">
        <p class="section-label">${t.ecoEffectLabel}</p>
        <p>${effect}</p>
      </div>
      ${renderSkillSource(skill, isEn)}
      <div class="tool-scenario">
        ${renderBeforeAfterCompare(skill, true)}
      </div>
      ${renderSkillBilingualGuide(skill, isEn)}
      <div class="tool-links-row">
        <a class="tool-official" href="${skill.url}" target="_blank" rel="noopener noreferrer">${t.visitRepo} (${skill.repo})</a>
        ${skill.source ? `
          <a class="tool-official" href="${skill.source.originalUrl}" target="_blank" rel="noopener noreferrer">${isEn ? 'Pinned SKILL.md' : '固定版本 SKILL.md'} ↗</a>
          <a class="tool-official" href="${skill.source.licenseUrl}" target="_blank" rel="noopener noreferrer">${skill.source.license} · ${isEn ? 'License' : '许可证'} ↗</a>
        ` : ''}
      </div>
    `;
    modal.hidden = false;
  }

  document.addEventListener('click', (event) => {
    const modelFilter = event.target.closest('[data-model-cat]');
    if (modelFilter) { modelCat = modelFilter.dataset.modelCat; renderModels(); return; }
    const perkFilter = event.target.closest('[data-perk-cat]');
    if (perkFilter) { perkCat = perkFilter.dataset.perkCat; renderPerks(); return; }
    const benchTypeBtn = event.target.closest('[data-bench-type]');
    if (benchTypeBtn) { benchType = benchTypeBtn.dataset.benchType; renderBenchmarks(); return; }
    const benchScenarioBtn = event.target.closest('[data-bench-scenario]');
    if (benchScenarioBtn) { benchScenario = benchScenarioBtn.dataset.benchScenario; renderBenchmarks(); return; }
    const ecoFilter = event.target.closest('[data-eco-cat]');
    if (ecoFilter) { ecoCat = ecoFilter.dataset.ecoCat; renderEcosystem(); return; }
    const paperFilter = event.target.closest('[data-paper-cat]');
    if (paperFilter) { paperCat = paperFilter.dataset.paperCat; renderPapers(); return; }

    const copyPromptBtn = event.target.closest('[data-copy-prompt]');
    if (copyPromptBtn) {
      event.stopPropagation();
      const item = benchmarks.find((b) => b.id === copyPromptBtn.dataset.copyPrompt);
      if (item && item.prompt) copyTextWithFeedback(copyPromptBtn, pick(item.prompt, item.promptEn));
      return;
    }

    const copySkillBtn = event.target.closest('[data-copy-skill]');
    if (copySkillBtn) {
      event.stopPropagation();
      const skill = skills.find((s) => s.id === copySkillBtn.dataset.copySkill);
      if (skill) copyTextWithFeedback(copySkillBtn, skill.installCmd);
      return;
    }

    const copySkillGuideBtn = event.target.closest('[data-copy-skill-guide]');
    if (copySkillGuideBtn) {
      event.stopPropagation();
      const skill = skills.find((item) => item.id === copySkillGuideBtn.dataset.copySkillGuide);
      if (skill?.guide?.length) {
        const text = skill.id === 'anthropic-skill-creator'
          ? buildSkillCreatorCopyText()
          : buildAnthropicSkillCopyText(skill);
        copyTextWithFeedback(copySkillGuideBtn, text);
      }
      return;
    }

    const simBtn = event.target.closest('[data-simulate-prompt]');
    if (simBtn) {
      event.stopPropagation();
      modal.hidden = true;
      activeDrawer = null;
      const pId = simBtn.dataset.simulateParadigm;
      const prompt = decodeURIComponent(simBtn.dataset.simulatePrompt || '');
      onSimulateBenchmark?.(pId, prompt);
      return;
    }

    const jumpBtn = event.target.closest('[data-jump-paradigm]');
    if (jumpBtn) {
      event.stopPropagation();
      modal.hidden = true;
      activeDrawer = null;
      onJumpParadigm(jumpBtn.dataset.jumpParadigm);
      return;
    }

    if (event.target.closest('a')) return;

    if (event.target.closest('#perks-sync-btn')) {
      syncLivePerks({ refresh: true });
      return;
    }

    if (event.target.closest('#vault-or-oauth-btn, [data-drawer-or-oauth]')) {
      vault?.startOpenRouterOAuth().catch((err) => {
        window.alert(err?.message || 'OAuth PKCE requires localhost or HTTPS.');
      });
      return;
    }

    if (event.target.closest('#vault-refresh-all-btn')) {
      vault?.refreshAllQuotas();
      return;
    }

    if (event.target.closest('#vault-export-btn') && vault) {
      const blob = new Blob([vault.exportVaultJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `harness-jack-vault-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    if (event.target.closest('#vault-import-btn')) {
      document.querySelector('#vault-import-input')?.click();
      return;
    }

    if (event.target.closest('#vault-clear-btn')) {
      vault?.clearAll();
      return;
    }

    if (event.target.closest('#vault-reveal-key')) {
      const keyInput = document.querySelector('#vault-key-input');
      const revealBtn = document.querySelector('#vault-reveal-key');
      if (keyInput && revealBtn) {
        const nextType = keyInput.type === 'password' ? 'text' : 'password';
        keyInput.type = nextType;
        revealBtn.textContent = nextType === 'text' ? (getLang() === 'en' ? 'Hide' : '隐藏') : (getLang() === 'en' ? 'Show' : '显示');
      }
      return;
    }

    const vaultSaveBtn = event.target.closest('#vault-save-btn');
    if (vaultSaveBtn && vault) {
      const providerId = vaultSaveBtn.dataset.providerId;
      const modelId = vaultSaveBtn.dataset.modelId;
      const apiKey = document.querySelector('#vault-key-input')?.value || '';
      const region = document.querySelector('#vault-region-select')?.value;
      const customModel = document.querySelector('#vault-custom-model-input')?.value || '';
      vaultSaveBtn.disabled = true;
      vault.saveKey(providerId, { apiKey, region, customModel });
      Promise.allSettled([
        vault.refreshQuota(providerId),
        vault.refreshModels?.(providerId),
      ]).finally(() => {
        if (!modal.hidden && activeDrawer?.type === 'model' && activeDrawer.id === modelId) {
          openModelDrawer(modelId);
        }
      });
      return;
    }

    const vaultRemoveBtn = event.target.closest('#vault-remove-btn');
    if (vaultRemoveBtn && vault) {
      vault.removeKey(vaultRemoveBtn.dataset.providerId);
      if (activeDrawer?.type === 'model') openModelDrawer(activeDrawer.id);
      return;
    }

    const chatBtn = event.target.closest('[data-chat-model]');
    if (chatBtn) {
      event.stopPropagation();
      modal.hidden = true;
      activeDrawer = null;
      onOpenChat?.({ familyId: chatBtn.dataset.chatModel });
      return;
    }

    const connectBtn = event.target.closest('[data-connect-model]');
    if (connectBtn) {
      event.stopPropagation();
      openModelDrawer(connectBtn.dataset.connectModel);
      return;
    }

    const readPaperBtn = event.target.closest('[data-read-paper]');
    if (readPaperBtn) {
      event.stopPropagation();
      onOpenPaperReader?.(readPaperBtn.dataset.readPaper);
      return;
    }

    const openModel = event.target.closest('.model-card');
    if (openModel) { openModelDrawer(openModel.dataset.modelId); return; }
    const openPerk = event.target.closest('[data-open-perk], .perk-card');
    if (openPerk) { openPerkDrawer(openPerk.dataset.openPerk || openPerk.dataset.perkId); return; }
    const openBench = event.target.closest('[data-open-bench], .bench-card');
    if (openBench) { openBenchmarkDrawer(openBench.dataset.openBench || openBench.dataset.benchId); return; }
    const openSkill = event.target.closest('[data-open-skill], .eco-card');
    if (openSkill) { openSkillDrawer(openSkill.dataset.openSkill || openSkill.dataset.skillId); return; }
    const openPaper = event.target.closest('.paper-card');
    if (openPaper) { onOpenPaperReader?.(openPaper.dataset.paperId); }
  });

  document.addEventListener('change', (event) => {
    if (event.target.id === 'vault-import-input' && vault) {
      const inputEl = event.target;
      const file = inputEl.files?.[0];
      if (!file) return;
      file.text()
        .then((txt) => {
          vault.importVaultJson(txt);
        })
        .catch((err) => {
          window.alert(err?.message || 'Invalid vault JSON file.');
        })
        .finally(() => {
          inputEl.value = '';
        });
    }
  });

  vault?.onChange(() => {
    renderModels();
    if (activeDrawer?.type === 'model' && !modal.hidden) openModelDrawer(activeDrawer.id);
  });

  onLangChange(() => {
    renderModels();
    renderPerks();
    renderBenchmarks();
    renderEcosystem();
    renderPapers();
    if (!modal.hidden && activeDrawer) {
      if (activeDrawer.type === 'model') openModelDrawer(activeDrawer.id);
      else if (activeDrawer.type === 'perk') openPerkDrawer(activeDrawer.id);
      else if (activeDrawer.type === 'bench') openBenchmarkDrawer(activeDrawer.id);
      else if (activeDrawer.type === 'skill') openSkillDrawer(activeDrawer.id);
    }
  });

  renderModels();
  renderPerks();
  renderBenchmarks();
  renderEcosystem();
  renderPapers();
  syncLivePerks().catch(() => {});

  return {
    clearActive() { activeDrawer = null; },
    openModelConnect(id) { openModelDrawer(id); },
  };
}
