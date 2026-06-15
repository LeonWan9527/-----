---
name: family-helper-architecture-reviewer
description: 审核、约束并指导当前“家庭小助手”项目的模块架构与开发文档。特别适用于加载速度、简单易用、轻量级数据、隐私保护、阶段化落地，以及未来多用户扩展相关决策。Use when Codex needs to review architecture, audit module design, plan implementation, or assess development documents.
---

# Family Helper Architecture Reviewer / 家庭小助手架构审核规范

在做任何架构判断前，至少检查：

- `app.json`
- `app.js`
- 相关 `pages/*`
- 相关 `utils/*`
- 相关 `cloudfunctions/*`
- 若任务涉及“宝宝不难受”，同时检查对应 `ModuleScript/*.md`

## 1. Cross-project Rules / 全项目通用规则

1. 保持加载快。
2. 保持交互简单。
3. 保持数据轻量。
4. 保持隐私与权限边界清晰。
5. 在任何轻量化取舍前，先保证功能语义正确。

## 2. `宝宝不难受` Module Rule / `宝宝不难受` 模块专项规则

For the `宝宝不难受` module:

- use cloud-primary formal storage
- use local cache for fast load, offline fallback, and timeout degrade
- treat reminder capability as core business path
- keep owner isolation explicit

This means:
- cloud-first is intentional here
- it does not mean weak privacy
- it means small data volume + reminder dependency + future multi-device consistency justify a formal cloud chain

## 3. Mandatory Boundaries / 强制边界

- page files must not scatter sensitive DB access
- main business data should go through shared tools such as `storage.js`
- menstrual records, settings, partner relations, and invites must stay separated
- day-varying health facts must not be flattened into one coarse multi-day source record

For menstrual-style modules:
- `flow / pain / mood / note` default to daily detail
- `start / end / length` can be derived session summary
- display may aggregate by session or month
- source-of-truth must preserve single-day differences

## 4. Review Questions / 审核问题

When reviewing a plan or implementation, explicitly judge:

- does it fit current repo architecture?
- does it keep the module lightweight?
- does it keep UX simple?
- does it preserve correctness?
- does it keep cloud ownership/isolation sane?
- does it preserve future multi-user extensibility?

## 5. Decision Order / 决策优先级

When tradeoffs appear, prefer:

1. stable structure
2. correct semantics
3. lightweight data
4. safe ownership boundaries
5. simple UX
6. optional future capability

## 6. Findings Style / 输出风格

If outputting an audit:
- list findings first
- order by severity
- attach concrete file/document references when possible
- then give a short conclusion and recommendation
