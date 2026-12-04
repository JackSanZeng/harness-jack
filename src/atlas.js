import { benchmarks, benchmarkCategories } from './data/benchmarks.js';
import { skills, skillCategories, papers, paperCategories } from './data/ecosystem.js';
import { modelFamilies, modelCategories } from './data/models.js';
import { perks, perkCategories, getPerkStatus } from './data/perks.js';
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

function renderBeforeAfterCompare(skill, expanded = false) {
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

export function createAtlasModules({ onJumpParadigm, onSimulateBenchmark, onOpenSharedDrawer }) {
  const modal = document.querySelector('#tool-modal');
  const detail = document.querySelector('#tool-detail-content');
  let modelCat = 'all';
  let perkCat = 'all';
  let benchCat = 'all';
  let ecoCat = 'all';
  let paperCat = 'all';
  let activeDrawer = null;

  const modelLogoMap = {
    'gemini-4': 'gemini',
    'glm-5': 'zhipu',
    'kimi-k3': 'kimi',
    'doubao-seed': 'doubao-work',
    'step-5': 'stepcode',
  };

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

    document.querySelector('#models-grid').innerHTML = list.map((item) => {
      const name = pick(item.name, item.nameEn);
      const tagline = pick(item.tagline, item.taglineEn);
      const weightTag = item.openWeight ? t.modelOpenWeight : t.modelClosedWeight;
      const logoKey = modelLogoMap[item.id] || item.logoId;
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

  function renderPerks() {
    const lang = getLang();
    const t = uiText[lang];
    const cats = perkCategories[lang];
    document.querySelector('#perks-kicker').textContent = t.perksKicker;
    document.querySelector('#perks-title-main').textContent = t.perksTitleMain;
    document.querySelector('#perks-title-accent').textContent = t.perksTitleAccent;
    document.querySelector('#perks-subtitle').textContent = t.perksSubtitle;

    document.querySelector('#perks-filters').innerHTML = Object.entries(cats).map(([k, v]) => `
      <button class="${perkCat === k ? 'active' : ''}" data-perk-cat="${k}" aria-pressed="${perkCat === k}">${v}</button>
    `).join('');

    const list = perks.filter((p) => perkCat === 'all' || p.category === perkCat);
    document.querySelector('#perks-count').textContent = `${String(list.length).padStart(2, '0')} VERIFIED OFFERS`;

    document.querySelector('#perks-grid').innerHTML = list.map((perk) => {
      const status = getPerkStatus(perk);
      const statusText = lang === 'en' ? status.en : status.zh;
      const title = pick(perk.title, perk.titleEn);
      const reward = pick(perk.reward, perk.rewardEn);
      const platform = pick(perk.platform, perk.platformEn);
      const validFrom = pick(perk.validFrom, perk.validFromEn);
      const validUntil = pick(perk.validUntil, perk.validUntilEn);
      const evidence = pick(perk.evidence, perk.evidenceEn);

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
            <a class="mini-action-btn" href="${perk.sourceUrl}" target="_blank" rel="noopener noreferrer">${t.perkSourceBtn} ↗</a>
            <button type="button" class="bench-detail-trigger" data-open-perk="${perk.id}">
              <span>${lang === 'en' ? 'Details' : '领取详情'}</span><i aria-hidden="true">→</i>
            </button>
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

    const list = benchmarks.filter((b) => {
      if (benchCat === 'all') return true;
      if (benchCat === 'casual') return b.kind === 'casual';
      if (benchCat === 'official') return b.kind === 'official';
      return b.category === benchCat;
    });
    document.querySelector('#bench-count').textContent = `${String(list.length).padStart(2, '0')} ITEMS`;

    document.querySelector('#bench-grid').innerHTML = list.map((item) => {
      const title = pick(item.title, item.titleEn);
      const pLabel = pick(item.paradigmLabel, item.paradigmLabelEn);
      const isOfficial = item.kind === 'official';

      if (isOfficial) {
        const metric = pick(item.metric, item.metricEn);
        const evalMethod = pick(item.evalMethod, item.evalMethodEn);
        return `
          <article class="bench-card is-official" style="--tool-color: ${item.color}" data-bench-id="${item.id}">
            <div class="bench-card-head">
              <span class="bench-type-tag is-official">${t.benchTypeOfficial} · ${item.org}</span>
              <button type="button" class="paradigm-jump-chip" data-jump-paradigm="${item.paradigmId}" title="${t.jumpParadigm}">
                ${pLabel} ↗
              </button>
            </div>
            <h3 class="bench-card-title">${title}</h3>
            <div class="bench-official-metric">
              <span>${t.benchOfficialMetric}</span>
              <strong>${metric}</strong>
            </div>
            <p class="bench-official-method">${evalMethod}</p>
            <div class="bench-card-actions">
              <a class="mini-action-btn" href="${item.officialUrl}" target="_blank" rel="noopener noreferrer">${t.benchOfficialBtn} ↗</a>
              <button type="button" class="bench-detail-trigger" data-open-bench="${item.id}">
                <span>${lang === 'en' ? 'Protocol' : '评测细则'}</span><i aria-hidden="true">→</i>
              </button>
            </div>
          </article>
        `;
      }

      const prompt = pick(item.prompt, item.promptEn);
      return `
        <article class="bench-card is-casual" style="--tool-color: ${item.color}" data-bench-id="${item.id}">
          <div class="bench-card-head">
            <span class="bench-type-tag is-casual">${t.benchTypeCasual} · ${item.code}</span>
            <button type="button" class="paradigm-jump-chip" data-jump-paradigm="${item.paradigmId}" title="${t.jumpParadigm}">
              ${pLabel} ↗
            </button>
          </div>
          <h3 class="bench-card-title">${title}</h3>
          <blockquote class="bench-prompt-box">“${prompt}”</blockquote>
          <div class="bench-card-actions">
            <div class="bench-btn-group">
              <button type="button" class="mini-action-btn" data-copy-prompt="${item.id}">${t.copyBtn}</button>
              <button type="button" class="mini-action-btn is-sim" data-simulate-prompt="${encodeURIComponent(prompt)}" data-simulate-paradigm="${item.paradigmId}">
                ▶ ${t.benchSimulateBtn}
              </button>
            </div>
            <button type="button" class="bench-detail-trigger" data-open-bench="${item.id}">
              <i aria-hidden="true">→</i>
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
          ${renderBeforeAfterCompare(skill, false)}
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
    const logoKey = modelLogoMap[item.id] || item.logoId;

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
      </div>
    `;
    modal.hidden = false;
  }

  function openPerkDrawer(id) {
    const perk = perks.find((p) => p.id === id);
    if (!perk) return;
    activeDrawer = { type: 'perk', id };
    onOpenSharedDrawer?.();
    const lang = getLang();
    const t = uiText[lang];
    const status = getPerkStatus(perk);
    const statusText = lang === 'en' ? status.en : status.zh;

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
        <a class="tool-official" href="${perk.sourceUrl}" target="_blank" rel="noopener noreferrer">${pick(perk.sourceLabel, perk.sourceLabelEn)}<span aria-hidden="true">↗</span></a>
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

    if (item.kind === 'official') {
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
          <a class="tool-official" href="${item.officialUrl}" target="_blank" rel="noopener noreferrer">${t.benchOfficialBtn}<span aria-hidden="true">↗</span></a>
          <button type="button" class="tool-official tool-official-secondary" data-jump-paradigm="${item.paradigmId}">${t.jumpParadigm} (${pLabel})<span aria-hidden="true">→</span></button>
        </div>
      `;
    } else {
      const prompt = pick(item.prompt, item.promptEn);
      detail.innerHTML = `
        <p class="detail-code" style="--active-color: ${item.color}">${item.code} · ${pLabel}</p>
        <h2 id="tool-detail-title">${title}</h2>
        <div class="drawer-prompt-block" style="--tool-color: ${item.color}">
          <p class="section-label">${t.benchPromptLabel}</p>
          <blockquote>“${prompt}”</blockquote>
          <div class="bench-btn-group">
            <button type="button" class="mini-action-btn" data-copy-prompt="${item.id}">${t.copyBtn}</button>
            <button type="button" class="mini-action-btn is-sim" data-simulate-prompt="${encodeURIComponent(prompt)}" data-simulate-paradigm="${item.paradigmId}">▶ ${t.benchSimulateBtn}</button>
          </div>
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
          <button type="button" class="tool-official" data-simulate-prompt="${encodeURIComponent(prompt)}" data-simulate-paradigm="${item.paradigmId}">▶ ${t.benchSimulateBtn} (${pLabel})<span aria-hidden="true">→</span></button>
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
        ${renderBeforeAfterCompare(skill, true)}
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
    const t = uiText[getLang()];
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
    const perkFilter = event.target.closest('[data-perk-cat]');
    if (perkFilter) { perkCat = perkFilter.dataset.perkCat; renderPerks(); return; }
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

    const openModel = event.target.closest('.model-card');
    if (openModel) { openModelDrawer(openModel.dataset.modelId); return; }
    const openPerk = event.target.closest('[data-open-perk], .perk-card');
    if (openPerk) { openPerkDrawer(openPerk.dataset.openPerk || openPerk.dataset.perkId); return; }
    const openBench = event.target.closest('[data-open-bench], .bench-card');
    if (openBench) { openBenchmarkDrawer(openBench.dataset.openBench || openBench.dataset.benchId); return; }
    const openSkill = event.target.closest('[data-open-skill], .eco-card');
    if (openSkill) { openSkillDrawer(openSkill.dataset.openSkill || openSkill.dataset.skillId); return; }
    const openPaper = event.target.closest('[data-open-paper], .paper-card');
    if (openPaper) { openPaperDrawer(openPaper.dataset.openPaper || openPaper.dataset.paperId); }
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
      else if (activeDrawer.type === 'paper') openPaperDrawer(activeDrawer.id);
    }
  });

  renderModels();
  renderPerks();
  renderBenchmarks();
  renderEcosystem();
  renderPapers();

  return {
    clearActive() { activeDrawer = null; },
  };
}
