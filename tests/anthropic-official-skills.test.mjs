import test from 'node:test';
import assert from 'node:assert/strict';
import { anthropicOfficialSkills, buildAnthropicSkillCopyText } from '../src/data/anthropic-official-skills.js';
import { skills, skillCategories } from '../src/data/ecosystem.js';

const commit = '6e83444ffacecd38b93d1be8381967de84a427f6';

test('registers the 18 remaining Anthropic official skills', () => {
  assert.equal(anthropicOfficialSkills.length, 18);
  assert.equal(new Set(anthropicOfficialSkills.map((skill) => skill.id)).size, 18);
  assert.ok(anthropicOfficialSkills.every((skill) => skill.id !== 'anthropic-skill-creator'));
  assert.equal(skills.filter((skill) => skill.source?.publisher === 'Anthropic').length, 19);
  assert.equal(skills[0].id, 'anthropic-skill-creator');
});

test('every official skill has a single-skill install command and pinned source', () => {
  for (const skill of anthropicOfficialSkills) {
    const slug = skill.id.replace(/^anthropic-/, '');
    assert.equal(skill.repo, 'anthropics/skills');
    assert.equal(skill.installCmd, `npx skills add anthropics/skills --skill ${slug}`);
    assert.equal(skill.source.publisher, 'Anthropic');
    assert.equal(skill.source.commit, commit);
    assert.equal(skill.source.commitDate, '2026-12-01');
    assert.equal(skill.source.path, `skills/${slug}/SKILL.md`);
    assert.match(skill.source.originalUrl, new RegExp(`^https://github\\.com/anthropics/skills/blob/${commit}/skills/${slug}/SKILL\\.md$`));
    assert.match(skill.source.translationNote, /非 Anthropic 官方发布/);
  }
});

test('official descriptions are paired with complete Chinese translations', () => {
  for (const skill of anthropicOfficialSkills) {
    assert.equal(skill.guide.length, 1);
    const section = skill.guide[0];
    assert.equal(section.title, '官方描述');
    assert.equal(section.titleEn, 'Official description');
    assert.ok(section.en.length > 80);
    assert.ok(section.zh.length > 50);
    assert.doesNotMatch(section.en, /[\u4e00-\u9fff]/);
    assert.ok(skill.tagline);
    assert.ok(skill.taglineEn);
    assert.ok(skill.effect);
    assert.ok(skill.effectEn);
  }
});

test('uses the expanded ecosystem categories', () => {
  assert.equal(skillCategories.zh.docs, '文档与办公');
  assert.equal(skillCategories.zh.api, 'API 与集成');
  assert.equal(skillCategories.en.docs, 'Docs & Office');
  assert.equal(skillCategories.en.api, 'API & Integration');
  const validCategories = new Set(Object.keys(skillCategories.zh));
  for (const skill of anthropicOfficialSkills) {
    assert.ok(validCategories.has(skill.category), `${skill.id} has invalid category ${skill.category}`);
  }
});

test('marks Apache licenses and the unlicensed doc-coauthoring notice accurately', () => {
  for (const skill of anthropicOfficialSkills) {
    if (skill.id === 'anthropic-doc-coauthoring') {
      assert.equal(skill.source.license, 'Repository notice');
      assert.match(skill.source.licenseUrl, /README\.md#disclaimer$/);
    } else {
      assert.equal(skill.source.license, 'Apache-2.0');
      assert.match(skill.source.licenseUrl, /LICENSE\.txt$/);
    }
  }
});

test('copies bilingual descriptions with source attribution', () => {
  const skill = anthropicOfficialSkills.find((item) => item.id === 'anthropic-frontend-design');
  const text = buildAnthropicSkillCopyText(skill);
  assert.match(text, /Source: https:\/\/github\.com\/anthropics\/skills\/blob\/6e83444/);
  assert.match(text, /License: Apache-2.0/);
  assert.match(text, /## 官方描述 \/ Official description/);
  assert.match(text, /EN: Guidance for distinctive, intentional visual design/);
  assert.match(text, /ZH: 在构建新 UI 或改造现有 UI 时/);
});
