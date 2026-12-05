---
title: 'Email Agent 拆解：LangGraph 分诊路由、HITL 中断与长期记忆'
description: '基于 LangChain agents-from-scratch 拆解 Ambient 邮件代理的分诊、评测、人工中断审批与 BaseStore 记忆更新。'
category: 'AI Agent'
tags: ['LangGraph', 'Email Agent', 'HITL', 'Memory', 'LangSmith']
pubDate: '2026-11-23'
updatedDate: '2026-11-23'
---

[进入项目档案：交互式邮件分诊模拟与完整状态图 →](/QingYueBlog/projects/email-agent-from-scratch/)

## 四个核心机制

- **三分类分诊（`triage_router`）**：读取 `triage_preferences` 记忆，将邮件分为 `ignore`（直接归档）、`notify`（Agent Inbox 人工通知）与 `respond`（进入回复代理）。
- **自动化评测（`eval/evaluate_triage.py`）**：结合 Pytest 与 LangSmith `evaluate`，同步校验分诊分类、工具调用轨迹与回复质量。
- **人工中断审批（`interrupt_handler`）**：在执行 `write_email`、`schedule_meeting`、`Question` 前挂起等待 `accept / edit / response / ignore`。
- **反馈即记忆（`BaseStore`）**：用户的修改与反馈实时写回 `triage_preferences`、`response_preferences` 与 `cal_preferences` 命名空间，并支持对接真实 Gmail API。
