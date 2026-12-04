import { tools, toolCategories, toolLinks } from './data/tools.js';
import { toolCheatsheets } from './data/cheatsheets.js';
import { renderToolLogo } from './data/logos.js';
import { getLang, onLangChange, pick } from './data/i18n.js';

export function createManualPage() {
  const page = document.querySelector('#manual-page');
  const sidebarList = document.querySelector('#manual-tool-list');
  const content = document.querySelector('#manual-content');
  const searchInput = document.querySelector('#manual-search');
  const osSwitch = document.querySelector('#manual-os-switch');
  let selectedId = tools[0].id;
  let osFilter = 'all';

  function renderSidebar() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    const filtered = tools.filter((t) => {
      const text = `${t.name} ${t.nameEn || ''} ${t.cli} ${t.keywords || ''}`.toLocaleLowerCase();
      return text.includes(query);
    });
    sidebarList.innerHTML = filtered.map((tool) => `
      <button type="button" class="manual-nav-item ${tool.id === selectedId ? 'active' : ''}" data-manual-tool="${tool.id}">
        <span class="manual-nav-logo tool-logo-box" aria-hidden="true">${renderToolLogo(tool.id, tool.mark)}</span>
        <span class="manual-nav-text">
          <strong>${pick(tool.name, tool.nameEn)}</strong>
          <small>${tool.cli}</small>
        </span>
      </button>
    `).join('');
  }

  function renderContent() {
    const lang = getLang();
    const isEn = lang === 'en';
    const tool = tools.find((t) => t.id === selectedId) || tools[0];
    const sheet = toolCheatsheets[tool.id] || { docUrl: toolLinks[tool.id], commands: [], shortcuts: [] };
    const cats = toolCategories[lang];

    document.querySelector('#manual-back-label').textContent = isEn ? 'Back to Atlas' : '返回工具图谱';
    document.querySelector('#manual-heading').textContent = isEn ? 'CLI & Cross-Platform Shortcuts' : '命令行与全平台快捷键手册';
    searchInput.placeholder = isEn ? 'Filter tools...' : '筛选工具 / CLI...';

    const copyLabel = isEn ? 'Copy' : '复制';
    const showMac = osFilter === 'all' || osFilter === 'mac';
    const showWin = osFilter === 'all' || osFilter === 'win';

    const commandsHtml = sheet.commands.map((row) => `
      <div class="manual-cmd-row">
        <div class="manual-cmd-code">
          <code>${row.cmd}</code>
          <button type="button" class="mini-action-btn" data-copy-raw="${encodeURIComponent(row.cmd)}">${copyLabel}</button>
        </div>
        <p>${pick(row.desc, row.descEn)}</p>
      </div>
    `).join('');

    const shortcutsRows = sheet.shortcuts.map((s) => `
      <tr>
        <td class="sc-action">${pick(s.action, s.actionEn)}</td>
        ${showMac ? `<td><kbd>${s.mac}</kbd></td>` : ''}
        ${showWin ? `<td><kbd>${s.win}</kbd></td>` : ''}
        <td class="sc-platform"><span>${s.platform}</span></td>
      </tr>
    `).join('');

    content.innerHTML = `
      <div class="manual-hero" style="--tool-color: ${tool.color}">
        <div class="manual-hero-left">
          <div class="tool-detail-mark tool-logo-box" aria-hidden="true">${renderToolLogo(tool.id, tool.mark)}</div>
          <div>
            <p class="detail-code">${cats[tool.category].toUpperCase()} · ${pick(tool.version, tool.versionEn)}</p>
            <h3>${pick(tool.name, tool.nameEn)}</h3>
            <p class="manual-hero-sub">${pick(tool.tagline, tool.taglineEn)}</p>
          </div>
        </div>
        <div class="manual-hero-links">
          <a class="mini-action-btn" href="${sheet.docUrl || toolLinks[tool.id]}" target="_blank" rel="noopener noreferrer">${isEn ? 'Official CLI Docs ↗' : '官方命令行文档 ↗'}</a>
          ${tool.openSource ? `<a class="mini-action-btn manual-link-ghost" href="${tool.openSource}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>` : ''}
        </div>
      </div>

      <div class="manual-section">
        <p class="section-label">${isEn ? 'CLI COMMANDS & REFERENCE' : 'DETAILED CLI COMMANDS / 详细命令行与释义'}</p>
        <div class="manual-cmd-list">${commandsHtml}</div>
      </div>

      <div class="manual-section">
        <p class="section-label">${isEn ? 'KEYBOARD SHORTCUTS (MACOS / WINDOWS / LINUX)' : 'CROSS-PLATFORM SHORTCUTS / 全平台快捷键对照'}</p>
        <div class="manual-table-wrap">
          <table class="manual-sc-table">
            <thead>
              <tr>
                <th>${isEn ? 'Action' : '操作功能'}</th>
                ${showMac ? '<th>macOS</th>' : ''}
                ${showWin ? '<th>Windows / Linux</th>' : ''}
                <th>${isEn ? 'Surface' : '适用端'}</th>
              </tr>
            </thead>
            <tbody>${shortcutsRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function open(toolId) {
    if (toolId && tools.some((t) => t.id === toolId)) selectedId = toolId;
    page.hidden = false;
    renderSidebar();
    renderContent();
    content.scrollTop = 0;
  }

  function close() {
    if (page.hidden) return false;
    page.hidden = true;
    return true;
  }

  sidebarList.addEventListener('click', (event) => {
    const item = event.target.closest('[data-manual-tool]');
    if (!item) return;
    selectedId = item.dataset.manualTool;
    renderSidebar();
    renderContent();
    content.scrollTop = 0;
  });

  searchInput.addEventListener('input', renderSidebar);

  osSwitch.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-os]');
    if (!btn) return;
    osFilter = btn.dataset.os;
    osSwitch.querySelectorAll('[data-os]').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    renderContent();
  });

  content.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-copy-raw]');
    if (!btn) return;
    const raw = decodeURIComponent(btn.dataset.copyRaw);
    navigator.clipboard?.writeText(raw).catch(() => {});
    const old = btn.textContent;
    btn.textContent = getLang() === 'en' ? 'Copied ✓' : '已复制 ✓';
    btn.classList.add('is-copied');
    setTimeout(() => {
      btn.classList.remove('is-copied');
      btn.textContent = old;
    }, 1400);
  });

  document.querySelector('#close-manual').addEventListener('click', close);

  onLangChange(() => {
    if (!page.hidden) {
      renderSidebar();
      renderContent();
    }
  });

  return {
    open,
    close,
    get isOpen() { return !page.hidden; },
  };
}
