---
name: family-helper-dev-doc-writer
description: 为当前“家庭小助手”项目创建或重写开发文档（Markdown），并采用可执行、适合智能体持续编码的结构。Use when Codex needs to create a new module development doc, refactor an existing spec, or turn product ideas into a staged engineering document with file layout, templates, TODOs, and acceptance criteria.
---

# Family Helper Dev Doc Writer / 家庭小助手开发文档编写规范

在编写开发文档前，先检查：

- 当前项目结构
- 已有相关 `pages/`、`utils/`、`cloudfunctions/`
- `ModuleScript/` 下最相关的现有模块文档

文档必须和当前项目现实一致：

- WeChat mini-program architecture
- 当前页面路由方式
- 当前云函数使用方式
- 当前“简单易用 + 数据轻量”的偏好
- 当前必须保证“功能正确、语义合理”的底线

## 1. Default Document Structure / 默认文档结构

1. 定义产品定位与当前阶段
2. 锁定当前阶段范围
3. 明确允许 / 延后 / 禁止事项
4. 定义数据模型与轻量级数据规则
5. 定义存储策略与接口契约
6. 定义目录结构与文件职责边界
7. 定义分阶段实施顺序
8. 定义最小代码骨架预期
9. 定义逐文件 TODO
10. 定义验收标准与手工回归步骤
11. 定义未来发布扩展口，但不强迫当前阶段做满

## 2. Always Keep / 文档必须始终保持

- 加载快
- 交互简单
- 数据轻量
- 功能正确
- 隐私边界明确
- 分阶段交付

## 3. Special Rule for `宝宝不难受` / `宝宝不难受` 文档专项规则

When writing or rewriting the `宝宝不难受` module doc:

- use `cloud-primary + local-cache fallback` as the default storage position
- do not describe it as local-first unless the user explicitly changes strategy
- explain that small data volume + reminder capability justify the formal cloud chain
- keep owner isolation and sensitive-field separation explicit

For menstrual/health recording docs:

- display layer may aggregate by month/session/cycle
- record layer must respect real business granularity
- if `flow / pain / mood / note` vary by day, model them per day
- lightweight design should come from narrow fields and derived aggregation, not from flattening true daily differences

## 4. Required Doc Elements / 必须包含的文档元素

- 当前阶段定位
- 功能分期
- 范围锁定
- 目录结构
- 存储与数据契约
- 轻量级数据约束
- 字段粒度约束
- 分阶段任务清单
- 文件级实施顺序
- 最小模板 / 骨架预期
- 验证 / 验收清单

## 5. Writing Style / 写法要求

- 使用命令式、执行式表达
- 边界说明清楚
- 默认行为说明清楚
- 明确哪些现在不要做
- 明确智能体如何选择下一个实现文件
- 明确哪些字段不能为了省事而错误建模

## 6. Rewrite Rule / 重写现有文档时

- 保留有价值内容
- 按更强的工程结构重组
- 不机械搬运旧章节
- 若旧文档与当前实现方向冲突，以正确语义、当前架构和已确认策略为准
