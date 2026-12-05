---
title: '菜谱混合 RAG 系统：父子映射、RRF 融合与 15 题量化评估'
description: '独立实现 my-rag-system 的混合检索流水线、严格元数据过滤与 15 题 4 场景评测结果。'
category: 'AI Agent'
tags: ['RAG', 'BM25', 'FAISS', 'LangChain', 'Eval']
pubDate: '2026-11-28'
updatedDate: '2026-11-28'
---

[进入项目档案：15 题交互评测看板与检索流程图 →](/QingYueBlog/projects/my-rag-system/)

## 系统拆解

- **父子映射（`rag_modules/data_loader.py`）**：按 Markdown 标题切分子块，建立 10 类菜品 × 5 级难度索引；检索命中子块后回溯至完整父文档（最多 3 篇去重）。
- **双路混合（`rag_modules/hybrid_retriever.py`）**：先按分类与难度过滤合法候选，再用 `jieba` `BM25Okapi` 与本地 `BAAI/bge-small-zh-v1.5` FAISS 结果做 RRF（`k=60`）融合。
- **路由与二次复核（`rag_modules/query_pipeline.py`）**：JSON 约束路由至 `List / Detail / General`，`review_chain` 对命中摘录不满意时触发 `retry_query` 二次检索，最后按路由分支流式作答。

## 15 题评估速览

| 场景 | 题数 | 忠实度 / 5 | 相关性 / 5 | 父文档 P / R |
| --- | ---: | ---: | ---: | --- |
| 整体 | 15 | **5.00** | **4.87** | **88.9% / 84.2%** |
| 列表 / 做法 / 过滤 / 拒答 | 3 / 5 / 4 / 3 | 全 5.00 | 4.33 / 5.00 / 5.00 / 5.00 | 路由、过滤、拒答均 **100%** |

唯一扣分来自 `L02`：系统严格忠实于检索材料未编造（5/5），但检索阶段混入了候选范围外的「微波炉鸡蛋羹」而漏掉「西红柿炒鸡蛋」（相关性 3/5）。
