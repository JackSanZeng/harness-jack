import { tools, toolLinks, toolCategories } from './data/tools.js';
import { renderToolLogo } from './data/logos.js';
import { getLang, onLangChange, pick, uiText } from './data/i18n.js';

function hasCliCommand(tool) {
  return Boolean(tool.cli && !tool.cli.startsWith('无'));
}

export function createToolsExplorer({ onOpenManual } = {}) {
  const grid = document.querySelector('#tool-grid');
  const search = document.querySelector('#tool-search');
  const count = document.querySelector('#tool-count');
  const empty = document.querySelector('#tool-empty');
  const modal = document.querySelector('#tool-modal');
  const detail = document.querySelector('#tool-detail-content');
  const filterBar = document.querySelector('#tool-filters');
  let category = 'all';
  let activeToolId = null;
  let returnFocus;

  function renderFilters() {
    const cats = toolCategories[getLang()];
    filterBar.innerHTML = Object.entries(cats).map(([key, label]) => `
      <button class="${category === key ? 'active' : ''}" data-category="${key}" aria-pressed="${category === key}">${label}</button>
    `).join('');
  }

  function visibleTools() {
    const query = search.value.trim().toLocaleLowerCase();
    const cats = toolCategories[getLang()];
    return tools.filter((tool) => {
      const inCategory = category === 'all' || tool.category === category;
      const xStr = (tool.xPeople || []).map((p) => `${p.name} @${p.handle}`).join(' ');
      const modelsStr = (tool.supportedModels || []).join(' ');
      const searchable = [
        tool.name,
        tool.nameEn || '',
        tool.tagline,
        tool.taglineEn || '',
        tool.form,
        tool.formEn || '',
        tool.cli,
        tool.version,
        tool.keywords || '',
        tool.openSourceLabel || '',
        modelsStr,
        xStr,
        cats[tool.category],
      ].join(' ').toLocaleLowerCase();
      return inCategory && searchable.includes(query);
    });
  }

  function render() {
    const lang = getLang();
    const t = uiText[lang];
    const cats = toolCategories[lang];
    document.querySelector('#tools-kicker').textContent = t.toolsKicker;
    document.querySelector('#tools-title-main').textContent = t.toolsTitleMain;
    document.querySelector('#tools-title-accent').textContent = t.toolsTitleAccent;
    document.querySelector('#open-manual-label').textContent = lang === 'en' ? 'CLI & Shortcuts Manual' : 'CLI & 快捷键手册';
    search.placeholder = t.toolsSearchPlaceholder;
    empty.textContent = t.toolsEmpty;
    renderFilters();

    const matches = visibleTools();
    grid.innerHTML = matches.map((tool) => {
      const index = tools.indexOf(tool) + 1;
      const name = pick(tool.name, tool.nameEn);
      const tagline = pick(tool.tagline, tool.taglineEn);
      const form = pick(tool.form, tool.formEn);
      const version = pick(tool.version, tool.versionEn);
      const cliBadge = hasCliCommand(tool)
        ? `<code class="tool-chip tool-chip-cli">$ ${tool.cli}</code>`
        : `<span class="tool-chip">${t.guiBadge}</span>`;
      const ossBadge = tool.openSource
        ? `<span class="tool-chip tool-chip-oss">${t.ossBadge}</span>`
        : '';
      const xVoices = (tool.xPeople || []).length
        ? `<span class="tool-card-x">${tool.xPeople.map((p) => `<i>@${p.handle}</i>`).join('')}</span>`
        : '';
      return `
        <button class="tool-card" data-tool-id="${tool.id}" style="--tool-color: ${tool.color}" aria-label="${name}">
          <span class="tool-card-top">
            <span class="tool-mark tool-logo-box" aria-hidden="true">${renderToolLogo(tool.id, tool.mark)}</span>
            <span class="tool-top-right">
              ${ossBadge}
              <span class="tool-number">${String(index).padStart(2, '0')}</span>
            </span>
          </span>
          <span class="tool-card-body">
            <strong>${name}</strong>
            <span>${tagline}</span>
          </span>
          <span class="tool-card-specs">
            ${cliBadge}
            <span class="tool-version-pill">${version}</span>
          </span>
          ${xVoices}
          <span class="tool-card-meta"><span>${cats[tool.category]} · ${form}</span><span aria-hidden="true">→</span></span>
        </button>
      `;
    }).join('');
    count.textContent = `${String(matches.length).padStart(2, '0')} ITEMS`;
    empty.hidden = matches.length > 0;
  }

  function closeDetail() {
    if (modal.hidden) return false;
    modal.hidden = true;
    activeToolId = null;
    returnFocus?.focus();
    return true;
  }

  function openDetail(id, trigger) {
    const tool = tools.find((item) => item.id === id);
    if (!tool) return;
    activeToolId = id;
    if (trigger) returnFocus = trigger;
    const lang = getLang();
    const t = uiText[lang];
    const cats = toolCategories[lang];
    const name = pick(tool.name, tool.nameEn);
    const form = pick(tool.form, tool.formEn);
    const tagline = pick(tool.tagline, tool.taglineEn);
    const summary = pick(tool.summary, tool.summaryEn);
    const version = pick(tool.version, tool.versionEn);
    const cliText = pick(tool.cli, tool.cliEn);
    const cliHint = pick(tool.cliHint, tool.cliHintEn);
    const capabilities = pick(tool.capabilities, tool.capabilitiesEn);
    const scenario = pick(tool.scenario, tool.scenarioEn);

    const cliDisplay = hasCliCommand(tool)
      ? `<code>${tool.cli}</code>${cliHint ? `<small>${cliHint}</small>` : ''}`
      : `<span>${cliText}</span>${cliHint ? `<small>${cliHint}</small>` : ''}`;
    const openSourceDisplay = tool.openSource
      ? `<a class="tool-spec-link" href="${tool.openSource}" target="_blank" rel="noopener noreferrer">${tool.openSourceLabel || tool.openSource.replace('https://github.com/', '')}<span aria-hidden="true">↗</span></a>`
      : `<span class="tool-spec-muted">${t.specClosed}</span>`;
    const modelsBlock = (tool.supportedModels || []).length ? `
      <div class="tool-models-section">
        <p class="section-label">${t.supportedModelsLabel}</p>
        <div class="model-chip-list">
          ${tool.supportedModels.map((m) => `<span class="model-support-chip">${m}</span>`).join('')}
        </div>
      </div>
    ` : '';
    const xBlock = (tool.xPeople || []).length ? `
      <div class="tool-x-section">
        <p class="section-label">${t.xSectionLabel}</p>
        <div class="tool-x-list">
          ${tool.xPeople.map((person) => `
            <a class="x-person-pill" href="https://x.com/${person.handle}" target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20"/></svg>
              <strong>${person.name}</strong>
              <span>@${person.handle}</span>
              <i aria-hidden="true">↗</i>
            </a>
          `).join('')}
        </div>
      </div>
    ` : '';

    const manualCta = lang === 'en' ? 'CLI Commands & Shortcuts Manual' : '查看详细命令行与全平台快捷键';

    detail.innerHTML = `
      <div class="tool-detail-mark tool-logo-box" style="--tool-color: ${tool.color}" aria-hidden="true">${renderToolLogo(tool.id, tool.mark)}</div>
      <p class="detail-code">${cats[tool.category].toUpperCase()} / ${form}</p>
      <h2 id="tool-detail-title">${name}</h2>
      <p class="tool-detail-tagline">${tagline}</p>
      <p class="tool-detail-summary">${summary}</p>
      <div class="tool-runtime-specs">
        <p class="section-label">${t.specsSectionLabel}</p>
        <dl class="tool-spec-grid">
          <div class="tool-spec-item">
            <dt>${t.specCli}</dt>
            <dd>${cliDisplay}</dd>
          </div>
          <div class="tool-spec-item">
            <dt>${t.specVersion}</dt>
            <dd><span class="tool-spec-version">${version}</span></dd>
          </div>
          <div class="tool-spec-item">
            <dt>${t.specOss}</dt>
            <dd>${openSourceDisplay}</dd>
          </div>
        </dl>
      </div>
      <button type="button" class="drawer-manual-cta" data-open-manual="${tool.id}">
        <span>${manualCta}</span>
        <i aria-hidden="true">→</i>
      </button>
      ${modelsBlock}
      ${xBlock}
      <div class="tool-capabilities">
        <p class="section-label">${t.capSectionLabel}</p>
        <ol>${capabilities.map((capability, index) => `<li><span>0${index + 1}</span>${capability}</li>`).join('')}</ol>
      </div>
      <div class="tool-scenario">
        <p class="section-label">${t.workflowSectionLabel}</p>
        <p>${scenario}</p>
      </div>
      <div class="tool-links-row">
        <a class="tool-official" href="${toolLinks[tool.id]}" target="_blank" rel="noopener noreferrer">${t.visitOfficial}<span aria-hidden="true">↗</span></a>
        ${tool.openSource ? `<a class="tool-official tool-official-secondary" href="${tool.openSource}" target="_blank" rel="noopener noreferrer">${t.visitRepo}<span aria-hidden="true">↗</span></a>` : ''}
      </div>
      <div class="tool-detail-footer"><span>${cats[tool.category]}</span><span>${form}</span></div>
    `;
    modal.hidden = false;
    if (trigger) document.querySelector('#close-tool').focus();
  }

  filterBar.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    category = button.dataset.category;
    render();
  });
  search.addEventListener('input', render);
  grid.addEventListener('click', (event) => {
    const card = event.target.closest('[data-tool-id]');
    if (card) openDetail(card.dataset.toolId, card);
  });
  detail.addEventListener('click', (event) => {
    const manualBtn = event.target.closest('[data-open-manual]');
    if (manualBtn) {
      closeDetail();
      onOpenManual?.(manualBtn.dataset.openManual);
    }
  });
  document.querySelector('#open-manual-global')?.addEventListener('click', () => {
    onOpenManual?.(tools[0].id);
  });
  document.querySelector('#close-tool').addEventListener('click', closeDetail);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeDetail();
  });

  onLangChange(() => {
    render();
    if (activeToolId && !modal.hidden) openDetail(activeToolId, null);
  });

  render();
  return {
    openDetail,
    closeDetail,
    clearActive() { activeToolId = null; },
    get isDetailOpen() { return !modal.hidden; },
  };
}
