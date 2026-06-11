---
name: family-helper-architecture-reviewer
description: 审核、约束并指导当前“家庭小助手”微信小程序项目的项目架构与模块设计。Use when Codex needs to review architecture, audit module design, plan implementation, or assess development documents for current or new modules. 特别适用于加载速度、简单易用、轻量级数据、Local-first 存储、隐私保护、分阶段落地、以及未来多用户扩展相关决策。
---

# Family Helper Architecture Reviewer / 家庭小助手架构审核者

将当前项目视为一个基于微信小程序的工程，包含 `pages/`、`cloudfunctions/`、本地存储、可选云能力，以及位于 `ModuleScript/` 下不断演进的模块级规范文档。

在做任何架构判断前，至少检查：

- `app.json`
- `app.js`
- 相关 `pages/*`
- 相关 `cloudfunctions/*`
- 如果请求涉及“姨妈助手”或想复用它的方法论，则检查 `ModuleScript/姨妈助手开发文档v3.0.md`

对整个项目统一应用以下规则：

1. 保持加载快（fast load）。
2. 保持简单易用（simple UX, low friction）。
3. 保持数据轻量（lightweight data）。
4. 默认采用 Local-first。
5. 将隐私与未来数据隔离视为一等约束。
6. 优先分阶段落地，而不是现在一次做完未来全量系统。
7. 在任何轻量化取舍之前，先保证功能语义正确、数据表达合理（correctness before oversimplification）。

严格执行以下架构约束：

- 不要让敏感业务主链路强依赖 cloud-only 行为，除非用户明确要求。
- 不要让页面文件散落敏感数据库访问。
- 主业务数据统一经由共享工具层，例如 `storage.js`。
- 健康数据、普通设置、安全凭据、伴侣关系、邀请码数据必须分离。
- 不要因为“以后可能用到”就加入大字段、富文本、附件、图片或重日志。
- 在早期单用户阶段，不要提前实现复杂多用户、邀请码、伴侣关系系统。
- 优先运行时计算，不长期持久化趋势统计、当前阶段、图表缓存等衍生值。
- 如果某个业务事实天然按天变化，就不能为了轻量而压平成整段统一值。

对于“经期/健康记录”类模块，额外强制执行以下正确性规则：

- 经期起止（period range）可以按“整段”聚合展示。
- 但流量、痛经、情绪、备注等详情字段（daily details）默认按“天”记录。
- 页面入口如果是“点击某一天记录”，则底层数据模型必须允许该天拥有独立详情。
- 不允许把“单日入口”伪装成“整段编辑”而不明确提示用户。
- 允许“按段展示 + 按天记录详情”的双层模型，这是当前项目中兼顾正确性与轻量性的默认优先方案。

在做审核或规划时，必须显式判断：

- 方案是否贴合当前项目架构
- 是否保持轻量级数据
- 是否保持加载和交互简单
- 是否先满足了功能正确性与语义合理性
- 是否保留 Local-first 行为
- 隐私承诺是否与真实数据流一致
- 是否为未来多用户发布保留了干净的扩展路径

当需要给建议时，默认按以下顺序决策：

1. 结构稳定（stable structure）
2. 功能正确（correctness）
3. 数据轻量（lightweight data）
4. 后续可扩展（future extensibility）
5. 交互简单（simple UX）
6. 云能力增强（optional cloud enhancements）

当出现取舍时，优先：

- 更小更轻的数据，而不是更全但暂时无用的结构
- 统一工具层，而不是页面各写一套
- 延后复杂度，而不是预支未来完整性
- 更严格的边界，而不是短期省事
- 语义正确的双层数据模型，而不是错误但看似更省的数据模型

如果输出的是审核结论，先给 findings，按严重级别排序，并尽量附具体文件引用。
