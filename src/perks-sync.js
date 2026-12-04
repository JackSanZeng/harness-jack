export function getPerksSyncDelay(nextSyncAt, now = Date.now(), retryMs = 60_000) {
  const target = Date.parse(nextSyncAt);
  if (!Number.isFinite(target)) return Math.max(1_000, retryMs);
  return Math.max(1_000, target - now + 1_000);
}
