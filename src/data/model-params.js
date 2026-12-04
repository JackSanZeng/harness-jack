const DEFAULT_PROFILE = {
  temperature: 0.7,
  maxTokens: 4096,
  minTemperature: 0,
  maxTemperature: 2,
  maxTokenLimit: 32768,
  supportsTemperature: true,
  source: '',
};

export const modelParamProfiles = {
  openrouter: {
    temperature: 1,
    maxTokens: 4096,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 32768,
    source: 'https://openrouter.ai/docs/api-reference/limits',
  },
  opencode: {
    temperature: 1,
    maxTokens: 8192,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 131072,
    source: 'https://opencode.ai/docs/console/go/',
  },
  'claude-fable': {
    temperature: 1,
    maxTokens: 8192,
    minTemperature: 0,
    maxTemperature: 1,
    maxTokenLimit: 128000,
    source: 'https://platform.claude.com/docs/zh-CN/build-with-claude/thinking',
  },
  'gemini-4': {
    temperature: 1,
    maxTokens: 8192,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 65536,
    source: 'https://ai.google.dev/gemini-api/docs/generate-content',
  },
  'gpt-6': {
    temperature: 1,
    maxTokens: 4096,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 32768,
    source: 'https://platform.openai.com/docs/api-reference/chat/create',
  },
  'minimax-m': {
    temperature: 1,
    maxTokens: 8192,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 131072,
    source: 'https://platform.minimaxi.com/docs/api-reference/text-openai-api',
  },
  'step-5': {
    temperature: 1,
    maxTokens: 4096,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 32768,
    source: 'https://platform.stepfun.com/docs/zh/api-reference/chat/messages-create',
  },
  'deepseek-v4': {
    temperature: 1,
    maxTokens: 4096,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 32768,
    source: 'https://api-docs.deepseek.com/zh-cn/api/create-chat-completion',
  },
  'qwen-3-8': {
    temperature: 0.7,
    maxTokens: 8192,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 32768,
    source: 'https://help.aliyun.com/zh/model-studio/qwen-api-via-dashscope',
  },
  'kimi-k3': {
    temperature: 0.6,
    maxTokens: 32768,
    minTemperature: 0,
    maxTemperature: 1,
    maxTokenLimit: 32768,
    source: 'https://platform.moonshot.cn/docs/guide/use-kimi-vision-model',
  },
  'glm-5': {
    temperature: 0.7,
    maxTokens: 4096,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 32768,
    source: 'https://open.bigmodel.cn/dev/api/parameter-description',
  },
  'grok-4': {
    temperature: 1,
    maxTokens: 4096,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 32768,
    source: 'https://openrouter.ai/docs/api-reference/limits',
  },
  'doubao-seed': {
    temperature: 0.7,
    maxTokens: 2048,
    minTemperature: 0,
    maxTemperature: 2,
    maxTokenLimit: 8192,
    source: '',
  },
};

export function getModelParamProfile(modelId) {
  return { ...DEFAULT_PROFILE, ...(modelParamProfiles[modelId] || {}) };
}

export function normalizeModelParams(profile, values = {}) {
  const minTemperature = Number(profile.minTemperature ?? 0);
  const maxTemperature = Number(profile.maxTemperature ?? 2);
  const maxTokenLimit = Number(profile.maxTokenLimit ?? 32768);
  const rawTemperature = Number(values.temperature ?? profile.temperature ?? 0.7);
  const rawMaxTokens = Number(values.maxTokens ?? profile.maxTokens ?? 4096);
  return {
    temperature: Math.max(minTemperature, Math.min(maxTemperature, Number.isFinite(rawTemperature) ? rawTemperature : profile.temperature)),
    maxTokens: Math.max(1, Math.min(maxTokenLimit, Number.isFinite(rawMaxTokens) ? Math.round(rawMaxTokens) : profile.maxTokens)),
  };
}
