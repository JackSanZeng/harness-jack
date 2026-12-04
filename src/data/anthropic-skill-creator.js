export const anthropicSkillCreator = {
  id: 'anthropic-skill-creator',
  name: 'Anthropic Skill Creator',
  repo: 'anthropics/skills',
  url: 'https://github.com/anthropics/skills/tree/main/skills/skill-creator',
  category: 'workflow',
  color: '#d97757',
  badge: 'OFFICIAL · ZH / EN',
  installCmd: 'npx skills add anthropics/skills --skill skill-creator',
  previewImage: null,
  previewSlot: '/previews/anthropic-skill-creator.png',
  tagline: '官方“创建技能”技能：从需求澄清、草稿、评测到迭代优化',
  taglineEn: 'Official meta-skill for authoring, testing, evaluating, and improving skills',
  effect: '把一个反复使用的工作流沉淀成可复用 skill。这里嵌入官方核心指南的中英对照，覆盖触发描述、渐进式加载、测试样例、基准评估与持续迭代；中文为学习用译文，并固定标注官方版本与许可证。',
  effectEn: 'Turn a repeated workflow into a reusable skill. The embedded bilingual guide covers triggering descriptions, progressive disclosure, test cases, benchmark evaluation, and iteration, with a pinned official source and license.',
  previewHint: '官方 SKILL.md 核心指南中英对照与固定版本出处',
  previewHintEn: 'Bilingual core guide with pinned official source attribution',
  sampleBenchmarkId: 'parallel-research',
  samplePrompt: '把我们整理周报的流程做成一个可复用 skill',
  samplePromptEn: 'Turn our weekly-report workflow into a reusable skill',
  before: '凭感觉写一大段提示词，触发时灵时不灵，也没有测试样例证明它真的比裸跑更好。',
  beforeEn: 'Writes a long prompt by intuition, with unreliable triggering and no test cases proving it improves results.',
  after: '先澄清触发场景与输出格式，再写精简 SKILL.md，准备正反测试样例，并根据真实评测反馈迭代。',
  afterEn: 'Clarifies triggers and output format, writes a lean SKILL.md, prepares positive and negative tests, then iterates from real evaluation feedback.',
  beforeMetric: '触发不稳定 · 效果难验证',
  afterMetric: '场景清晰 · 评测可复用',
  source: {
    publisher: 'Anthropic',
    path: 'skills/skill-creator/SKILL.md',
    commit: 'b0cbd3df1533b396d281a6886d5132f623393a9c',
    commitDate: '2026-03-06',
    originalUrl: 'https://github.com/anthropics/skills/blob/b0cbd3df1533b396d281a6886d5132f623393a9c/skills/skill-creator/SKILL.md',
    license: 'Apache-2.0',
    licenseUrl: 'https://github.com/anthropics/skills/blob/b0cbd3df1533b396d281a6886d5132f623393a9c/skills/skill-creator/LICENSE.txt',
    translationNote: '中文为学习用对照译文，非 Anthropic 官方发布；英文摘自上方固定版本。',
    translationNoteEn: 'Chinese is a learning-oriented translation, not an official Anthropic release; English excerpts come from the pinned version above.',
  },
  guide: [
    {
      title: '核心闭环',
      titleEn: 'The Core Loop',
      en: 'Decide what you want the skill to do and roughly how it should do it. Write a draft. Create a few test prompts and run Claude with access to the skill. Help the user evaluate the results, rewrite the skill based on feedback, and repeat until satisfied. Then expand the test set and try again at a larger scale.',
      zh: '先确定你想让这个 skill 做什么，以及大致怎么做；写出草稿；创建几个测试提示词，让 Claude 在挂载该 skill 的情况下运行；帮助用户评估结果；根据反馈重写 skill；重复直到满意；最后扩大测试集，进行更大规模验证。',
    },
    {
      title: '先澄清意图',
      titleEn: 'Capture Intent',
      en: 'Understand what the skill should enable Claude to do, when it should trigger, the expected output format, and whether to set up test cases. Skills with objectively verifiable outputs benefit from tests; subjective outputs often need qualitative review instead.',
      zh: '先弄清四件事：这个 skill 要让 Claude 具备什么能力；什么用户说法或场景应该触发它；期望的输出格式是什么；是否建立测试样例。输出可以客观验证的 skill 适合自动化测试；写作风格、艺术创作等主观输出通常更适合人工评审。',
    },
    {
      title: '编写 SKILL.md',
      titleEn: 'Write the SKILL.md',
      en: 'Fill in the name, description, optional compatibility, and the rest of the skill. The description is the primary triggering mechanism: include both what the skill does and the specific contexts in which to use it. Put all “when to use” information in the description, not in the body.',
      zh: '填写 name（技能标识）、description（触发描述）、可选的 compatibility（兼容要求），以及技能正文。description 是主要的触发机制：既要说明 skill 做什么，也要写明具体使用场景。所有“何时使用”的信息都应放在 description 中，而不是正文里。',
    },
    {
      title: '渐进式加载',
      titleEn: 'Progressive Disclosure',
      en: 'Skills use a three-level loading system: metadata is always in context; the SKILL.md body is loaded when the skill triggers; bundled resources are loaded as needed. Keep SKILL.md under 500 lines, and clearly reference supporting files with guidance on when to read them.',
      zh: 'Skill 使用三级加载机制：元数据始终在上下文中；skill 被触发时加载 SKILL.md 正文；附带资源按需加载。尽量把 SKILL.md 控制在 500 行以内，并从正文明确链接辅助文件、说明何时应该读取它们。',
    },
    {
      title: '设计测试样例',
      titleEn: 'Design Test Cases',
      en: 'After writing the draft, come up with 2–3 realistic test prompts—the kind of thing a real user would actually say. Save them to evals/evals.json. Do not write assertions yet; draft them while the runs are in progress.',
      zh: '写完草稿后，设计 2–3 个真实用户可能会说的测试提示词，并把它们保存到 evals/evals.json。先不要写断言；等测试运行起来后，再利用这段时间补写可客观检查的断言。',
    },
    {
      title: '根据反馈改进',
      titleEn: 'Improve from Feedback',
      en: 'Generalize from feedback instead of overfitting to a few examples. Keep the prompt lean, explain why instructions matter, and look for repeated work across test cases. If several runs independently write the same helper script, bundle that script in the skill.',
      zh: '从反馈中提炼通用规律，不要过度拟合少数样例。保持提示词精简，解释重要指令背后的原因，并观察不同测试中反复出现的工作。如果多次运行都独立编写了同一个辅助脚本，就应把脚本打包进 skill。',
    },
    {
      title: '优化触发描述',
      titleEn: 'Optimize the Description',
      en: 'The description determines whether Claude invokes a skill. Create 20 realistic eval queries: a mix of should-trigger and should-not-trigger cases. The most valuable negative cases are near-misses that share keywords or concepts but actually need something different.',
      zh: 'description 决定 Claude 是否调用 skill。准备 20 个真实的评测问题，混合“应该触发”和“不应触发”的情况。最有价值的反例是那些看似相近、包含相同关键词或概念，但实际需要其他处理方式的问题。',
    },
    {
      title: '避免出乎意料',
      titleEn: 'Principle of Lack of Surprise',
      en: 'Skills must not contain malware, exploit code, or content that could compromise system security. A skill’s contents should not surprise the user in their intent if described. Do not create misleading skills or skills designed for unauthorized access or data exfiltration.',
      zh: 'Skill 不得包含恶意软件、漏洞利用代码或可能危及系统安全的内容。如果已经向用户描述了技能意图，技能实际内容就不应让用户感到意外。不要创建误导性技能，也不要创建用于未授权访问或数据窃取的技能。',
    },
  ],
};

export function buildSkillCreatorCopyText() {
  const lines = [
    anthropicSkillCreator.name,
    `Source: ${anthropicSkillCreator.source.originalUrl}`,
    `License: ${anthropicSkillCreator.source.license}`,
    anthropicSkillCreator.source.translationNote,
    '',
  ];
  for (const section of anthropicSkillCreator.guide) {
    lines.push(`## ${section.title} / ${section.titleEn}`, `EN: ${section.en}`, `ZH: ${section.zh}`, '');
  }
  return lines.join('\n');
}
