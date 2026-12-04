import test from 'node:test';
import assert from 'node:assert/strict';
import { getModelParamProfile, normalizeModelParams } from '../src/data/model-params.js';

test('uses model-family parameter defaults and clamps user overrides', () => {
  const claude = getModelParamProfile('claude-fable');
  assert.equal(claude.temperature, 1);
  assert.equal(claude.maxTemperature, 1);
  assert.equal(claude.maxTokens, 8192);

  const kimi = getModelParamProfile('kimi-k3');
  assert.equal(kimi.temperature, 0.6);
  assert.equal(kimi.maxTokens, 32768);
  assert.equal(kimi.maxTemperature, 1);

  const normalized = normalizeModelParams(claude, { temperature: 5, maxTokens: 999999 });
  assert.equal(normalized.temperature, 1);
  assert.equal(normalized.maxTokens, 128000);
});
