import { getLang, onLangChange, pick, uiText } from './data/i18n.js';
import { papers } from './data/ecosystem.js';
import { paradigms } from './data/paradigms.js';
import { getPaperTranslation, buildPaperTranslationCopyText } from './data/paper-translations.js';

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
  let readerMode = 'bilingual'; // 'bilingual' | 'pdf' | 'html'

  function render() {
    if (!activePaperId || page.hidden) return;
    const paper = papers.find((p) => p.id === activePaperId);
    if (!paper) return;
    const lang = getLang();
    const isEn = lang === 'en';
    const t = uiText[lang];

    document.querySelector('#reader-back-label').textContent = t.readerBackLabel;
    document.querySelector('#reader-ext-label').textContent = readerMode === 'bilingual'
      ? (isEn ? 'Official source' : '官方出处')
      : t.readerExtLabel;
    venueEl.textContent = `${paper.year} · ${paper.venue}`;
    titleEl.textContent = paper.title;
    extLink.href = readerMode === 'bilingual'
      ? paper.url
      : paper.arxivId
        ? (readerMode === 'html' ? `https://arxiv.org/html/${paper.arxivId}` : `https://arxiv.org/pdf/${paper.arxivId}`)
        : paper.url;

    formatSwitch.hidden = false;
    formatSwitch.querySelectorAll('[data-reader-mode]').forEach((btn) => {
      const mode = btn.dataset.readerMode;
      const active = mode === readerMode;
      btn.hidden = !paper.arxivId && mode !== 'bilingual';
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
      btn.textContent = mode === 'bilingual'
        ? (isEn ? 'Bilingual' : '中英对照')
        : mode === 'pdf'
          ? (isEn ? 'PDF Paper' : 'PDF 原文')
          : (isEn ? 'HTML Text' : 'HTML 网页');
    });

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
        </button>
      ` : ''}
    `;

    if (readerMode === 'bilingual') {
      const translation = getPaperTranslation(paper.id);
      if (translation) {
        stageEl.innerHTML = `
          <article class="reader-bilingual-article">
            <header class="reader-digest-head">
              <p class="detail-code">${paper.year} · ${paper.venue}</p>
              <h1>${paper.title}</h1>
              <p class="reader-digest-authors">${paper.authors}</p>
            </header>
            <div class="reader-bilingual-source">
              <div>
                <span class="reader-bilingual-source-label">${isEn ? 'OFFICIAL SOURCE' : '官方出处'}</span>
                <p>${translation.sourceLabel}</p>
                <small>${isEn ? 'Chinese is a learning-oriented translation, not an official release. This view is not a full-paper translation.' : translation.translationNote}</small>
              </div>
              <div class="reader-bilingual-source-actions">
                <a class="tool-official" href="${translation.sourceUrl}" target="_blank" rel="noopener noreferrer">${isEn ? 'Open source' : '打开官方原文'} ↗</a>
                <button type="button" class="mini-action-btn" data-copy-paper-translation="${paper.id}">${isEn ? 'Copy bilingual text' : '复制中英对照'}</button>
              </div>
            </div>
            <div class="reader-bilingual-sections">
              ${translation.sections.map((section) => `
                <section class="reader-bilingual-sec">
                  <div class="reader-bilingual-sec-head">
                    <h3>${section.headingZh}</h3>
                    <span>${section.heading}</span>
                  </div>
                  <div class="reader-bilingual-grid">
                    <div class="reader-bilingual-col is-en">
                      <span class="reader-bilingual-lang">EN · ${isEn ? 'Official original' : '官方原文'}</span>
                      <p>${section.en}</p>
                    </div>
                    <div class="reader-bilingual-col is-zh">
                      <span class="reader-bilingual-lang">中文 · ${isEn ? 'Learning translation' : '学习用译文'}</span>
                      <p>${section.zh}</p>
                    </div>
                  </div>
                </section>
              `).join('')}
            </div>
            <footer class="reader-digest-foot">
              ${paper.arxivId ? `
                <a class="tool-official" href="https://arxiv.org/pdf/${paper.arxivId}" target="_blank" rel="noopener noreferrer">${isEn ? 'Read full PDF' : '阅读 PDF 全文'} ↗</a>
                <a class="tool-official" href="https://arxiv.org/html/${paper.arxivId}" target="_blank" rel="noopener noreferrer">${isEn ? 'Read HTML full text' : '阅读 HTML 全文'} ↗</a>
              ` : `
                <a class="tool-official" href="${paper.url}" target="_blank" rel="noopener noreferrer">${isEn ? 'Read full article' : '阅读官方全文'} ↗</a>
              `}
            </footer>
          </article>
        `;
      }
    } else if (paper.arxivId) {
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
    readerMode = 'bilingual';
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
  stageEl.addEventListener('click', (event) => {
    const copyBtn = event.target.closest('[data-copy-paper-translation]');
    if (!copyBtn) return;
    const text = buildPaperTranslationCopyText(copyBtn.dataset.copyPaperTranslation);
    if (text) copyTextWithFeedback(copyBtn, text);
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
