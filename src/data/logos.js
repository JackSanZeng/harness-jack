import geminiSvg from '../../public/logos/google-antigravity.svg?raw';
import claudeDesktop from '../../public/logos/claude-desktop.svg?raw';
import chatgpt from '../../public/logos/chatgpt.svg?raw';
import deepseekHarness from '../../public/logos/deepseek-harness.svg?raw';
import opencode from '../../public/logos/opencode.svg?raw';
import minimaxCode from '../../public/logos/minimax-code.svg?raw';
import muse from '../../public/logos/muse.svg?raw';
import grokbot from '../../public/logos/grokbot.svg?raw';
import hermes from '../../public/logos/hermes.svg?raw';
import n8n from '../../public/logos/n8n.svg?raw';
import dify from '../../public/logos/dify.svg?raw';
import coze from '../../public/logos/coze.svg?raw';
import hiagent from '../../public/logos/hiagent.svg?raw';
import langchain from '../../public/logos/langchain.svg?raw';
import langgraph from '../../public/logos/langgraph.svg?raw';
import langsmith from '../../public/logos/langsmith.svg?raw';
import agentscope from '../../public/logos/agentscope.svg?raw';
import qwen from '../../public/logos/qwen.svg?raw';
import zhipuSvg from '../../public/logos/zcode.svg?raw';
import kimiSvg from '../../public/logos/kimi-code.svg?raw';
import doubaoSvg from '../../public/logos/doubao-work.svg?raw';

const imgLogos = {
  'google-antigravity': '/logos/app-google-antigravity.png',
  'kimi-code': '/logos/app-kimi-code.png',
  stepcode: '/logos/app-stepcode.png',
  today: '/logos/app-today.png',
  workbuddy: '/logos/app-workbuddy.png',
  zcode: '/logos/app-zcode.png',
  'doubao-work': '/logos/app-doubao-work.png',
  openclaw: '/logos/openclaw.svg',
  dify: '/logos/dify-official.png',
  coze: '/logos/coze.svg',
  hiagent: '/logos/hiagent.svg',
  agentscope: '/logos/agentscope.svg',
  muse: '/logos/muse.svg',
};

const rawLogos = {
  gemini: geminiSvg,
  'claude-desktop': claudeDesktop,
  chatgpt,
  'deepseek-harness': deepseekHarness,
  opencode,
  'minimax-code': minimaxCode,
  muse,
  grokbot,
  hermes,
  n8n,
  dify,
  coze,
  hiagent,
  langchain,
  langgraph,
  langsmith,
  agentscope,
  qwen,
  zhipu: zhipuSvg,
  kimi: kimiSvg,
  doubao: doubaoSvg,
};

let uidCounter = 0;

export function renderToolLogo(id, fallback = '') {
  if (imgLogos[id]) {
    return `<img class="app-icon-img" src="${imgLogos[id]}" alt="" loading="lazy" />`;
  }
  const raw = rawLogos[id];
  if (!raw) return fallback;
  uidCounter += 1;
  const suffix = `_${id}_${uidCounter}_`;
  return raw
    .replace(/<\?xml[^>]*\?>\s*/g, '')
    .replace(/\s(width|height)="1024"/g, '')
    .replace(/#111827/gi, 'currentColor')
    .replace(/_R_0_/g, suffix);
}
