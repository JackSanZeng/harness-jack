import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuotaLines, buildQuotaMeters, formatQuotaError, formatQuotaSummary } from '../src/quota-format.js';
import { modelCategories, modelFamilies } from '../src/data/models.js';

test('keeps zero balances and formats rolling, weekly, and monthly windows', () => {
  const quota = {
    valid: true,
    balance: 0,
    currency: 'CNY',
    windowQuota: 'api',
    windows: [
      { kind: 'rolling', total: 2000000, used: 1850000, remaining: 150000, unit: 'token', resetsAt: '2026-12-04T15:00:00+08:00', resetCards: 2 },
      { kind: 'weekly', total: 35000000, used: 26580000, remaining: 8420000, unit: 'token' },
      { kind: 'monthly', percent: 50, unit: 'percent', resetsAt: '2026-12-31T00:00:00Z' },
    ],
    breakdown: [
      { key: 'plan', value: 'PRO', unit: 'text' },
      { key: 'usage_weekly', value: 20, unit: 'usd' },
    ],
  };

  const lines = buildQuotaLines(quota, 'zh');
  assert.equal(lines[0], '官方余额: 0 CNY');
  assert.ok(lines.some((line) => line.startsWith('5h 窗口: 余 150,000 / 2,000,000 tok')));
  assert.ok(lines.some((line) => line.includes('重置卡 2')));
  assert.ok(lines.some((line) => line.startsWith('周限: 余 8,420,000 / 35,000,000 tok')));
  assert.ok(lines.some((line) => line.startsWith('月限: 50% 已用')));
  assert.ok(lines.includes('套餐: PRO'));
  assert.ok(lines.includes('周用量: 20 USD'));
  assert.equal(formatQuotaSummary(quota, 'zh'), '余额 0 CNY');
});

test('builds compact progress meters and concise subscription errors', () => {
  const meters = buildQuotaMeters({
    valid: true,
    windows: [
      { kind: 'rolling', total: 2000000, used: 1850000, remaining: 150000, unit: 'token' },
      { kind: 'weekly', total: 100, used: 100, remaining: 0, unit: 'token', status: 'rate-limited' },
      { kind: 'monthly', percent: 50, unit: 'percent' },
      { kind: 'weekly', unlimited: true, unit: 'token' },
    ],
  }, 'zh');
  assert.deepEqual(meters.map((m) => m.label), ['5h', '周', '月', '周']);
  assert.equal(meters[0].percent, 92.5);
  assert.equal(meters[1].limited, true);
  assert.equal(meters[2].percent, 50);
  assert.equal(meters[3].unlimited, true);
  assert.equal(formatQuotaError({ errorCode: 'subscription_ended' }, 'zh'), '订阅已到期');
  assert.equal(formatQuotaError({ errorCode: 'subscription_ended' }, 'en'), 'Subscription ended');
});

test('marks unavailable weekly/monthly and video quota as console-only', () => {
  const balanceOnly = buildQuotaLines({
    valid: true,
    balance: -1.23,
    currency: 'CNY',
    windowQuota: 'balance_only',
    windows: [],
  }, 'en');
  assert.ok(balanceOnly.includes('Weekly/Monthly: Balance account has no window quota'));

  const video = buildQuotaLines({
    valid: true,
    windowQuota: 'console',
    windows: [],
    videoQuota: { api: false },
  }, 'zh');
  assert.ok(video.includes('周/月限: 官方未开放 Key 查询，控制台可查'));
  assert.ok(video.includes('视频额度: 官方未开放 Key 查询，控制台可查'));
});

test('model catalog exposes proxy/direct filters and OpenCode/OpenRouter cards', () => {
  assert.equal(modelCategories.zh.proxy, '模型代理');
  assert.equal(modelCategories.zh.quota, '已配置额度');
  assert.equal(modelCategories.en.quota, 'Configured');
  assert.equal(modelCategories.en.direct, 'Direct Vendors');
  assert.ok(modelFamilies.some((m) => m.id === 'opencode' && m.providerId === 'opencode' && m.accessType === 'proxy'));
  assert.ok(modelFamilies.some((m) => m.id === 'openrouter' && m.providerId === 'openrouter' && m.accessType === 'proxy'));
  assert.ok(modelFamilies.filter((m) => m.accessType === 'direct').length >= 10);
  assert.equal(new Set(modelFamilies.map((m) => m.id)).size, modelFamilies.length);
});
