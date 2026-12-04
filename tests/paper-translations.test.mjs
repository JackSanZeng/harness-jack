import test from 'node:test';
import assert from 'node:assert/strict';
import { papers } from '../src/data/ecosystem.js';
import { paperTranslations, getPaperTranslation, buildPaperTranslationCopyText } from '../src/data/paper-translations.js';

test('every paper has an official-source bilingual entry', () => {
  assert.equal(papers.length, 9);
  assert.equal(Object.keys(paperTranslations).length, papers.length);
  for (const paper of papers) {
    const entry = getPaperTranslation(paper.id);
    assert.ok(entry, `${paper.id} is missing a translation entry`);
    if (paper.arxivId) {
      assert.match(entry.sourceUrl, new RegExp(`^https://arxiv\\.org/abs/${paper.arxivId.replace('.', '\\.')}v\\d+$`));
    } else {
      assert.equal(entry.sourceUrl, paper.url);
    }
    assert.match(entry.translationNote, /非官方发布/);
    assert.match(entry.translationNote, /不是全文翻译/);
  }
});

test('arXiv entries use official abstracts and contain no Chinese in English text', () => {
  for (const paper of papers.filter((item) => item.arxivId)) {
    const entry = getPaperTranslation(paper.id);
    assert.equal(entry.scope, 'abstract');
    assert.match(entry.sourceLabel, /arXiv 官方摘要/);
    assert.match(entry.sourceUrl, new RegExp(`arxiv\\.org/abs/${paper.arxivId.replace('.', '\\.')}v\\d+$`));
    assert.equal(entry.sections.length, 1);
    assert.equal(entry.sections[0].heading, 'Abstract');
    assert.doesNotMatch(entry.sections[0].en, /[\u4e00-\u9fff]/);
  }
});

test('all bilingual sections include complete English and Chinese text', () => {
  for (const [paperId, entry] of Object.entries(paperTranslations)) {
    assert.ok(entry.sections.length > 0, `${paperId} has no sections`);
    for (const section of entry.sections) {
      assert.ok(section.heading);
      assert.ok(section.headingZh);
      assert.ok(section.en.length > 120, `${paperId} English excerpt is too short`);
      assert.ok(section.zh.length > 80, `${paperId} Chinese translation is too short`);
      assert.doesNotMatch(section.en, /[\u4e00-\u9fff]/, `${paperId} English excerpt contains Chinese`);
    }
  }
});

test('Anthropic guide uses three official article excerpts', () => {
  const entry = getPaperTranslation('building-effective-agents');
  assert.equal(entry.scope, 'excerpt');
  assert.equal(entry.sourceUrl, 'https://www.anthropic.com/research/building-effective-agents');
  assert.deepEqual(entry.sections.map((section) => section.heading), [
    'Opening',
    'What are agents?',
    'When (and when not) to use agents',
  ]);
});

test('copy text preserves source attribution and both languages', () => {
  const text = buildPaperTranslationCopyText('swe-agent-aci');
  assert.match(text, /arXiv 官方摘要/);
  assert.match(text, /Source: https:\/\/arxiv\.org\/abs\/2405\.15793v3/);
  assert.match(text, /中文为学习用译文/);
  assert.match(text, /EN: Language model \(LM\) agents/);
  assert.match(text, /ZH: 语言模型（LM）智能体/);
  assert.equal(buildPaperTranslationCopyText('missing-paper'), '');
});
