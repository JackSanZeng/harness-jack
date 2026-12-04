import test from 'node:test';
import assert from 'node:assert/strict';
import { getPerksSyncDelay } from '../src/perks-sync.js';

test('schedules the next perks refresh from nextSyncAt', () => {
  const now = Date.parse('2026-12-04T00:00:00.000Z');
  const next = '2026-12-04T03:00:00.000Z';
  assert.equal(getPerksSyncDelay(next, now), 3 * 60 * 60 * 1000 + 1_000);
});

test('retries invalid or past sync times safely', () => {
  const now = Date.parse('2026-12-04T00:00:00.000Z');
  assert.equal(getPerksSyncDelay('invalid', now), 60_000);
  assert.equal(getPerksSyncDelay('2026-12-03T23:00:00.000Z', now), 1_000);
});
