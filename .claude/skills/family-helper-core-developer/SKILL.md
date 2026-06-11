---
name: family-helper-core-developer
description: 家庭小助手核心开发规范。覆盖架构约束、轻量数据原则、简单易用标准、隐私边界、安全规范、审核发布合规、健壮性要求、功能正确性优先级，以及基于当前仓库继续开发时的默认实现规则。 Use when implementing features, fixing bugs, refactoring code, or reviewing code quality for this family-helper WeChat mini-program.
---

# Family Helper Core Developer / 家庭小助手核心开发规范

## 1. Product Positioning / 产品定位

This project is a family-internal WeChat mini-program.
Target: 以家庭为单位的私有空间辅助助手，后期支持多家庭共享。

- Current phase: single household / family internal use first → later publishable
- Future phase: multi-family shared private spaces
- Code quality bar: **可发布、能过审**（review-ready by default, not "fix later"）
- Primary priorities now:
  - fast load
  - simple UX
  - lightweight data
  - local-first
  - privacy by default
  - security by design
  - review compliance
  - robustness & graceful degradation
  - correctness before over-simplification

Rule:
- "轻量、快、简单" is a design goal, not an excuse to make semantics wrong.
- If a simplified model conflicts with real user behavior, choose the correct model first, then make the implementation lighter.
- 安全与合规是底线，不能因为"当前只是家庭试用"就放松。

## 2. Architecture Boundaries / 架构边界

```
pages/          → page-level views only, 编排与状态控制
components/     → reusable UI pieces only
utils/          → shared business logic, data normalization, storage helpers, prediction logic
cloudfunctions/ → only when truly needed (sensitive ops, cross-user actions)
ModuleScript/   → module-level development specification documents (开发唯一规格来源)
```

Rules:
- Do not let page files own core business rules.
- Do not duplicate the same business logic in multiple pages.
- Derived values should be computed at runtime whenever practical, not persisted blindly.
- New work must avoid changing unrelated business modules.
- Data read/write goes through utils, never directly in page events.

### 2.1 Module-Doc-Driven Development / 模块文档驱动开发

本项目采用模块化开发，**每个模块都有对应的 ModuleScript/*.md 开发文档作为唯一规格来源**。

**硬性规则：**
- **每次开发前**，必须先在 `ModuleScript/` 下找到并阅读对应模块的开发文档。
- **数据模型、接口契约、UI 规范**均以模块文档为准，不得凭空设计。
- **如果模块尚无文档**，必须先按 `family-helper-dev-doc-writer` 规范创建文档，再开始编码。
- **不得**在未参考文档的情况下直接写代码。

**已有模块文档索引：**
| 模块 | 文档 | 关键文件 |
|------|------|----------|
| 好吃还想去 | `ModuleScript/好吃还想去v2.5开发文档.md` | `pages/stores/*`, `utils/store.js` |
| 姨妈助手 | `ModuleScript/姨妈助手开发文档v3.0.md` | `pages/period/*`, `utils/cycle-engine.js` |
| 不要忘咯 | `ModuleScript/不要忘咯.txt` | `pages/countdown/*`, `utils/countdown-engine.js` |
| 女生神器 | `ModuleScript/女生神器.txt` | 待开发 |

### 2.2 Cross-Module Impact Awareness / 跨模块影响意识

每次修改代码时，必须意识到以下共享层的影响范围：

| 共享层 | 影响范围 | 修改时需检查 |
|--------|----------|-------------|
| `utils/storage.js` | 所有使用本地存储的模块 | 所有模块的读写是否兼容 |
| `utils/validator.js` | 所有需要输入校验的模块 | 校验规则是否过于严格/宽松 |
| `app.json` | 全局路由和配置 | 页面注册是否正确，分包配置是否合理 |
| `app.wxss` | 全局样式变量 | 变量修改是否影响到其他模块的视觉 |
| `app.js` | 全局启动逻辑 | 是否引入了不必要的全局初始化 |
| `components/` 中已有组件 | 所有引用该组件的页面 | 组件接口是否向后兼容 |

**修改共享层前，必须先 grep 所有引用位置，评估影响范围。**

### File Responsibility Boundaries / 文件职责边界

| 文件/目录 | 职责 | 不应承担的职责 |
|-----------|------|----------------|
| `utils/storage.js` | 本地存储读写封装、加密/解密 | UI展示、业务逻辑 |
| `utils/store.js` | 门店CRUD、查询、排序 | 家庭逻辑、页面展示 |
| `utils/cycle-engine.js` | 经期预测算法 | 存储、UI渲染 |
| `utils/family.js` | 家庭空间管理、邀请、退出 | 门店详情展示 |
| `utils/validator.js` | 输入校验（类型、范围、长度） | 业务逻辑 |
| `cloudfunctions/*` | 敏感操作、权限校验、跨用户操作 | 前端直接查数据库 |
| `pages/*` | 页面编排、状态控制 | 重复实现工具逻辑 |

## 3. Data Principles / 数据原则

### 3.1 Lightweight but truthful / 轻量但真实

- Persist only the minimum source-of-truth data.
- Avoid pre-baking speculative future fields.
- Avoid storing redundant summaries if they can be derived quickly.
- 10年经期数据约15KB即可，不需要富文本、附件或大字段。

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

For store-style tracking:
- `name / category / address / location / image / rating / remark` are store facts
- `distance / familyStoreCount` are derived values, computed at runtime

Do not:
- use one single record to represent multiple days when the day-level state can differ
- let editing one day silently overwrite adjacent recorded days

### 3.3 Batch create safety / 批量补记安全规则

Allowed:
- creating several consecutive days from an unrecorded start date for convenience

Required:
- batch create must not overwrite already recorded days by default
- editing an existing day should only affect that single day unless the UI explicitly asks the user to edit a range

### 3.4 Data versioning / 数据版本兼容

- 数据模型中**必须**包含版本字段（如 `_ver: 1`），便于未来迁移。
- 读取旧版本数据时**必须**做兼容处理，提供默认值兜底。
- 存储键名稳定不变，如需变更，保留旧键读取 + 新键写入的过渡期。

## 4. UX Rules / 易用性规则

- Default paths should be easy for non-technical family users.
- Use short labels and low-cognitive-load interactions.
- Prefer one clear action over many competing actions.
- Keep forms shallow and forgiving.
- 一步操作原则：核心操作不超过2次点击。
- 零等待原则：本地操作无需网络请求。
- 明确反馈：每次操作有触觉反馈（wx.vibrateShort）。
- 容错设计：所有删除操作需二次确认。

For record-entry panels:
- new record flow can support quick batch create
- existing record flow should reassure the user that only today is being edited
- destructive operations must be explicit

## 5. Privacy Rules / 隐私规则

- Sensitive data stays local-first unless the feature explicitly requires sync.
- Do not expose sensitive raw data in unrelated pages.
- Multi-user or publish-ready assumptions must not leak one user's data into another's scope.
- 服务通知文案不包含敏感词（如"月经""排卵"），使用委婉表达。
- 密码锁为本地验证，密码本地加密存储。
- 分享卡片不显示具体敏感数据，可设置失效时间。

### 隐私政策要求

- 项目**必须**包含隐私政策页面或在设置页展示完整隐私政策。
- 隐私政策**必须**声明：收集哪些数据、用途是什么、存储在哪里、是否共享给第三方。
- 经期/健康模块**必须**在显眼位置展示免责声明。

Even before public release, code should prepare for future isolation by:
- separating user-scoped data shape from display state
- avoiding global mutable shared records
- avoiding assumptions that the entire database belongs to one person forever

## 6. Security Rules / 安全规范

### 6.1 数据安全分层

| 数据层级 | 存储位置 | 安全要求 |
|----------|----------|----------|
| 敏感健康数据（经期记录） | 本地 wx.Storage + 加密 | 禁止上云 |
| 安全凭据（密码哈希、Token） | 本地 wx.Storage + 加密 | 独立存储，不混合 |
| 个人业务数据（门店、设置） | 云数据库 | userId 隔离，utils 层访问 |
| 共享数据（家庭空间） | 云数据库 | familyId 过滤，云函数写入 |

### 6.2 输入校验（必须在所有边界执行）

- **页面入口**：校验 `onLoad(options)` 中的路由参数，处理空值、非法值。
- **用户输入**：名称、备注等自由文本做长度限制（名称 ≤ 50 字，备注 ≤ 500 字）和 XSS 过滤。
- **云函数入口**：校验所有参数的类型、范围、必填项，**禁止**信任前端传入的 openid/userId。
- **文件上传**：校验文件类型（仅允许图片）、大小（≤ 10MB）、数量（单次 ≤ 1 张）。
- **API 调用**：校验返回数据的结构和类型，处理异常格式。

### 6.3 敏感操作安全

- openid/userId **只能**在云函数中通过 `cloud.getWXContext().OPENID` 获取，**禁止**由前端传入。
- 邀请码/分享令牌**必须**包含：随机生成（非可预测）、过期时间（≤ 24h）、使用次数限制（≤ 1 次）。
- 密码**必须**哈希后存储（使用 SHA-256 或 bcrypt），**禁止**明文存储。
- 本地敏感数据**必须**加密存储（使用 `wx.getFileSystemManager` 或简单 AES 加密）。

### 6.4 代码安全

- **禁止**使用 `eval()`、`new Function()`、`setTimeout(string)` 等动态执行。
- **禁止**在代码中硬编码任何密钥、Token、AppSecret、AppId（使用 `app.js` 全局配置或云环境变量）。
- **禁止**在前端代码中暴露云数据库集合名和查询逻辑细节。
- 所有网络请求使用云函数或 HTTPS，**禁止** HTTP 明文传输。
- console.log **禁止**输出用户敏感数据（经期记录、密码、openid）。

## 7. Review Compliance / 审核发布合规

### 7.1 权限申请

- 权限申请**必须**在用户触发相关操作时才弹出，不得在 onLoad/onShow 时自动弹。
- 权限被拒绝后**必须**有降级处理（如：无定位权限时，跳过距离排序，提示用户可手动开启）。
- 不得申请与功能无关的权限。

### 7.2 内容合规

- 页面文案**不得**包含医疗诊断性描述（如"治疗""治愈""药物"等）。
- 预测结果**必须**附带"仅供参考"提示。
- 服务通知模板**必须**使用委婉表达，不出现敏感生理词汇。
- UGC 内容（备注、心情）如不可审核，需在隐私政策声明。

### 7.3 包体积

- 主包 ≤ 2MB，分包 ≤ 20MB。
- 避免引入大型第三方库（如 moment.js，用原生 Date 替代）。
- 图片资源使用云存储链接或压缩后的本地图。

## 8. Robustness Rules / 健壮性规范

### 8.1 错误处理

- 所有 `wx.cloud.callFunction()` **必须**有 `.catch()` 错误处理。
- 所有 `wx.getStorageSync()` / `wx.setStorageSync()` **必须** try-catch 包装。
- 所有 `wx.request()` / 网络操作**必须**有超时设置和错误回调。
- 云函数内部**必须** try-catch 所有数据库操作，返回统一错误格式 `{ code, message, data }`。

### 8.2 降级策略

- 云函数调用失败 → 读取本地缓存数据作为兜底。
- 定位获取失败 → 跳过距离排序，显示"无法获取位置"。
- 图片上传失败 → 允许保存门店记录（无图），稍后补传。
- 订阅消息授权失败 → 静默跳过，不影响主流程。
- 本地存储满 → 提示用户清理旧数据或导出备份。

### 8.3 状态一致性

- 页面 onShow 时**必须**重新读取最新数据，不能仅依赖 onLoad 时的缓存。
- 编辑操作后**必须**同步更新列表页数据（通过 getCurrentPages 或事件总线）。
- 批量操作失败时，已成功的部分**必须**明确标记，不静默丢失。
- 网络恢复后**必须**自动重试失败的操作（可带指数退避）。

### 8.4 空状态与边界

- 所有列表页**必须**处理空数据状态（显示引导文案 + 创建按钮）。
- 所有详情页**必须**处理记录不存在的情况（显示提示 + 返回按钮）。
- 数值计算**必须**处理除零、NaN、Infinity 等异常。
- 日期计算**必须**处理跨月、跨年、闰年、闰月边界。
- 数组/对象操作**必须**先判断非空再访问属性。

## 9. Multi-family Readiness / 未来多家庭预埋原则

Current stage does not need full multi-family implementation.

But current code should avoid future hard refactors by following:
- keep source-of-truth records narrow and well-defined
- isolate business logic in `utils/`
- avoid binding storage shape too tightly to one page's temporary UI
- distinguish source data from derived summaries
- make data structures easy to attach a future `userId / familyId` without rewriting every page

Do not prematurely add:
- full account systems
- invitation systems
- complicated tenant logic
- 空间扩容充值功能

Do prepare:
- clean storage interfaces
- clear data ownership boundaries
- modular business logic
- 数据模型中预留 userId 和 familyId 字段位置

## 10. Performance Rules / 性能规则

- page initial load should stay lightweight (< 1s)
- data normalization should be linear and cheap
- avoid heavy recomputation loops in page code when a shared util can do it once
- keep record lists and charts simple enough for low-volume family data
- 日历标记计算在 onLoad 时一次性完成，避免频繁 setData
- 图片压缩10%后上传，限制10MB
- setData 每次只传变化的数据，不传整个 data 对象
- 列表渲染使用 `wx:key` 提高 diff 效率

Expected data scale now:
- small (single family)
- local or cloud (module-dependent)
- recent months focused

Design for that scale first.

## 11. Coding Rules / 编码规则

- Prefer readable, direct code over clever abstractions.
- Use semantic names.
- Keep shared constants near their domain.
- When fixing a bug, also check whether the data model caused it.
- When adding UI, verify it matches the stored semantics.
- 日期处理：使用 `new Date(year, month-1, day)` 而非 `new Date('YYYY-MM-DD')`，避免 iOS 兼容问题。
- 使用 rpx 单位，不使用 px。
- 图标使用 emoji，禁止使用 Iconfont 字体文件或图片图标。
- 优先做增量改动，不推翻现有目录结构。
- 新增代码命名保持直白稳定，避免过度抽象。
- 错误信息对用户友好，不暴露技术细节（如"数据库查询失败"），对内保留详细日志。

### 云函数统一返回格式

```javascript
// 成功
{ code: 0, message: 'ok', data: { ... } }
// 业务错误
{ code: 1001, message: '用户友好的错误描述', data: null }
// 系统错误
{ code: 5000, message: '服务繁忙，请稍后重试', data: null }
```

### 输入校验模板

```javascript
// utils/validator.js
function validateStoreInput(data) {
  const errors = []
  if (!data.name || data.name.trim().length === 0) errors.push('门店名称不能为空')
  if (data.name && data.name.length > 50) errors.push('门店名称不能超过50字')
  if (data.remark && data.remark.length > 500) errors.push('备注不能超过500字')
  if (data.rating && (data.rating < 1 || data.rating > 5)) errors.push('评分需在1-5之间')
  if (data.image && data.image.length > 10 * 1024 * 1024) errors.push('图片不能超过10MB')
  return { valid: errors.length === 0, errors }
}
```

## 12. Acceptance Checklist / 开发完成检查

Before considering a task done, verify:

### 模块文档一致性
- 实现是否与 ModuleScript 文档中的规格一致
- 数据模型字段是否与文档定义匹配
- 函数接口签名是否与文档契约一致
- 如有偏离，是否已在交付报告中标注

### 功能正确
- data model is semantically correct（按天 vs 按段粒度正确）
- page behavior does not accidentally change unrelated data
- 页面仍通过 utils 层访问主业务数据

### 跨模块无回归
- 首页导航入口正常，所有模块卡片可正常跳转
- 已有模块（食堂/门店/经期/倒计时）核心功能不受影响
- 共享 utils/组件/云函数 的修改对已有调用者向后兼容
- app.json / app.wxss / app.js 的修改未破坏其他模块

### 安全合规
- 输入校验覆盖所有边界（页面参数、用户输入、云函数参数）
- 敏感数据未上云（经期记录仅在本地加密存储）
- openid 未由前端传入（云函数通过 getWXContext 获取）
- 无硬编码密钥/Token
- 无 eval/dynamic code execution

### 审核发布
- 隐私政策声明与实际数据收集一致
- 权限申请在用户触发时才弹出，拒绝后有降级处理
- 文案无医疗诊断性描述，预测结果有"仅供参考"提示
- 服务通知文案无敏感生理词汇

### 健壮性
- 云函数调用有 .catch() 错误处理
- 本地存储操作有 try-catch
- 空数据状态有 UI 引导
- 网络失败有明显提示和重试入口
- 数据读写有向前兼容处理

### 体验
- UX is still simple
- lightweight/local-first goals remain intact
- future multi-family isolation is not made harder
- unrelated modules were not modified
- 没有把可计算结果错误地长期落库
- 文档中的接口命名与实际实现保持一致

## 13. Hard Stops / 禁止事项

Do not:
- sacrifice correctness just to reduce file count
- store multi-day changing facts in one flat record
- let one-day edits mutate neighboring days implicitly
- add heavy infrastructure for hypothetical future needs
- modify other business modules unless the task explicitly requires it
- 擅自把 v3.0/延后阶段功能提前做成当前主线
- 擅自新增大量"以后可能用到"的冗余字段
- 擅自把页面逻辑改成直接查数据库
- 擅自把安全凭据纳入普通设置或云同步

### 安全红线（违反即阻断）

- **禁止**将经期/健康敏感数据默认上传云端
- **禁止**在前端传入 openid/userId 给云函数
- **禁止**明文存储密码或敏感凭据
- **禁止**使用 eval() 或动态代码执行
- **禁止**硬编码密钥、Token、AppSecret
- **禁止**在 console.log 中输出用户敏感数据
- **禁止**跳过输入校验直接使用用户输入
- **禁止**无错误处理的网络/云函数调用
