import test from 'node:test';
import assert from 'node:assert/strict';
import { benchmarks, benchmarkScopeLabels } from '../src/data/benchmarks.js';

test('beginner samples distinguish model-only tests from harness tests', () => {
  const casual = benchmarks.filter((benchmark) => benchmark.kind === 'casual');
  assert.ok(casual.every((benchmark) => benchmark.testScope === 'model' || benchmark.testScope === 'harness'));
  assert.equal(benchmarks.find((benchmark) => benchmark.id === 'bird-bicycle').testScope, 'model');
  assert.equal(benchmarks.find((benchmark) => benchmark.id === 'playable-physics-game').testScope, 'model');
  assert.equal(benchmarks.find((benchmark) => benchmark.id === 'fix-repo-bug').testScope, 'harness');
  assert.equal(benchmarks.find((benchmark) => benchmark.id === 'clean-c-drive').testScope, 'harness');
  assert.equal(benchmarkScopeLabels.zh.model, '模型单测');
  assert.equal(benchmarkScopeLabels.en.harness, 'Harness + Model');
});
