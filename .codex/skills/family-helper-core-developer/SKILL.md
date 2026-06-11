---
name: family-helper-core-developer
description: 家庭小助手核心开发规范。覆盖架构约束、轻量数据原则、简单易用标准、隐私边界、功能正确性优先级，以及基于当前仓库继续开发时的默认实现规则。 Use when implementing features, fixing bugs, refactoring code, or reviewing code quality for this family-helper WeChat mini-program.
---

# Family Helper Core Developer / 家庭小助手核心开发规范

## 1. Product Positioning / 产品定位

This project is a family-internal WeChat mini-program first.

- Current phase: single household / family internal use first
- Future phase: may evolve to published multi-user product later
- Primary priorities now:
  - fast load
  - simple UX
  - lightweight data
  - local-first
  - privacy by default
  - correctness before over-simplification

Rule:
- “轻量、快、简单” is a design goal, not an excuse to make semantics wrong.
- If a simplified model conflicts with real user behavior, choose the correct model first, then make the implementation lighter.

## 2. Architecture Boundaries / 架构边界

- `pages/`: page-level views only
- `components/`: reusable UI pieces only
- `utils/`: shared business logic, data normalization, storage helpers, prediction logic
- `cloudfunctions/`: only when truly needed

Rules:
- Do not let page files own core business rules.
- Do not duplicate the same business logic in multiple pages.
- Derived values should be computed at runtime whenever practical, not persisted blindly.
- New work must avoid changing unrelated business modules.

## 3. Data Principles / 数据原则

### 3.1 Lightweight but truthful / 轻量但真实

- Persist only the minimum source-of-truth data.
- Avoid pre-baking speculative future fields.
- Avoid storing redundant summaries if they can be derived quickly.

### 3.2 Daily facts vs aggregated summaries / 单日事实与聚合摘要分离

For health-like modules, distinguish between:

- daily facts: values that can differ by day
- aggregated session summary: values derived from consecutive days

Mandatory rule:
- If a field can naturally vary by day, store it per day.

For menstrual-style tracking:
- `date` is a daily fact key
- `flow / pain / mood / note` are daily facts
- `start / end / length` are session-level derived summaries

Do not:
- use one single record to represent multiple days when the day-level state can differ
- let editing one day silently overwrite adjacent recorded days

### 3.3 Batch create safety / 批量补记安全规则

Allowed:
- creating several consecutive days from an unrecorded start date for convenience

Required:
- batch create must not overwrite already recorded days by default
- editing an existing day should only affect that single day unless the UI explicitly asks the user to edit a range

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

- Sensitive data stays local-first unless the feature explicitly requires sync.
- Do not expose sensitive raw data in unrelated pages.
- Multi-user or publish-ready assumptions must not leak one user’s data into another’s scope.

Even before public release, code should prepare for future isolation by:
- separating user-scoped data shape from display state
- avoiding global mutable shared records
- avoiding assumptions that the entire database belongs to one person forever

## 6. Multi-user Readiness / 未来多用户预埋原则

Current stage does not need full multi-user implementation.

But current code should avoid future hard refactors by following:
- keep source-of-truth records narrow and well-defined
- isolate business logic in `utils/`
- avoid binding storage shape too tightly to one page’s temporary UI
- distinguish source data from derived summaries
- make data structures easy to attach a future `userId / profileId` without rewriting every page

Do not prematurely add:
- full account systems
- invitation systems
- complicated tenant logic

Do prepare:
- clean storage interfaces
- clear data ownership boundaries
- modular business logic

## 7. Performance Rules / 性能规则

- page initial load should stay lightweight
- data normalization should be linear and cheap
- avoid heavy recomputation loops in page code when a shared util can do it once
- keep record lists and charts simple enough for low-volume family data

Expected data scale now:
- small
- local
- recent months focused

Design for that scale first.

## 8. Coding Rules / 编码规则

- Prefer readable, direct code over clever abstractions.
- Use semantic names.
- Keep shared constants near their domain.
- When fixing a bug, also check whether the data model caused it.
- When adding UI, verify it matches the stored semantics.

## 9. Acceptance Checklist / 开发完成检查

Before considering a task done, verify:

- data model is semantically correct
- UX is still simple
- page behavior does not accidentally change unrelated data
- lightweight/local-first goals remain intact
- future multi-user isolation is not made harder
- unrelated modules were not modified

## 10. Hard Stops / 禁止事项

Do not:
- sacrifice correctness just to reduce file count
- store multi-day changing facts in one flat record
- let one-day edits mutate neighboring days implicitly
- add heavy infrastructure for hypothetical future needs
- modify other business modules unless the task explicitly requires it

## 11. Cloud Function Standards / 云函数使用规范

### 11.1 用户身份获取

**必须使用云函数获取用户openid，禁止使用以下方式：**
- ❌ 通过查询数据库间接获取openid
- ❌ 使用默认值或假数据
- ❌ 在客户端存储用户身份信息

**正确方式：**
```javascript
// utils/store.js 或 utils/auth.js
function getCurrentUserId() {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: 'login',
      success: res => {
        if (res.result && res.result.openid) {
          resolve(res.result.openid)
        } else {
          reject(new Error('获取用户ID失败'))
        }
      },
      fail: err => {
        console.error('获取用户ID失败', err)
        reject(err)
      }
    })
  })
}
```

### 11.2 云函数部署规范

**必须部署的云函数：**
- `login` - 用户身份获取（所有模块依赖）
- `familyInvite` - 家庭邀请（敏感操作）
- `familyJoin` - 加入家庭（敏感操作）
- `familyExit` - 退出家庭（敏感操作）

**部署顺序：**
1. 先部署 `login`
2. 再部署其他业务云函数

### 11.3 云函数命名规范

- 使用小驼峰命名：`familyInvite`、`sendNotification`
- 动词在前，名词在后
- 保持命名语义清晰

### 11.4 云函数权限规范

**敏感操作必须通过云函数：**
- 用户身份验证
- 家庭成员管理
- 邀请/加入/退出操作
- 批量数据操作

**可直接操作数据库的场景：**
- 简单的CRUD操作
- 非敏感数据查询
- 用户自己的数据操作

### 11.5 错误处理规范

```javascript
// 云函数必须返回标准格式
exports.main = async (event, context) => {
  try {
    // 业务逻辑
    return { success: true, data: result }
  } catch (err) {
    console.error('操作失败', err)
    return { success: false, error: err.message }
  }
}

// 前端调用必须处理错误
async function callCloudFunction(name, data) {
  try {
    const res = await wx.cloud.callFunction({ name, data })
    if (res.result.success) {
      return res.result.data
    } else {
      throw new Error(res.result.error)
    }
  } catch (err) {
    wx.showToast({ title: err.message || '操作失败', icon: 'none' })
    throw err
  }
}
```

### 11.6 开发流程规范

**新增功能时：**
1. 判断是否需要云函数（敏感操作/多用户/定时任务）
2. 如需云函数，先创建并部署
3. 在 `utils/` 中封装调用逻辑
4. 页面层只调用 `utils/` 函数

**调试流程：**
1. 云函数未部署 → 部署云函数
2. 云函数报错 → 查看云函数日志
3. 前端报错 → 检查调用方式
