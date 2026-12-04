import test from 'node:test';
import assert from 'node:assert/strict';
import { anthropicSkillCreator, skills } from '../src/data/ecosystem.js';
import { buildSkillCreatorCopyText } from '../src/data/anthropic-skill-creator.js';

test('registers Anthropic Skill Creator as a unique ecosystem skill', () => {
  assert.equal(skills[0], anthropicSkillCreator);
  assert.equal(skills.filter((skill) => skill.id === 'anthropic-skill-creator').length, 1);
  assert.equal(anthropicSkillCreator.repo, 'anthropics/skills');
  assert.equal(anthropicSkillCreator.category, 'workflow');
  assert.equal(anthropicSkillCreator.installCmd, 'npx skills add anthropics/skills --skill skill-creator');
});

test('pins the official source and labels the Chinese translation', () => {
  const { source } = anthropicSkillCreator;
  assert.equal(source.publisher, 'Anthropic');
  assert.equal(source.commit, 'b0cbd3df1533b396d281a6886d5132f623393a9c');
  assert.match(source.originalUrl, /^https:\/\/github\.com\/anthropics\/skills\/blob\/b0cbd3d/);
  assert.match(source.originalUrl, /skills\/skill-creator\/SKILL\.md$/);
  assert.equal(source.license, 'Apache-2.0');
  assert.match(source.translationNote, /非 Anthropic 官方发布/);
});

test('provides complete English and Chinese core-guide pairs', () => {
  assert.equal(anthropicSkillCreator.guide.length, 8);
  for (const section of anthropicSkillCreator.guide) {
    assert.ok(section.title);
    assert.ok(section.titleEn);
    assert.ok(section.en.length > 80);
    assert.ok(section.zh.length > 50);
  }
});

test('copies bilingual guidance with attribution', () => {
  const text = buildSkillCreatorCopyText();
  assert.match(text, /Source: https:\/\/github\.com\/anthropics\/skills\/blob\/b0cbd3d/);
  assert.match(text, /License: Apache-2.0/);
  assert.match(text, /## 核心闭环 \/ The Core Loop/);
  assert.match(text, /EN: Decide what you want the skill to do/);
  assert.match(text, /ZH: 先确定你想让这个 skill 做什么/);
});
