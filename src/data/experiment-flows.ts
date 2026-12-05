export type FlowNode = { id: string; label: string; tag: string; x: number; y: number; detail: string; file: string; kind?: string };
export type FlowRoute = { id: string; from: string; to: string; d: string; kind: 'main' | 'loop' | 'finish'; label?: string; x?: number; y?: number };
export type ExperimentMethod = { name: string; detail: string };
export type ExperimentFlow = { id: string; title: string; eyebrow: string; summary: string; status: string; note: string; record: string; height?: number; width?: number; methods?: ExperimentMethod[]; legend?: { main: string; loop: string; finish: string }; nodes: FlowNode[]; routes: FlowRoute[]; sequence: string[] };

export const planFlow: ExperimentFlow = {
  id: 'plan-solve', title: 'Plan-and-Solve 规划与求解链路', eyebrow: '4-EXPERIMENT / PLAN-AND-SOLVE',
  summary: '先拆解问题，再按计划逐步求解；每一步都带上之前的结果，直到返回最后一步答案。',
  status: '已实现 · 源码流程演示',
  note: '蓝色是规划与执行主链，靛蓝回环把历史结果带入下一步；计划无效时终止，有效计划执行完后返回答案。',
  record: '2026.09.06 · Planner / Executor 已接入共享 LLM 客户端；默认示例为三天苹果销量题，尚未附真实运行记录。',
  nodes: [
    { id: 'input', label: '接收问题', tag: 'INPUT', x: 40, y: 90, detail: 'run(question) 接收原始问题，由同一个 LLM 客户端连接规划器与执行器。', file: 'Plan-and-Solve/agent.py' },
    { id: 'plan', label: '生成步骤计划', tag: 'PLANNER', x: 230, y: 90, detail: '把问题填入规划提示词，调用模型生成 Python 字符串列表形式的行动计划。', file: 'planner.py · prompts.py' },
    { id: 'parse', label: '解析有效计划', tag: 'PARSE', x: 420, y: 90, detail: '提取代码块，用 literal_eval 解析并检查字符串列表；解析失败或空计划直接终止。', file: 'planner.py · ast.literal_eval' },
    { id: 'context', label: '组装当前步骤', tag: 'CONTEXT', x: 610, y: 90, detail: '组合原问题、完整计划、已完成步骤的历史及当前步骤，构造执行提示词。', file: 'executor.py · execute' },
    { id: 'solve', label: '模型求解', tag: 'SOLVE', x: 610, y: 230, detail: '针对当前步骤调用 think()，得到该步骤的回答；此实验没有外部工具分发。', file: 'executor.py · llm_client.py' },
    { id: 'history', label: '记录步骤结果', tag: 'HISTORY', x: 420, y: 230, detail: '把步骤名称与回答追加到 history；还有下一步时携带这份历史继续求解。', file: 'executor.py · history' },
    { id: 'finish', label: '返回最终答案', tag: 'FINISH', x: 230, y: 230, kind: 'finish', detail: '全部步骤完成后，返回最后一次模型响应，不额外调用模型进行汇总。', file: 'executor.py · return' },
    { id: 'stop', label: '终止任务', tag: 'EMPTY PLAN', x: 40, y: 230, kind: 'finish', detail: '无法生成有效行动计划时，Agent 返回 None，不进入执行器。', file: 'agent.py · if not plan' },
  ],
  routes: [
    { id: 'input-plan', from: 'input', to: 'plan', d: 'M 184 122 H 225', kind: 'main' },
    { id: 'plan-parse', from: 'plan', to: 'parse', d: 'M 374 122 H 415', kind: 'main' },
    { id: 'parse-context', from: 'parse', to: 'context', d: 'M 564 122 H 605', kind: 'main', label: '有效计划', x: 585, y: 108 },
    { id: 'context-solve', from: 'context', to: 'solve', d: 'M 680 158 V 225', kind: 'main', label: '当前步骤', x: 720, y: 195 },
    { id: 'solve-history', from: 'solve', to: 'history', d: 'M 606 262 H 565', kind: 'main' },
    { id: 'history-context', from: 'history', to: 'context', d: 'M 490 226 V 201 Q 490 190 501 190 H 639 Q 650 190 650 179 V 159', kind: 'loop', label: '下一步 · 带入历史', x: 553, y: 178 },
    { id: 'history-finish', from: 'history', to: 'finish', d: 'M 416 262 H 375', kind: 'finish', label: '完成', x: 395, y: 246 },
    { id: 'parse-stop', from: 'parse', to: 'stop', d: 'M 490 86 V 50 H 22 Q 10 50 10 62 V 250 Q 10 262 22 262 H 35', kind: 'finish', label: '无效 / 空计划', x: 282, y: 39 },
  ],
  sequence: ['input', 'plan', 'parse', 'context', 'solve', 'history', 'context', 'solve', 'history', 'finish'],
};

export const reflectionFlow: ExperimentFlow = {
  id: 'reflection', title: 'Reflection 代码反思迭代链路', eyebrow: '4-EXPERIMENT / REFLECTION',
  summary: '从一版素数函数开始，让模型评审并修改代码；短期记忆保存代码版本与反馈，串起每一轮迭代。',
  status: '已运行 · 3 轮 / 7 次响应',
  note: '蓝色是生成与评审主链，靛蓝是优化回环，绿色是结束分支。动画演示控制流程；输出代码的正确性另行执行校验。',
  record: '2026.09.06 · 素数实验达到 3 轮上限；已保存的对照校验通过，一百万以内得到 78,498 个素数。未做性能基准测试。',
  nodes: [
    { id: 'input', label: '接收编程任务', tag: 'TASK', x: 40, y: 90, detail: '检查任务非空，并重建 Memory；不同 run() 之间不共享代码与反馈。', file: 'Reflection/agent.py · run' },
    { id: 'generate', label: '生成初始代码', tag: 'GENERATE', x: 230, y: 90, detail: '使用初始生成模板调用模型，获得第一版代码；初次生成不计入迭代轮数。', file: 'agent.py · INITIAL_PROMPT' },
    { id: 'memory', label: '保存代码版本', tag: 'MEMORY', x: 420, y: 90, detail: '以 execution 类型保存代码；下一次评审通过 get_last_execution() 取最新版本。', file: 'memory.py · add_record' },
    { id: 'review', label: '评审最新代码', tag: 'REFLECT', x: 610, y: 90, detail: '模型结合任务和最新代码给出反馈，再以 reflection 类型写入短期记忆。', file: 'agent.py · REFLECT_PROMPT' },
    { id: 'check', label: '判断评审反馈', tag: 'CHECK', x: 610, y: 230, detail: '反馈去除首尾空白及指定标点后，必须恰为“无需改进”才提前结束；否则继续优化。', file: 'agent.py · feedback' },
    { id: 'refine', label: '按反馈优化', tag: 'REFINE', x: 420, y: 230, detail: '把任务、最新代码及本轮反馈填入优化模板，生成新版本并保存；轮数未满则再次评审。', file: 'agent.py · REFINE_PROMPT' },
    { id: 'finish', label: '返回最新代码', tag: 'RETURN', x: 230, y: 230, kind: 'finish', detail: '无需改进或达到轮数上限时返回最新代码文本。Agent 不会自动执行代码；本次素数结果另行验证。', file: 'agent.py · get_last_execution' },
  ],
  routes: [
    { id: 'input-generate', from: 'input', to: 'generate', d: 'M 184 122 H 225', kind: 'main' },
    { id: 'generate-memory', from: 'generate', to: 'memory', d: 'M 374 122 H 415', kind: 'main' },
    { id: 'memory-review', from: 'memory', to: 'review', d: 'M 564 122 H 605', kind: 'main' },
    { id: 'review-check', from: 'review', to: 'check', d: 'M 680 158 V 225', kind: 'main', label: '保存反馈', x: 723, y: 196 },
    { id: 'check-refine', from: 'check', to: 'refine', d: 'M 606 262 H 565', kind: 'loop', label: '需改进', x: 586, y: 247 },
    { id: 'refine-memory', from: 'refine', to: 'memory', d: 'M 490 226 V 159', kind: 'loop', label: '保存新版本 · 下一轮', x: 420, y: 197 },
    { id: 'refine-finish', from: 'refine', to: 'finish', d: 'M 416 262 H 375', kind: 'finish', label: '达上限', x: 396, y: 247 },
    { id: 'check-finish', from: 'check', to: 'finish', d: 'M 680 298 V 323 Q 680 334 669 334 H 311 Q 300 334 300 323 V 299', kind: 'finish', label: '无需改进 · 提前结束', x: 490, y: 356 },
  ],
  sequence: ['input', 'generate', 'memory', 'review', 'check', 'refine', 'memory', 'review', 'check', 'refine', 'finish'],
};

export const langGraphFlow: ExperimentFlow = {
  id: 'chapter-six-langgraph', title: 'LangGraph · 搜索问答状态链', eyebrow: '6-EXPERIMENT / LANGGRAPH',
  summary: 'SearchState 在理解、Tavily 搜索与答案生成节点之间传递查询、结果和执行阶段。',
  status: '已运行 · 真实 LLM + Tavily', width: 960,
  note: '蓝色是 StateGraph 的固定主链，绿色是完成状态；搜索失败不会跳过回答节点，而是在答案生成时切换为已有知识回退提示。',
  record: '2026.09.09 · 真实 API 已完成 understand → search → answer 全链路；Tavily 返回结果，最终状态为 completed。离线注入客户端测试 1 项通过。',
  nodes: [
    { id: 'input', label: '接收问题', tag: 'INPUT', x: 30, y: 90, detail: 'run_search() 把用户问题写入 messages，并初始化查询、搜索结果、最终答案和 step。', file: 'LangGraph/graph.py · run_search' },
    { id: 'understand', label: '理解与改写', tag: 'UNDERSTAND', x: 215, y: 90, detail: 'LLM 提取用户需求和搜索词；当前性问题会注入当天日期，并保留可解释的关键词。', file: 'LangGraph/nodes.py · understand_query_node' },
    { id: 'search', label: 'Tavily 搜索', tag: 'SEARCH', x: 400, y: 90, detail: '使用 search_query 请求 Tavily，最多返回 5 条结果，并格式化标题、链接和摘要。异常时把 step 标记为 search_failed。', file: 'LangGraph/nodes.py · tavily_search_node' },
    { id: 'answer', label: '生成答案', tag: 'ANSWER', x: 585, y: 90, detail: '搜索成功时要求答案引用结果链接；搜索失败时改用 LLM 已有知识回答，并明确处于回退路径。', file: 'LangGraph/nodes.py · generate_answer_node' },
    { id: 'complete', label: '状态完成', tag: 'END', x: 770, y: 90, kind: 'finish', detail: '最终答案写入 final_answer，step 更新为 completed，随后 StateGraph 到达 END。', file: 'LangGraph/state.py · graph.py' },
  ],
  routes: [
    { id: 'input-understand', from: 'input', to: 'understand', d: 'M 174 122 H 210', kind: 'main' },
    { id: 'understand-search', from: 'understand', to: 'search', d: 'M 359 122 H 395', kind: 'main' },
    { id: 'search-answer', from: 'search', to: 'answer', d: 'M 544 122 H 580', kind: 'main', label: '成功 / 回退', x: 562, y: 76 },
    { id: 'answer-complete', from: 'answer', to: 'complete', d: 'M 729 122 H 765', kind: 'finish' },
  ],
  sequence: ['input', 'understand', 'search', 'answer', 'complete'],
};

export const myLlmFlow: ExperimentFlow = {
  id: 'chapter-seven-my-llm', title: 'MyLLM · Provider 扩展方法', eyebrow: '7-EXPERIMENT / MYLLM',
  summary: '通过继承 HelloAgentsLLM，仅拦截 ModelScope 分支；框架已有 Provider 继续交给父类初始化。',
  status: '已运行 · 真实 API 1 次',
  methods: [
    { name: '__init__', detail: '识别 modelscope 并创建兼容客户端' },
    { name: 'super().__init__', detail: '保留框架已有 Provider 行为' },
  ],
  legend: { main: '原生 Provider', loop: 'ModelScope 分支', finish: '初始化完成' },
  note: '蓝色是框架原生 Provider 分支，靛蓝是自定义 ModelScope 分支，绿色表示初始化完成；两条分支互斥，不会互相调用。',
  record: '2026.09.09 · 使用项目统一 DeepSeek 配置完成 1 次真实响应；ModelScope 分支已实现，但本次未使用独立 ModelScope 凭证发起调用。',
  nodes: [
    { id: 'input', label: '接收构造参数', tag: 'INIT', x: 30, y: 145, detail: '接收 model、api_key、base_url、provider 与其余模型参数。', file: '7-experiment/agents/my_llm.py · __init__' },
    { id: 'route', label: '判断 Provider', tag: 'BRANCH', x: 210, y: 145, detail: '只有 provider == "modelscope" 才进入自定义实现；其他值直接走父类。', file: '7-experiment/agents/my_llm.py · provider' },
    { id: 'modelscope', label: '组装 ModelScope', tag: 'CUSTOM', x: 410, y: 65, detail: '按显式参数、专用环境变量、统一环境变量的优先级解析密钥与模型，并创建 OpenAI 兼容客户端。', file: '7-experiment/agents/my_llm.py · ModelScope branch' },
    { id: 'parent', label: '复用父类实现', tag: 'SUPER', x: 410, y: 225, detail: 'OpenAI、DeepSeek、Qwen 等框架已有 Provider 原样传给 super().__init__()。', file: '7-experiment/agents/my_llm.py · super' },
    { id: 'ready', label: '得到 LLM 客户端', tag: 'READY', x: 625, y: 145, kind: 'finish', detail: '两条互斥分支最终都产生保持 HelloAgentsLLM 调用接口的客户端。', file: '7-experiment/demos/custom_llm_demo.py' },
  ],
  routes: [
    { id: 'input-route', from: 'input', to: 'route', d: 'M 174 177 H 205', kind: 'main' },
    { id: 'route-modelscope', from: 'route', to: 'modelscope', d: 'M 354 161 H 370 Q 380 161 380 151 V 107 Q 380 97 390 97 H 405', kind: 'loop', label: 'modelscope', x: 360, y: 125 },
    { id: 'route-parent', from: 'route', to: 'parent', d: 'M 354 193 H 370 Q 380 193 380 203 V 247 Q 380 257 390 257 H 405', kind: 'main', label: '其他 Provider', x: 360, y: 233 },
    { id: 'modelscope-ready', from: 'modelscope', to: 'ready', d: 'M 554 97 H 585 Q 595 97 595 107 V 151 Q 595 161 605 161 H 620', kind: 'finish' },
    { id: 'parent-ready', from: 'parent', to: 'ready', d: 'M 554 257 H 585 Q 595 257 595 247 V 203 Q 595 193 605 193 H 620', kind: 'finish' },
  ],
  sequence: ['input', 'route', 'modelscope', 'ready', 'input', 'route', 'parent', 'ready'],
};

export const mySimpleAgentFlow: ExperimentFlow = {
  id: 'chapter-seven-my-simple-agent', title: 'MySimpleAgent · 文本工具调用扩展', eyebrow: '7-EXPERIMENT / MY SIMPLE AGENT',
  summary: '在 SimpleAgent 对话历史之上增加文本动作解析、工具执行、Observation 回灌与可选流式响应。',
  status: '已运行 · 真实工具闭环',
  methods: [
    { name: 'run / _run_with_tools', detail: '多轮文本工具调用' },
    { name: 'stream_run', detail: '流式响应并保存完整历史' },
    { name: 'add / remove / list_tools', detail: '运行时工具管理' },
  ],
  legend: { main: '模型响应链', loop: '工具调用回环', finish: '直接返回' },
  note: '蓝色是每轮模型调用，靛蓝是检测到工具动作后的循环；没有工具动作时直接返回，工具能力关闭时也不会进入工具循环。',
  record: '2026.09.09 · 真实模型输出 python_calculator 调用，工具计算 18 × 7 得到 126，结果回灌后生成最终回答。',
  nodes: [
    { id: 'input', label: '组装对话消息', tag: 'MESSAGES', x: 20, y: 90, detail: '合并增强系统提示词、历史消息和当前用户输入；提示词包含已注册工具及文本调用格式。', file: '7-experiment/agents/my_simple_agent.py · run' },
    { id: 'model', label: '调用模型', tag: 'INVOKE', x: 185, y: 90, detail: '工具能力关闭时，这次响应直接成为最终答案；启用时继续解析文本动作。', file: '7-experiment/agents/my_simple_agent.py · llm.invoke' },
    { id: 'parse', label: '解析工具动作', tag: 'PARSE', x: 350, y: 90, detail: '使用正则提取一个或多个 [TOOL_CALL:工具名:参数]，保留动作名称、参数和原始文本。', file: '7-experiment/agents/my_simple_agent.py · _parse_tool_calls' },
    { id: 'execute', label: '执行注册工具', tag: 'TOOLS', x: 350, y: 235, detail: '计算器通过 registry.execute_tool 执行；其他工具按参数字典调用，错误会转成可读结果。', file: '7-experiment/agents/my_simple_agent.py · _execute_tool_call' },
    { id: 'observe', label: '回灌工具结果', tag: 'OBSERVE', x: 185, y: 235, detail: '追加清理后的 assistant 消息和工具执行结果，再进入下一轮模型调用；循环次数受 max_tool_iterations 限制。', file: '7-experiment/agents/my_simple_agent.py · _run_with_tools' },
    { id: 'finish', label: '保存并返回回答', tag: 'RETURN', x: 625, y: 90, kind: 'finish', detail: '没有工具动作时保存用户输入与最终响应；达到工具循环上限后还会进行一次收尾调用。', file: '7-experiment/agents/my_simple_agent.py · history' },
  ],
  routes: [
    { id: 'input-model', from: 'input', to: 'model', d: 'M 164 122 H 180', kind: 'main' },
    { id: 'model-parse', from: 'model', to: 'parse', d: 'M 329 122 H 345', kind: 'main' },
    { id: 'parse-finish', from: 'parse', to: 'finish', d: 'M 494 122 H 620', kind: 'finish', label: '无工具动作', x: 557, y: 108 },
    { id: 'parse-execute', from: 'parse', to: 'execute', d: 'M 420 158 V 230', kind: 'loop', label: '检测到动作', x: 463, y: 199 },
    { id: 'execute-observe', from: 'execute', to: 'observe', d: 'M 346 267 H 330', kind: 'loop' },
    { id: 'observe-model', from: 'observe', to: 'model', d: 'M 255 231 V 159', kind: 'loop', label: '下一轮', x: 292, y: 198 },
  ],
  sequence: ['input', 'model', 'parse', 'execute', 'observe', 'model', 'parse', 'finish'],
};

export const myReActAgentFlow: ExperimentFlow = {
  id: 'chapter-seven-my-react-agent', title: 'MyReActAgent · 解析与自纠扩展', eyebrow: '7-EXPERIMENT / MY REACT AGENT',
  summary: '保留 ReAct 的 Thought → Action → Observation 核心循环，增强输出解析、格式自纠和最终答案约束。',
  status: '已运行 · 计算与搜索闭环', height: 345,
  methods: [
    { name: 'MY_REACT_PROMPT', detail: '约束输出格式与事实来源' },
    { name: 'run', detail: '格式错误不退出，写回 Observation' },
    { name: '_parse_output / _parse_action', detail: '兼容多种模型输出格式' },
  ],
  legend: { main: '动作与分支', loop: 'Observation 回环', finish: '合法 Finish' },
  note: '演示合法 Finish 与两种反馈回路；空响应或步数耗尽时返回失败提示。',
  record: '2026.09.09 · 真实 API 完成计算工具与搜索工具两条闭环；搜索答案未补造 Observation 中不存在的官网地址。',
  nodes: [
    { id: 'prompt', label: '构造增强 Prompt', tag: 'CONTEXT', x: 20, y: 64, detail: '注入工具清单、用户问题和当前执行历史，并要求每次只输出 Thought 与 Action。', file: '7-experiment/agents/my_react_agent.py · MY_REACT_PROMPT' },
    { id: 'model', label: '模型生成动作', tag: 'THINK', x: 205, y: 64, detail: '每一步调用 LLM；空响应会立即停止，非空响应交给增强解析器。', file: '7-experiment/agents/my_react_agent.py · run' },
    { id: 'parse', label: '健壮解析 Action', tag: 'PARSE', x: 390, y: 64, detail: '容忍代码围栏、加粗、多行 Thought、中英文标签与动作尾注，再提取 工具名[参数]。', file: '7-experiment/agents/my_react_agent.py · _parse_output' },
    { id: 'tool', label: '执行工具', tag: 'ACTION', x: 390, y: 200, detail: '合法的非 Finish 动作交给 ToolRegistry，执行结果作为 Observation 写入当前历史。', file: '7-experiment/agents/my_react_agent.py · execute_tool' },
    { id: 'repair', label: '格式自纠', tag: 'REPAIR', x: 205, y: 200, detail: 'Action 无效或 Finish 为空时不直接退出，而是把明确格式要求作为 Observation 回灌。', file: '7-experiment/agents/my_react_agent.py · self-correction' },
    { id: 'finish', label: '返回受约束答案', tag: 'FINISH', x: 625, y: 64, kind: 'finish', detail: '合法 Finish 保存历史并返回；提示词要求具体事实只能来自本轮 Observation。', file: '7-experiment/agents/my_react_agent.py · Finish' },
  ],
  routes: [
    { id: 'prompt-model', from: 'prompt', to: 'model', d: 'M 164 96 H 200', kind: 'main' },
    { id: 'model-parse', from: 'model', to: 'parse', d: 'M 349 96 H 385', kind: 'main' },
    { id: 'parse-finish', from: 'parse', to: 'finish', d: 'M 534 96 H 620', kind: 'finish', label: '合法 Finish', x: 577, y: 82 },
    { id: 'parse-tool', from: 'parse', to: 'tool', d: 'M 475 132 V 195', kind: 'main', label: '工具动作', x: 512, y: 168 },
    { id: 'parse-repair', from: 'parse', to: 'repair', d: 'M 420 132 V 152 Q 420 162 410 162 H 285 Q 275 162 275 172 V 195', kind: 'main', label: '格式无效 / 空 Finish', x: 340, y: 149 },
    { id: 'tool-prompt', from: 'tool', to: 'prompt', d: 'M 460 268 V 294 Q 460 304 450 304 H 80 Q 70 304 70 294 V 133', kind: 'loop', label: '工具结果 · Observation', x: 270, y: 325 },
    { id: 'repair-prompt', from: 'repair', to: 'prompt', d: 'M 201 232 H 140 Q 130 232 130 222 V 133', kind: 'loop', label: '格式纠错反馈', x: 176, y: 184 },
  ],
  sequence: ['prompt', 'model', 'parse', 'tool', 'prompt', 'model', 'parse', 'repair', 'prompt', 'model', 'parse', 'finish'],
};

export const myReflectionAgentFlow: ExperimentFlow = {
  id: 'chapter-seven-my-reflection-agent', title: 'MyReflectionAgent · 通用反思扩展', eyebrow: '7-EXPERIMENT / MY REFLECTION AGENT',
  summary: '把第四章面向代码的 Reflection 结构泛化为文本任务，并为每次 run 建立独立短期反思轨迹。',
  status: '已运行 · 3 次真实模型调用', height: 345,
  methods: [
    { name: 'ReflectionMemory', detail: '记录 execution 与 reflection 轨迹' },
    { name: '_merge_prompts', detail: '允许局部覆盖三段模板' },
    { name: 'run / get_trajectory', detail: '执行通用反思并导出轨迹' },
    { name: '_is_no_improvement', detail: '严格判断提前停止短语' },
  ],
  legend: { main: '生成、评审与改进', loop: '下一轮反思', finish: '返回条件' },
  note: '流程演示包含提前停止、轮数耗尽与零轮迭代；不代表一次运行同时经过所有分支。',
  record: '2026.09.09 · 真实 API 完成初始回答、反思、改进 3 次调用；5 项离线测试覆盖提前停止、零轮迭代、误判防护与异常响应。',
  nodes: [
    { id: 'input', label: '校验并重置记忆', tag: 'TASK', x: 20, y: 64, detail: '拒绝空任务；每次 run 新建 ReflectionMemory，使不同任务的中间轨迹彼此隔离。', file: '7-experiment/agents/my_reflection_agent.py · run' },
    { id: 'initial', label: '生成初始回答', tag: 'INITIAL', x: 205, y: 64, detail: '使用 initial 模板调用 LLM，保存第一版 execution；max_iterations 为 0 时直接返回，不调用反思。', file: '7-experiment/agents/my_reflection_agent.py · initial' },
    { id: 'reflect', label: '反思当前回答', tag: 'REFLECT', x: 390, y: 64, detail: '读取最近一次 execution，结合原始任务生成反馈，并以 reflection 类型写入轨迹。', file: '7-experiment/agents/my_reflection_agent.py · reflect' },
    { id: 'check', label: '判断停止条件', tag: 'CHECK', x: 575, y: 64, detail: '只有完整反馈恰为“无需改进”或英文等价短语才提前停止，普通包含该词的反馈不会误判。', file: '7-experiment/agents/my_reflection_agent.py · _is_no_improvement' },
    { id: 'refine', label: '按反馈改进', tag: 'REFINE', x: 390, y: 210, detail: '把任务、上一版回答和反馈填入 refine 模板，生成新回答并追加为 execution。', file: '7-experiment/agents/my_reflection_agent.py · refine' },
    { id: 'finish', label: '返回最终答案', tag: 'RETURN', x: 575, y: 210, kind: 'finish', detail: '无需改进或达到 max_iterations 后，取最近回答写入 Agent 历史并返回。', file: '7-experiment/agents/my_reflection_agent.py · history' },
  ],
  routes: [
    { id: 'input-initial', from: 'input', to: 'initial', d: 'M 164 96 H 200', kind: 'main' },
    { id: 'initial-reflect', from: 'initial', to: 'reflect', d: 'M 349 96 H 385', kind: 'main' },
    { id: 'reflect-check', from: 'reflect', to: 'check', d: 'M 534 96 H 570', kind: 'main' },
    { id: 'check-finish', from: 'check', to: 'finish', d: 'M 719 96 H 750 Q 760 96 760 106 V 232 Q 760 242 750 242 H 720', kind: 'finish', label: '无需改进', x: 742, y: 174 },
    { id: 'check-refine', from: 'check', to: 'refine', d: 'M 615 132 V 162 Q 615 172 605 172 H 500 Q 490 172 490 182 V 205', kind: 'main', label: '需要改进', x: 550, y: 160 },
    { id: 'refine-reflect', from: 'refine', to: 'reflect', d: 'M 420 206 V 133', kind: 'loop', label: '下一轮', x: 382, y: 174 },
    { id: 'refine-finish', from: 'refine', to: 'finish', d: 'M 534 242 H 570', kind: 'finish', label: '达上限', x: 552, y: 228 },
    { id: 'initial-finish', from: 'initial', to: 'finish', d: 'M 275 132 V 300 Q 275 310 285 310 H 635 Q 645 310 645 300 V 279', kind: 'finish', label: '零轮迭代 · 直接返回初始回答', x: 465, y: 332 },
  ],
  sequence: ['input', 'initial', 'reflect', 'check', 'refine', 'reflect', 'check', 'finish'],
};

const chapterSixBase = { eyebrow: '6-EXPERIMENT / MULTI-AGENT', status: '已实现 · 流程动画', note: '蓝色是协作主链，靛蓝是状态或工具回环，绿色是可检查产出。' };

export const agentScopeFlow: ExperimentFlow = {
  ...chapterSixBase, id: 'chapter-six-agentscope', title: 'AgentScope · 三国狼人杀',
  summary: '模型负责发言与行动，Python 控制器裁定规则和状态。', record: '2026.09.06 · 对局流程已接入 AgentScope 实验源码。',
  nodes: [
    { id: 'input', label: '对局任务', tag: 'INPUT', x: 40, y: 160, detail: '创建六人三国狼人杀对局，载入角色与回合状态。', file: 'AgentScope/main.py' },
    { id: 'agents', label: '角色发言', tag: 'AGENTS', x: 230, y: 160, detail: '模型代理按身份发言并选择行动。', file: 'AgentScope/agents.py' },
    { id: 'rules', label: '规则裁定', tag: 'CONTROL', x: 420, y: 160, detail: 'Python 控制器检查行动是否合法并更新游戏状态。', file: 'AgentScope/game.py' },
    { id: 'output', label: '对局状态', tag: 'OUTPUT', x: 610, y: 160, kind: 'finish', detail: '输出每轮消息、存活状态与最终胜负。', file: 'AgentScope/output · game state' },
  ],
  routes: [
    { id: 'input-agents', from: 'input', to: 'agents', d: 'M 184 192 H 225', kind: 'main' },
    { id: 'agents-rules', from: 'agents', to: 'rules', d: 'M 374 192 H 415', kind: 'loop', label: '行动', x: 395, y: 178 },
    { id: 'rules-agents', from: 'rules', to: 'agents', d: 'M 490 228 V 270 H 300 Q 280 270 280 250 V 229', kind: 'loop', label: '下一回合', x: 385, y: 288 },
    { id: 'rules-output', from: 'rules', to: 'output', d: 'M 564 192 H 605', kind: 'finish', label: '结算', x: 585, y: 178 },
  ], sequence: ['input', 'agents', 'rules', 'agents', 'rules', 'output'],
};

export const autoGenFlow: ExperimentFlow = {
  ...chapterSixBase, id: 'chapter-six-autogen', title: 'AutoGen · 应用开发团队',
  summary: '产品经理、工程师、审查员与用户代理轮询协作完成应用。', record: '2026.09.06 · 生成应用与验收流程已接入 AutoGen 实验源码。',
  nodes: [
    { id: 'input', label: '产品需求', tag: 'INPUT', x: 40, y: 160, detail: '用户代理提出应用目标和验收要求。', file: 'AutoGen/main.py' },
    { id: 'team', label: '团队协作', tag: 'TEAM', x: 230, y: 160, detail: '产品经理、工程师和用户代理轮流推进任务。', file: 'AutoGen/team.py' },
    { id: 'tools', label: '文件工具', tag: 'TOOLS', x: 420, y: 160, detail: '工程师通过工作区工具写入和修改生成应用。', file: 'AutoGen/workspace_tools.py' },
    { id: 'review', label: '审查验收', tag: 'REVIEW', x: 420, y: 280, detail: '审查员检查实现，未通过时回到团队继续修改。', file: 'AutoGen/team.py · reviewer' },
    { id: 'output', label: 'generated_app', tag: 'OUTPUT', x: 610, y: 160, kind: 'finish', detail: '通过验收后保留可检查的应用文件。', file: 'AutoGen/generated_app/' },
  ],
  routes: [
    { id: 'input-team', from: 'input', to: 'team', d: 'M 184 192 H 225', kind: 'main' },
    { id: 'team-tools', from: 'team', to: 'tools', d: 'M 374 192 H 415', kind: 'loop', label: '实现', x: 395, y: 178 },
    { id: 'tools-review', from: 'tools', to: 'review', d: 'M 490 228 V 275', kind: 'main' },
    { id: 'review-team', from: 'review', to: 'team', d: 'M 416 312 H 300 Q 280 312 280 292 V 229', kind: 'loop', label: '需修改', x: 360, y: 330 },
    { id: 'review-output', from: 'review', to: 'output', d: 'M 564 312 H 570 Q 580 312 580 302 V 202 Q 580 192 590 192 H 605', kind: 'finish', label: '通过', x: 580, y: 300 },
  ], sequence: ['input', 'team', 'tools', 'review', 'team', 'tools', 'review', 'output'],
};

export const camelFlow: ExperimentFlow = {
  ...chapterSixBase, id: 'chapter-six-camel', title: 'CAMEL · RolePlaying 共创',
  summary: 'AI 作家与 AI 心理学家逐章对话，共同生成电子书。', record: '2026.09.06 · 电子书与协作轨迹已接入 CAMEL 实验源码。',
  nodes: [
    { id: 'input', label: '写作目标', tag: 'INPUT', x: 40, y: 160, detail: '设定电子书主题、章节目标和角色任务。', file: 'CAMEL/main.py' },
    { id: 'writer', label: 'AI 作家', tag: 'WRITER', x: 230, y: 90, detail: '负责提出内容、组织章节并推进写作。', file: 'CAMEL/ebook.py · writer' },
    { id: 'psychologist', label: 'AI 心理学家', tag: 'REVIEWER', x: 230, y: 230, detail: '从心理学视角补充、质疑并审阅章节。', file: 'CAMEL/ebook.py · psychologist' },
    { id: 'dialogue', label: 'RolePlaying', tag: 'DIALOGUE', x: 460, y: 160, detail: '角色消息在会话轨迹中往返，直到章节完成。', file: 'CAMEL/main.py · RolePlaying' },
    { id: 'output', label: 'Markdown 电子书', tag: 'OUTPUT', x: 650, y: 160, kind: 'finish', detail: '保存章节内容与完整协作轨迹。', file: 'CAMEL/output/*.md' },
  ],
  routes: [
    { id: 'input-writer', from: 'input', to: 'writer', d: 'M 184 176 H 192 Q 202 176 202 166 V 134 Q 202 122 214 122 H 225', kind: 'main' },
    { id: 'input-psychologist', from: 'input', to: 'psychologist', d: 'M 184 208 H 192 Q 202 208 202 218 V 250 Q 202 262 214 262 H 225', kind: 'main' },
    { id: 'writer-dialogue', from: 'writer', to: 'dialogue', d: 'M 374 122 H 410 Q 430 122 430 142 V 180 H 455', kind: 'loop' },
    { id: 'psychologist-dialogue', from: 'psychologist', to: 'dialogue', d: 'M 374 262 H 410 Q 430 262 430 242 V 208 H 455', kind: 'loop' },
    { id: 'dialogue-writer', from: 'dialogue', to: 'writer', d: 'M 530 156 V 62 Q 530 45 513 45 H 317 Q 300 45 300 62 V 85', kind: 'loop', label: '下一轮', x: 410, y: 34 },
    { id: 'dialogue-psychologist', from: 'dialogue', to: 'psychologist', d: 'M 560 228 V 320 Q 560 332 548 332 H 312 Q 300 332 300 320 V 299', kind: 'loop', label: '角色轮换', x: 425, y: 354 },
    { id: 'dialogue-output', from: 'dialogue', to: 'output', d: 'M 604 192 H 645', kind: 'finish', label: '章节完成', x: 625, y: 178 },
  ], sequence: ['input', 'writer', 'dialogue', 'psychologist', 'dialogue', 'writer', 'dialogue', 'output'],
};


// Individual diagrams stay addressable; presentation order is defined by learningStages below.
export const latestFlows: ExperimentFlow[] = [
  {
    "id": "chapter-eight-memory",
    "title": "第八章 · 记忆与 PDF 问答",
    "eyebrow": "8-EXPERIMENT",
    "summary": "MemoryTool 与 RAGTool 组合文档检索、问答与学习笔记。",
    "status": "已实现 · 有真实 API 记录",
    "record": "既有章节记录：记忆与检索真实 API 验证；PDF 助手保留 Gradio 界面。",
    "note": "实线表示主执行链，点线表示完成分支，虚线表示任务回环。点击节点查看源码定位与实现说明。",
    "width": 800,
    "height": 230,
    "nodes": [
      {
        "id": "n0",
        "label": "加载文档",
        "tag": "STEP 1",
        "x": 30,
        "y": 90,
        "detail": "加载 PDF 并建立可检索知识。",
        "file": "8-experiment/core/pdf_assistant.py"
      },
      {
        "id": "n1",
        "label": "检索上下文",
        "tag": "STEP 2",
        "x": 210,
        "y": 90,
        "detail": "结合记忆与知识库检索结果。",
        "file": "8-experiment/core/pdf_assistant.py"
      },
      {
        "id": "n2",
        "label": "回答与笔记",
        "tag": "STEP 3",
        "x": 390,
        "y": 90,
        "detail": "基于检索回答，保存学习笔记。",
        "file": "8-experiment/core/pdf_assistant.py"
      },
      {
        "id": "n3",
        "label": "回顾与报告",
        "tag": "STEP 4",
        "x": 570,
        "y": 90,
        "detail": "汇总学习内容并输出报告。",
        "file": "8-experiment/demos/pdf_learning_assistant_demo.py",
        "kind": "finish"
      }
    ],
    "routes": [
      {
        "id": "r0",
        "from": "n0",
        "to": "n1",
        "d": "M 174 122 H 205",
        "kind": "main"
      },
      {
        "id": "r1",
        "from": "n1",
        "to": "n2",
        "d": "M 354 122 H 385",
        "kind": "main"
      },
      {
        "id": "r2",
        "from": "n2",
        "to": "n3",
        "d": "M 534 122 H 565",
        "kind": "finish"
      }
    ],
    "sequence": [
      "n0",
      "n1",
      "n2",
      "n3"
    ]
  },
  {
    "id": "chapter-nine-context",
    "title": "第九章 · GSSC 上下文工程",
    "eyebrow": "9-EXPERIMENT",
    "summary": "从记忆、知识库和对话历史中构建预算内的结构化上下文。",
    "status": "已运行 · 真实检索 + LLM",
    "record": "2026.09.20 · 完整运行构建约 628 tokens 上下文，模型引用知识库与记忆。",
    "note": "实线表示主执行链，点线表示完成分支，虚线表示任务回环。点击节点查看源码定位与实现说明。",
    "width": 800,
    "height": 230,
    "nodes": [
      {
        "id": "n0",
        "label": "Gather 收集",
        "tag": "STEP 1",
        "x": 30,
        "y": 90,
        "detail": "收集系统指令、记忆、RAG 及最近对话。",
        "file": "9-experiment/demos/context_builder_demo.py"
      },
      {
        "id": "n1",
        "label": "Select 筛选",
        "tag": "STEP 2",
        "x": 210,
        "y": 90,
        "detail": "按相关性、新近性和预算筛选。",
        "file": "9-experiment/README.md"
      },
      {
        "id": "n2",
        "label": "Structure 组织",
        "tag": "STEP 3",
        "x": 390,
        "y": 90,
        "detail": "构建六段上下文模板。",
        "file": "9-experiment/README.md"
      },
      {
        "id": "n3",
        "label": "Compress 压缩",
        "tag": "STEP 4",
        "x": 570,
        "y": 90,
        "detail": "超预算按行截断，再交给模型回答。",
        "file": "9-experiment/README.md",
        "kind": "finish"
      }
    ],
    "routes": [
      {
        "id": "r0",
        "from": "n0",
        "to": "n1",
        "d": "M 174 122 H 205",
        "kind": "main"
      },
      {
        "id": "r1",
        "from": "n1",
        "to": "n2",
        "d": "M 354 122 H 385",
        "kind": "main"
      },
      {
        "id": "r2",
        "from": "n2",
        "to": "n3",
        "d": "M 534 122 H 565",
        "kind": "finish"
      }
    ],
    "sequence": [
      "n0",
      "n1",
      "n2",
      "n3"
    ]
  },
  {
    "id": "chapter-ten-mcp",
    "title": "第十章 · MCP 天气工具闭环",
    "eyebrow": "10-EXPERIMENT",
    "summary": "自定义 stdio 天气服务器让模型取得带来源与时间的天气数据。",
    "status": "已运行 · 真实模型 + 天气",
    "record": "2026.11.02 · wttr.in SSL 失败后，Open-Meteo 备用源成功；真实 MCP 与模型工具调用通过。",
    "note": "实线表示主执行链，点线表示完成分支，虚线表示任务回环。点击节点查看源码定位与实现说明。",
    "width": 800,
    "height": 230,
    "nodes": [
      {
        "id": "n0",
        "label": "发现工具",
        "tag": "STEP 1",
        "x": 30,
        "y": 90,
        "detail": "客户端启动 stdio 服务并发现工具。",
        "file": "10-experiment/mcp/demos/weather_assistant.py"
      },
      {
        "id": "n1",
        "label": "模型选工具",
        "tag": "STEP 2",
        "x": 210,
        "y": 90,
        "detail": "真实模型选择城市天气工具。",
        "file": "10-experiment/mcp/demos/weather_assistant.py"
      },
      {
        "id": "n2",
        "label": "查询天气源",
        "tag": "STEP 3",
        "x": 390,
        "y": 90,
        "detail": "wttr.in 失败时请求 Open-Meteo，保留来源信息。",
        "file": "10-experiment/mcp/demos/weather_mcp_server.py"
      },
      {
        "id": "n3",
        "label": "返回回答",
        "tag": "STEP 4",
        "x": 570,
        "y": 90,
        "detail": "工具结果回灌模型，说明天气与来源。",
        "file": "10-experiment/mcp/demos/weather_assistant.py",
        "kind": "finish"
      }
    ],
    "routes": [
      {
        "id": "r0",
        "from": "n0",
        "to": "n1",
        "d": "M 174 122 H 205",
        "kind": "main"
      },
      {
        "id": "r1",
        "from": "n1",
        "to": "n2",
        "d": "M 354 122 H 385",
        "kind": "main"
      },
      {
        "id": "r2",
        "from": "n2",
        "to": "n3",
        "d": "M 534 122 H 565",
        "kind": "finish"
      }
    ],
    "sequence": [
      "n0",
      "n1",
      "n2",
      "n3"
    ]
  },
  {
    "id": "chapter-twelve-bfcl",
    "title": "第十二章 · BFCL 五样本评估",
    "eyebrow": "12-EXPERIMENT",
    "summary": "真实模型预测与评分分离，复用预测进行官方 CLI 子集复核。",
    "status": "真实预测 · 官方子集 5/5",
    "record": "2026.11.03 · simple_python 前 5 题内置和官方 CLI 均为 5/5；完整 BFCL / GAIA 尚未完成。",
    "note": "实线表示主执行链，点线表示完成分支，虚线表示任务回环。点击节点查看源码定位与实现说明。",
    "width": 800,
    "height": 230,
    "nodes": [
      {
        "id": "n0",
        "label": "加载五题",
        "tag": "STEP 1",
        "x": 30,
        "y": 90,
        "detail": "使用 BFCL v4 simple_python 前五条。",
        "file": "12-experiment/bfcl/demos/evaluate_simple_python.py"
      },
      {
        "id": "n1",
        "label": "真实模型预测",
        "tag": "STEP 2",
        "x": 210,
        "y": 90,
        "detail": "读取统一配置请求真实 API。",
        "file": "12-experiment/bfcl/demos/evaluate_simple_python.py"
      },
      {
        "id": "n2",
        "label": "内置 AST 评分",
        "tag": "STEP 3",
        "x": 390,
        "y": 90,
        "detail": "HelloAgents 内置评分得到 5/5。",
        "file": "12-experiment/README.md"
      },
      {
        "id": "n3",
        "label": "官方 CLI 复核",
        "tag": "STEP 4",
        "x": 570,
        "y": 90,
        "detail": "复用五条预测做 partial-eval，不重复调用模型。",
        "file": "12-experiment/README.md",
        "kind": "finish"
      }
    ],
    "routes": [
      {
        "id": "r0",
        "from": "n0",
        "to": "n1",
        "d": "M 174 122 H 205",
        "kind": "main"
      },
      {
        "id": "r1",
        "from": "n1",
        "to": "n2",
        "d": "M 354 122 H 385",
        "kind": "main"
      },
      {
        "id": "r2",
        "from": "n2",
        "to": "n3",
        "d": "M 534 122 H 565",
        "kind": "finish"
      }
    ],
    "sequence": [
      "n0",
      "n1",
      "n2",
      "n3"
    ]
  },
  {
    "id": "chapter-thirteen-trip",
    "title": "第十三章 · 四 Agent 旅行助手",
    "eyebrow": "13-EXPERIMENT",
    "summary": "依次收集景点、天气、酒店，再生成经校验的行程并展示地图。",
    "status": "自主实现 · 真实全流程已验证",
    "record": "2026.11.03 · 真实 API、HTTP、浏览器行程、编辑、地图和 PNG/PDF 验证通过；新增多源天气与滚动修复。",
    "note": "实线表示主执行链，点线表示完成分支，虚线表示任务回环。点击节点查看源码定位与实现说明。",
    "width": 930,
    "height": 230,
    "nodes": [
      {
        "id": "n0",
        "label": "景点搜索",
        "tag": "STEP 1",
        "x": 30,
        "y": 90,
        "detail": "景点 Agent 使用高德 MCP 搜索。",
        "file": "13-experiment/trip-assistant/demos/backend/app/agents/trip_planner_agent.py"
      },
      {
        "id": "n1",
        "label": "天气查询",
        "tag": "STEP 2",
        "x": 210,
        "y": 90,
        "detail": "按目的地和日期组合高德、HKO、Open-Meteo；保留缺失说明。",
        "file": "13-experiment/trip-assistant/demos/backend/app/services/weather_service.py"
      },
      {
        "id": "n2",
        "label": "酒店推荐",
        "tag": "STEP 3",
        "x": 390,
        "y": 90,
        "detail": "酒店 Agent 查询并整理住宿建议。",
        "file": "13-experiment/trip-assistant/demos/backend/app/agents/trip_planner_agent.py"
      },
      {
        "id": "n3",
        "label": "规划与校验",
        "tag": "STEP 4",
        "x": 570,
        "y": 90,
        "detail": "整合信息并校验日期、景点、三餐和预算；不合格修正一次。",
        "file": "13-experiment/trip-assistant/demos/backend/app/agents/trip_planner_agent.py"
      },
      {
        "id": "n4",
        "label": "展示与导出",
        "tag": "STEP 5",
        "x": 750,
        "y": 90,
        "detail": "补图后展示行程，支持编辑、地图与 PNG/PDF。",
        "file": "13-experiment/trip-assistant/demos/frontend/src/services/export.ts",
        "kind": "finish"
      }
    ],
    "routes": [
      {
        "id": "r0",
        "from": "n0",
        "to": "n1",
        "d": "M 174 122 H 205",
        "kind": "main"
      },
      {
        "id": "r1",
        "from": "n1",
        "to": "n2",
        "d": "M 354 122 H 385",
        "kind": "main"
      },
      {
        "id": "r2",
        "from": "n2",
        "to": "n3",
        "d": "M 534 122 H 565",
        "kind": "main"
      },
      {
        "id": "r3",
        "from": "n3",
        "to": "n4",
        "d": "M 714 122 H 745",
        "kind": "finish"
      }
    ],
    "sequence": [
      "n0",
      "n1",
      "n2",
      "n3",
      "n4"
    ]
  },
  {
    "id": "chapter-fourteen-research",
    "title": "第十四章 · 流式深度研究",
    "eyebrow": "14-EXPERIMENT",
    "summary": "三个角色协作，逐任务保留来源与笔记，SSE 驱动研究工作台。",
    "status": "自主实现 · 真实 SSE 全链路通过",
    "record": "2026.11.03 · 真实 HTTP → Tavily → 模型全流程及桌面/手机验证通过；三任务研究保存计划、总结与报告共五条笔记。",
    "note": "实线表示主执行链，点线表示完成分支，虚线表示任务回环。点击节点查看源码定位与实现说明。",
    "width": 930,
    "height": 290,
    "nodes": [
      {
        "id": "n0",
        "label": "规划任务",
        "tag": "STEP 1",
        "x": 30,
        "y": 90,
        "detail": "规划 Agent 生成任务，保存计划笔记。",
        "file": "14-experiment/research-assistant/demos/backend/app/agents/research_agents.py"
      },
      {
        "id": "n1",
        "label": "搜索与缓存",
        "tag": "STEP 2",
        "x": 210,
        "y": 90,
        "detail": "逐任务搜索，去重、限长并复用有效缓存。",
        "file": "14-experiment/research-assistant/demos/backend/app/services/search_service.py"
      },
      {
        "id": "n2",
        "label": "总结与落盘",
        "tag": "STEP 3",
        "x": 390,
        "y": 90,
        "detail": "总结保留来源编号与 URL，写入 NoteTool 后报告任务完成。",
        "file": "14-experiment/research-assistant/demos/backend/app/agents/deep_research_agent.py"
      },
      {
        "id": "n3",
        "label": "生成研究报告",
        "tag": "STEP 4",
        "x": 570,
        "y": 90,
        "detail": "全部任务完成后汇总并保存报告笔记。",
        "file": "14-experiment/research-assistant/demos/backend/app/agents/deep_research_agent.py"
      },
      {
        "id": "n4",
        "label": "SSE 工作台",
        "tag": "STEP 5",
        "x": 750,
        "y": 90,
        "detail": "进度、总结与报告持续推送；支持下载 Markdown。",
        "file": "14-experiment/research-assistant/demos/backend/app/api/main.py",
        "kind": "finish"
      }
    ],
    "routes": [
      {
        "id": "r0",
        "from": "n0",
        "to": "n1",
        "d": "M 174 122 H 205",
        "kind": "main"
      },
      {
        "id": "r1",
        "from": "n1",
        "to": "n2",
        "d": "M 354 122 H 385",
        "kind": "main"
      },
      {
        "id": "r2",
        "from": "n2",
        "to": "n3",
        "d": "M 534 122 H 565",
        "kind": "main"
      },
      {
        "id": "r3",
        "from": "n3",
        "to": "n4",
        "d": "M 714 122 H 745",
        "kind": "finish"
      },
      {
        "id": "repeat",
        "from": "n2",
        "to": "n1",
        "d": "M 460 158 V 232 H 280 V 159",
        "kind": "loop",
        "label": "下一项任务",
        "x": 370,
        "y": 255
      }
    ],
    "sequence": [
      "n0",
      "n1",
      "n2",
      "n1",
      "n2",
      "n3",
      "n4"
    ]
  }
];

const chapterFlow = (id: string): ExperimentFlow => {
  const flow = latestFlows.find((item) => item.id === id);
  if (!flow) throw new Error(`Missing experiment flow: ${id}`);
  return flow;
};

export const tripFlow = chapterFlow('chapter-thirteen-trip');
export const researchFlow = chapterFlow('chapter-fourteen-research');

export const deepResearchGraphFlow: ExperimentFlow = {
  id: 'deep-research-graph',
  title: '宏观编排 · 8 节点 LangGraph 深度研究状态机',
  eyebrow: 'RAG-MULTI-AGENT / MACRO ORCHESTRATION',
  summary: '基于 LangGraph StateGraph 与 AsyncSqliteSaver 持久化检查点，串联上下文加载、HITL 审批、Send() 并发子代理、缺口补搜、异构 Verifier 闭环复核与 Skill 自进化。',
  status: '已完成 · 111 项回归测试 + 20 题消融评测',
  width: 810,
  height: 395,
  legend: { main: '宏观主状态链', loop: '补搜 / 修订回环', finish: '收敛交付' },
  methods: [
    { name: 'StateGraph + AsyncSqliteSaver', detail: '8 节点状态机与按 run_id 跨进程断点续跑' },
    { name: 'interrupt() / Send()', detail: '计划 HITL 人工审批与 Semaphore 受控并发扇出' },
    { name: 'verify_report', detail: '程序 100% 引文回查 + 异构模型三级严重度硬门控' },
    { name: 'evolve_skill', detail: 'Utility 角色沉淀可复用 Skill 与 Hermes 记忆维护' },
  ],
  note: '橙色实线是宏观主执行链，靛蓝虚线是缺口补搜（最多 1 轮）与 Verifier 修订（最多 2 轮）回环，绿色点线是核查通过或带审校意见后的收敛交付。点击节点查看源码定位。',
  record: '2026.12.03 · 历史 6 份终稿忠实度 7.43/10、相关度 8.35/10、153/153 引文可定位；20 题消融完整记录含 10/20 Multi-Agent 交付率与超时瓶颈。',
  nodes: [
    {
      id: 'load_context',
      label: '加载记忆与索引',
      tag: 'LOAD_CONTEXT',
      x: 30,
      y: 78,
      detail: '读取 Hermes 热记忆快照（USER_PREF / GLOSSARY）、匹配情节证据卡片与 Skill 索引头部，并标记命中术语热度。',
      file: 'research/graph.py · load_context',
    },
    {
      id: 'lead_plan',
      label: 'Lead 规划拆解',
      tag: 'LEAD_PLAN',
      x: 230,
      y: 78,
      detail: 'Lead 角色按需 load_skill，将课题拆解为 3~5 个子任务，并按专长路由至文献、工程、前沿或对比子代理。',
      file: 'research/agents/lead.py · plan_research',
    },
    {
      id: 'hitl_confirm',
      label: 'HITL 审批确认',
      tag: 'HITL',
      x: 430,
      y: 78,
      detail: '默认通过 LangGraph interrupt() 暂停等待用户审批或修改研究计划；CLI --auto 模式下直接放行。',
      file: 'research/graph.py · hitl_confirm',
    },
    {
      id: 'run_subagent',
      label: '并发子代理调研',
      tag: 'FAN-OUT',
      x: 630,
      y: 78,
      detail: '通过 Send() 与 Semaphore 并发扇出 4 类专长子代理，每个子代理在隔离的 Pi 风格 Harness 中产出带硬校验引文的草稿。',
      file: 'research/agents/subagent.py · run_research_subtask',
    },
    {
      id: 'gap_analysis',
      label: '证据缺口评估',
      tag: 'GAP_CHECK',
      x: 630,
      y: 248,
      detail: 'Lead 汇总各子任务草稿与证据卡片，判断是否存在关键证据缺口；未达上限时触发最多 1 轮定向补搜。',
      file: 'research/agents/lead.py · analyze_gaps',
    },
    {
      id: 'write_report',
      label: '撰写结构化报告',
      tag: 'WRITER',
      x: 430,
      y: 248,
      detail: '融合多子任务结论与核验过的本地/网页来源撰写深度报告，保留 [LOCAL:...] 与 [WEB:...] 角标溯源。',
      file: 'research/agents/lead.py · write_research_report',
    },
    {
      id: 'verify_report',
      label: '异构黑盒核查',
      tag: 'VERIFIER',
      x: 230,
      y: 248,
      detail: '先由程序 100% 回查引文存在性，再由独立异构模型按 critical / major / minor 分级审校；最多触发 2 轮定向修订。',
      file: 'research/agents/verifier.py · verify_research_report',
    },
    {
      id: 'evolve_skill',
      label: '提炼 Skill 并交付',
      tag: 'EVOLVE',
      x: 30,
      y: 248,
      kind: 'finish',
      detail: 'Utility 角色反思提炼可复用研究 Skill、推荐术语并维护 Hermes 有界记忆，将终稿与历史状态落盘输出。',
      file: 'research/memory/skill_manager.py · evolve_skill',
    },
  ],
  routes: [
    { id: 'r1', from: 'load_context', to: 'lead_plan', d: 'M 174 110 H 225', kind: 'main' },
    { id: 'r2', from: 'lead_plan', to: 'hitl_confirm', d: 'M 374 110 H 425', kind: 'main' },
    { id: 'r3', from: 'hitl_confirm', to: 'run_subagent', d: 'M 574 110 H 625', kind: 'main', label: 'Send() 并发', x: 600, y: 64 },
    { id: 'r4', from: 'run_subagent', to: 'gap_analysis', d: 'M 725 146 V 243', kind: 'main', label: '草稿汇聚', x: 760, y: 198 },
    { id: 'r5', from: 'gap_analysis', to: 'run_subagent', d: 'M 675 244 V 147', kind: 'loop', label: '补搜 ≤1 轮', x: 626, y: 198 },
    { id: 'r6', from: 'gap_analysis', to: 'write_report', d: 'M 626 280 H 575', kind: 'main', label: '证据充足', x: 600, y: 234 },
    { id: 'r7', from: 'write_report', to: 'verify_report', d: 'M 426 280 H 375', kind: 'main' },
    { id: 'r8', from: 'verify_report', to: 'write_report', d: 'M 300 316 V 342 Q 300 352 310 352 H 490 Q 500 352 500 342 V 317', kind: 'loop', label: 'NEEDS_REVISION · 修订 ≤2 轮', x: 400, y: 372 },
    { id: 'r9', from: 'verify_report', to: 'evolve_skill', d: 'M 226 280 H 175', kind: 'finish', label: 'PASS / 交付', x: 200, y: 234 },
  ],
  sequence: [
    'load_context',
    'lead_plan',
    'hitl_confirm',
    'run_subagent',
    'gap_analysis',
    'run_subagent',
    'gap_analysis',
    'write_report',
    'verify_report',
    'write_report',
    'verify_report',
    'evolve_skill',
  ],
};

export const deepResearchHarnessFlow: ExperimentFlow = {
  id: 'deep-research-harness',
  title: '微观内核 · Pi 风格 Subagent Harness 与安全网关',
  eyebrow: 'RAG-MULTI-AGENT / MICRO HARNESS',
  summary: '每个子代理拥有隔离上下文：静态前缀锁定保护 Prompt Cache，ToolRunner 负责参数校验、注入隔离与保头保尾截断，SessionTree 与 Turn 边界压缩确保不毁历史。',
  status: '已调优 · 截断率 89.0% → 25.3%',
  width: 800,
  height: 350,
  legend: { main: '单轮执行链', loop: '压缩与多轮思考', finish: '草稿输出' },
  methods: [
    { name: 'ContextAssembler', detail: '锁定系统提示词与工具 Schema 前缀，research 缓存命中 36.21%' },
    { name: 'ToolRunner', detail: 'Pydantic 校验、间接注入 <untrusted_content> 隔离、双上限截断' },
    { name: 'RAGToolset (5 工具)', detail: 'list_docs / get_doc_outline / hybrid_search / read_section / web_search' },
    { name: 'SessionTree + Compaction', detail: '只追加会话树与 Turn 边界对齐压缩，保留原始 Trace' },
  ],
  note: '橙色实线是单轮工具调用与安全回灌链路，靛蓝虚线表示多轮迭代与上下文压缩，绿色点线表示证据齐备后输出结构化 SubTaskDraft。',
  record: '2026.12.03 · 对 364 次历史工具调用同输入回放：修复后截断率从 89.0%（324/364）降至 25.3%（92/364），list_docs 截断归零、web_search 降至 1/70。',
  nodes: [
    {
      id: 'prefix',
      label: '静态前缀锁定',
      tag: 'PREFIX CACHE',
      x: 40,
      y: 72,
      detail: '将角色指令、工具 Schema 与不变上下文固定在消息头部，避免动态字段破坏 OpenAI/兼容端点的 Prefix Cache。',
      file: 'core/runtime/context_assembler.py',
    },
    {
      id: 'loop',
      label: '预算受控异步循环',
      tag: 'AGENT_LOOP',
      x: 330,
      y: 72,
      detail: '在 turn_budget 与 token_budget 约束下驱动模型推理，支持单 Turn 内并发分发多个只读工具调用。',
      file: 'core/runtime/agent_loop.py · AgentLoop',
    },
    {
      id: 'runner',
      label: 'ToolRunner 安检',
      tag: 'GUARDRAIL',
      x: 620,
      y: 72,
      detail: '执行 Pydantic 参数校验、间接 Prompt 注入检测并用 <untrusted_content> 包裹，按 4000 chars / 120 lines 保头保尾截断。',
      file: 'core/runtime/tool_runner.py · ToolRunner',
    },
    {
      id: 'tools',
      label: '5 极简混合工具',
      tag: 'RAG + WEB',
      x: 620,
      y: 224,
      detail: '优先查询本地 SQLite FTS5 + FAISS BGE-M3 结构化索引；本地覆盖不足时按 Tavily → DeepSeek → DuckDuckGo 回退并缓存快照。',
      file: 'research/rag/tools.py · retriever.py · web_search.py',
    },
    {
      id: 'compact',
      label: '会话树与边界压缩',
      tag: 'COMPACTION',
      x: 330,
      y: 224,
      detail: '所有消息与工具载荷只追加写入 SessionTree；接近上下文阈值时按 Turn 边界做不毁历史 Compaction 再进入下一轮。',
      file: 'core/runtime/compaction.py · session_tree.py',
    },
    {
      id: 'draft',
      label: '输出引文草稿',
      tag: 'SUBTASK_DRAFT',
      x: 40,
      y: 224,
      kind: 'finish',
      detail: '收敛并输出结构化 SubTaskDraft 与 EvidenceCard，所有行内引用绑定到真实本地章节或网页快照 ID。',
      file: 'research/agents/subagent.py · research/rag/citations.py',
    },
  ],
  routes: [
    { id: 'h1', from: 'prefix', to: 'loop', d: 'M 184 104 H 325', kind: 'main' },
    { id: 'h2', from: 'loop', to: 'runner', d: 'M 474 104 H 615', kind: 'main', label: '单 Turn 并发工具', x: 545, y: 90 },
    { id: 'h3', from: 'runner', to: 'tools', d: 'M 690 140 V 219', kind: 'main', label: '校验 / 隔离', x: 734, y: 182 },
    { id: 'h4', from: 'tools', to: 'compact', d: 'M 616 256 H 475', kind: 'main', label: '截断后回灌', x: 545, y: 242 },
    { id: 'h5', from: 'compact', to: 'loop', d: 'M 400 220 V 141', kind: 'loop', label: '下一轮 / 压缩', x: 454, y: 182 },
    { id: 'h6', from: 'compact', to: 'draft', d: 'M 326 256 H 185', kind: 'finish', label: '证据齐备', x: 255, y: 242 },
  ],
  sequence: ['prefix', 'loop', 'runner', 'tools', 'compact', 'loop', 'runner', 'tools', 'compact', 'draft'],
};

export const emailAgentFlow: ExperimentFlow = {
  id: 'email-agent-hitl-memory',
  title: 'Email Agent · 分诊路由、HITL 审批与记忆学习链路',
  eyebrow: 'AGENTS-FROM-SCRATCH / EMAIL ASSISTANT',
  summary: '基于 LangGraph StateGraph 与 BaseStore 构建 Ambient 邮件代理：先读偏好记忆完成三分类分诊，再由回复代理结合人工中断审批执行工具，并把反馈写回长期记忆。',
  status: '专题实践 · Triage / Eval / HITL / Memory',
  width: 820,
  height: 360,
  legend: { main: '分诊与回复主链', loop: 'HITL 反馈与记忆更新', finish: '结束分支' },
  methods: [
    { name: 'triage_router', detail: '读取 triage_preferences 记忆并结构化输出 respond / notify / ignore' },
    { name: 'triage_interrupt_handler', detail: '对 notify 邮件发起 Agent Inbox 中断，支持忽略或转回复' },
    { name: 'interrupt_handler', detail: '拦截 write_email / schedule_meeting / Question 并接收审批、编辑或反馈' },
    { name: 'update_memory (BaseStore)', detail: '将用户审批反馈实时写回 triage / response / calendar 三类偏好命名空间' },
  ],
  note: '橙色实线是分诊与回复主链路，靛蓝虚线是人工审批反馈与 BaseStore 长期记忆回写环路，绿色点线是 ignore 归档或调用 Done 工具后的结束分支。',
  record: '2026.11.23 · 覆盖 agents-from-scratch 四个模块（agent / evaluation / hitl / memory）与 email_assistant_hitl_memory.py 完整状态图。',
  nodes: [
    {
      id: 'triage',
      label: '邮件分诊路由',
      tag: 'TRIAGE',
      x: 30,
      y: 86,
      detail: '解析发件人、主题与线程，从 BaseStore 读取 triage_preferences，通过 RouterSchema 决定 respond、notify 或 ignore。',
      file: 'src/email_assistant/email_assistant_hitl_memory.py · triage_router',
    },
    {
      id: 'notify',
      label: '人工通知中断',
      tag: 'NOTIFY HITL',
      x: 235,
      y: 86,
      detail: '对重要但无需直接代回的邮件通过 interrupt() 发往 Agent Inbox，等待用户决定忽略或补充指示后转入回复。',
      file: 'src/email_assistant/email_assistant_hitl_memory.py · triage_interrupt_handler',
    },
    {
      id: 'agent',
      label: '回复代理决策',
      tag: 'LLM_CALL',
      x: 440,
      y: 86,
      detail: '加载 response_preferences 与 cal_preferences，绑定 write_email、schedule_meeting、check_calendar_availability、Question 与 Done。',
      file: 'src/email_assistant/email_assistant_hitl_memory.py · llm_call',
    },
    {
      id: 'hitl',
      label: '工具审批与记忆',
      tag: 'INTERRUPT',
      x: 645,
      y: 86,
      detail: '敏感工具执行前触发人工中断；用户 accept / edit / response / ignore 后执行工具或回灌反馈，并调用 update_memory 更新长期偏好。',
      file: 'src/email_assistant/email_assistant_hitl_memory.py · interrupt_handler',
    },
    {
      id: 'ignore',
      label: '忽略归档结束',
      tag: 'IGNORE / END',
      x: 30,
      y: 256,
      kind: 'finish',
      detail: '识别为营销邮件、群发公告或非相关团队消息时直接 Command(goto=END)，不消耗回复代理上下文。',
      file: 'src/email_assistant/email_assistant_hitl_memory.py · classification == ignore',
    },
    {
      id: 'done',
      label: 'Done 结束任务',
      tag: 'DONE / END',
      x: 440,
      y: 256,
      kind: 'finish',
      detail: 'should_continue 检测到模型调用 Done 工具时结束当前邮件线程，完成闭环。',
      file: 'src/email_assistant/email_assistant_hitl_memory.py · should_continue',
    },
  ],
  routes: [
    { id: 'e1', from: 'triage', to: 'ignore', d: 'M 100 154 V 251', kind: 'finish', label: 'ignore', x: 128, y: 206 },
    { id: 'e2', from: 'triage', to: 'notify', d: 'M 174 118 H 230', kind: 'main', label: 'notify', x: 202, y: 74 },
    { id: 'e3', from: 'triage', to: 'agent', d: 'M 100 82 V 54 H 510 V 81', kind: 'main', label: 'respond · 直接进入回复代理', x: 305, y: 45 },
    { id: 'e4', from: 'notify', to: 'agent', d: 'M 379 118 H 435', kind: 'main', label: '人工指示', x: 407, y: 74 },
    { id: 'e5', from: 'agent', to: 'hitl', d: 'M 584 118 H 640', kind: 'main', label: '工具调用', x: 612, y: 74 },
    { id: 'e6', from: 'hitl', to: 'agent', d: 'M 715 154 V 204 H 536 V 155', kind: 'loop', label: '反馈回灌 / 更新 BaseStore 记忆', x: 675, y: 222 },
    { id: 'e7', from: 'agent', to: 'done', d: 'M 490 154 V 251', kind: 'finish', label: 'Done', x: 462, y: 206 },
  ],
  sequence: ['triage', 'notify', 'agent', 'hitl', 'agent', 'done', 'triage', 'ignore'],
};

export const allInRagFlow: ExperimentFlow = {
  id: 'all-in-rag-agentic',
  title: 'All-in-RAG · C7 Agentic RAG 自主检索与迭代评判链',
  eyebrow: 'ALL-IN-RAG / C1–C7 HANDS-ON',
  summary: '在跟完 C1–C6 检索与评估实验后，于 C7 基于 LangGraph 改写 AgenticRAG 状态图：动态工具清洗、稳定哈希文档去重、质量评判与查询改写回环，达轮次上限仍诚实作答。',
  status: '已完成 · 19 个实验文件改写验证',
  width: 810,
  height: 350,
  legend: { main: '自主检索主链', loop: '查询改写回环', finish: '整合输出' },
  methods: [
    { name: '_format_available_tools / _sanitize_tools', detail: '动态注入已注册工具说明并过滤非法工具名' },
    { name: 'seen_doc_hashes', detail: '按内容稳定哈希累积跨轮检索文档并去重' },
    { name: 'critique → refine_query', detail: '评判检索充分性；不足且未达 max_iterations 时改写查询并调整工具' },
  ],
  note: '橙色实线是首轮分析与检索主链，靛蓝虚线是质量评判未通过时的查询改写回环（最多 3 轮），绿色点线是证据充分或到达上限后的整合生成。',
  record: '2026.11.27 · 动手改写并运行 C1 / C3 / C4 / C5 / C6 / C7 共 19 个文件（+508/-375 行），覆盖检索、路由重排、评估与 Agentic RAG。',
  nodes: [
    {
      id: 'analyze',
      label: '分析查询与工具',
      tag: 'ANALYZE',
      x: 30,
      y: 84,
      detail: '解析原始问题 original_query，结合当前注册工具说明生成检索查询与推荐工具列表，并用 _sanitize_tools 兜底。',
      file: 'code/C7/agentic_rag/agent.py · analyze_query',
    },
    {
      id: 'retrieve',
      label: '执行多工具检索',
      tag: 'RETRIEVE',
      x: 235,
      y: 84,
      detail: '按推荐列表调用向量检索或其他已注册工具，累计检索历史 retrieval_history 并写入本轮原始候选。',
      file: 'code/C7/agentic_rag/agent.py · tools.py',
    },
    {
      id: 'critique',
      label: '去重与质量评判',
      tag: 'CRITIQUE',
      x: 440,
      y: 84,
      detail: '基于稳定内容哈希合并去重 collected_docs，评估证据是否足以回答问题并输出结构化 critique_result。',
      file: 'code/C7/agentic_rag/agent.py · critique',
    },
    {
      id: 'refine',
      label: '改写查询换工具',
      tag: 'REFINE',
      x: 338,
      y: 228,
      detail: '结合上一轮缺失信息与失败反馈改写 current_query 并调整工具组合，递增 iteration 后回到检索节点。',
      file: 'code/C7/agentic_rag/agent.py · refine_query',
    },
    {
      id: 'generate',
      label: '整合证据作答',
      tag: 'GENERATE',
      x: 645,
      y: 84,
      kind: 'finish',
      detail: '证据充分或达到 max_iterations 上限时进入生成节点，基于累计去重文档整合最终答案并坦诚说明缺口。',
      file: 'code/C7/agentic_rag/agent.py · generate',
    },
  ],
  routes: [
    { id: 'a1', from: 'analyze', to: 'retrieve', d: 'M 174 116 H 230', kind: 'main' },
    { id: 'a2', from: 'retrieve', to: 'critique', d: 'M 379 116 H 435', kind: 'main' },
    { id: 'a3', from: 'critique', to: 'generate', d: 'M 584 116 H 640', kind: 'finish', label: '充足 / 达上限', x: 612, y: 70 },
    { id: 'a4', from: 'critique', to: 'refine', d: 'M 510 152 V 260 H 483', kind: 'loop', label: '质量不足', x: 548, y: 214 },
    { id: 'a5', from: 'refine', to: 'retrieve', d: 'M 334 260 H 305 V 153', kind: 'loop', label: '下轮检索 ≤3 轮', x: 242, y: 214 },
  ],
  sequence: ['analyze', 'retrieve', 'critique', 'refine', 'retrieve', 'critique', 'generate'],
};

export const recipeRagFlow: ExperimentFlow = {
  id: 'my-rag-system-pipeline',
  title: '菜谱混合 RAG · 路由、预过滤、RRF 融合与二次复核链',
  eyebrow: 'MY-RAG-SYSTEM / HYBRID PIPELINE',
  summary: '独立实现的 LangChain 菜谱问答流水线：按分类与难度先过滤候选，再以 jieba BM25 + BGE-small FAISS RRF 融合子块并映射父文档，经质量复核后分支流式作答。',
  status: '已完成 · 15 题评测 5.00 / 4.87',
  width: 820,
  height: 365,
  legend: { main: '检索与映射主链', loop: '二次改写回环', finish: '分支流式交付' },
  methods: [
    { name: 'RecipeCorpus.filter_chunks', detail: '按 10 类菜品与 5 级难度先过滤父文档及其标题切分出的子块' },
    { name: 'HybridRetriever.search', detail: 'jieba BM25Okapi 与 bge-small-zh-v1.5 FAISS 检索后按 RRF (k=60) 融合' },
    { name: '_parent_documents + review_chain', detail: '最多映射 3 篇去重父文档；若证据不足则触发 retry_query 二次检索' },
  ],
  note: '橙色实线是路由、改写、双路混合检索与父文档映射主链，靛蓝虚线是命中复核不满意时的 retry_query 二次检索，绿色点线是按路由分支流式作答或无答案拒答。',
  record: '2026.11.28 · 15 题 4 场景评估：忠实度 5.00/5、相关性 4.87/5，路由/过滤/拒答均 100%，父文档精确率 88.9%、召回率 84.2%。',
  nodes: [
    {
      id: 'route',
      label: '意图路由分类',
      tag: 'ROUTE',
      x: 35,
      y: 76,
      detail: '通过 JSON 约束输出 RouteDecision，将问题准确路由至 List（菜名推荐）、Detail（具体做法）或 General（通用问答）。',
      file: 'rag_modules/query_pipeline.py · route_chain',
    },
    {
      id: 'rewrite',
      label: '查询改写与过滤',
      tag: 'REWRITE',
      x: 335,
      y: 76,
      detail: '按路由提示词生成 QueryPlan，提取并校验分类（10 类）与难度（5 级）严格过滤标签及检索词。',
      file: 'rag_modules/query_pipeline.py · rewrite_chains',
    },
    {
      id: 'hybrid',
      label: 'BM25 + FAISS 融合',
      tag: 'RRF',
      x: 635,
      y: 76,
      detail: '在过滤后的合法子块集合上并行执行 jieba BM25Okapi 与本地 BAAI/bge-small-zh-v1.5 FAISS，按 RRF 融合排序。',
      file: 'rag_modules/hybrid_retriever.py · HybridRetriever',
    },
    {
      id: 'parent',
      label: '父子映射与去重',
      tag: 'PARENTS',
      x: 635,
      y: 232,
      detail: '将高分标题子块回溯映射为完整菜谱父文档（上限 3 篇）；List 路由自动按菜名去重并在命中不足时倍增扩召。',
      file: 'rag_modules/query_pipeline.py · _retrieve / _parent_documents',
    },
    {
      id: 'review',
      label: '命中质量复核',
      tag: 'REVIEW',
      x: 335,
      y: 232,
      detail: '结合路由、过滤条件与前 5 条命中摘录评估相关性；若生成不同的 retry_query 则自动执行二次检索替换父文档。',
      file: 'rag_modules/query_pipeline.py · review_chain',
    },
    {
      id: 'answer',
      label: '分支流式作答',
      tag: 'STREAM',
      x: 35,
      y: 232,
      kind: 'finish',
      detail: 'RunnableBranch 按 List（直接列出去重菜名）、Detail 与 General 分支流式输出；缺资料或无命中时诚实拒答。',
      file: 'rag_modules/query_pipeline.py · answer_chain',
    },
  ],
  routes: [
    { id: 'm1', from: 'route', to: 'rewrite', d: 'M 179 108 H 330', kind: 'main', label: 'List / Detail / General', x: 255, y: 62 },
    { id: 'm2', from: 'rewrite', to: 'hybrid', d: 'M 479 108 H 630', kind: 'main', label: '分类 + 难度预过滤', x: 555, y: 62 },
    { id: 'm3', from: 'hybrid', to: 'parent', d: 'M 705 144 V 227', kind: 'main', label: 'Top-K 子块', x: 748, y: 188 },
    { id: 'm4', from: 'parent', to: 'review', d: 'M 631 264 H 480', kind: 'main', label: '最多 3 篇父文档', x: 555, y: 218 },
    { id: 'm5', from: 'review', to: 'hybrid', d: 'M 405 228 V 184 H 660 V 145', kind: 'loop', label: 'retry_query 二次检索', x: 520, y: 172 },
    { id: 'm6', from: 'review', to: 'answer', d: 'M 331 264 H 180', kind: 'finish', label: '作答 / 无答案拒答', x: 255, y: 218 },
  ],
  sequence: ['route', 'rewrite', 'hybrid', 'parent', 'review', 'hybrid', 'parent', 'review', 'answer'],
};

export const fastapiPipelineFlow: ExperimentFlow = {
  id: 'my-fastapi-lifecycle',
  title: 'FastAPI 核心请求链 · 参数校验、并发调度与响应过滤',
  eyebrow: 'MY-FASTAPI / CH01–CH03.1',
  summary: '围绕当前已完成的第 1–2 章与第 3.1 节代码，梳理一条 HTTP 请求穿过 ASGI、Annotated 校验、Pydantic v2 模型、异步/线程池路由与 response_model 脱敏的完整生命周期。',
  status: '进行中 · 已完成 9 / 42 节（推进至 3.1）',
  width: 820,
  height: 365,
  legend: { main: '正常请求主链', loop: '校验与异常拦截', finish: '规范响应输出' },
  methods: [
    { name: 'ch01_basics (4/4)', detail: 'ASGI 基础、Annotated 类型注解、async def 事件循环 vs def 线程池压测' },
    { name: 'ch02_routing (5/5)', detail: 'Path / Query 参数模型、Pydantic v2 嵌套校验、Cookie / Header / UploadFile' },
    { name: 'ch03_response (3.1 进行中)', detail: 'UserIn / UserOut / UserInDB 三层分离、response_model 过滤与语义化状态码' },
  ],
  note: '橙色实线是请求进入并解析校验的主链，靛蓝虚线表示参数校验失败（422）或路由主动抛出 HTTPException 的拦截路径，绿色点线是经 response_model 过滤后的规范响应。',
  record: '2026.12.05 · 已完成第 1 章（4 节）与第 2 章（5 节含嵌套订单与头像上传练习），当前完成 3.1 response_model_demo.py。',
  nodes: [
    {
      id: 'asgi',
      label: 'ASGI 请求入口',
      tag: 'UVICORN',
      x: 35,
      y: 76,
      detail: 'Uvicorn 与 Starlette 接收异步 HTTP 请求，路由表按声明顺序匹配路径并生成自动 OpenAPI 文档。',
      file: 'ch01_basics/main.py · ch02_routing/path_params_demo.py',
    },
    {
      id: 'params',
      label: '路径与参数校验',
      tag: 'ANNOTATED',
      x: 335,
      y: 76,
      detail: '使用 Annotated 组合 Path / Query / Cookie / Header 与 Query Parameter Models 做类型转换、范围与正则约束。',
      file: 'ch02_routing/param_validation_demo.py · query_params_demo.py',
    },
    {
      id: 'body',
      label: 'Pydantic v2 校验',
      tag: 'SCHEMA',
      x: 635,
      y: 76,
      detail: '解析 JSON 嵌套请求体、Form 表单与 UploadFile 流式文件，执行 Field、@field_validator 与 @model_validator。',
      file: 'ch02_routing/request_body_demo.py · cookie_header_file_demo.py',
    },
    {
      id: 'handler',
      label: '异步 / 线程池路由',
      tag: 'HANDLER',
      x: 635,
      y: 232,
      detail: 'async def 在主事件循环执行异步 I/O，普通 def 由 AnyIO 线程池调度，避免阻塞事件循环。',
      file: 'ch01_basics/async_demo.py · test_concurrency.py',
    },
    {
      id: 'resp',
      label: '响应过滤与状态码',
      tag: 'RESPONSE',
      x: 335,
      y: 232,
      kind: 'finish',
      detail: '按 response_model=UserOut 自动剔除 hashed_password 等敏感字段，配合 201 / 204 与 response_model_exclude_none 输出。',
      file: 'ch03_response/response_model_demo.py',
    },
    {
      id: 'err',
      label: '422 / HTTP 异常',
      tag: 'ERROR',
      x: 35,
      y: 232,
      kind: 'finish',
      detail: '入参未通过 Pydantic 校验时自动返回 422 明细；业务未命中时抛出 HTTPException（如 404 Not Found）。',
      file: 'ch02_routing/param_validation_demo.py · ch03_response/response_model_demo.py',
    },
  ],
  routes: [
    { id: 'f1', from: 'asgi', to: 'params', d: 'M 179 108 H 330', kind: 'main', label: 'Path / Query / Cookie', x: 255, y: 94 },
    { id: 'f2', from: 'params', to: 'body', d: 'M 479 108 H 630', kind: 'main', label: 'Body / Form / UploadFile', x: 555, y: 94 },
    { id: 'f3', from: 'body', to: 'handler', d: 'M 705 144 V 227', kind: 'main', label: '校验通过', x: 744, y: 188 },
    { id: 'f4', from: 'handler', to: 'resp', d: 'M 631 264 H 480', kind: 'finish', label: 'response_model 脱敏', x: 555, y: 250 },
    { id: 'f5', from: 'params', to: 'err', d: 'M 405 144 V 186 H 105 V 227', kind: 'loop', label: '参数校验失败 (422)', x: 255, y: 174 },
    { id: 'f6', from: 'handler', to: 'err', d: 'M 705 300 V 332 H 105 V 301', kind: 'loop', label: 'HTTPException (404 / 业务异常)', x: 405, y: 348 },
  ],
  sequence: ['asgi', 'params', 'body', 'handler', 'resp', 'asgi', 'params', 'err'],
};

export const learningStages = [
  {
    id: 'agent-foundations', number: '01', title: '从一个 Agent 开始', chapters: '1.3 / 4',
    summary: '建立模型、工具与反馈的基本循环，再比较 ReAct、规划求解与反思迭代。',
    takeaway: '起步的旅行推荐实验加入偏好记忆与模拟票务；它与第十三章的四 Agent 旅行应用分属不同阶段。',
    labs: true, flows: [planFlow, reflectionFlow],
    links: [{ label: '旅行推荐与会话', id: 'lab-title' }, { label: 'ReAct', id: 'react-lab-title' }],
  },
  {
    id: 'agent-frameworks', number: '02', title: '框架协作与能力扩展', chapters: '6 / 7',
    summary: '先体验多 Agent 框架，再独立扩展 Provider、工具调用、解析自纠与反思评估。',
    takeaway: '第六章比较 AgentScope、AutoGen、CAMEL 与 LangGraph；第七章的四种扩展彼此独立。',
    labs: false,
    flows: [agentScopeFlow, autoGenFlow, camelFlow, langGraphFlow, myLlmFlow, mySimpleAgentFlow, myReActAgentFlow, myReflectionAgentFlow],
    links: [],
  },
  {
    id: 'agent-context', number: '03', title: '让信息进入上下文', chapters: '8 / 9',
    summary: '将记忆、PDF 检索与学习笔记结合，再练习 GSSC 上下文工程。',
    takeaway: '从“能调用工具”推进到“选择哪些信息交给模型”，关注资料检索、上下文组织与预算。',
    labs: false, flows: [chapterFlow('chapter-eight-memory'), chapterFlow('chapter-nine-context')], links: [],
  },
  {
    id: 'agent-protocols', number: '04', title: '连接工具，并评估结果', chapters: '10 / 12',
    summary: '练习 MCP、A2A、ANP 通信，再用 BFCL 五样本走通工具调用评估。',
    takeaway: 'MCP 天气助手接入真实模型；A2A 客服由模型驱动，协商使用规则；ANP 网络示例使用内存数据。BFCL 内置与官方子集复核均为 5/5。',
    labs: false, flows: [chapterFlow('chapter-ten-mcp'), chapterFlow('chapter-twelve-bfcl')], links: [],
  },
];
