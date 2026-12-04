import test from 'node:test';
import assert from 'node:assert/strict';
import { benchmarks, benchmarkTypeFilters } from '../src/data/benchmarks.js';
import { minimaxVideoSamples } from '../src/data/minimax-video-samples.js';

const sourceDoc = 'https://platform.minimax.cn/docs/guides/video-prompt';

test('registers six MiniMax H3 official video samples', () => {
  assert.equal(minimaxVideoSamples.length, 6);
  assert.equal(new Set(minimaxVideoSamples.map((sample) => sample.id)).size, 6);
  assert.equal(benchmarks.filter((item) => item.kind === 'sample').length, 6);
  assert.equal(benchmarkTypeFilters.zh.sample, '官方样例');
  assert.equal(benchmarkTypeFilters.en.sample, 'Official Samples');
});

test('each sample includes prompt, references, output, and official attribution', () => {
  for (const sample of minimaxVideoSamples) {
    assert.equal(sample.kind, 'sample');
    assert.equal(sample.scenario, 'visual');
    assert.equal(sample.officialUrl, sourceDoc);
    assert.equal(sample.sourceLabel, 'MiniMax H3 亮点功能示例');
    assert.ok(sample.title);
    assert.ok(sample.titleEn);
    assert.ok(sample.prompt.length > 80);
    assert.ok(sample.promptEn.length > 80);
    assert.ok(Array.isArray(sample.references));
    assert.match(sample.outputUrl, /^https:\/\/filecdn\.minimax\.chat\/docs\/h3-highlights\/.+\.mp4$/);
    assert.match(sample.mediaNote, /官方文档/);
    assert.match(sample.mediaNote, /不代表本项目复现结果/);
    for (const reference of sample.references) {
      assert.ok(reference.label);
      assert.ok(reference.labelEn);
      assert.match(reference.url, /^https:\/\/filecdn\.minimax\.chat\/docs\/h3-highlights\/.+\.png$/);
    }
  }
});

test('includes both text-to-video and reference-guided samples', () => {
  assert.equal(minimaxVideoSamples.find((sample) => sample.id === 'minimax-h3-kitchen-creature').references.length, 0);
  assert.ok(minimaxVideoSamples.filter((sample) => sample.references.length > 0).length >= 4);
  assert.ok(minimaxVideoSamples.some((sample) => sample.references.length === 4));
});

test('all sample media URLs are unique and use the official MiniMax CDN', () => {
  const urls = minimaxVideoSamples.flatMap((sample) => [sample.outputUrl, ...sample.references.map((reference) => reference.url)]);
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.every((url) => url.startsWith('https://filecdn.minimax.chat/docs/h3-highlights/')));
});
