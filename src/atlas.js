import { benchmarks, benchmarkCategories } from './data/benchmarks.js';
import { skills, skillCategories, papers, paperCategories } from './data/ecosystem.js';
import { modelFamilies, modelCategories } from './data/models.js';
import { paradigms } from './data/paradigms.js';
import { renderToolLogo } from './data/logos.js';
import { getLang, onLangChange, pick, uiText } from './data/i18n.js';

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

function renderShowcaseSlot(skill, expanded = false) {
  const t = uiText[getLang()];
  const hint = pick(skill.previewHint, skill.previewHintEn);
  if (skill.previewImage) {
    return `
      <figure class="skill-showcase-slot ${expanded ? 'is-expanded' : ''} has-image">
        <img src="${skill.previewImage}" alt="${skill.name} output preview" loading="lazy" />
        <figcaption>${hint}</figcaption>
      </figure>
    `;
  }
  return `
    <div class="skill-showcase-slot ${expanded ? 'is-expanded' : ''}" role="img" aria-label="${hint}">
      <div class="showcase-reticle" aria-hidden="true"><i></i><span>16 : 10 PREVIEW SLOT</span><i></i></div>
      <strong>${hint}</strong>
      <small>${t.ecoSlotPending}</small>
      <code>public${skill.previewSlot}</code>
    </div>
  `;
}

export function createAtlasModules({ onJumpParadigm, onOpenSharedDrawer }) {
  const modal = document.querySelector('#tool-modal');
  const detail = document.querySelector('#tool-detail-content');
  let modelCat = 'all';
  let benchCat = 'all';
  let ecoCat = 'all';
  let paperCat = 'all';
  let activeDrawer = null;

  function renderModels() {
    const lang = getLang();
    const t = uiText[lang];
    const cats = modelCategories[lang];
    document.querySelector('#models-kicker').textContent = t.modelsKicker;
    document.querySelector('#models-title-main').textContent = t.modelsTitleMain;
    document.querySelector('#models-title-accent').textContent = t.modelsTitleAccent;
    document.querySelector('#models-subtitle').textContent = t.modelsSubtitle;

    document.querySelector('#models-filters').innerHTML = Object.entries(cats).map(([k, v]) => `
      <button class="${modelCat === k ? 'active' : ''}" data-model-cat="${k}" aria-pressed="${modelCat === k}">${v}</button>
    `).join('');

    const list = modelFamilies.filter((m) => {
      if (modelCat === 'all') return true;
      if (modelCat === 'open') return m.openWeight;
      return m.region === modelCat;
    });
    document.querySelector('#models-count').textContent = `${String(list.length).padStart(2, '0')} FAMILIES`;

    const logoMap = {
      'gemini-4': 'gemini',
      'glm-5': 'zhipu',
      'kimi-k3': 'kimi',
      'doubao-seed': 'doubao',
    };

    document.querySelector('#models-grid').innerHTML = list.map((item) => {
      const name = pick(item.name, item.nameEn);
      const tagline = pick(item.tagline, item.taglineEn);
      const weightTag = item.openWeight ? t.modelOpenWeight : t.modelClosedWeight;
      const logoKey = logoMap[item.id] || item.logoId;
      return `
        <article class="model-card" style="--tool-color: ${item.color}" data-model-id="${item.id}">
          <div class="tool-card-top">
            <span class="tool-mark tool-logo-box" aria-hidden="true">${renderToolLogo(logoKey, item.vendor.slice(0, 2))}</span>
            <span class="tool-top-right">
              <span class="tool-chip ${item.openWeight ? 'tool-chip-oss' : ''}">${weightTag}</span>
              <span class="tool-chip">CTX ${item.context}</span>
            </span>
          </div>
          <div class="model-card-head">
            <p class="model-vendor">${item.vendor}</p>
            <h3>${name}</h3>
            <p class="model-tagline">${tagline}</p>
          </div>
          <div class="model-chip-list">
            ${item.lineup.map((m) => `<span class="model-support-chip">${m}</span>`).join('')}
          </div>
          <div class="model-card-footer">
            <span class="model-fit-line">${item.bestHarness}</span>
            <span aria-hidden="true">→</span>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderBenchmarks() {
    const lang = getLang();
    const t = uiText[lang];
    const cats = benchmarkCategories[lang];
    document.querySelector('#bench-kicker').textContent = t.benchKicker;
    document.querySelector('#bench-title-main').textContent = t.benchTitleMain;
    document.querySelector('#bench-title-accent').textContent = t.benchTitleAccent;
    document.querySelector('#bench-subtitle').textContent = t.benchSubtitle;

    document.querySelector('#bench-filters').innerHTML = Object.entries(cats).map(([k, v]) => `
      <button class="${benchCat === k ? 'active' : ''}" data-bench-cat="${k}" aria-pressed="${benchCat === k}">${v}</button>
    `).join('');

    const list = benchmarks.filter((b) => benchCat === 'all' || b.category === benchCat);
    document.querySelector('#bench-count').textContent = `${String(list.length).padStart(2, '0')} PROMPTS`;
    document.querySelector('#bench-grid').innerHTML = list.map((item) => {
      const title = pick(item.title, item.titleEn);
      const prompt = pick(item.prompt, item.promptEn);
      const pLabel = pick(item.paradigmLabel, item.paradigmLabelEn);
      return `
        <article class="bench-card" style="--tool-color: ${item.color}" data-bench-id="${item.id}">
          <div class="bench-card-head">
            <span class="bench-code">${item.code}</span>
            <button type="button" class="paradigm-jump-chip" data-jump-paradigm="${item.paradigmId}" title="${t.jumpParadigm}">
              ${pLabel} ↗
            </button>
          </div>
          <h3 class="bench-card-title">${title}</h3>
          <blockquote class="bench-prompt-box">“${prompt}”</blockquote>
          <div class="bench-card-actions">
            <button type="button" class="mini-action-btn" data-copy-prompt="${item.id}">${t.copyBtn}</button>
            <button type="button" class="bench-detail-trigger" data-open-bench="${item.id}">
              <span>${cats[item.category]}</span><i aria-hidden="true">→</i>
            </button>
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
          ${renderShowcaseSlot(skill, false)}
          <div class="eco-card-footer">
            <button type="button" class="mini-action-btn" data-copy-skill="${skill.id}">${t.copyInstallBtn}</button>
            <div class="eco-footer-links">
              <a href="${skill.url}" target="_blank" rel="noopener noreferrer" class="eco-ext-link">GitHub ↗</a>
              <button type="button" class="bench-detail-trigger" data-open-skill="${skill.id}"><i aria-hidden="true">→</i></button>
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
            ${pName ? `<button type="button" class="paradigm-jump-chip" data-jump-paradigm="${paper.paradigmId}">${pName} ↗</button>` : ''}
          </div>
          <h3 class="paper-title">${paper.title}</h3>
          <p class="paper-authors">${paper.authors}</p>
          <p class="paper-summary">${summary}</p>
          <div class="paper-takeaway">
            <span>${t.paperTakeawayLabel}</span>
            <p>${takeaway}</p>
          </div>
          <div class="paper-footer">
            <a class="mini-action-btn paper-link-btn" href="${paper.url}" target="_blank" rel="noopener noreferrer">${t.readPaperBtn} ↗</a>
            <button type="button" class="bench-detail-trigger" data-open-paper="${paper.id}"><span>${cats[paper.category]}</span><i aria-hidden="true">→</i></button>
          </div>
        </article>
      `;
    }).join('');
  }

  function openModelDrawer(id) {
    const item = modelFamilies.find((m) => m.id === id);
    if (!item) return;
    activeDrawer = { type: 'model', id };
    onOpenSharedDrawer?.();
    const t = uiText[getLang()];
    const matchedParadigm = paradigms.find((p) => p.id === item.paradigmId);
    const pName = matchedParadigm ? pick(matchedParadigm.name, matchedParadigm.nameEn) : '';
    const logoMap = { 'gemini-4': 'gemini', 'glm-5': 'zhipu', 'kimi-k3': 'kimi', 'doubao-seed': 'doubao' };
    const logoKey = logoMap[item.id] || item.logoId;

    detail.innerHTML = `
      <div class="tool-detail-mark tool-logo-box" style="--tool-color: ${item.color}" aria-hidden="true">${renderToolLogo(logoKey, item.vendor.slice(0, 2))}</div>
      <p class="detail-code" style="--active-color: ${item.color}">${item.vendor.toUpperCase()} · CTX ${item.context}</p>
      <h2 id="tool-detail-title">${pick(item.name, item.nameEn)}</h2>
      <p class="tool-detail-tagline">${pick(item.tagline, item.taglineEn)}</p>
      <div class="tool-models-section" style="margin-top: 24px">
        <p class="section-label">${t.modelLineupLabel}</p>
        <div class="model-chip-list">
          ${item.lineup.map((m) => `<span class="model-support-chip">${m}</span>`).join('')}
        </div>
      </div>
      <div class="tool-scenario">
        <p class="section-label">${t.modelStrengthsLabel}</p>
        <p>${pick(item.strengths, item.strengthsEn)}</p>
      </div>
      <div class="tool-scenario">
        <p class="section-label">${t.modelFitLabel}</p>
        <p>${item.bestHarness}</p>
      </div>
      <div class="tool-links-row">
        <a class="tool-official" href="${item.url}" target="_blank" rel="noopener noreferrer">${t.visitPlayground}<span aria-hidden="true">↗</span></a>
        ${matchedParadigm ? `<button type="button" class="tool-official tool-official-secondary" data-jump-paradigm="${item.paradigmId}">${t.jumpParadigm} (${pName})<span aria-hidden="true">→</span></button>` : ''}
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
    const prompt = pick(item.prompt, item.promptEn);
    const pLabel = pick(item.paradigmLabel, item.paradigmLabelEn);
    const checks = pick(item.checkpoints, item.checkpointsEn);
    const pitfall = pick(item.pitfall, item.pitfallEn);

    detail.innerHTML = `
      <p class="detail-code" style="--active-color: ${item.color}">${item.code} · ${pLabel}</p>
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
        <button type="button" class="tool-official" data-jump-paradigm="${item.paradigmId}">${t.jumpParadigm} · ${pLabel}<span aria-hidden="true">→</span></button>
      </div>
    `;
    modal.hidden = false;
  }

  function openSkillDrawer(id) {
    const skill = skills.find((s) => s.id === id);
    if (!skill) return;
    activeDrawer = { type: 'skill', id };
    onOpenSharedDrawer?.();
    const lang = getLang();
    const t = uiText[lang];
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
      <div class="tool-scenario">
        <p class="section-label">${t.ecoShowcaseLabel}</p>
        ${renderShowcaseSlot(skill, true)}
      </div>
      <div class="tool-links-row">
        <a class="tool-official" href="${skill.url}" target="_blank" rel="noopener noreferrer">${t.visitRepo} (${skill.repo})<span aria-hidden="true">↗</span></a>
      </div>
    `;
    modal.hidden = false;
  }

  function openPaperDrawer(id) {
    const paper = papers.find((p) => p.id === id);
    if (!paper) return;
    activeDrawer = { type: 'paper', id };
    onOpenSharedDrawer?.();
    const lang = getLang();
    const t = uiText[lang];
    const summary = pick(paper.summary, paper.summaryEn);
    const takeaway = pick(paper.takeaway, paper.takeawayEn);
    const matchedParadigm = paradigms.find((item) => item.id === paper.paradigmId);
    const pName = matchedParadigm ? pick(matchedParadigm.name, matchedParadigm.nameEn) : '';

    detail.innerHTML = `
      <p class="detail-code" style="--active-color: ${paper.color}">${paper.year} · ${paper.venue}</p>
      <h2 id="tool-detail-title" class="drawer-paper-title">${paper.title}</h2>
      <p class="tool-detail-tagline">${paper.authors}</p>
      <div class="tool-scenario">
        <p class="section-label">${t.paperContributionLabel}</p>
        <p>${summary}</p>
      </div>
      <div class="tool-scenario">
        <p class="section-label">${t.paperTakeawayLabel}</p>
        <p>${takeaway}</p>
      </div>
      <div class="tool-links-row">
        <a class="tool-official" href="${paper.url}" target="_blank" rel="noopener noreferrer">${t.readPaperBtn}<span aria-hidden="true">↗</span></a>
        ${matchedParadigm ? `<button type="button" class="tool-official tool-official-secondary" data-jump-paradigm="${paper.paradigmId}">${t.jumpParadigm} (${pName})<span aria-hidden="true">→</span></button>` : ''}
      </div>
    `;
    modal.hidden = false;
  }

  document.addEventListener('click', (event) => {
    const modelFilter = event.target.closest('[data-model-cat]');
    if (modelFilter) { modelCat = modelFilter.dataset.modelCat; renderModels(); return; }
    const benchFilter = event.target.closest('[data-bench-cat]');
    if (benchFilter) { benchCat = benchFilter.dataset.benchCat; renderBenchmarks(); return; }
    const ecoFilter = event.target.closest('[data-eco-cat]');
    if (ecoFilter) { ecoCat = ecoFilter.dataset.ecoCat; renderEcosystem(); return; }
    const paperFilter = event.target.closest('[data-paper-cat]');
    if (paperFilter) { paperCat = paperFilter.dataset.paperCat; renderPapers(); return; }

    const copyPromptBtn = event.target.closest('[data-copy-prompt]');
    if (copyPromptBtn) {
      event.stopPropagation();
      const item = benchmarks.find((b) => b.id === copyPromptBtn.dataset.copyPrompt);
      if (item) copyTextWithFeedback(copyPromptBtn, pick(item.prompt, item.promptEn));
      return;
    }

    const copySkillBtn = event.target.closest('[data-copy-skill]');
    if (copySkillBtn) {
      event.stopPropagation();
      const skill = skills.find((s) => s.id === copySkillBtn.dataset.copySkill);
      if (skill) copyTextWithFeedback(copySkillBtn, skill.installCmd);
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

    const openModel = event.target.closest('.model-card');
    if (openModel) { openModelDrawer(openModel.dataset.modelId); return; }
    const openBench = event.target.closest('[data-open-bench], .bench-card');
    if (openBench) { openBenchmarkDrawer(openBench.dataset.openBench || openBench.dataset.benchId); return; }
    const openSkill = event.target.closest('[data-open-skill], .eco-card');
    if (openSkill) { openSkillDrawer(openSkill.dataset.openSkill || openSkill.dataset.skillId); return; }
    const openPaper = event.target.closest('[data-open-paper], .paper-card');
    if (openPaper) { openPaperDrawer(openPaper.dataset.openPaper || openPaper.dataset.paperId); }
  });

  onLangChange(() => {
    renderModels();
    renderBenchmarks();
    renderEcosystem();
    renderPapers();
    if (!modal.hidden && activeDrawer) {
      if (activeDrawer.type === 'model') openModelDrawer(activeDrawer.id);
      else if (activeDrawer.type === 'bench') openBenchmarkDrawer(activeDrawer.id);
      else if (activeDrawer.type === 'skill') openSkillDrawer(activeDrawer.id);
      else if (activeDrawer.type === 'paper') openPaperDrawer(activeDrawer.id);
    }
  });

  renderModels();
  renderBenchmarks();
  renderEcosystem();
  renderPapers();

  return {
    clearActive() { activeDrawer = null; },
  };
}
