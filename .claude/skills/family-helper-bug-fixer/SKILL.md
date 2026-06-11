---
name: family-helper-bug-fixer
description: 家庭小助手 Bug 修复规范。用于定位、分析、修复并验证问题，尤其适合"现象在 UI，根因在数据模型"的问题，以及安全漏洞、审核合规问题和健壮性缺陷。 Use when debugging issues, fixing bugs, troubleshooting errors, reviewing security vulnerabilities, or investigating unexpected behavior in this family-helper WeChat mini-program.
---

# Family Helper Bug Fixer / 家庭小助手修复规范

## 1. Fixing Principles / 修复原则

- minimum necessary change（最小改动）
- do not break unrelated modules（不破坏无关模块）
- preserve lightweight architecture（保持轻量架构）
- do not compromise security for a quick fix（不以安全为代价快速修复）
- verify behavior, not just code shape（验证行为正确，而非仅代码形态）

Important:
- if the bug is caused by a wrong data model, do not only patch the UI symptom
- 如果 bug 的根因是数据模型错误（如按段存储掩盖了按天差异），必须先修正数据层再修正 UI
- 如果 bug 涉及安全漏洞，必须彻底修复而不能打补丁掩盖

## 2. Diagnosis Flow / 排查流程

1. confirm the visible symptom（确认用户看到的异常现象）
2. identify the user action that triggers it（定位触发操作）
3. check the page state involved（检查页面状态与数据绑定）
4. check the shared util/storage logic involved（检查 utils 层的工具与存储逻辑）
5. decide whether the bug is:
   - UI-only（纯展示层问题：样式、布局、动画）
   - state-sync issue（状态同步问题：setData 时机、缓存失效）
   - data-model issue（数据模型问题：字段粒度错误、结构不匹配）
   - derived-summary issue（衍生值问题：聚合计算错误、图表数据错误）
   - cloud-function issue（云函数问题：权限、数据隔离、异步处理）
   - **security vulnerability（安全漏洞：数据泄露、权限绕过、注入攻击）**
   - **compliance issue（合规问题：隐私政策不匹配、文案违规、权限滥用）**
   - **robustness defect（健壮性缺陷：缺少错误处理、无降级方案、空状态崩溃）**

## 3. Security Vulnerability Patterns / 安全漏洞排查

When diagnosing, always check for these common vulnerability patterns:

### 数据泄露
- 经期/健康数据是否被意外上传云端？
- console.log 是否输出了用户敏感数据？
- 云函数返回数据是否包含了不应暴露的字段？
- 分享内容是否泄露了个人敏感信息？

### 权限绕过
- 云函数是否校验了操作者身份（通过 getWXContext，而非前端传入的 openid）？
- 用户 A 是否能通过修改参数访问用户 B 的数据？
- 邀请码是否可以重复使用或无限期有效？
- 云数据库安全规则是否正确配置（而非仅依赖前端过滤）？

### 输入攻击
- 用户输入是否未做长度限制和特殊字符过滤？
- 云函数是否信任了前端传入的所有参数？
- 路由参数是否可能被篡改导致越权访问？

### 敏感信息硬编码
- 代码中是否有硬编码的密钥、Token、AppSecret？
- 云函数环境变量是否被意外暴露？

## 4. Compliance Issue Patterns / 审核合规问题排查

- 权限申请是否在 onLoad 时自动弹出（应在用户触发时才弹）？
- 权限被拒绝后是否反复弹窗或无降级处理？
- 服务通知文案是否包含敏感词（"月经""排卵""避孕""备孕"等）？
- 页面文案是否包含医疗诊断性描述？
- 隐私政策是否滞后于实际数据收集范围？

## 5. Robustness Defect Patterns / 健壮性缺陷排查

- 云函数调用是否有 `.catch()`？失败后页面是否白屏？
- 本地存储操作是否 try-catch 包装？存储满时是否崩溃？
- 空数据状态下页面是否崩溃或显示异常？
- 网络断开时是否有用户提示？
- 日期计算是否处理了 iOS 兼容性和跨月/闰年边界？
- 数组操作前是否判断了非空？

## 6. Menstrual-style Module Rules / 经期类模块专项规则

If the issue involves daily records:
- first confirm whether the code is accidentally treating multiple days as one record
- check whether editing one day leaks into adjacent days
- check whether charts/history are reading daily facts or derived sessions
- check whether `getCalendarMarks()` is correctly distinguishing recorded vs predicted vs fertile days
- check whether sensitive data is being stored in plaintext locally
- check whether cloud sync (if any) requires explicit user consent

Correct default:
- day-level facts remain day-level（日级数据保持日级）
- summaries are derived（摘要从日级数据计算得出）
- data is encrypted at rest locally

Wrong shortcuts to watch for:
- merging neighboring days into one editable source record when the day details can differ
- 日历标记覆盖规则错误（如预测标记覆盖了实际记录标记）
- 敏感数据明文存储或未经用户同意上传云端

## 7. Store-style Module Rules / 门店类模块专项规则

If the issue involves store data:
- check whether the query is correctly including both private and shared stores
- check whether familyId filtering is working correctly
- check capacity calculation (50 × member count) on edge cases
- check whether cloud function permissions are correct
- check whether cloud database security rules match the intended access control

Common pitfalls:
- 用户 A 能看到用户 B 的私有门店
- 退出家庭后门店归属错误
- 容量溢出处理不正确
- 云函数未校验操作者身份

## 8. Safe Fix Pattern / 安全修复模式

Prefer this order:
1. repair the source-of-truth model（修复数据源头）
2. update storage normalization if needed（更新存储标准化逻辑）
3. fix any security vulnerability（修复安全漏洞）
4. align page/component editing behavior（对齐页面编辑行为）
5. align derived displays such as history/chart/export（对齐衍生展示）
6. add missing error handling / fallback（补充缺失的错误处理和降级逻辑）
7. re-check the original user scenario（回到原始用户场景验证）

## 9. Validation Checklist / 修复验收清单

After the fix, verify:

### 功能验证
- the original issue is gone
- adjacent data no longer changes unexpectedly
- existing records are preserved
- batch create does not overwrite recorded days by default
- history/chart/export still match the new truth model

### 安全验证
- 敏感数据未被意外暴露
- 权限控制仍然有效（用户 A 看不到用户 B 的数据）
- 输入校验未被绕过
- 无新的安全漏洞引入

### 合规验证
- 服务通知文案合规
- 权限申请时机正确
- 隐私政策与实际数据流一致

### 健壮性验证
- 错误状态有正确处理
- 空数据状态不会崩溃
- 网络失败有用户提示

### 性能验证
- the implementation remains simple for the user
- 页面加载速度未明显下降

## 10. Mobile-specific Checks / 小程序特有问题检查

- iOS 日期兼容性：`new Date('YYYY-MM-DD')` 在 iOS 上返回 NaN，必须用 `new Date(year, month-1, day)`
- 本地存储容量：单个 key 不超过 1MB，总体不超过 10MB
- setData 频率：避免高频 setData 导致卡顿，单次 setData 数据量 < 256KB
- 云函数冷启动：注意冷启动延迟（首次调用可能 1-3s）
- 订阅消息权限：用户可能未授权，需要降级处理
- 小程序切后台：onHide/onShow 生命周期中的数据同步
- 分包加载：确保分包大小不超限

## 11. Reporting Format / 修复汇报格式

When summarizing a fix, include:
- symptom（现象：用户看到了什么）
- root cause（根因：数据/逻辑/UI/安全 哪一层出了问题）
- **severity（严重程度：阻断/严重/一般/建议）**
- what layer was corrected（修复了哪一层）
- what behavior changed for the user（用户感知到的行为变化）
- security impact assessment（安全影响评估：是否涉及数据泄露？是否需通知用户？）
- what verification was completed（完成了哪些验证）

### 安全漏洞修复的额外汇报要求

如果修复涉及安全漏洞，必须额外报告：
- 漏洞类型（数据泄露/权限绕过/注入攻击/硬编码密钥/...）
- 影响范围（影响了哪些用户、哪些数据）
- 修复措施（具体改了什么）
- 是否需要数据清理或用户通知
