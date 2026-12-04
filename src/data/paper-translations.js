export const paperTranslations = {
  'swe-agent-aci': {
    sourceLabel: 'arXiv 官方摘要 · v3',
    sourceUrl: 'https://arxiv.org/abs/2405.15793v3',
    scope: 'abstract',
    translationNote: '中文为学习用译文，非官方发布；对照范围为论文官方摘要，不是全文翻译。',
    sections: [
      {
        heading: 'Abstract',
        headingZh: '摘要',
        en: "Language model (LM) agents are increasingly being used to automate complicated tasks in digital environments. Just as humans benefit from powerful software applications, such as integrated development environments, for complex tasks like software engineering, we posit that LM agents represent a new category of end users with their own needs and abilities, and would benefit from specially-built interfaces to the software they use. We investigate how interface design affects the performance of language model agents. As a result of this exploration, we introduce SWE-agent: a system that facilitates LM agents to autonomously use computers to solve software engineering tasks. SWE-agent's custom agent-computer interface (ACI) significantly enhances an agent's ability to create and edit code files, navigate entire repositories, and execute tests and other programs. We evaluate SWE-agent on SWE-bench and HumanEvalFix, achieving state-of-the-art performance on both with a pass@1 rate of 12.5% and 87.7%, respectively, far exceeding the previous state-of-the-art achieved with non-interactive LMs. Finally, we provide insight on how the design of the ACI can impact agents' behavior and performance.",
        zh: '语言模型（LM）智能体正越来越多地用于自动化数字环境中的复杂任务。正如人类会从集成开发环境等强大软件应用中受益，从而完成软件工程等复杂任务，我们认为，LM 智能体代表了一类拥有自身需求与能力的新终端用户，也会从专门为其使用的软件设计的接口中受益。我们研究接口设计如何影响语言模型智能体的表现，并由此推出 SWE-agent：一个帮助 LM 智能体自主使用计算机解决软件工程任务的系统。SWE-agent 定制的智能体—计算机接口（ACI）显著增强了智能体创建和编辑代码文件、浏览整个代码仓库以及执行测试和其他程序的能力。我们在 SWE-bench 和 HumanEvalFix 上评估 SWE-agent，分别取得 12.5% 和 87.7% 的 pass@1，在当时两项基准上都达到最先进水平，并大幅超过此前非交互式 LM 的最优表现。最后，我们分析了 ACI 的设计如何影响智能体的行为与表现。',
      },
    ],
  },
  'react-paper': {
    sourceLabel: 'arXiv 官方摘要 · v3',
    sourceUrl: 'https://arxiv.org/abs/2210.03629v3',
    scope: 'abstract',
    translationNote: '中文为学习用译文，非官方发布；对照范围为论文官方摘要，不是全文翻译。',
    sections: [
      {
        heading: 'Abstract',
        headingZh: '摘要',
        en: "While large language models (LLMs) have demonstrated impressive capabilities across tasks in language understanding and interactive decision making, their abilities for reasoning (e.g. chain-of-thought prompting) and acting (e.g. action plan generation) have primarily been studied as separate topics. In this paper, we explore the use of LLMs to generate both reasoning traces and task-specific actions in an interleaved manner, allowing for greater synergy between the two: reasoning traces help the model induce, track, and update action plans as well as handle exceptions, while actions allow it to interface with external sources, such as knowledge bases or environments, to gather additional information. We apply our approach, named ReAct, to a diverse set of language and decision making tasks and demonstrate its effectiveness over state-of-the-art baselines, as well as improved human interpretability and trustworthiness over methods without reasoning or acting components. Concretely, on question answering (HotpotQA) and fact verification (Fever), ReAct overcomes issues of hallucination and error propagation prevalent in chain-of-thought reasoning by interacting with a simple Wikipedia API, and generates human-like task-solving trajectories that are more interpretable than baselines without reasoning traces. On two interactive decision making benchmarks (ALFWorld and WebShop), ReAct outperforms imitation and reinforcement learning methods by an absolute success rate of 34% and 10% respectively, while being prompted with only one or two in-context examples. Project site with code: https://react-lm.github.io",
        zh: '尽管大语言模型（LLM）在语言理解和交互式决策等任务上展现出了令人印象深刻的能力，但其推理能力（例如思维链提示）和行动能力（例如生成行动计划）此前主要被作为独立课题研究。本文探索让 LLM 以交错方式同时生成推理轨迹和任务特定动作，使两者形成更强的协同：推理轨迹帮助模型归纳、跟踪和更新行动计划并处理异常；动作则让模型连接知识库或环境等外部来源，收集额外信息。我们将这一方法命名为 ReAct，并应用于多种语言和决策任务。实验表明，ReAct 优于当时最先进的基线；与不包含推理或行动组件的方法相比，它也提升了人类可解释性和可信度。具体而言，在 HotpotQA 问答和 Fever 事实核验任务上，ReAct 通过与简单的 Wikipedia API 交互，克服了思维链推理中常见的幻觉和错误传播问题，并生成比没有推理轨迹的基线更易解释的类人任务求解轨迹。在 ALFWorld 和 WebShop 两个交互式决策基准上，ReAct 分别以 34% 和 10% 的绝对成功率优势超过模仿学习和强化学习方法，而提示中仅使用了一两个上下文示例。项目与代码：https://react-lm.github.io',
      },
    ],
  },
  'voyager-paper': {
    sourceLabel: 'arXiv 官方摘要 · v2',
    sourceUrl: 'https://arxiv.org/abs/2305.16291v2',
    scope: 'abstract',
    translationNote: '中文为学习用译文，非官方发布；对照范围为论文官方摘要，不是全文翻译。',
    sections: [
      {
        heading: 'Abstract',
        headingZh: '摘要',
        en: "We introduce Voyager, the first LLM-powered embodied lifelong learning agent in Minecraft that continuously explores the world, acquires diverse skills, and makes novel discoveries without human intervention. Voyager consists of three key components: 1) an automatic curriculum that maximizes exploration, 2) an ever-growing skill library of executable code for storing and retrieving complex behaviors, and 3) a new iterative prompting mechanism that incorporates environment feedback, execution errors, and self-verification for program improvement. Voyager interacts with GPT-4 via blackbox queries, which bypasses the need for model parameter fine-tuning. The skills developed by Voyager are temporally extended, interpretable, and compositional, which compounds the agent's abilities rapidly and alleviates catastrophic forgetting. Empirically, Voyager shows strong in-context lifelong learning capability and exhibits exceptional proficiency in playing Minecraft. It obtains 3.3x more unique items, travels 2.3x longer distances, and unlocks key tech tree milestones up to 15.3x faster than prior SOTA. Voyager is able to utilize the learned skill library in a new Minecraft world to solve novel tasks from scratch, while other techniques struggle to generalize. We open-source our full codebase and prompts at https://voyager.minedojo.org/.",
        zh: '我们推出 Voyager：首个由 LLM 驱动、在 Minecraft 中开展具身终身学习的智能体。它能够在没有人工干预的情况下持续探索世界、获得多样技能并作出新颖发现。Voyager 包含三个关键组件：1）最大化探索的自动课程；2）由可执行代码构成、不断增长的技能库，用于存储和检索复杂行为；3）一种新的迭代提示机制，将环境反馈、执行错误和自我验证纳入程序改进过程。Voyager 通过黑盒查询与 GPT-4 交互，无需微调模型参数。它开发的技能在时间上可扩展、可解释且可组合，因此能够快速复合智能体的能力，并缓解灾难性遗忘。实验表明，Voyager 具有很强的上下文终身学习能力，在 Minecraft 中表现出卓越水平。与此前最先进方法相比，它获得的独特物品多 3.3 倍，行进距离长 2.3 倍，解锁关键科技树里程碑的速度最高快 15.3 倍。在一个新的 Minecraft 世界中，Voyager 还能利用已学技能库从零解决新任务，而其他方法很难泛化。完整代码库和提示词已开源：https://voyager.minedojo.org/。',
      },
    ],
  },
  'deepseek-r1': {
    sourceLabel: 'arXiv 官方摘要 · v2',
    sourceUrl: 'https://arxiv.org/abs/2501.12948v2',
    scope: 'abstract',
    translationNote: '中文为学习用译文，非官方发布；对照范围为论文官方摘要，不是全文翻译。',
    sections: [
      {
        heading: 'Abstract',
        headingZh: '摘要',
        en: "General reasoning represents a long-standing and formidable challenge in artificial intelligence. Recent breakthroughs, exemplified by large language models (LLMs) and chain-of-thought prompting, have achieved considerable success on foundational reasoning tasks. However, this success is heavily contingent upon extensive human-annotated demonstrations, and models' capabilities are still insufficient for more complex problems. Here we show that the reasoning abilities of LLMs can be incentivized through pure reinforcement learning (RL), obviating the need for human-labeled reasoning trajectories. The proposed RL framework facilitates the emergent development of advanced reasoning patterns, such as self-reflection, verification, and dynamic strategy adaptation. Consequently, the trained model achieves superior performance on verifiable tasks such as mathematics, coding competitions, and STEM fields, surpassing its counterparts trained via conventional supervised learning on human demonstrations. Moreover, the emergent reasoning patterns exhibited by these large-scale models can be systematically harnessed to guide and enhance the reasoning capabilities of smaller models.",
        zh: '通用推理是人工智能中长期存在且极具挑战性的问题。以大语言模型（LLM）和思维链提示为代表的近期突破，在基础推理任务上取得了相当大的成功。然而，这种成功高度依赖大量人工标注的示范样本，模型处理更复杂问题的能力仍然不足。本文表明，可以仅通过强化学习（RL）来激励 LLM 的推理能力，从而无需人工标注的推理轨迹。我们提出的 RL 框架促使模型涌现出自我反思、验证和动态策略调整等高级推理模式。因此，训练后的模型在数学、编程竞赛和 STEM 领域等可验证任务上取得了优异表现，超过依靠人工示范进行传统监督学习的同类模型。此外，这些大规模模型涌现出的推理模式还可以被系统性地利用，用于指导和增强较小模型的推理能力。',
      },
    ],
  },
  'reflexion-paper': {
    sourceLabel: 'arXiv 官方摘要 · v4',
    sourceUrl: 'https://arxiv.org/abs/2303.11366v4',
    scope: 'abstract',
    translationNote: '中文为学习用译文，非官方发布；对照范围为论文官方摘要，不是全文翻译。',
    sections: [
      {
        heading: 'Abstract',
        headingZh: '摘要',
        en: "Large language models (LLMs) have been increasingly used to interact with external environments (e.g., games, compilers, APIs) as goal-driven agents. However, it remains challenging for these language agents to quickly and efficiently learn from trial-and-error as traditional reinforcement learning methods require extensive training samples and expensive model fine-tuning. We propose Reflexion, a novel framework to reinforce language agents not by updating weights, but instead through linguistic feedback. Concretely, Reflexion agents verbally reflect on task feedback signals, then maintain their own reflective text in an episodic memory buffer to induce better decision-making in subsequent trials. Reflexion is flexible enough to incorporate various types (scalar values or free-form language) and sources (external or internally simulated) of feedback signals, and obtains significant improvements over a baseline agent across diverse tasks (sequential decision-making, coding, language reasoning). For example, Reflexion achieves a 91% pass@1 accuracy on the HumanEval coding benchmark, surpassing the previous state-of-the-art GPT-4 that achieves 80%. We also conduct ablation and analysis studies using different feedback signals, feedback incorporation methods, and agent types, and provide insights into how they affect performance.",
        zh: '大语言模型（LLM）越来越多地作为目标驱动的智能体与游戏、编译器、API 等外部环境交互。然而，传统强化学习方法需要大量训练样本和昂贵的模型微调，语言智能体很难快速、高效地从试错中学习。我们提出 Reflexion：一种不通过更新权重，而是通过语言反馈来强化语言智能体的新框架。具体而言，Reflexion 智能体会用语言对任务反馈信号进行反思，并把反思文本保存在情景记忆缓冲区中，以促使后续尝试作出更好的决策。Reflexion 足够灵活，能够纳入不同类型（标量值或自由文本）和不同来源（外部反馈或内部模拟反馈）的信号，并在顺序决策、编程和语言推理等多种任务上显著优于基线智能体。例如，Reflexion 在 HumanEval 编程基准上取得 91% 的 pass@1 准确率，超过此前取得 80% 成绩的最先进 GPT-4。我们还使用不同的反馈信号、反馈融合方法和智能体类型进行消融与分析研究，并总结它们如何影响性能。',
      },
    ],
  },
  'harness-engineering-2026': {
    sourceLabel: 'arXiv 官方摘要 · v1',
    sourceUrl: 'https://arxiv.org/abs/2609.00006v1',
    scope: 'abstract',
    translationNote: '中文为学习用译文，非官方发布；对照范围为论文官方摘要，不是全文翻译。',
    sections: [
      {
        heading: 'Abstract',
        headingZh: '摘要',
        en: "An agent is a model plus a harness -- the runtime that couples an LLM to the world through a loop, tools, context management, safety controls, orchestration, and extension surfaces. Harness engineering, named as a discipline in early 2026, is the design and evolution of that runtime. This paper gives the young discipline its most comprehensive empirical foundation to date: a source-code anatomy of eleven production coding harnesses (Claude Code, Codex CLI, Gemini CLI, Mistral Vibe, OpenHands, Aider, Mini-SWE-Agent, Hermes, Pi, OpenCode, OpenClaw), plus Omnigent, the first meta-harness, analyzed as a contrast point. We define what a harness is, map its seven canonical subsystems with the minimal and maximal implementation of each, and dissect all eleven systems along those subsystems. The audit yields 13 cross-cutting observations and a catalog of 29 recurring design patterns. Two absences survive a threefold corpus expansion: across roughly four million lines of Python, TypeScript, and Rust, no agent runtime imports a general-purpose agentic framework, and none retrieves code with vector embeddings; the field runs on hand-rolled async loops and deterministic retrieval. SKILL.md skills lead MCP in adoption (9/11 vs. 8/11), and ACP ships in six systems with a new third role: harness hosting. Because the original eight systems were re-pinned rather than replaced, the study also contains a controlled longitudinal sample -- the same harnesses source-diffed across one quarter -- showing convergence becoming imitation and behavioral policy migrating from prompt prose to configuration. These threads converge on the paper's thesis: in the first half of 2026 the coding harness completed a turn from tool to platform. The paper closes with 18 design recommendations and a 90-line minimum-viable-harness scaffold.",
        zh: '智能体等于模型加上 Harness（执行脚手架）——也就是通过循环、工具、上下文管理、安全控制、编排和扩展接口，把 LLM 与现实世界连接起来的运行时。Harness Engineering 在 2026 年初被命名为一门学科，研究的正是这类运行时的设计与演进。本文为这门新兴学科提供了迄今最全面的实证基础：剖析 11 个生产级编程 Harness（Claude Code、Codex CLI、Gemini CLI、Mistral Vibe、OpenHands、Aider、Mini-SWE-Agent、Hermes、Pi、OpenCode、OpenClaw）的源码结构，并以首个元 Harness——Omnigent——作为对照。我们定义了 Harness 是什么，绘制出其七个标准子系统及每个子系统的最小与最大实现，并沿这些子系统拆解全部 11 个系统。审计得到 13 条跨系统观察和 29 种反复出现的设计模式。在代码库扩大三倍后，有两个现象仍然成立：在约四百万行 Python、TypeScript 和 Rust 代码中，没有智能体运行时导入通用智能体框架，也没有系统使用向量嵌入检索代码；整个领域依赖手写异步循环和确定性检索。SKILL.md 技能的采用率高于 MCP（9/11 对 8/11），ACP 则出现在六个系统中，并带来第三种角色：Harness 托管。由于原始八个系统是重新固定版本而非替换，研究还包含一个受控纵向样本——对同一批 Harness 进行跨季度的源码差异比较——显示趋同正在变成模仿，行为策略也从提示词文本迁移到配置。这些线索共同支撑论文论点：2026 年上半年，编程 Harness 完成了从工具到平台的转向。文章最后给出 18 条设计建议和一份 90 行的最小可用 Harness 脚手架。',
      },
    ],
  },
  'code-as-agent-harness': {
    sourceLabel: 'arXiv 官方摘要 · v1',
    sourceUrl: 'https://arxiv.org/abs/2605.18747v1',
    scope: 'abstract',
    translationNote: '中文为学习用译文，非官方发布；对照范围为论文官方摘要，不是全文翻译。',
    sections: [
      {
        heading: 'Abstract',
        headingZh: '摘要',
        en: "Recent large language models (LLMs) have demonstrated strong capabilities in understanding and generating code, from competitive programming to repository-level software engineering. In emerging agentic systems, code is no longer only a target output. It increasingly serves as an operational substrate for agent reasoning, acting, environment modeling, and execution-based verification. We frame this shift through the lens of agent harnesses and introduce code as agent harness: a unified view that centers code as the basis for agent infrastructure. To systematically study this perspective, we organize the survey around three connected layers. First, we study the harness interface, where code connects agents to reasoning, action, and environment modeling. Second, we examine harness mechanisms: planning, memory, and tool use for long-horizon execution, together with feedback-driven control and optimization that make harness reliable and adaptive. Third, we discuss scaling the harness from single-agent systems to multi-agent settings, where shared code artifacts support multi-agent coordination, review, and verification. Across these layers, we summarize representative methods and practical applications of code as agent harness, spanning coding assistants, GUI/OS automation, embodied agents, scientific discovery, personalization and recommendation, DevOps, and enterprise workflows. We further outline open challenges for harness engineering, including evaluation beyond final task success, verification under incomplete feedback, regression-free harness improvement, consistent shared state across multiple agents, human oversight for safety-critical actions, and extensions to multimodal environments. By centering code as the harness of agentic AI, this survey provides a unified roadmap toward executable, verifiable, and stateful AI agent systems.",
        zh: '近期大语言模型（LLM）在理解和生成代码方面展现出强大能力，覆盖从竞赛编程到仓库级软件工程的广泛任务。在新兴智能体系统中，代码不再只是目标输出，而越来越多地成为支撑智能体推理、行动、环境建模和基于执行的验证的操作底座。本文从智能体 Harness 的视角审视这一转变，提出“代码即智能体 Harness”：一种以代码作为智能体基础设施核心的统一观点。为系统研究这一视角，综述围绕三个相互连接的层次展开。第一，Harness 接口层：代码把智能体连接到推理、行动和环境建模。第二，Harness 机制层：面向长程执行的规划、记忆和工具使用，以及使 Harness 可靠且具备适应性的反馈驱动控制与优化。第三，将 Harness 从单智能体系统扩展到多智能体场景，共享代码产物支持多智能体协作、审查和验证。在这些层次上，本文总结了代码即智能体 Harness 的代表性方法和实际应用，涵盖编程助手、GUI/OS 自动化、具身智能体、科学发现、个性化与推荐、DevOps 和企业工作流。文章还指出 Harness Engineering 的开放挑战，包括超越最终任务成功的评估、不完整反馈下的验证、无回归的 Harness 改进、多智能体一致共享状态、安全关键动作的人工监督，以及向多模态环境扩展。通过把代码置于智能体 AI 的 Harness 中心，本综述为可执行、可验证、有状态的 AI 智能体系统提供了一张统一路线图。',
      },
    ],
  },
  'harness-squared': {
    sourceLabel: 'arXiv 官方摘要 · v1',
    sourceUrl: 'https://arxiv.org/abs/2610.14224v1',
    scope: 'abstract',
    translationNote: '中文为学习用译文，非官方发布；对照范围为论文官方摘要，不是全文翻译。',
    sections: [
      {
        heading: 'Abstract',
        headingZh: '摘要',
        en: "LLM agents' capabilities depend not only on their underlying models but also on their execution harnesses. Recursive self-improvement (RSI) offers a promising approach to automatically evolve these harnesses. However, deploying RSI in open-world settings still faces two critical challenges. First, open-world tasks are typically unseen during the harness design phase and novel at test time, leaving no ground-truth verifiers to reliably guide online harness edits. Second, the RSI process remains highly task-specific and fails to generalize to novel scenarios. We introduce Harness^2, a plug-and-play, recursive agent harnessing framework that addresses these challenges through two connected levels of recursion. Task-level recursion refines the current task's harness using a contrastive Propose-Probe-Compose step that reliably guides edits without ground-truth verifiers, and can be scaled further via parallel or sequential recursion. Harness-level recursion then extracts experience from these edits to update a continual improvement harness, enabling the agent to better adapt to future tasks. Across three professional benchmarks and four model-harness configurations, a single step consistently improves GLM-5 and Gemini 3.5 Flash over their base harnesses, yielding gains of up to 11.5 points on WorkBuddy-Bench, 4.5 points on JobBench, and 11.8 percentage points on LAB, with further gains as the task-level recursion budget increases.",
        zh: 'LLM 智能体的能力不仅取决于底层模型，也取决于其执行 Harness。递归自我改进（RSI）为自动演化这些 Harness 提供了一条有前景的路径。然而，在开放世界中部署 RSI 仍面临两个关键挑战。第一，开放世界任务通常在 Harness 设计阶段从未出现，在测试时又具有新颖性，因此没有真值验证器来可靠地指导在线 Harness 修改。第二，RSI 过程仍然高度依赖具体任务，难以泛化到新场景。我们提出 Harness²：一个即插即用的递归智能体 Harness 框架，通过两个相互连接的递归层次应对这些挑战。任务级递归使用对比性的“提议—探测—组装”（Propose-Probe-Compose）步骤改进当前任务的 Harness，在没有真值验证器的情况下可靠地指导修改，并可通过并行或顺序递归进一步扩展。Harness 级递归则从这些修改中提取经验，更新持续改进 Harness，使智能体更好地适应未来任务。在三个专业基准和四种模型—Harness 配置上，单步改进即可稳定提升 GLM-5 和 Gemini 3.5 Flash 相对基础 Harness 的表现：在 WorkBuddy-Bench 上最高提升 11.5 分，在 JobBench 上提升 4.5 分，在 LAB 上提升 11.8 个百分点；随着任务级递归预算增加，还会获得进一步提升。',
      },
    ],
  },
  'building-effective-agents': {
    sourceLabel: 'Anthropic 官方文章摘录',
    sourceUrl: 'https://www.anthropic.com/research/building-effective-agents',
    scope: 'excerpt',
    translationNote: '中文为学习用译文，非官方发布；对照范围为官方文章摘录，不是全文翻译。',
    sections: [
      {
        heading: 'Opening',
        headingZh: '开篇',
        en: "Over the past year, we've worked with dozens of teams building large language model (LLM) agents across industries. Consistently, the most successful implementations weren't using complex frameworks or specialized libraries. Instead, they were building with simple, composable patterns. In this post, we share what we've learned from working with our customers and building agents ourselves, and give practical advice for developers on building effective agents.",
        zh: '过去一年，我们与来自不同行业的数十个团队合作构建大语言模型（LLM）智能体。我们发现，最成功的实现往往没有使用复杂框架或专用库，而是采用简单、可组合的模式。本文汇总了我们与客户合作以及亲自构建智能体的经验，并为开发者提供构建高效智能体的实用建议。',
      },
      {
        heading: 'What are agents?',
        headingZh: '什么是智能体？',
        en: "At Anthropic, we categorize all these variations as agentic systems, but draw an important architectural distinction between workflows and agents: Workflows are systems where LLMs and tools are orchestrated through predefined code paths. Agents, on the other hand, are systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks.",
        zh: '在 Anthropic，我们把所有这些变体都归类为智能体系统，但在架构上明确区分 Workflow（工作流）与 Agent（智能体）：Workflow 是通过预先定义的代码路径来编排 LLM 和工具的系统；Agent 则是由 LLM 动态决定自身流程和工具使用、并掌控任务完成方式的系统。',
      },
      {
        heading: 'When (and when not) to use agents',
        headingZh: '何时使用（以及何时不使用）智能体',
        en: "When building applications with LLMs, we recommend finding the simplest solution possible, and only increasing complexity when needed. This might mean not building agentic systems at all. Agentic systems often trade latency and cost for better task performance, and you should consider when this tradeoff makes sense. When more complexity is warranted, workflows offer predictability and consistency for well-defined tasks, whereas agents are the better option when flexibility and model-driven decision-making are needed at scale.",
        zh: '构建 LLM 应用时，我们建议尽可能寻找最简单的解决方案，只在确实需要时增加复杂度。这甚至可能意味着完全不构建智能体系统。智能体系统常常用延迟和成本换取更好的任务表现，你应判断这种权衡是否值得。当确实需要更高复杂度时，Workflow 适合定义明确、要求可预测和一致的任务；当需要灵活性以及大规模模型驱动决策时，Agent 才是更好的选择。',
      },
    ],
  },
};

export function getPaperTranslation(paperId) {
  return paperTranslations[paperId] || null;
}

export function buildPaperTranslationCopyText(paperId) {
  const entry = paperTranslations[paperId];
  if (!entry) return '';
  const lines = [
    entry.sourceLabel,
    `Source: ${entry.sourceUrl}`,
    entry.translationNote,
    '',
  ];
  for (const section of entry.sections) {
    lines.push(`## ${section.headingZh} / ${section.heading}`, `EN: ${section.en}`, `ZH: ${section.zh}`, '');
  }
  return lines.join('\n');
}
