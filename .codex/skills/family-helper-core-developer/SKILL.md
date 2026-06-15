---
name: family-helper-core-developer
description: 家庭小助手核心开发规范。覆盖架构约束、轻量数据原则、隐私边界、功能正确性优先级，以及基于当前仓库继续开发时的默认实现规则。Use when implementing features, fixing bugs, refactoring code, or reviewing code quality for this family-helper WeChat mini-program.
---

# Family Helper Core Developer / 家庭小助手核心开发规范

## 1. Product Positioning / 产品定位

This project is a family-internal WeChat mini-program first.

- Current phase: single household / family internal use first
- Future phase: may evolve to published multi-user product later
- Always prioritize:
  - fast load
  - simple UX
  - lightweight data
  - privacy by default
  - correctness before over-simplification

Important module-specific rule:
- For the `宝宝不难受` module, use `cloud-primary + local-cache fallback`.
- Reason: the data size is very small, and reminder capability depends on cloud-side scheduling and stable remote source-of-truth.

## 2. Architecture Boundaries / 架构边界

- `pages/`: page-level views only
- `components/`: reusable UI pieces only
- `utils/`: shared business logic, storage orchestration, normalization, prediction logic
- `cloudfunctions/`: reminder, identity, ownership checks, and other cloud-side responsibilities

Rules:
- Do not let page files own core business rules.
- Do not duplicate the same business logic in multiple pages.
- Derived values should be computed at runtime whenever practical.
- New work must avoid changing unrelated business modules.

## 3. Data Principles / 数据原则

### 3.1 Lightweight but truthful / 轻量但真实

- Persist only the minimum source-of-truth data.
- Avoid speculative future fields.
- Avoid storing redundant summaries if they can be derived cheaply.

### 3.2 Daily facts vs aggregated summaries / 单日事实与聚合摘要分离

For health-like modules, distinguish between:

- daily facts: values that can differ by day
- aggregated session summary: values derived from consecutive days

Mandatory rule:
- If a field can naturally vary by day, store it per day.

For menstrual-style tracking:
- `date` is a daily fact key
- `flow / pain / mood / note` are daily facts
- `start / end / length` are derived session summaries

Do not:
- use one single record to represent multiple days when day-level state can differ
- let editing one day silently overwrite adjacent recorded days

### 3.3 Cloud-primary for `宝宝不难受` / `宝宝不难受` 云端主链路

For the `宝宝不难受` module:

- cloud data is the formal source-of-truth
- local storage is cache and offline/timeout fallback
- page files must still go through `utils/storage.js`
- cloud ownership boundaries must remain explicit

Required:
- keep cloud and local data schema aligned
- prefer background sync and local immediate rendering
- never scatter direct database access into multiple pages

## 4. UX Rules / 易用性规则

- Default paths should be easy for non-technical family users.
- Use short labels and low-cognitive-load interactions.
- Prefer one clear action over many competing actions.
- Keep forms shallow and forgiving.

For record-entry panels:
- new record flow can support quick batch create
- existing record flow should reassure the user that only today is being edited
- destructive operations must be explicit

## 5. Privacy Rules / 隐私规则

- Sensitive data must have clear ownership boundaries.
- Do not expose sensitive raw data in unrelated pages.
- Multi-user or publish-ready assumptions must not leak one user’s data into another user’s scope.

For the `宝宝不难受` module:
- cloud-first does not mean open access
- it means owner-isolated cloud storage plus local cache
- partner/invite data must remain separate from menstrual main data

## 6. Multi-user Readiness / 未来多用户预埋原则

Current stage does not need full multi-user implementation.

Do prepare:
- clean storage interfaces
- explicit ownership fields
- narrow source-of-truth records
- clear separation between main records, settings, partner relations, and invites

Do not prematurely add:
- full account systems
- invitation systems as current mainline
- complicated tenant logic in family trial phase

## 7. Performance Rules / 性能规则

- page initial load should stay lightweight
- data normalization should be linear and cheap
- shared utils should do the heavy lifting, not repeated page code
- local cache should guarantee quick rendering even when cloud is slow

Expected data scale now:
- very small
- personal/family use
- recent months focused

## 8. Acceptance Checklist / 开发完成检查

Before considering a task done, verify:

- data model is semantically correct
- UX is still simple
- page behavior does not accidentally change unrelated data
- lightweight goals remain intact
- cloud ownership/isolation is not weakened
- local cache fallback still works
- unrelated modules were not modified

## 9. Hard Stops / 禁止事项

Do not:
- sacrifice correctness just to reduce file count
- store multi-day changing facts in one flat record
- let one-day edits mutate neighboring days implicitly
- treat local cache as the long-term formal source for `宝宝不难受`
- mix partner/invite/security data into main menstrual records
- modify other business modules unless explicitly required
