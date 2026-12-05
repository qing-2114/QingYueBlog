---
title: 'Deep Research Agent：宏观 LangGraph × 微观 Pi 风格 Harness 与 20 题评测'
description: '记录 rag-multi-agent 的双层架构、Local-First 混合检索、异构 Verifier 收敛与 20 题消融实测结果。'
category: 'AI Agent'
tags: ['Multi-Agent', 'LangGraph', 'RAG', 'Prompt Cache', 'Eval']
pubDate: '2026-12-03'
updatedDate: '2026-12-05'
---

[进入项目档案：交互双层流程图与评测明细 →](/QingYueBlog/projects/rag-multi-agent/)

## 关键事实

- **宏观编排（`research/graph.py`）**：LangGraph 8 节点 `StateGraph`（`load_context → lead_plan → hitl_confirm → Send() 并发子代理 → gap_analysis → write_report → verify_report → evolve_skill`）+ `AsyncSqliteSaver` 按 `run_id` 跨进程续跑。
- **微观内核（`core/runtime/`）**：参考 `pi` 自研轻量异步 Harness，锁定静态前缀保护 Prompt Cache（`research` 角色前缀命中 **36.2%**），`ToolRunner` 统一完成参数校验、间接注入隔离与保头保尾截断。
- **检索与记忆**：SQLite WAL（目录树 + `jieba` FTS5）+ FAISS `BAAI/bge-m3` 优先，缺口按 `Tavily → DeepSeek → DuckDuckGo` 回退并缓存快照；配套 Hermes 三层有界记忆与 FastAPI SSE 工作台。

## 实测数据与真实瓶颈

| 维度 | 实测结果 | 说明 |
| --- | --- | --- |
| 历史 6 份终稿评分 | 忠实度 **7.43/10** · 相关度 **8.35/10** | 153/153 篇内去重引文全部可定位 |
| 工具截断同输入回放 | **89.0% → 25.3%**（364 次调用） | `list_docs` 截断归零、`web_search` 降至 1/70 |
| 20 题架构消融（10 同题对） | 忠实度 **5.67 → 6.99** · 要点覆盖 **85.0%** | Trace Token 3.90×、墙钟耗时 ~4.5× |
| Multi-Agent 交付短板 | **10 / 20** 交付终稿 | 8 次 `verifier_model_failed`（长报告超时），2 次 `invalid_gap_analysis` |
| 工程测试 | **111 项通过** | `pytest` 离线回归 + `ruff` 静态检查 |
