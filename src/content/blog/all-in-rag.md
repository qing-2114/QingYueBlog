---
title: 'All-in-RAG 实践：从双框架检索到 LangGraph Agentic RAG'
description: '记录 Datawhale all-in-rag C1–C7 共 19 个核心文件的动手改写要点与 C7 Agentic RAG 闭环重构。'
category: 'AI Agent'
tags: ['RAG', 'LangChain', 'LlamaIndex', 'LangGraph', 'Agentic RAG']
pubDate: '2026-11-27'
updatedDate: '2026-11-27'
---

[进入项目档案：C1–C7 交互章节地图与 C7 自主检索动画 →](/QingYueBlog/projects/all-in-rag/)

## 核心实践进展

在本地 `all-in-rag` 工作区逐章改写并验证了 **19 个核心文件（+508 / -375 行）**：

- **C1 / C3**：跑通 LangChain 与 LlamaIndex 最小检索链，解决本地 NLTK 语料依赖；完成 Sentence Window 检索与索引落盘。
- **C4 / C5**：验证 Text-to-Metadata Filter、Text2SQL、LLM/Embedding 路由、Rerank 与 Pydantic / Function Calling。
- **C6 / C7**：改造 LlamaIndex 评估脚本与数据集；基于 LangGraph 重写 C7 `agentic_rag`（动态工具注册清洗、内容哈希跨轮去重、`critique → refine_query` 迭代闭环及达上限诚实生成）。
