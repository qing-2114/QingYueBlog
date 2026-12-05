---
title: '从混合 RAG 到多智能体深度研究：11–12 月工程实践与后端新主线'
description: '记录 11 月中旬至 12 月初在 learning_space 的推进轨迹：从 All-in-RAG 与独立菜谱混合 RAG，到宏观 LangGraph × 微观 Pi 风格 Harness 的深度研究系统评测，再延伸至 FastAPI 与后端架构学习。'
category: 'AI Agent'
tags: ['RAG', 'Multi-Agent', 'LangGraph', 'Prompt Cache', 'Eval', 'FastAPI']
pubDate: '2026-12-05'
updatedDate: '2026-12-05'
heroImage: '../../assets/rag-multi-agent/01-deep-research-architecture.jpg'
---

![多智能体深度研究系统架构与学习笔记](../../assets/rag-multi-agent/01-deep-research-architecture.jpg)

11 月初把 [Hello Agents 的实践记录](/QingYueBlog/projects/my-hello-agent/) 推进到第十四章之后，我在本地 `learning_space` 工作区里没有急着继续堆功能，而是沿着更贴近真实工程问题的三条线往下挖：**先补齐 RAG 检索与评估基本功，再把深度研究重构为可量化审计的多智能体系统，最后顺着服务化需求切入 FastAPI 与后端工程基础**。

这篇记录梳理过去一个月的真实进度、实测数据和踩出来的边界。

[先看 Deep Research Agent 项目档案与可播放双层流程图 →](/QingYueBlog/projects/rag-multi-agent/)

## 一、先把 RAG 的检索和拒答做扎实：`all-in-rag` → `my-rag-system`

在 Hello Agents 第十四章的「研序」里，外部检索主要依赖 Web Search，本地知识库检索相对薄弱。11 月中下旬，我先沿着 Datawhale 的 `all-in-rag` 把核心章节动手改写并跑了一遍：从 C1 的 LangChain / LlamaIndex 入门，到 C3 的 Sentence Window 检索与索引落盘、C4 的 Text-to-Metadata Filter / Text2SQL / 路由与重排、C5 的 Pydantic 与 Function Calling，一直跟到 C6 的评估和 C7 的 Agentic RAG。

跑完教程样例后，11 月 28 日我脱离教程代码，独立写了一个完整的菜谱检索问答系统 `my-rag-system`：

- **父子文档映射与混合检索**：用 `jieba` 分词的 `BM25Okapi` 搭配本地 `BAAI/bge-small-zh-v1.5` FAISS 向量索引，通过 RRF（Reciprocal Rank Fusion）融合子块排名，再映射回完整父文档给模型作答。
- **元数据过滤与路由**：在检索前按菜品分类与难度同时约束 BM25 和 FAISS 候选集，按问题类型路由至 `List`、`Detail` 或 `General` 分支。
- **15 题 4 场景量化评估**：覆盖列表推荐（3 题）、做法细节（5 题）、条件过滤（4 题）与无答案拒答（3 题）。

| 场景 | 题数 | 忠实度 / 5 | 相关性 / 5 | 父文档精确率 | 父文档召回率 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 整体 | 15 | 5.00 | 4.87 | 88.9% | 84.2% |
| 列表 | 3 | 5.00 | 4.33 | 88.9% | 66.7% |
| 做法 | 5 | 5.00 | 5.00 | 80.0% | 100.0% |
| 过滤 | 4 | 5.00 | 5.00 | 100.0% | 77.5% |
| 无答案拒答 | 3 | 5.00 | 5.00 | — | — |

整套评估里，**路由正确率、过滤遵从率和拒答通过率都到了 100%**，列表达标率为 85.7%。唯一扣分在 `L02`（从四道指定候选菜里选三道以鸡蛋为主料的菜）：模型虽然全按检索材料作答没有编造，但因为检索阶段混进了候选范围外的「微波炉鸡蛋羹」，漏掉了「西红柿炒鸡蛋」，相关性只拿到 3/5。这类细颗粒度的失败记录，直接提醒我后来在多智能体里必须把**候选边界和引文回查**用代码管住。

## 二、把深度研究做成可审计系统：`rag-multi-agent`

有了独立 RAG 和 LangGraph（同步在 `agents-from-scratch` 补了状态图笔记）的基础，12 月 2 日到 3 日我重构了全新的深度研究系统 `rag-multi-agent`。它不再是单线程顺序搜索，而是拆成**宏观状态机**与**微观执行内核**两层：

1. **宏观编排（`research/graph.py`）**：基于 LangGraph `StateGraph` 构建 8 个节点——`load_context → lead_plan → hitl_confirm → Send() 并发扇出子代理 → gap_analysis（最多补搜 1 轮）→ write_report → verify_report（最多修订 2 轮）→ evolve_skill`。配合 `AsyncSqliteSaver`，支持按 `run_id` 跨进程断点续跑，也能在规划阶段通过 `interrupt()` 做人工审批。
2. **微观内核（`core/runtime/`）**：读了 `pi` 的实现思路后，自己写了一套轻量异步 Harness：
   - **静态前缀锁定**：把系统指令和工具 Schema 固定在消息前缀，保护 Prompt Prefix Cache（历史 Trace 中 `research` 角色前缀缓存命中率为 **36.2%**，`lead` 为 **21.5%**）。
   - **ToolRunner 统一安检**：对 5 个正交工具（`list_docs`、`get_doc_outline`、`hybrid_search`、`read_section`、`web_search`）做 Pydantic 参数校验、间接 Prompt 注入检测与 `<untrusted_content>` 隔离，以及 `4000 chars / 120 lines` 保头保尾截断。
   - **只追加会话树与 Turn 边界压缩**：所有调用落盘到 `SessionTree`，长会话按 Turn 边界做不毁历史 Compaction。
3. **Local-First 混合知识库 + Hermes 三层记忆**：本地用 SQLite WAL（目录树 + `jieba` FTS5）叠加 FAISS `BAAI/bge-m3`，本地不足再按 `Tavily → DeepSeek WebSearch → DuckDuckGo` 自动回退并写 SHA256 原子快照缓存；记忆层拆为有界热记忆、情节证据库与渐进加载的自进化 Skill，并配了 FastAPI POST+SSE 工作台和独立 `/memory` 管理页。

### 评测与 Bad Case 调优：数据比“体感很好”更诚实

系统跑通后，我补齐了 111 项 `pytest` 离线回归测试、`ruff` 静态检查，以及一套 20 题 4 维消融评测套件（覆盖单文档、跨文档、冲突、时效、间接注入防御和库外边界）。

先看修出来的收益：

- **历史终稿复核**：6 份历史终稿经独立 Judge 评分，忠实度均值 **7.43/10**、相关度均值 **8.35/10**，篇内去重后的 **153/153 个引文全部可在 SQLite 章节或网页快照中定位**（同时也揪出了一处把 SciFact 重排指标归错网页快照 ID 的真实归因失误）。
- **工具截断同输入回放**：对历史 364 次成功工具调用重放调优后的 `ToolRunner`，截断率从 **89.0%（324/364）降到 25.3%（92/364）**，其中 `list_docs` 截断归零、`web_search` 从 67/70 降到 1/70。
- **Verifier 来源预算收口**：修复逐源最小长度与总预算冲突后，三份长终稿的来源正文从 `275k / 232k / 238k` 字符压回到 `70k` 左右的可控上限。

再看 20 题架构消融暴露出来的真实代价：

| 架构配置 | 交付终稿 / 尝试 | 忠实度 / 10 | 相关度 / 10 | 要点覆盖率 | 平均墙钟 |
| --- | :---: | ---: | ---: | ---: | ---: |
| 单轮 RAG | 20 / 20 | 7.83 | 5.78 | 33.2% | 27.6 s |
| 单 Agent 多步 | 19 / 20 | 5.98 | 8.30 | 78.6% | 80.1 s |
| Multi-Agent Local-First | 10 / 20 | 6.99 | 8.35 | 85.0% | 361.9 s |

在单 Agent 与 Multi-Agent 都成功交付终稿的 10 个同题对上，Multi-Agent 的忠实度（`6.99 vs 5.67`）、相关度（`8.35 vs 8.02`）和要点覆盖率（`85.0%`）确实更高，但代价是 **3.90 倍 Trace Token** 和约 **4.5 倍墙钟耗时**。更重要的是，Multi-Agent 组有 **10/20 次未能交付终稿**：8 次卡在 `verifier_model_failed`（长报告审校在 180 秒仍会超时），2 次卡在 `invalid_gap_analysis` 结构化输出校验失败。

这次消融最大的收获，是把“多智能体更强”从口号变成了带边界条件的判断：**任务越需要多角度并行检索与交叉核验，多智能体越值回成本；而系统的真实交付上限，往往先卡在长文本核查超时和结构化输出边界上**。

[在项目档案中展开双层流程图与完整回放数据 →](/QingYueBlog/projects/rag-multi-agent/)

## 三、新主线展开：系统补齐 FastAPI 与后端工程栈

连续做了旅行助手、研究工作台和 Multi-Agent SSE 服务端之后，一个越来越明显的感觉是：想把 AI 应用做得稳，光靠会写 Agent 逻辑不够，后端接口设计、数据持久化、缓存并发和工程规范必须成体系补上。

12 月初起，工作区里新开了两条互相配合的后端线：

- **`ai-hub-backend`（架构设计已完成）**：以面向 AI / Agent 开发者的社区与高并发算力券平台作为综合目标项目，技术栈定在 **FastAPI + PostgreSQL 16 + Redis 7 + MinIO**。12 月 2 日已经写出完整技术设计文档（`docs/TECHNICAL_DESIGN.md`）与 PostgreSQL 16 建表和索引脚本（`docs/schema.sql`），涵盖 LLM 热榜平滑加权、Skill/MCP/Prompt `JSONB` 广场、MinIO Presigned URL 直传，以及算力券秒杀的 V1（纯 DB）→ V2（分布式锁 + 乐观锁）→ V3（Redis Lua + Stream 异步削峰）三代演进设计。
- **`my-FastAPI`（12 月 4 日起持续推进）**：制定了 10 章 42 节的系统化教学计划（`teach_plan.md`），每一节都配最小可运行代码和动手练习：
  - **第 1 章（4/4 完成）**：ASGI vs WSGI、开发环境与 OpenAPI、`Annotated` 类型注解、`async def` 与阻塞 I/O 并发验证。
  - **第 2 章（5/5 完成）**：路径与查询参数、`Query`/`Path` 校验与参数模型、Pydantic v2 请求体与嵌套订单练习、Cookie/Header/表单与头像文件流式上传练习。
  - **第 3 章（进行中）**：刚跑完 `3.1` 响应模型过滤与状态码演示（`ch03_response/response_model_demo.py`），接下来继续流式响应、`PATCH` 局部更新、全局异常与依赖注入。
- **下一阶段预留**：`my-PostgreSQL` 与 `my-Redis` 目录已就位，等 FastAPI 核心章节过半后顺次接入，最终把学到的东西收束到 `ai-hub-backend` 的真实实现里。

## 四、接下来要做的事

1. **收尾 `rag-multi-agent` 的稳定性短板**：优先拆解 Verifier 长报告超时（分段核查或轻量化证据包）与 Gap Analysis 结构化兜底，把 20 题交付率提上去再跑新一轮复测。
2. **按计划推进 `my-FastAPI` 第 3–6 章**：把响应处理、依赖注入、工程分层和 SQLAlchemy 2.0 异步数据库扎实走完。
3. **保持诚实记录的习惯**：不管是 5.00/5 的拒答，还是 10/20 的多智能体超时失败，都保留在可复核的数据和档案里。
