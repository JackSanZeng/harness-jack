import { tools, toolLinks } from './data/tools.js';

const categoryNames = {
  all: '全部',
  coding: 'Coding',
  office: '办公',
  personal: 'Personal Agent',
};

function hasCliCommand(tool) {
  return Boolean(tool.cli && !tool.cli.startsWith('无'));
}

export function createToolsExplorer() {
  const grid = document.querySelector('#tool-grid');
  const search = document.querySelector('#tool-search');
  const count = document.querySelector('#tool-count');
  const empty = document.querySelector('#tool-empty');
  const modal = document.querySelector('#tool-modal');
  const detail = document.querySelector('#tool-detail-content');
  const filters = [...document.querySelectorAll('[data-category]')];
  let category = 'all';
  let returnFocus;

  function visibleTools() {
    const query = search.value.trim().toLocaleLowerCase();
    return tools.filter((tool) => {
      const inCategory = category === 'all' || tool.category === category;
      const searchable = [
        tool.name,
        tool.tagline,
        tool.form,
        tool.cli,
        tool.version,
        tool.keywords || '',
        tool.openSourceLabel || '',
        categoryNames[tool.category],
      ].join(' ').toLocaleLowerCase();
      return inCategory && searchable.includes(query);
    });
  }

  function render() {
    const matches = visibleTools();
    grid.innerHTML = matches.map((tool) => {
      const index = tools.indexOf(tool) + 1;
      const cliBadge = hasCliCommand(tool)
        ? `<code class="tool-chip tool-chip-cli">$ ${tool.cli}</code>`
        : '<span class="tool-chip">GUI / 云端</span>';
      const ossBadge = tool.openSource
        ? '<span class="tool-chip tool-chip-oss">开源</span>'
        : '';
      return `
        <button class="tool-card" data-tool-id="${tool.id}" style="--tool-color: ${tool.color}" aria-label="查看 ${tool.name} 详情">
          <span class="tool-card-top">
            <span class="tool-mark" aria-hidden="true">${tool.mark}</span>
            <span class="tool-top-right">
              ${ossBadge}
              <span class="tool-number">${String(index).padStart(2, '0')}</span>
            </span>
          </span>
          <span class="tool-card-body">
            <strong>${tool.name}</strong>
            <span>${tool.tagline}</span>
          </span>
          <span class="tool-card-specs">
            ${cliBadge}
            <span class="tool-version-pill">${tool.version}</span>
          </span>
          <span class="tool-card-meta"><span>${categoryNames[tool.category]} · ${tool.form}</span><span aria-hidden="true">→</span></span>
        </button>
      `;
    }).join('');
    count.textContent = `${String(matches.length).padStart(2, '0')} TOOLS`;
    empty.hidden = matches.length > 0;
  }

  function closeDetail() {
    if (modal.hidden) return false;
    modal.hidden = true;
    returnFocus?.focus();
    return true;
  }

  function openDetail(id, trigger) {
    const tool = tools.find((item) => item.id === id);
    if (!tool) return;
    returnFocus = trigger;
    const cliDisplay = hasCliCommand(tool)
      ? `<code>${tool.cli}</code>${tool.cliHint ? `<small>${tool.cliHint}</small>` : ''}`
      : `<span>${tool.cli}</span>${tool.cliHint ? `<small>${tool.cliHint}</small>` : ''}`;
    const openSourceDisplay = tool.openSource
      ? `<a class="tool-spec-link" href="${tool.openSource}" target="_blank" rel="noopener noreferrer">${tool.openSourceLabel || tool.openSource.replace('https://github.com/', '')}<span aria-hidden="true">↗</span></a>`
      : '<span class="tool-spec-muted">未开源（官方闭源分发）</span>';

    detail.innerHTML = `
      <div class="tool-detail-mark" style="--tool-color: ${tool.color}" aria-hidden="true">${tool.mark}</div>
      <p class="detail-code">${categoryNames[tool.category].toUpperCase()} / ${tool.form}</p>
      <h2 id="tool-detail-title">${tool.name}</h2>
      <p class="tool-detail-tagline">${tool.tagline}</p>
      <p class="tool-detail-summary">${tool.summary}</p>
      <div class="tool-runtime-specs">
        <p class="section-label">CLI · VERSION · OPEN SOURCE / 终端与版本信息</p>
        <dl class="tool-spec-grid">
          <div class="tool-spec-item">
            <dt>命令行</dt>
            <dd>${cliDisplay}</dd>
          </div>
          <div class="tool-spec-item">
            <dt>最新版本</dt>
            <dd><span class="tool-spec-version">${tool.version}</span></dd>
          </div>
          <div class="tool-spec-item">
            <dt>开源链接</dt>
            <dd>${openSourceDisplay}</dd>
          </div>
        </dl>
      </div>
      <div class="tool-capabilities">
        <p class="section-label">HARNESS CAPABILITIES / 工具能力</p>
        <ol>${tool.capabilities.map((capability, index) => `<li><span>0${index + 1}</span>${capability}</li>`).join('')}</ol>
      </div>
      <div class="tool-scenario">
        <p class="section-label">TYPICAL WORKFLOW / 典型任务</p>
        <p>${tool.scenario}</p>
      </div>
      <div class="tool-links-row">
        <a class="tool-official" href="${toolLinks[tool.id]}" target="_blank" rel="noopener noreferrer">访问官网<span aria-hidden="true">↗</span></a>
        ${tool.openSource ? `<a class="tool-official tool-official-secondary" href="${tool.openSource}" target="_blank" rel="noopener noreferrer">开源仓库<span aria-hidden="true">↗</span></a>` : ''}
      </div>
      <div class="tool-detail-footer"><span>${categoryNames[tool.category]}</span><span>${tool.form}</span></div>
    `;
    modal.hidden = false;
    document.querySelector('#close-tool').focus();
  }

  filters.forEach((button) => {
    button.addEventListener('click', () => {
      category = button.dataset.category;
      filters.forEach((item) => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      render();
    });
  });
  search.addEventListener('input', render);
  grid.addEventListener('click', (event) => {
    const card = event.target.closest('[data-tool-id]');
    if (card) openDetail(card.dataset.toolId, card);
  });
  document.querySelector('#close-tool').addEventListener('click', closeDetail);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeDetail();
  });

  render();
  return { closeDetail, get isDetailOpen() { return !modal.hidden; } };
}
