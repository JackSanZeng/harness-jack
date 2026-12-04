import { getLang, onLangChange, pick, uiText } from './data/i18n.js';
import { papers } from './data/ecosystem.js';
import { paradigms } from './data/paradigms.js';

export function createPaperReader({ onJumpParadigm } = {}) {
  const page = document.querySelector('#paper-reader-page');
  const closeBtn = document.querySelector('#close-paper-reader');
  const venueEl = document.querySelector('#reader-venue');
  const titleEl = document.querySelector('#reader-title');
  const formatSwitch = document.querySelector('#reader-format-switch');
  const extLink = document.querySelector('#reader-ext-link');
  const asideEl = document.querySelector('#paper-reader-aside');
  const stageEl = document.querySelector('#paper-reader-stage');

  let activePaperId = null;
  let readerMode = 'pdf'; // 'pdf' | 'html'

  function render() {
    if (!activePaperId || page.hidden) return;
    const paper = papers.find((p) => p.id === activePaperId);
    if (!paper) return;
    const lang = getLang();
    const isEn = lang === 'en';
    const t = uiText[lang];

    document.querySelector('#reader-back-label').textContent = t.readerBackLabel;
    document.querySelector('#reader-ext-label').textContent = t.readerExtLabel;
    venueEl.textContent = `${paper.year} · ${paper.venue}`;
    titleEl.textContent = paper.title;
    extLink.href = paper.arxivId
      ? (readerMode === 'html' ? `https://arxiv.org/html/${paper.arxivId}` : `https://arxiv.org/pdf/${paper.arxivId}`)
      : paper.url;

    formatSwitch.hidden = !paper.arxivId;
    if (paper.arxivId) {
      formatSwitch.querySelectorAll('[data-reader-mode]').forEach((btn) => {
        const active = btn.dataset.readerMode === readerMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
        btn.textContent = btn.dataset.readerMode === 'pdf'
          ? (isEn ? 'PDF Paper' : 'PDF 原文')
          : (isEn ? 'HTML Text' : 'HTML 网页');
      });
    }

    const matchedParadigm = paradigms.find((p) => p.id === paper.paradigmId);
    const pName = matchedParadigm ? pick(matchedParadigm.name, matchedParadigm.nameEn) : '';

    asideEl.innerHTML = `
      <div class="reader-aside-block">
        <p class="section-label">${isEn ? 'AUTHORS' : 'AUTHORS / 作者团队'}</p>
        <p class="reader-authors">${paper.authors}</p>
      </div>
      <div class="reader-aside-block">
        <p class="section-label">${t.paperContributionLabel}</p>
        <p class="reader-summary">${pick(paper.summary, paper.summaryEn)}</p>
      </div>
      <div class="reader-takeaway-card" style="--tool-color: ${paper.color}">
        <span>${t.paperTakeawayLabel}</span>
        <p>${pick(paper.takeaway, paper.takeawayEn)}</p>
      </div>
      ${matchedParadigm ? `
        <button type="button" class="tool-official reader-jump-btn" data-reader-jump="${paper.paradigmId}">
          <span>${t.jumpParadigm} (${pName})</span>
          <i aria-hidden="true">→</i>
        </button>
      ` : ''}
    `;

    if (paper.arxivId) {
      const iframeSrc = readerMode === 'html'
        ? `https://arxiv.org/html/${paper.arxivId}`
        : `https://arxiv.org/pdf/${paper.arxivId}#view=FitH`;
      stageEl.innerHTML = `
        <div class="reader-iframe-wrap">
          <iframe src="${iframeSrc}" title="${paper.title}" loading="eager"></iframe>
        </div>
      `;
    } else {
      const sections = pick(paper.fullDigest, paper.fullDigestEn) || [];
      stageEl.innerHTML = `
        <article class="reader-digest-article">
          <header class="reader-digest-head">
            <p class="detail-code">${paper.year} · ${paper.venue}</p>
            <h1>${paper.title}</h1>
            <p class="reader-digest-authors">${paper.authors}</p>
          </header>
          <div class="reader-digest-sections">
            ${sections.map((sec) => `
              <section class="reader-digest-sec">
                <h3>${sec.heading}</h3>
                <p>${sec.body}</p>
              </section>
            `).join('')}
          </div>
          <footer class="reader-digest-foot">
            <a class="tool-official" href="${paper.url}" target="_blank" rel="noopener noreferrer">
              <span>${isEn ? 'Open Original Engineering Blog' : '访问 Anthropic 官方英文全文'}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </footer>
        </article>
      `;
    }
  }

  function open(paperId) {
    const paper = papers.find((p) => p.id === paperId);
    if (!paper) return;
    activePaperId = paperId;
    readerMode = 'pdf';
    page.hidden = false;
    render();
    closeBtn.focus();
  }

  function close() {
    if (page.hidden) return false;
    page.hidden = true;
    activePaperId = null;
    stageEl.innerHTML = '';
    return true;
  }

  closeBtn.addEventListener('click', close);
  formatSwitch.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-reader-mode]');
    if (!btn) return;
    readerMode = btn.dataset.readerMode;
    render();
  });
  asideEl.addEventListener('click', (event) => {
    const jumpBtn = event.target.closest('[data-reader-jump]');
    if (!jumpBtn) return;
    const targetId = jumpBtn.dataset.readerJump;
    close();
    onJumpParadigm?.(targetId);
  });
  onLangChange(render);

  return {
    open,
    close,
    get isOpen() { return !page.hidden; },
  };
}
