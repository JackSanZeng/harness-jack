import './style.css';
import { paradigms, statLabels } from './data/paradigms.js';
import { createUniverse } from './scene/universe.js';
import { createToolsExplorer } from './tools.js';

const app = document.querySelector('#app');
const detailPanel = document.querySelector('#detail-panel');
const detailContent = document.querySelector('#detail-content');
const helpModal = document.querySelector('#help-modal');
const playButton = document.querySelector('#play-button');
const toolsView = document.querySelector('#tools-view');
const sectionButtons = [...document.querySelectorAll('[data-section]')];
const themeButtons = [...document.querySelectorAll('[data-theme-value]')];
const toolsExplorer = createToolsExplorer();
let selectedIndex = -1;
let currentSection = 'paradigms';
let resumePlaying = true;
let universe;

function setTheme(theme, persist = true) {
  app.dataset.theme = theme;
  themeButtons.forEach((button) => {
    const active = button.dataset.themeValue === theme;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelector('meta[name="theme-color"]').content = theme === 'light' ? '#f2f4f1' : theme === 'neutral' ? '#171a19' : '#070b0e';
  universe?.setTheme(theme);
  if (persist) {
    try { localStorage.setItem('harness-theme', theme); } catch {}
  }
}

let initialTheme = 'dark';
try {
  const savedTheme = localStorage.getItem('harness-theme');
  if (['light', 'neutral', 'dark'].includes(savedTheme)) initialTheme = savedTheme;
} catch {}
setTheme(initialTheme, false);

function renderDetail(item) {
  const stats = item.stats.map((value, index) => `
    <div class="stat-row">
      <span>${statLabels[index]}</span>
      <div class="stat-track"><i style="--value: ${value}%"></i></div>
      <output>${value}</output>
    </div>
  `).join('');
  detailContent.innerHTML = `
    <p class="detail-code">${item.code}</p>
    <h2>${item.name}</h2>
    <p class="detail-english">${item.english}</p>
    <p class="detail-summary">${item.summary}</p>
    <p class="metaphor">${item.metaphor}</p>
    <div class="flow-explanation">
      <p class="section-label">HOW TO READ THE MACHINE / 看懂装置</p>
      <p>${item.flow}</p>
    </div>
    <div class="stat-list">${stats}</div>
    <dl class="detail-facts">
      <div><dt>适合</dt><dd>${item.best}</dd></div>
      <div><dt>代价</dt><dd>${item.tradeoff}</dd></div>
      <div><dt>识别</dt><dd>${item.signal}</dd></div>
    </dl>
    <div class="detail-footer">
      <button data-step="-1">← 上一种</button>
      <span>${String(selectedIndex + 1).padStart(2, '0')} / 07</span>
      <button data-step="1">下一种 →</button>
    </div>
  `;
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
  document.title = `${item.name} · Agent Harness`;
}

function showOverview() {
  selectedIndex = -1;
  app.classList.remove('is-focused');
  detailPanel.setAttribute('aria-hidden', 'true');
  universe?.overview();
  document.title = 'Agent Harness · 七种范式控制舱';
}

function stepParadigm(direction) {
  const next = selectedIndex < 0
    ? (direction > 0 ? 0 : paradigms.length - 1)
    : (selectedIndex + direction + paradigms.length) % paradigms.length;
  selectParadigm(paradigms[next].id);
}

function updatePlayControl() {
  const playing = universe?.playing ?? false;
  document.querySelector('#pause-icon').hidden = !playing;
  document.querySelector('#play-icon').hidden = playing;
  playButton.setAttribute('aria-label', playing ? '暂停动画' : '继续动画');
  document.querySelector('#play-state').textContent = playing ? 'LIVE SIMULATION' : 'SIMULATION PAUSED';
}

function togglePlaying() {
  if (!universe) return;
  universe.setPlaying(!universe.playing);
  updatePlayControl();
}

function showSection(section) {
  if (section === currentSection) {
    if (section === 'paradigms') showOverview();
    return;
  }
  toolsExplorer.closeDetail();
  showOverview();
  const showTools = section === 'tools';
  if (showTools) resumePlaying = universe?.playing ?? false;
  currentSection = section;
  app.classList.toggle('is-tools', showTools);
  toolsView.hidden = !showTools;
  document.querySelector('#intro').hidden = showTools;
  document.querySelector('.view-controls').hidden = showTools;
  document.querySelector('#scene').setAttribute('aria-hidden', String(showTools));
  sectionButtons.forEach((button) => {
    const active = button.dataset.section === section;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  universe?.setActive(!showTools);
  universe?.setPlaying(showTools ? false : resumePlaying);
  updatePlayControl();
  toolsView.scrollTop = 0;
  document.title = showTools ? '桌面智能体工具 · Agent Harness' : 'Agent Harness · 七种范式控制舱';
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
  if (currentSection === 'tools') showSection('paradigms');
  else showOverview();
});
sectionButtons.forEach((button) => {
  button.addEventListener('click', () => showSection(button.dataset.section));
});
themeButtons.forEach((button) => {
  button.addEventListener('click', () => setTheme(button.dataset.themeValue));
});
document.querySelector('#close-detail').addEventListener('click', showOverview);
document.querySelector('#start-button').addEventListener('click', () => selectParadigm(paradigms[0].id));
playButton.addEventListener('click', togglePlaying);
document.querySelector('#help-button').addEventListener('click', openHelp);
document.querySelector('#close-help').addEventListener('click', closeHelp);
helpModal.addEventListener('click', (event) => {
  if (event.target === helpModal) closeHelp();
});
detailContent.addEventListener('click', (event) => {
  const button = event.target.closest('[data-step]');
  if (button) stepParadigm(Number(button.dataset.step));
});
document.querySelectorAll('[data-speed]').forEach((button) => {
  button.addEventListener('click', () => {
    universe?.setSpeed(Number(button.dataset.speed));
    document.querySelectorAll('[data-speed]').forEach((item) => item.classList.toggle('active', item === button));
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!helpModal.hidden) closeHelp();
    else if (toolsExplorer.closeDetail()) return;
    else if (currentSection === 'tools') showSection('paradigms');
    else showOverview();
    return;
  }
  if (!helpModal.hidden || toolsExplorer.isDetailOpen) return;
  if (event.target.matches('input, textarea')) return;
  if (event.key === 'Home') {
    event.preventDefault();
    if (currentSection === 'tools') showSection('paradigms');
    else showOverview();
    return;
  }
  if (currentSection === 'tools') return;
  if (event.code === 'Space') {
    event.preventDefault();
    togglePlaying();
  } else if (event.key === 'ArrowRight') {
    stepParadigm(1);
  } else if (event.key === 'ArrowLeft') {
    stepParadigm(-1);
  }
});

try {
  universe = createUniverse(document.querySelector('#scene'), paradigms, selectParadigm);
  universe.setTheme(initialTheme);
  updatePlayControl();
  document.querySelector('#loading').classList.add('done');
  setTimeout(() => { document.querySelector('#loading').hidden = true; }, 650);
} catch (error) {
  document.querySelector('#loading').hidden = true;
  const message = document.querySelector('#error-message');
  message.hidden = false;
  message.textContent = `3D 控制舱启动失败：${error.message}。请使用支持 WebGL 的现代浏览器，并确认硬件加速已开启。`;
  console.error(error);
}
