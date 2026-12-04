export class ProviderValidationError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'ProviderValidationError';
    this.status = status;
  }
}

export const PROVIDER_ENDPOINTS = {
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    protocol: 'openai-compat',
    defaultRegion: 'global',
    regions: {
      global: 'https://openrouter.ai/api/v1',
    },
    keyUrl: 'https://openrouter.ai/settings/keys',
    supportsOAuth: true,
    quotaPath: '/credits',
    quotaMode: 'balance',
    defaultModels: ['anthropic/claude-sonnet-4', 'google/gemini-2.5-flash', 'deepseek/deepseek-r1:free', 'x-ai/grok-4'],
  },
  claude: {
    id: 'claude',
    label: 'Anthropic Claude',
    protocol: 'anthropic',
    defaultRegion: 'global',
    regions: {
      global: 'https://api.anthropic.com/v1',
    },
    keyUrl: 'https://console.anthropic.com/settings/keys',
    quotaPath: '/models',
    quotaMode: 'meter',
    defaultModels: ['claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-3-7-sonnet-20250219'],
  },
  gemini: {
    id: 'gemini',
    label: 'Google AI Studio',
    protocol: 'gemini',
    defaultRegion: 'global',
    regions: {
      global: 'https://generativelanguage.googleapis.com/v1beta',
    },
    keyUrl: 'https://aistudio.google.com/apikey',
    quotaPath: '/models',
    quotaMode: 'meter',
    defaultModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    protocol: 'openai-compat',
    defaultRegion: 'global',
    regions: {
      global: 'https://api.openai.com/v1',
    },
    keyUrl: 'https://platform.openai.com/api-keys',
    quotaPath: '/models',
    quotaMode: 'meter',
    defaultModels: ['gpt-4.1', 'o4-mini', 'gpt-4o'],
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    protocol: 'openai-compat',
    defaultRegion: 'global',
    regions: {
      global: 'https://api.deepseek.com',
    },
    keyUrl: 'https://platform.deepseek.com/api_keys',
    quotaPath: '/user/balance',
    quotaMode: 'balance',
    defaultModels: ['deepseek-chat', 'deepseek-reasoner'],
  },
  kimi: {
    id: 'kimi',
    label: 'Moonshot Kimi',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://api.moonshot.cn/v1',
      intl: 'https://api.moonshot.ai/v1',
    },
    keyUrl: 'https://platform.moonshot.cn/console/api-keys',
    quotaPath: '/users/me/balance',
    quotaMode: 'balance',
    defaultModels: ['kimi-k2-0905-preview', 'moonshot-v1-auto', 'moonshot-v1-32k'],
  },
  stepfun: {
    id: 'stepfun',
    label: 'StepFun (阶跃星辰)',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://api.stepfun.com/v1',
    },
    keyUrl: 'https://platform.stepfun.com/interface-key',
    quotaPath: '/accounts',
    quotaMode: 'balance',
    defaultModels: ['step-2-16k', 'step-1-8k', 'step-1o-turbo-vision'],
  },
  minimax: {
    id: 'minimax',
    label: 'MiniMax',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://api.minimaxi.com/v1',
      intl: 'https://api.minimax.io/v1',
    },
    keyUrl: 'https://platform.minimaxi.com/user-center/basic-information/interface-key',
    quotaPath: '/token_plan/remains',
    quotaMode: 'token_plan',
    defaultModels: ['MiniMax-Text-01', 'MiniMax-M1'],
  },
  glm: {
    id: 'glm',
    label: 'Z.ai (智谱 GLM)',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://open.bigmodel.cn/api/paas/v4',
      intl: 'https://api.z.ai/api/paas/v4',
    },
    keyUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    quotaPath: '/models',
    quotaMode: 'meter',
    defaultModels: ['glm-4-plus', 'glm-4-air-250414', 'glm-z1-air'],
  },
  qwen: {
    id: 'qwen',
    label: 'Alibaba Qwen (百炼)',
    protocol: 'openai-compat',
    defaultRegion: 'cn',
    regions: {
      cn: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      intl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    },
    keyUrl: 'https://bailian.console.aliyun.com/?apiKey=1#/api-key',
    quotaPath: '/models',
    quotaMode: 'meter',
    defaultModels: ['qwen-plus', 'qwen-max', 'qwen3-235b-a22b'],
  },
};

export function resolveProviderConfig(providerId, region) {
  if (typeof providerId !== 'string' || !Object.hasOwn(PROVIDER_ENDPOINTS, providerId)) {
    throw new ProviderValidationError(`Unsupported provider: ${String(providerId)}`, 400);
  }
  const entry = PROVIDER_ENDPOINTS[providerId];
  const targetRegion = region || entry.defaultRegion;
  if (typeof targetRegion !== 'string' || !Object.hasOwn(entry.regions, targetRegion)) {
    throw new ProviderValidationError(`Unsupported region "${String(targetRegion)}" for provider "${providerId}"`, 400);
  }
  const baseUrl = entry.regions[targetRegion];
  return {
    providerId: entry.id,
    protocol: entry.protocol,
    region: targetRegion,
    baseUrl,
    entry,
  };
}

function buildAuthHeaders(protocol, apiKey) {
  if (typeof apiKey !== 'string' || !apiKey.trim() || /[\r\n\x00-\x1F\x7F]|[^\x20-\x7E]/.test(apiKey)) {
    throw new ProviderValidationError('Invalid API key format or characters', 400);
  }
  if (protocol === 'anthropic') {
    return {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    };
  }
  if (protocol === 'gemini') {
    return {
      'x-goog-api-key': apiKey,
    };
  }
  return {
    Authorization: `Bearer ${apiKey}`,
  };
}

export function extractRateLimitHeaders(protocol, headers) {
  if (!headers || typeof headers.get !== 'function') return null;
  const readNum = (name) => {
    const val = headers.get(name);
    if (val === null || val === '') return null;
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : null;
  };
  if (protocol === 'anthropic') {
    const requestsRemaining = readNum('anthropic-ratelimit-requests-remaining');
    const tokensRemaining = readNum('anthropic-ratelimit-tokens-remaining');
    if (requestsRemaining === null && tokensRemaining === null) return null;
    return { requestsRemaining, tokensRemaining };
  }
  const requestsRemaining = readNum('x-ratelimit-remaining-requests');
  const tokensRemaining = readNum('x-ratelimit-remaining-tokens');
  if (requestsRemaining === null && tokensRemaining === null) return null;
  return { requestsRemaining, tokensRemaining };
}

function roundNum(value, decimals = 4) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export async function fetchProviderQuota({ providerId, region, apiKey, fetchImpl = fetch }) {
  if (!apiKey || typeof apiKey !== 'string') {
    throw new ProviderValidationError('Missing API key', 400);
  }
  const resolved = resolveProviderConfig(providerId, region);
  const { entry, baseUrl, protocol } = resolved;
  const url = `${baseUrl}${entry.quotaPath}`;
  const headers = buildAuthHeaders(protocol, apiKey);

  const response = await fetchImpl(url, {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout?.(15_000),
  });
  let rateLimit = extractRateLimitHeaders(protocol, response.headers);

  let payload = null;
  const rawText = await response.text();
  try {
    payload = rawText ? JSON.parse(rawText) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    // MiniMax fallback: non-Token-Plan standard accounts may return 404/400 on /token_plan/remains; verify free /models instead
    if (providerId === 'minimax' && response.status !== 401 && response.status !== 403) {
      const fbRes = await fetchImpl(`${baseUrl}/models`, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout?.(15_000),
      });
      rateLimit = extractRateLimitHeaders(protocol, fbRes.headers) || rateLimit;
      if (fbRes.ok) {
        const fbJson = await fbRes.json().catch(() => null);
        const modelCount = Array.isArray(fbJson?.data) ? fbJson.data.length : null;
        return {
          ok: true,
          valid: true,
          providerId,
          region: resolved.region,
          mode: 'meter',
          modelCount,
          rateLimit,
          checkedAt: Date.now(),
          note: 'Verified via /models fallback',
        };
      }
    }
    return {
      ok: false,
      valid: false,
      providerId,
      region: resolved.region,
      mode: entry.quotaMode,
      status: response.status,
      rateLimit,
      note: payload?.error?.message || payload?.message || `HTTP ${response.status}`,
      checkedAt: Date.now(),
    };
  }

  const baseResult = {
    ok: true,
    valid: true,
    providerId,
    region: resolved.region,
    mode: entry.quotaMode,
    rateLimit,
    checkedAt: Date.now(),
  };

  if (providerId === 'openrouter') {
    const totalCredits = Number(payload?.data?.total_credits ?? 0);
    const totalUsage = Number(payload?.data?.total_usage ?? 0);
    return {
      ...baseResult,
      balance: roundNum(totalCredits - totalUsage),
      totalCredits: roundNum(totalCredits),
      totalUsage: roundNum(totalUsage),
      currency: 'USD',
      note: 'OpenRouter credits',
    };
  }

  if (providerId === 'deepseek') {
    const info = Array.isArray(payload?.balance_infos) ? payload.balance_infos[0] : null;
    const balance = info ? Number(info.total_balance ?? 0) : null;
    return {
      ...baseResult,
      balance: balance !== null && Number.isFinite(balance) ? roundNum(balance) : null,
      currency: info?.currency || 'CNY',
      note: payload?.is_available === false ? 'Account unavailable' : 'DeepSeek balance',
    };
  }

  if (providerId === 'kimi') {
    const avail = Number(payload?.data?.available_balance ?? 0);
    const voucher = Number(payload?.data?.voucher_balance ?? 0);
    return {
      ...baseResult,
      balance: roundNum(avail),
      voucherBalance: roundNum(voucher),
      currency: 'CNY',
      note: 'Moonshot Kimi balance',
    };
  }

  if (providerId === 'stepfun') {
    const bal = payload?.data?.balance ?? payload?.balance ?? payload?.data?.cash_balance ?? null;
    return {
      ...baseResult,
      balance: bal !== null && Number.isFinite(Number(bal)) ? roundNum(Number(bal)) : null,
      currency: payload?.data?.currency || 'CNY',
      note: 'StepFun account',
    };
  }

  if (providerId === 'minimax') {
    const remains = Array.isArray(payload?.model_remains) ? payload.model_remains[0] : null;
    const total = Number(remains?.current_interval_total_count ?? 0);
    const used = Number(remains?.current_interval_usage_count ?? 0);
    const remainingTokens = remains ? Math.max(0, total - used) : null;
    return {
      ...baseResult,
      remainingTokens,
      totalTokens: remains ? total : null,
      note: 'MiniMax token plan',
    };
  }

  // Zero-cost free /models verification for claude, openai, gemini, glm, qwen
  const modelCount = Array.isArray(payload?.data)
    ? payload.data.length
    : Array.isArray(payload?.models)
      ? payload.models.length
      : null;

  return {
    ...baseResult,
    modelCount,
    note: 'Verified via /models (local token ledger)',
  };
}

export function buildUpstreamChatRequest({
  providerId,
  region,
  apiKey,
  model,
  messages,
  temperature = 0.7,
  maxTokens = 2048,
}) {
  if (!apiKey || typeof apiKey !== 'string') {
    throw new ProviderValidationError('Missing API key', 400);
  }
  if (!model || typeof model !== 'string') {
    throw new ProviderValidationError('Missing model ID', 400);
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new ProviderValidationError('Messages array must not be empty', 400);
  }
  const resolved = resolveProviderConfig(providerId, region);
  const { protocol, baseUrl } = resolved;

  if (protocol === 'anthropic') {
    const systemMsgs = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const chatMsgs = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') }));
    const body = {
      model: model.trim(),
      messages: chatMsgs,
      max_tokens: Number(maxTokens) || 2048,
      temperature: Number.isFinite(Number(temperature)) ? Number(temperature) : 0.7,
      stream: true,
    };
    if (systemMsgs) body.system = systemMsgs;
    return {
      protocol,
      url: `${baseUrl}/messages`,
      headers: {
        ...buildAuthHeaders(protocol, apiKey),
        'Content-Type': 'application/json',
      },
      body,
    };
  }

  if (protocol === 'gemini') {
    const safeModel = encodeURIComponent(model.trim().replace(/^models\//, ''));
    const systemMsgs = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '') }],
      }));
    const body = {
      contents,
      generationConfig: {
        temperature: Number.isFinite(Number(temperature)) ? Number(temperature) : 0.7,
        maxOutputTokens: Number(maxTokens) || 2048,
      },
    };
    if (systemMsgs) {
      body.systemInstruction = { parts: [{ text: systemMsgs }] };
    }
    return {
      protocol,
      url: `${baseUrl}/models/${safeModel}:streamGenerateContent?alt=sse`,
      headers: {
        ...buildAuthHeaders(protocol, apiKey),
        'Content-Type': 'application/json',
      },
      body,
    };
  }

  // OpenAI-compatible protocol (openrouter, deepseek, kimi, stepfun, minimax, openai, glm, qwen)
  const cleanMsgs = messages.map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : (m.role === 'system' ? 'system' : 'user'),
    content: String(m.content || ''),
  }));
  const body = {
    model: model.trim(),
    messages: cleanMsgs,
    temperature: Number.isFinite(Number(temperature)) ? Number(temperature) : 0.7,
    max_tokens: Number(maxTokens) || 2048,
    stream: true,
  };
  if (providerId === 'openai' || providerId === 'openrouter' || providerId === 'deepseek') {
    body.stream_options = { include_usage: true };
  }
  const headers = {
    ...buildAuthHeaders(protocol, apiKey),
    'Content-Type': 'application/json',
  };
  if (providerId === 'openrouter') {
    headers['X-Title'] = 'Harness-Jack Workbench';
  }
  return {
    protocol,
    url: `${baseUrl}/chat/completions`,
    headers,
    body,
  };
}

export function parseUpstreamSseChunk(protocol, rawEventData) {
  const trimmed = (rawEventData || '').trim();
  if (!trimmed) return { deltas: [], usage: null, done: false };
  if (trimmed === '[DONE]') return { deltas: [], usage: null, done: true };

  let data;
  try {
    data = JSON.parse(trimmed);
  } catch {
    return { deltas: [], usage: null, done: false };
  }

  if (data?.error) {
    return {
      deltas: [],
      usage: null,
      done: true,
      error: data.error.message || String(data.error),
    };
  }

  if (protocol === 'anthropic') {
    const deltas = [];
    if (data.type === 'content_block_delta' && data.delta?.type === 'text_delta' && data.delta.text) {
      deltas.push(data.delta.text);
    }
    let usage = null;
    if (data.type === 'message_start' && data.message?.usage) {
      usage = {
        promptTokens: Number(data.message.usage.input_tokens || 0),
        completionTokens: Number(data.message.usage.output_tokens || 0),
        totalTokens: Number(data.message.usage.input_tokens || 0) + Number(data.message.usage.output_tokens || 0),
      };
    } else if (data.type === 'message_delta' && data.usage) {
      usage = {
        promptTokens: 0,
        completionTokens: Number(data.usage.output_tokens || 0),
        totalTokens: Number(data.usage.output_tokens || 0),
      };
    }
    return {
      deltas,
      usage,
      done: data.type === 'message_stop',
    };
  }

  if (protocol === 'gemini') {
    const deltas = [];
    const parts = data?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part?.text) deltas.push(part.text);
    }
    let usage = null;
    if (data?.usageMetadata) {
      const p = Number(data.usageMetadata.promptTokenCount || 0);
      const c = Number(data.usageMetadata.candidatesTokenCount || 0);
      const t = Number(data.usageMetadata.totalTokenCount || (p + c));
      usage = { promptTokens: p, completionTokens: c, totalTokens: t };
    }
    return {
      deltas,
      usage,
      done: false,
    };
  }

  // openai-compat
  const deltas = [];
  const deltaContent = data?.choices?.[0]?.delta?.content;
  if (typeof deltaContent === 'string' && deltaContent.length > 0) {
    deltas.push(deltaContent);
  }
  let usage = null;
  if (data?.usage) {
    const p = Number(data.usage.prompt_tokens || 0);
    const c = Number(data.usage.completion_tokens || 0);
    const t = Number(data.usage.total_tokens || (p + c));
    usage = { promptTokens: p, completionTokens: c, totalTokens: t };
  }
  return {
    deltas,
    usage,
    done: false,
  };
}
