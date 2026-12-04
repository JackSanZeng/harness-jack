import { perks as basePerks, getPerkStatus } from '../src/data/perks.js';

export const DEFAULT_SYNC_INTERVAL_MS = 3 * 60 * 60 * 1000; // 3 hours

export async function syncPerksCatalog({ fetchImpl = fetch, now = new Date() } = {}) {
  let freeModels = [];
  let liveSynced = false;
  let syncError = null;

  try {
    const res = await fetchImpl('https://openrouter.ai/api/v1/models', {
      method: 'GET',
      signal: AbortSignal.timeout?.(12_000),
    });
    if (res.ok) {
      const json = await res.json();
      const rows = Array.isArray(json?.data) ? json.data : [];
      freeModels = rows
        .filter((m) => {
          const id = String(m?.id || '');
          const pPrompt = String(m?.pricing?.prompt ?? '');
          const pComp = String(m?.pricing?.completion ?? '');
          return id.endsWith(':free') || (pPrompt === '0' && pComp === '0');
        })
        .slice(0, 24)
        .map((m) => ({
          id: m.id,
          name: m.name || m.id,
          contextLength: Number(m.context_length || 0),
        }));
      liveSynced = true;
    } else {
      syncError = `HTTP ${res.status}`;
    }
  } catch (err) {
    syncError = err?.message || 'Fetch error';
  }

  const enrichedPerks = basePerks.map((perk) => {
    const status = getPerkStatus(perk, now);
    if (perk.id === 'openrouter-free-models' && freeModels.length > 0) {
      return {
        ...perk,
        serverStatus: status,
        liveVerified: true,
        reward: `实时可用 ${freeModels.length} 款 :free 前沿模型 ($0)`,
        rewardEn: `${freeModels.length} live :free models verified ($0)`,
        liveFreeModels: freeModels.map((m) => m.id),
      };
    }
    return {
      ...perk,
      serverStatus: status,
      liveVerified: Boolean(perk.proofImage || !perk.expiresAt),
    };
  });

  const nowMs = now.getTime();
  return {
    ok: true,
    liveSynced,
    syncError,
    lastSyncedAt: new Date(nowMs).toISOString(),
    nextSyncAt: new Date(nowMs + DEFAULT_SYNC_INTERVAL_MS).toISOString(),
    intervalHours: 3,
    freeModels,
    perks: enrichedPerks,
  };
}
