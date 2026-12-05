---
title: 'FastAPI 系统化实战：从 ASGI 并发到三层响应模型'
description: '按 10 章 42 节教学计划推进现代 FastAPI 后端工程，当前已完成第 1–2 章全部 9 节与练习，推进至 3.1 响应模型脱敏。'
category: '后端工程'
tags: ['FastAPI', 'Pydantic v2', 'ASGI', 'Python', 'Backend']
pubDate: '2026-12-05'
updatedDate: '2026-12-05'
---

[进入项目档案：10 章进度矩阵与 3.1 响应模型实时脱敏演示 →](/QingYueBlog/projects/my-fastapi/)

## 当前进度（9 / 42 节）

- **第 1 章（4/4 完成）**：ASGI vs WSGI、开发环境与 OpenAPI、`Annotated` 类型注解、`async def` 与阻塞 I/O 并发实测（`ch01_basics/`）。
- **第 2 章（5/5 完成）**：路径与查询参数、参数模型校验、Pydantic v2 嵌套订单练习、Cookie / Header / 表单与头像流式上传练习（`ch02_routing/`）。
- **第 3 章（3.1 完成）**：`UserBase / UserIn / UserOut / UserInDB` 三层分离、`response_model` 自动剔除密码哈希与语义化 HTTP 状态码（`ch03_response/response_model_demo.py`）。

后续按计划推进依赖注入、工程分层、SQLAlchemy 2.0 异步持久层（衔接 `my-PostgreSQL` / `my-Redis`），最终落到已完成技术设计与建表 Schema 的 `ai-hub-backend`。
