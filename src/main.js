import './style.css';
import { paradigms, statLabels } from './data/paradigms.js';
import { tools } from './data/tools.js';
import { renderToolLogo } from './data/logos.js';
import { getLang, onLangChange, pick, setLang, uiText } from './data/i18n.js';
import { createUniverse } from './scene/universe.js';
import { createToolsExplorer } from './tools.js';
import { createAtlasModules } from './atlas.js';
import { createManualPage } from './manual.js';
import { createParadigmSimulator } from './simulator.js';
import { createPaperReader } from './reader.js';
import { createVault } from './vault.js';
import { createChatWorkbench } from './chat.js';

const app = document.querySelector('#app');
const detailPanel = document.querySelector('#detail-panel');
const detailContent = document.querySelector('#detail-content');
const helpModal = document.querySelector('#help-modal');
const resetCameraBtn = document.querySelector('#reset-camera-btn');
const themeToggle = document.querySelector('#theme-toggle');
const themeIconMoon = document.querySelector('#theme-icon-moon');
const themeIconSun = document.querySelector('#theme-icon-sun');
const sectionButtons = [...document.querySelectorAll('[data-section]')];
const langButtons = [...document.querySelectorAll('[data-lang-value]')];

const sectionViews = {
  tools: document.querySelector('#tools-view'),
  models: document.querySelector('#models-view'),
  benchmarks: document.querySelector('#benchmarks-view'),
  ecosystem: document.querySelector('#ecosystem-view'),
  papers: document.querySelector('#papers-view'),
  perks: document.querySelector('#perks-view'),
  chat: document.querySelector('#chat-view'),
};

let selectedIndex = -1;
let currentSection = 'paradigms';
let currentTheme = 'light';
let detailTab = 'overview';
let pendingSimPrompt = '';
let universe;

const vault = createVault();
vault.consumeOpenRouterOAuthCallback().then((res) => {
  if (res?.ok) showSection('models');
}).catch(() => {});

const manualPage = createManualPage();
const simulator = createParadigmSimulator({
  onPulseChange(active) {
    universe?.setSimulationBoost(active);
  },
});
const paperReader = createPaperReader({
  onJumpParadigm(paradigmId) {
    detailTab = 'overview';
    pendingSimPrompt = '';
    showSection('paradigms');
    selectParadigm(paradigmId);
  },
});
const toolsExplorer = createToolsExplorer({
  onOpenManual(toolId) {
    manualPage.open(toolId);
  },
});
let atlasModules;
const chatWorkbench = createChatWorkbench({
  vault,
  onOpenConnectModal(key) {
    showSection('models');
    if (key === 'openrouter') {
      atlasModules?.openModelConnect('grok-4');
    } else {
      atlasModules?.openModelConnect(key);
    }
  },
  onNavigateModels() {
    showSection('models');
  },
});
atlasModules = createAtlasModules({
  vault,
  onJumpParadigm(paradigmId) {
    detailTab = 'overview';
    pendingSimPrompt = '';
    showSection('paradigms');
    selectParadigm(paradigmId);
  },
  onSimulateBenchmark(paradigmId, prompt) {
    detailTab = 'simulate';
    pendingSimPrompt = prompt;
    showSection('paradigms');
    selectParadigm(paradigmId);
  },
  onOpenPaperReader(paperId) {
    paperReader.open(paperId);
  },
  onOpenSharedDrawer() {
    toolsExplorer.clearActive();
  },
  onOpenChat({ familyId, prompt, nextMode } = {}) {
    showSection('chat');
    chatWorkbench.openWith({ familyId, prompt, nextMode });
  },
});

document.querySelector('#tool-grid').addEventListener('click', (e) => {
  if (e.target.closest('[data-tool-id]')) atlasModules.clearActive();
});

function updateThemeButtonLabel() {
  const t = uiText[getLang()];
  const isLight = currentTheme === 'light';
  themeIconMoon.hidden = !isLight;
  themeIconSun.hidden = isLight;
  const label = isLight ? t.themeSwitchToDark : t.themeSwitchToLight;
  themeToggle.title = label;
  themeToggle.setAttribute('aria-label', label);
}

function setTheme(theme, persist = true) {
  currentTheme = theme === 'dark' ? 'dark' : 'light';
  app.dataset.theme = currentTheme;
  document.querySelector('meta[name="theme-color"]').content = currentTheme === 'light' ? '#f5f2eb' : '#0c0d0f';
  updateThemeButtonLabel();
  universe?.setTheme(currentTheme);
  if (persist) {
    try { localStorage.setItem('harness-theme-v2', currentTheme); } catch {}
  }
}

let initialTheme = 'light';
try {
  const savedTheme = localStorage.getItem('harness-theme-v2');
  if (savedTheme === 'light' || savedTheme === 'dark') initialTheme = savedTheme;
} catch {}
setTheme(initialTheme, false);

function renderDetail(item) {
  simulator.stop();
  const lang = getLang();
  const t = uiText[lang];
  const labels = statLabels[lang];
  const stats = item.stats.map((value, index) => `
    <div class="stat-row">
      <span>${labels[index]}</span>
      <div class="stat-track"><i style="--value: ${value}%"></i></div>
      <output>${value}</output>
    </div>
  `).join('');

  const platformItems = (item.platforms || []).map((entry) => {
    const tool = tools.find((candidate) => candidate.id === entry.id);
    if (!tool) return '';
    const toolName = pick(tool.name, tool.nameEn);
    const roleText = pick(entry.role, entry.roleEn);
    return `
      <button type="button" class="paradigm-platform-row" data-open-tool-from-paradigm="${tool.id}">
        <span class="paradigm-platform-logo tool-logo-box" aria-hidden="true">${renderToolLogo(tool.id, tool.mark)}</span>
        <span class="paradigm-platform-text">
          <strong>${toolName}</strong>
          <small>${roleText}</small>
        </span>
        <i aria-hidden="true">↗</i>
      </button>
    `;
  }).join('');

  detailContent.innerHTML = `
    <p class="detail-code">${item.code}</p>
    <h2>${pick(item.name, item.nameEn)}</h2>
    <p class="detail-english">${item.english}</p>

    <div class="detail-mode-tabs" role="tablist">
      <button type="button" role="tab" class="${detailTab === 'overview' ? 'active' : ''}" data-detail-tab="overview" aria-selected="${detailTab === 'overview'}">
        ${t.paradigmTabOverview}
      </button>
      <button type="button" role="tab" class="${detailTab === 'simulate' ? 'active' : ''}" data-detail-tab="simulate" aria-selected="${detailTab === 'simulate'}">
        ▶ ${t.paradigmTabSim}
      </button>
    </div>

    <div class="detail-pane-overview" ${detailTab === 'overview' ? '' : 'hidden'}>
      <p class="detail-summary">${pick(item.summary, item.summaryEn)}</p>
      <p class="metaphor">${pick(item.metaphor, item.metaphorEn)}</p>
      <div class="flow-explanation">
        <p class="section-label">${t.readMachineLabel}</p>
        <p>${pick(item.flow, item.flowEn)}</p>
      </div>
      <div class="stat-list">${stats}</div>
      <dl class="detail-facts">
        <div><dt>${t.factBest}</dt><dd>${pick(item.best, item.bestEn)}</dd></div>
        <div><dt>${t.factTradeoff}</dt><dd>${pick(item.tradeoff, item.tradeoffEn)}</dd></div>
        <div><dt>${t.factSignal}</dt><dd>${pick(item.signal, item.signalEn)}</dd></div>
      </dl>
      ${platformItems ? `
        <div class="paradigm-platforms">
          <p class="section-label">${t.paradigmPlatformsLabel}</p>
          <div class="paradigm-platform-list">${platformItems}</div>
        </div>
      ` : ''}
    </div>

    <div class="detail-pane-sim" id="detail-sim-host" ${detailTab === 'simulate' ? '' : 'hidden'}></div>

    <div class="detail-footer">
      <button data-step="-1">${t.prevParadigm}</button>
      <span>${String(selectedIndex + 1).padStart(2, '0')} / 07</span>
      <button data-step="1">${t.nextParadigm}</button>
    </div>
  `;

  if (detailTab === 'simulate') {
    const promptToRun = pendingSimPrompt;
    pendingSimPrompt = '';
    simulator.renderSimulatorUI(detailContent.querySelector('#detail-sim-host'), item, promptToRun);
  }
}

function updateDocumentTitle() {
  const t = uiText[getLang()];
  if (currentSection === 'paradigms' && selectedIndex >= 0) {
    const item = paradigms[selectedIndex];
    document.title = `${pick(item.name, item.nameEn)} · Harness-Jack`;
  } else if (currentSection !== 'paradigms') {
    const navMap = {
      tools: t.navTools,
      models: t.navModels,
      benchmarks: t.navBenchmarks,
      ecosystem: t.navEcosystem,
      papers: t.navPapers,
      perks: t.navPerks,
      chat: t.navChat,
    };
    document.title = `${navMap[currentSection]} · Harness-Jack`;
  } else {
    document.title = t.siteTitle;
  }
}

function applyStaticUiLanguage() {
  const lang = getLang();
  const t = uiText[lang];
  langButtons.forEach((btn) => {
    const active = btn.dataset.langValue === lang;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelector('#brand-sub').textContent = t.brandSub;
  document.querySelector('[data-section="paradigms"]').textContent = t.navParadigms;
  document.querySelector('[data-section="tools"]').textContent = t.navTools;
  document.querySelector('[data-section="models"]').textContent = t.navModels;
  document.querySelector('[data-section="benchmarks"]').textContent = t.navBenchmarks;
  document.querySelector('[data-section="ecosystem"]').textContent = t.navEcosystem;
  document.querySelector('[data-section="papers"]').textContent = t.navPapers;
  document.querySelector('[data-section="perks"]').textContent = t.navPerks;
  document.querySelector('[data-section="chat"]').textContent = t.navChat;
  document.querySelector('#reset-camera-label').textContent = t.resetCameraLabel;

  updateThemeButtonLabel();

  const helpBtn = document.querySelector('#help-button');
  helpBtn.title = t.helpTitleAttr;
  helpBtn.setAttribute('aria-label', t.helpTitleAttr);

  document.querySelector('#hero-eyebrow').textContent = t.heroEyebrow;
  document.querySelector('#hero-title').innerHTML = t.heroTitle;
  document.querySelector('#hero-subtitle').textContent = t.heroSubtitle;
  document.querySelector('#hero-cta').textContent = t.heroCta;

  document.querySelector('#help-eyebrow').textContent = t.helpEyebrow;
  document.querySelector('#help-title').textContent = t.helpHeading;
  document.querySelector('#help-grid').innerHTML = t.helpItems
    .map(([k, desc]) => `<div><kbd>${k}</kbd><p>${desc}</p></div>`)
    .join('');
  document.querySelector('#help-note').textContent = t.helpNote;

  if (selectedIndex >= 0) renderDetail(paradigms[selectedIndex]);
  universe?.setLang(lang);
  updateDocumentTitle();
}

function selectParadigm(id) {
  const index = paradigms.findIndex((item) => item.id === id);
  if (index < 0) return;
  selectedIndex = index;
  const item = paradigms[index];
  app.classList.add('is-focused');
  detailPanel.style.setProperty('--active-color', item.color);
  detailPanel.setAttribute('aria-hidden', 'false');
  renderDetail(item);
  universe?.focus(id);
  updateDocumentTitle();
}

function showOverview() {
  simulator.stop();
  selectedIndex = -1;
  detailTab = 'overview';
  pendingSimPrompt = '';
  app.classList.remove('is-focused');
  detailPanel.setAttribute('aria-hidden', 'true');
  universe?.overview();
  updateDocumentTitle();
}

function stepParadigm(direction) {
  const next = selectedIndex < 0
    ? (direction > 0 ? 0 : paradigms.length - 1)
    : (selectedIndex + direction + paradigms.length) % paradigms.length;
  selectParadigm(paradigms[next].id);
}

function showSection(section) {
  manualPage.close();
  paperReader.close();
  if (section === currentSection) {
    if (section === 'paradigms') showOverview();
    return;
  }
  if (section !== 'chat') chatWorkbench.abortActiveStreams();
  toolsExplorer.closeDetail();
  atlasModules.clearActive();
  showOverview();

  currentSection = section;
  const isParadigms = section === 'paradigms';
  app.classList.toggle('is-tools', !isParadigms);
  Object.entries(sectionViews).forEach(([key, viewEl]) => {
    const active = key === section;
    viewEl.hidden = !active;
    if (active) viewEl.scrollTop = 0;
  });

  document.querySelector('#intro').hidden = !isParadigms;
  if (!isParadigms) resetCameraBtn.hidden = true;
  document.querySelector('#scene').setAttribute('aria-hidden', String(!isParadigms));

  sectionButtons.forEach((button) => {
    const active = button.dataset.section === section;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  universe?.setActive(isParadigms);
  universe?.setPlaying(isParadigms);
  updateDocumentTitle();
}

function openHelp() {
  helpModal.hidden = false;
  document.querySelector('#close-help').focus();
}

function closeHelp() {
  helpModal.hidden = true;
  document.querySelector('#help-button').focus();
}

document.querySelector('#brand-home').addEventListener('click', (event) => {
  event.preventDefault();
  if (currentSection !== 'paradigms') showSection('paradigms');
  else showOverview();
});
sectionButtons.forEach((button) => {
  button.addEventListener('click', () => showSection(button.dataset.section));
});
themeToggle.addEventListener('click', () => {
  setTheme(currentTheme === 'light' ? 'dark' : 'light');
});
langButtons.forEach((button) => {
  button.addEventListener('click', () => setLang(button.dataset.langValue));
});
onLangChange(applyStaticUiLanguage);

document.querySelector('#close-detail').addEventListener('click', showOverview);
document.querySelector('#start-button').addEventListener('click', () => selectParadigm(paradigms[0].id));
resetCameraBtn.addEventListener('click', showOverview);
document.querySelector('#help-button').addEventListener('click', openHelp);
document.querySelector('#close-help').addEventListener('click', closeHelp);
helpModal.addEventListener('click', (event) => {
  if (event.target === helpModal) closeHelp();
});
detailContent.addEventListener('click', (event) => {
  const tabBtn = event.target.closest('[data-detail-tab]');
  if (tabBtn && selectedIndex >= 0) {
    detailTab = tabBtn.dataset.detailTab;
    renderDetail(paradigms[selectedIndex]);
    return;
  }
  const platBtn = event.target.closest('[data-open-tool-from-paradigm]');
  if (platBtn) {
    atlasModules.clearActive();
    toolsExplorer.openDetail(platBtn.dataset.openToolFromParadigm, platBtn);
    return;
  }
  const button = event.target.closest('[data-step]');
  if (button) stepParadigm(Number(button.dataset.step));
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (paperReader.close()) return;
    if (manualPage.close()) return;
    if (!helpModal.hidden) closeHelp();
    else if (toolsExplorer.closeDetail()) atlasModules.clearActive();
    else if (currentSection !== 'paradigms') showSection('paradigms');
    else showOverview();
    return;
  }
  if (paperReader.isOpen || manualPage.isOpen || !helpModal.hidden || toolsExplorer.isDetailOpen) return;
  if (event.target.matches('input, textarea, select')) return;
  if (event.key === 'Home') {
    event.preventDefault();
    if (currentSection !== 'paradigms') showSection('paradigms');
    else showOverview();
    return;
  }
  if (currentSection !== 'paradigms') return;
  if (event.key === 'ArrowRight') {
    stepParadigm(1);
  } else if (event.key === 'ArrowLeft') {
    stepParadigm(-1);
  }
});

try {
  universe = createUniverse(document.querySelector('#scene'), paradigms, selectParadigm, {
    onViewDirtyChange(isDirty) {
      if (currentSection === 'paradigms') resetCameraBtn.hidden = !isDirty;
    },
  });
  universe.setTheme(initialTheme);
  setLang(getLang(), false);
  document.querySelector('#loading').classList.add('done');
  setTimeout(() => { document.querySelector('#loading').hidden = true; }, 550);
} catch (error) {
  document.querySelector('#loading').hidden = true;
  const message = document.querySelector('#error-message');
  message.hidden = false;
  message.textContent = `3D 控制舱启动失败：${error.message}。请使用支持 WebGL 的现代浏览器，并确认硬件加速已开启。`;
  console.error(error);
}
