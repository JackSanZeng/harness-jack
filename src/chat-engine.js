const ALLOWED_SVG_TAGS = new Set([
  'svg', 'g', 'defs', 'lineargradient', 'radialgradient', 'stop',
  'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'title', 'desc', 'animate', 'animatetransform', 'animatemotion', 'mpath',
]);

function decodeBasicEntities(str) {
  return String(str || '')
    .replace(/&#(\d+);?/g, (_, dec) => String.fromCodePoint(Math.min(0x10ffff, Number(dec) || 0)))
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => String.fromCodePoint(Math.min(0x10ffff, parseInt(hex, 16) || 0)))
    .replace(/&colon;/gi, ':')
    .replace(/&tab;|&newline;/gi, '');
}

function hasUnsafeUriScheme(val) {
  const normalized = decodeBasicEntities(val).replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  return /^(?:javascript|vbscript):/.test(normalized) || /^data:(?:text\/html|application\/)/.test(normalized);
}

export function sanitizeSvgMarkup(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const match = rawText.match(/<svg\b[\s\S]*?<\/svg>/i);
  if (!match) return null;
  let svg = match[0];

  // Defense-in-depth iterative neutralization (defeats nested tags & slash-separated attributes in Node & browsers)
  let prev;
  do {
    prev = svg;
    svg = svg
      .replace(/<\s*(script|foreignobject|iframe|object|embed|style|set|use|handler|a)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
      .replace(/<\s*(script|foreignobject|iframe|object|embed|style|set|use|handler|img|a)\b[^>]*\/?\s*>/gi, '')
      .replace(/<\s*\/\s*(script|foreignobject|iframe|object|embed|style|set|use|handler|img|a)\s*>/gi, '')
      .replace(/<\s*animate\b[^>]*attributeName\s*=\s*(?:"[^"]*(?:href|xlink:href|\bon)[^"]*"|'[^']*(?:href|xlink:href|\bon)[^']*'|[^\s>]*(?:href|xlink:href|\bon)[^\s>]*)[^>]*\/?>/gi, '')
      .replace(/([\s/])on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s/>]+)/gi, '$1');
  } while (svg !== prev);

  // Strip any attribute values containing obfuscated or unquoted javascript:/vbscript:/data:text/html
  svg = svg.replace(/\s([a-z0-9:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/gi, (full, attrName, dVal, sVal, uVal) => {
    const lowerAttr = attrName.toLowerCase();
    if (lowerAttr.startsWith('on')) return '';
    const val = dVal ?? sVal ?? uVal ?? '';
    if (hasUnsafeUriScheme(val)) return ` ${attrName}="#"`;
    return full;
  });

  // Strict DOMParser allowlist walk when executing in browser DOM
  if (typeof DOMParser !== 'undefined' && typeof XMLSerializer !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      if (!doc || doc.querySelector('parsererror')) return null;
      const root = doc.documentElement;
      if (!root || root.tagName.toLowerCase() !== 'svg') return null;

      const cleanNode = (el) => {
        const tag = el.tagName.toLowerCase();
        if (!ALLOWED_SVG_TAGS.has(tag)) {
          el.remove();
          return;
        }
        for (const attr of [...el.attributes]) {
          const name = attr.name.toLowerCase();
          if (name.startsWith('on') || hasUnsafeUriScheme(attr.value)) {
            el.removeAttribute(attr.name);
            continue;
          }
          if (tag.startsWith('animate') && name === 'attributename') {
            const targetAttr = attr.value.trim().toLowerCase();
            if (targetAttr.includes('href') || targetAttr.startsWith('on')) {
              el.remove();
              return;
            }
          }
        }
        for (const child of [...el.children]) {
          cleanNode(child);
        }
      };
      cleanNode(root);
      svg = new XMLSerializer().serializeToString(root);
    } catch {
      return null;
    }
  }

  return /<svg\b[\s\S]*<\/svg>$/i.test(svg.trim()) ? svg.trim() : null;
}

export async function parseSseEventStream(readableStream, onEvent) {
  if (!readableStream) return;
  const reader = readableStream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const dispatchBlock = (block) => {
    if (!block.trim()) return;
    let eventName = 'message';
    const dataLines = [];
    for (const rawLine of block.split(/\r?\n/)) {
      if (rawLine.startsWith('event:')) {
        eventName = rawLine.slice(6).trim();
      } else if (rawLine.startsWith('data:')) {
        dataLines.push(rawLine.slice(5).trim());
      }
    }
    const rawData = dataLines.join('\n');
    let parsed = rawData;
    try {
      parsed = rawData ? JSON.parse(rawData) : {};
    } catch {}
    onEvent?.({ event: eventName, data: parsed });
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      buffer += decoder.decode();
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    let match;
    while ((match = buffer.match(/\r?\n\r?\n/))) {
      const block = buffer.slice(0, match.index);
      buffer = buffer.slice(match.index + match[0].length);
      dispatchBlock(block);
    }
  }
  if (buffer.trim()) dispatchBlock(buffer);
}

const SAMPLE_PELICAN_SVG = [
  '[SIMULATED TEST · 非真实模型推理] 下面是一段可直接渲染预览的「鹈鹕骑自行车」动态 SVG 示意（车轮沿轮毂中心旋转、曲柄脚踏协同动画）：',
  '',
  '```svg',
  '<svg viewBox="0 0 360 220" width="360" height="220" xmlns="http://www.w3.org/2000/svg">',
  '  <rect width="360" height="220" rx="8" fill="#f7f4ec"/>',
  '  <line x1="24" y1="186" x2="336" y2="186" stroke="#c8beab" stroke-width="2" stroke-dasharray="6 5"/>',
  '  <g transform="translate(108 152)">',
  '    <circle r="32" fill="none" stroke="#1a4b5c" stroke-width="4.5"/>',
  '    <g>',
  '      <line x1="-30" y1="0" x2="30" y2="0" stroke="#966f3a" stroke-width="1.6"/>',
  '      <line x1="0" y1="-30" x2="0" y2="30" stroke="#966f3a" stroke-width="1.6"/>',
  '      <line x1="-21" y1="-21" x2="21" y2="21" stroke="#966f3a" stroke-width="1.4"/>',
  '      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.8s" repeatCount="indefinite"/>',
  '    </g>',
  '    <circle r="4.5" fill="#161513"/>',
  '  </g>',
  '  <g transform="translate(248 152)">',
  '    <circle r="32" fill="none" stroke="#1a4b5c" stroke-width="4.5"/>',
  '    <g>',
  '      <line x1="-30" y1="0" x2="30" y2="0" stroke="#966f3a" stroke-width="1.6"/>',
  '      <line x1="0" y1="-30" x2="0" y2="30" stroke="#966f3a" stroke-width="1.6"/>',
  '      <line x1="-21" y1="-21" x2="21" y2="21" stroke="#966f3a" stroke-width="1.4"/>',
  '      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.8s" repeatCount="indefinite"/>',
  '    </g>',
  '    <circle r="4.5" fill="#161513"/>',
  '  </g>',
  '  <path d="M108 152 L168 152 L222 104 L146 108 Z M168 152 L144 96 M222 104 L248 152 M222 104 L214 82 L232 80" fill="none" stroke="#b5452e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  '  <g transform="translate(168 152)">',
  '    <circle r="9" fill="none" stroke="#161513" stroke-width="2"/>',
  '    <g>',
  '      <line x1="0" y1="0" x2="0" y2="16" stroke="#161513" stroke-width="3" stroke-linecap="round"/>',
  '      <rect x="-5" y="14" width="10" height="4" rx="1" fill="#966f3a"/>',
  '      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.8s" repeatCount="indefinite"/>',
  '    </g>',
  '  </g>',
  '  <ellipse cx="156" cy="84" rx="28" ry="18" fill="#ffffff" stroke="#161513" stroke-width="2.4"/>',
  '  <path d="M138 78 Q154 70 172 86" fill="none" stroke="#966f3a" stroke-width="2"/>',
  '  <circle cx="174" cy="56" r="13" fill="#ffffff" stroke="#161513" stroke-width="2.4"/>',
  '  <circle cx="178" cy="53" r="2.2" fill="#161513"/>',
  '  <path d="M185 56 L222 61 Q202 76 184 65 Z" fill="#e09a3e" stroke="#161513" stroke-width="2"/>',
  '  <path d="M150 96 L166 132" stroke="#e09a3e" stroke-width="3.5" stroke-linecap="round"/>',
  '</svg>',
  '```',
  '',
  '点击上方工具栏「预览 SVG 效果」可直接校验旋转轴心与组件衔接。连接真实 API Key 后可实测各模型原始出图质量。',
].join('\n');

function buildSimulatedResponseText(modelLabel, familyId, prompt) {
  const s = String(prompt || '').toLowerCase();
  if (/鹈鹕|自行车|pelican|svg|动画/.test(s)) {
    return SAMPLE_PELICAN_SVG;
  }
  const styleHint = /reason|v4|fable|o4|opus|r1|step/.test(`${modelLabel} ${familyId}`.toLowerCase())
    ? '（推理型节奏：先拆解约束边界，再给出结构化可执行方案）'
    : '（高吞吐响应节奏：低首字延迟直接交付核心要点）';
  return [
    `[SIMULATED TEST · 非真实模型推理] 模型节点：${modelLabel} ${styleHint}`,
    '',
    `收到测试任务：「${String(prompt || '').slice(0, 120)}」`,
    '1. 上下文检查：当前运行于无密钥离线仿真通道，适合验证工作台多模型对比布局、流式渲染、SVG 预览与 Token 账本联动；',
    '2. 若要评估真实模型工程能力，请在「模型」页绑定对应官方 API Key 或一键授权 OpenRouter 后切回「实时模型」模式。',
  ].join('\n');
}

export async function runSimulatedStream({
  modelLabel = 'Simulated Model',
  familyId = '',
  prompt = '',
  chunkDelayMs = 24,
  signal,
  onDelta,
  onUsage,
  onDone,
  onAbort,
}) {
  if (signal?.aborted) {
    onAbort?.();
    return;
  }
  const fullText = buildSimulatedResponseText(modelLabel, familyId, prompt);
  const stepSize = 14;
  const startedAt = performance.now();

  for (let i = 0; i < fullText.length; i += stepSize) {
    if (signal?.aborted) {
      onAbort?.();
      return;
    }
    const piece = fullText.slice(i, i + stepSize);
    onDelta?.(piece);
    await new Promise((resolve) => {
      const tid = setTimeout(resolve, chunkDelayMs);
      signal?.addEventListener('abort', () => {
        clearTimeout(tid);
        resolve();
      }, { once: true });
    });
    if (signal?.aborted) {
      onAbort?.();
      return;
    }
  }

  const promptTokens = Math.max(18, Math.ceil(String(prompt).length * 0.7));
  const completionTokens = Math.max(48, Math.ceil(fullText.length * 0.45));
  const usage = { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens };
  onUsage?.(usage);
  onDone?.({
    usage,
    elapsedMs: Math.round(performance.now() - startedAt),
    simulated: true,
  });
}

export async function runLiveChatStream({
  providerId,
  region,
  apiKey,
  model,
  messages,
  temperature = 0.7,
  maxTokens = 2048,
  fetchImpl = fetch,
  signal,
  onDelta,
  onUsage,
  onRateLimit,
  onDone,
  onError,
  onAbort,
}) {
  try {
    const res = await fetchImpl('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Provider-Key': apiKey,
      },
      body: JSON.stringify({ providerId, region, model, messages, temperature, maxTokens }),
      signal,
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const errMsg = errJson?.error || `HTTP ${res.status}`;
      onError?.(errMsg);
      return;
    }

    let finalUsage = null;
    await parseSseEventStream(res.body, ({ event, data }) => {
      if (event === 'delta' && data?.text) {
        onDelta?.(data.text);
      } else if (event === 'usage') {
        finalUsage = data;
        onUsage?.(data);
      } else if (event === 'rateLimit') {
        onRateLimit?.(data);
      } else if (event === 'error') {
        onError?.(data?.message || 'Upstream stream error');
      } else if (event === 'done') {
        finalUsage = data?.usage || finalUsage;
      }
    });
    if (signal?.aborted) {
      onAbort?.();
      return;
    }
    onDone?.({ usage: finalUsage, simulated: false });
  } catch (err) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      onAbort?.();
      return;
    }
    onError?.(err?.message || 'Network error');
  }
}
