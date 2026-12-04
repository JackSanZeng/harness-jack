function hasValue(value) {
  return value !== null && value !== undefined && value !== '';
}

function formatNumber(value, maximumFractionDigits = 2) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  return num.toLocaleString('en-US', { maximumFractionDigits });
}

function compactWindowLabel(window, lang) {
  const isEn = lang === 'en';
  const resetKind = String(window.resetInterval || '').toLowerCase();
  if (resetKind === 'weekly' || window.kind === 'weekly') return isEn ? 'Week' : '周';
  if (resetKind === 'monthly' || window.kind === 'monthly') return isEn ? 'Month' : '月';
  if (resetKind === 'daily') return isEn ? 'Day' : '日';
  if (window.kind === 'rolling') return '5h';
  return isEn ? 'Key' : '限额';
}

function formatReset(value) {
  const ms = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return '';
  const date = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function windowLabel(window, lang) {
  const isEn = lang === 'en';
  const resetKind = String(window.resetInterval || '').toLowerCase();
  if (resetKind === 'weekly' || window.kind === 'weekly') return isEn ? 'Weekly' : '周限';
  if (resetKind === 'monthly' || window.kind === 'monthly') return isEn ? 'Monthly' : '月限';
  if (resetKind === 'daily') return isEn ? 'Daily' : '日限';
  if (window.kind === 'rolling') return isEn ? '5h Window' : '5h 窗口';
  return isEn ? 'Key Limit' : 'Key 限额';
}

function formatWindow(window, lang) {
  const isEn = lang === 'en';
  const label = windowLabel(window, lang);
  if (window.unlimited) return `${label}: ${isEn ? 'Unlimited' : '无限'}`;

  const unit = window.unit === 'usd' ? 'USD' : (window.unit === 'credit' ? (isEn ? 'credits' : '点数') : 'tok');
  let value = '';
  if (window.unit === 'percent') {
    value = hasValue(window.percent) ? `${formatNumber(window.percent, 1)}% ${isEn ? 'used' : '已用'}` : (isEn ? 'meter available' : 'meter 可用');
  } else if (hasValue(window.remaining) && hasValue(window.total)) {
    value = `${isEn ? 'Left' : '余'} ${formatNumber(window.remaining)} / ${formatNumber(window.total)} ${unit}`;
  } else if (hasValue(window.used) && hasValue(window.total)) {
    value = `${isEn ? 'Used' : '已用'} ${formatNumber(window.used)} / ${formatNumber(window.total)} ${unit}`;
  } else if (hasValue(window.remaining)) {
    value = `${isEn ? 'Left' : '余'} ${formatNumber(window.remaining)} ${unit}`;
  } else if (hasValue(window.total)) {
    value = `${isEn ? 'Total' : '总量'} ${formatNumber(window.total)} ${unit}`;
  }

  const reset = formatReset(window.resetsAt);
  const status = window.status === 'rate-limited' ? (isEn ? ' · rate-limited' : ' · 已限流') : '';
  const resetCards = window.resetCards !== null && window.resetCards !== undefined
    ? ` · ${isEn ? 'Resets' : '重置卡'} ${formatNumber(window.resetCards, 0)}`
    : '';
  return `${label}: ${value || (isEn ? 'Unavailable' : '暂无数据')}${reset ? ` · ${reset} ${isEn ? 'reset' : '重置'}` : ''}${status}${resetCards}`;
}

function breakdownLabel(key, label, lang) {
  const isEn = lang === 'en';
  if (label) return label;
  const labels = {
    granted: isEn ? 'Granted' : '赠金',
    topped_up: isEn ? 'Top-up' : '充值',
    voucher: isEn ? 'Voucher' : '代金券',
    cash: isEn ? 'Cash' : '现金',
    account_type: isEn ? 'Account' : '账户类型',
    usage_daily: isEn ? 'Daily Spend' : '日用量',
    usage_weekly: isEn ? 'Weekly Spend' : '周用量',
    usage_monthly: isEn ? 'Monthly Spend' : '月用量',
    usage_total: isEn ? 'Total Spend' : '累计用量',
    rate_limit: isEn ? 'Rate Limit' : '速率限制',
    plan: isEn ? 'Plan' : '套餐',
  };
  return labels[key] || key;
}

function formatBreakdownRow(row, lang) {
  const isEn = lang === 'en';
  const label = breakdownLabel(row.key, row.label, lang);
  if (!hasValue(row.value)) return `${label}: —`;
  if (row.unit === 'text') return `${label}: ${row.value}`;
  if (hasValue(row.total)) return `${label}: ${formatNumber(row.value)} / ${formatNumber(row.total)} ${row.unit === 'token' ? 'tok' : row.unit}`;
  const unit = row.unit === 'token' ? 'tok' : (row.unit === 'usd' ? 'USD' : (row.unit || ''));
  return `${label}: ${formatNumber(row.value)} ${unit}`.trim();
}

export function buildQuotaLines(quota, lang = 'zh', { includeNote = false } = {}) {
  if (!quota) return [];
  const isEn = lang === 'en';
  const lines = [];

  if (hasValue(quota.balance)) {
    lines.push(`${isEn ? 'Balance' : '官方余额'}: ${formatNumber(quota.balance)} ${quota.currency || ''}`.trim());
  }

  for (const window of Array.isArray(quota.windows) ? quota.windows : []) {
    lines.push(formatWindow(window, lang));
  }

  const breakdown = Array.isArray(quota.breakdown) ? quota.breakdown : [];
  for (const row of breakdown.slice(0, 6)) {
    const line = formatBreakdownRow(row, lang);
    if (line && !lines.includes(line)) lines.push(line);
  }

  if (quota.modelCount !== null && quota.modelCount !== undefined) {
    lines.push(`${isEn ? 'Verified Models' : '可用模型数'}: ${formatNumber(quota.modelCount, 0)}`);
  }

  if ((!quota.windows || quota.windows.length === 0) && quota.valid) {
    if (quota.windowQuota === 'balance_only') {
      lines.push(`${isEn ? 'Weekly/Monthly' : '周/月限'}: ${isEn ? 'Balance account has no window quota' : '余额账户无窗口额度'}`);
    } else if (quota.windowQuota === 'console') {
      lines.push(`${isEn ? 'Weekly/Monthly' : '周/月限'}: ${isEn ? 'Console only (no official Key API)' : '官方未开放 Key 查询，控制台可查'}`);
    }
  }

  if (quota.videoQuota?.api === false) {
    lines.push(`${isEn ? 'Video Quota' : '视频额度'}: ${isEn ? 'Console only (no official Key API)' : '官方未开放 Key 查询，控制台可查'}`);
  }

  if (includeNote && quota.note) lines.push(`${isEn ? 'Status' : '接口状态'}: ${quota.note}`);
  return lines;
}

export function buildQuotaMeters(quota, lang = 'zh') {
  if (!quota || !Array.isArray(quota.windows)) return [];
  return quota.windows.map((window) => {
    let percent = toNumber(window.percent);
    if (percent === null && hasValue(window.total) && Number(window.total) > 0) {
      if (hasValue(window.used)) percent = (Number(window.used) / Number(window.total)) * 100;
      else if (hasValue(window.remaining)) percent = ((Number(window.total) - Number(window.remaining)) / Number(window.total)) * 100;
    }
    return {
      label: compactWindowLabel(window, lang),
      percent: percent === null ? null : Math.max(0, Math.min(100, percent)),
      unlimited: Boolean(window.unlimited),
      limited: window.status === 'rate-limited' || (percent !== null && percent >= 100),
      resetsAt: window.resetsAt ?? null,
    };
  });
}

export function formatQuotaError(quota, lang = 'zh') {
  const isEn = lang === 'en';
  if (quota?.errorCode === 'subscription_ended') {
    return isEn ? 'Subscription ended' : '订阅已到期';
  }
  if (quota?.errorCode === 'subscription_required') {
    return isEn ? 'Subscription required' : '需要订阅';
  }
  if (quota?.errorCode === 'invalid_key') {
    return isEn ? 'Invalid key' : 'Key 无效';
  }
  if (quota?.errorCode === 'forbidden') {
    return isEn ? 'Access denied' : '无权访问';
  }
  return isEn ? 'Quota unavailable' : '额度暂不可用';
}

export function formatQuotaSummary(quota, lang = 'zh') {
  if (!quota?.valid) return formatQuotaError(quota, lang);
  const meters = buildQuotaMeters(quota, lang);
  if (hasValue(quota.balance)) {
    return `${lang === 'en' ? 'Balance' : '余额'} ${formatNumber(quota.balance)} ${quota.currency || ''}`.trim();
  }
  const first = meters.find((meter) => hasValue(meter.percent));
  if (first) return `${first.label} ${Math.round(first.percent)}%`;
  if (quota.modelCount !== null && quota.modelCount !== undefined) {
    return `${lang === 'en' ? 'Connected' : '已连接'} · ${formatNumber(quota.modelCount, 0)} ${lang === 'en' ? 'models' : '模型'}`;
  }
  return lang === 'en' ? 'Connected' : '已连接';
}

function toNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}
