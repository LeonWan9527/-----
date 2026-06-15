---
name: family-helper-stage-implementer
description: 按当前项目开发文档分阶段、逐文件、逐闭环继续施工的执行规范。采用模块文档驱动的开发模式——每次开发前必须参考对应的 ModuleScript/*.md 模块文档，开发完成后必须审核对已有功能的影响。特别适用于"继续开发""往下做""按文档自动落地"的任务。每个阶段包含安全闸门和健壮性检查。 Use when asked to continue coding, implement the next file, or execute the next step from the staged module document.
---

# Family Helper Stage Implementer / 家庭小助手阶段化施工规范

## 1. Module-Doc-Driven Development / 模块文档驱动开发

本项目的开发模式是**模块化开发**，每个功能模块都有对应的开发文档作为唯一事实来源。

### 1.1 开发前：必须参考模块文档

在开始任何开发工作前，**必须**执行以下步骤：

1. **定位模块文档**：在 `ModuleScript/` 下找到对应的模块开发文档（如 `姨妈助手开发文档v3.0.md`、`好吃还想去v2.5开发文档.md`、`不要忘咯.txt`）。
2. **读取相关章节**：根据当前要开发的功能，读取文档中的对应章节（数据模型、功能规格、算法引擎等）。
3. **确认当前阶段**：对照文档中的"功能清单"和"开发任务清单"，确认当前应处于哪个 Stage。
4. **检查已有实现**：确认哪些已完成、哪些是当前要做的、哪些是延后的。

**核心原则：模块文档是开发的唯一规格来源。不基于文档的开发等于猜测。**

### 1.2 开发中：以文档为规格

- 数据模型 → 严格按文档定义的结构和字段
- 接口契约 → 严格按文档定义的函数签名和参数
- UI/UX → 严格按文档定义的色系、组件、交互
- 分阶段 → 严格按文档定义的 Stage 顺序

### 1.3 开发后：更新文档同步

如果开发过程中发现文档有误或需要补充：
1. 先按正确的方式实现
2. 在交付报告中标注"文档与实现不一致"
3. 后续同步更新文档

### 1.4 默认规范来源

When the user says:
- 继续
- 往下做
- 落地
- 自动化开发
- 按文档开发

You should first inspect:
- relevant `ModuleScript/*.md` documents ← **第一步，必须先读**
- current project files（`pages/`、`utils/`、`components/`、`cloudfunctions/`）
- existing implementation progress（哪些已完成、哪些待实现）

Default rule:
- continue from the next unfinished step in the current document's task list
- do not invent a brand new route if the document already defines a reasonable staged path
- **无文档不开发**：如果模块没有对应的开发文档，应先创建文档再开始编码

## 2. Build Order / 施工顺序

Preferred order:
1. **Read module doc**（必读 ModuleScript 下对应模块文档的相关章节）
2. data contract / storage shape（定义数据模型与存储接口，包含版本号）
3. shared util logic（utils/ 工具函数实现，包含 validator.js 输入校验）
4. reusable components（components/ 组件实现，包含空状态和错误状态）
5. page integration（pages/ 页面接入，接入错误处理和降级逻辑）
6. cloud function / export / settings（云函数、导出、设置等附加能力）
7. security & robustness pass（安全审查 + 健壮性审查，见 Section 11）
8. **cross-module impact review**（跨模块影响审核，见 Section 10）
9. acceptance pass（验收与自检）

Reason:
- page UI should not outrun the data semantics underneath
- 页面 UI 由数据模型驱动，而不是反过来
- 安全校验逻辑必须在页面接入之前就位
- 跨模块影响审核在功能闭环完成后立即执行，防止带病合入

## 3. File-by-file Execution / 逐文件施工

For each step:
1. identify the exact target files（明确要改哪些文件）
2. state what business behavior those files own（说明文件的业务职责）
3. implement the minimum correct closed loop（实现最小可验证闭环）
4. verify no unrelated module was changed（确认未改动无关模块）
5. verify security constraints are met（确认安全约束，见 Section 10）
6. move to the next file only after the current slice is coherent（当前切片可用后再继续）

Avoid:
- scattering half-finished logic across many files
- pushing UI first when the data model is still wrong
- 跳过 utils 直接写页面逻辑
- 跳过输入校验直接使用用户输入
- 一次改动过多无关文件

## 4. Correctness Gate / 正确性闸门

Before following an old template from a document, check:
- does the template still match real business behavior?
- does it still fit the current repo architecture?
- does it preserve correctness?（按天 vs 按段的粒度是否正确）
- does it meet security requirements?（敏感数据是否正确分层？）

If the document's old template is now semantically wrong:
- fix the implementation direction first
- then sync the document/skill later if needed

Do not mechanically reproduce a wrong pattern just because it exists in the doc.

## 5. Lightweight Route / 轻量路线

Always keep:
- lightweight data
- fast load
- simple UX

But also always keep:
- correct behavior
- reasonable semantics
- predictable edits
- security compliance
- graceful degradation

Rule:
- "lightweight" must reduce complexity, not reduce truthfulness
- 轻量化应通过字段最小化、结构分层、运行时聚合实现
- 轻量化不意味着跳过安全校验或错误处理

## 6. Special Rule for Menstrual-style Modules / 经期类模块专项规则

When a feature includes day-varying health data:
- store daily facts by day（按天记录流量、痛经、情绪、备注）
- aggregate sessions at runtime for charts/history/summary

Use this split:
- daily detail: `date / flow / pain / mood / note`
- derived session: `start / end / length / maxFlow / maxPain`

Editing rules:
- editing an existing day updates only that day
- quick batch create may create consecutive missing days
- quick batch create should not overwrite already-recorded days by default

Security rules（硬性要求）:
- 经期数据**默认仅本地加密存储**，不上传云端
- 云同步功能作为用户主动开启的可选项，且必须二次确认
- 分享/伴侣通知**不得**暴露具体经期日期和生理数据
- 页面文案使用"周期""记录"替代敏感词

## 7. Special Rule for Store-style Modules / 门店类模块专项规则

- 门店 CRUD 统一通过 `utils/home-store.js`（新架构）
- 数据查询整合私有+共享门店，页面不得直查数据库
- 家庭空间操作（邀请/加入/退出）通过云函数
- 容量检查在创建/导入时执行

Security rules:
- 云数据库安全规则在集合级别配置，不依赖前端过滤
- 云函数**必须**校验操作者身份和权限
- 邀请码**必须**有 24h 过期时间和一次性使用限制

### 7.1 "我们的小家"数据隔离强制规范

施工"我们的小家"下任何模块（好吃还想去、今天在家吃、家庭成员，及后续新增子模块）时，**必须**逐条满足：

**三层可见性模型：**
```
ownerOpenId（创建者） + spaceId（所属空间） + scopeType（private/shared）
```

**绝对红线：**
- 独立用户之间数据绝对隔离（用户 A 的私有数据，用户 B 不可见）
- 家庭之间数据绝对隔离（家庭 A 的共享数据，家庭 B 成员不可见）
- 邀请制进入（只有通过云函数邀请并接受的成员才能看到共享数据）
- 退出即刻收回（用户退出家庭后即刻失去共享数据访问权）
- 全表查询禁止（任何代码不得出现不带 ownerOpenId/spaceId 过滤的数据库查询）
- 写入权校验（任何人不得编辑/删除非自己创建的数据）
- 跨模块数据隔离（一个模块不得直接访问另一个模块的数据集合）
- 通知定向（通知仅发送给目标空间成员）

**每 Stage 完成后自查：**
- [ ] 所有数据库查询同时过滤 ownerOpenId（私有）+ spaceId（共享），无全表查询
- [ ] 所有写操作校验 ownerOpenId === 当前用户 openid
- [ ] 所有数据访问走 util 层（home-store.js / home-meal.js / home-space.js）
- [ ] 通知仅发送给目标空间成员（spaceId + memberOpenIds）
- [ ] 未引入对其他模块数据集合的直接访问

**检查命令：**
```bash
grep -r "collection.*\.get()" pages/home/ --include="*.js"
grep -r "wx.cloud.database()" pages/home/ --include="*.js"
```

命中任何一条，该 Stage 不得标记为完成。

详细规范见 `ModuleScript/宝宝不难受/我们的小家开发文档v2.0.md` 第 10.7 节。

## 8. Delivery Format / 每轮交付格式

After a coding slice, report:
- what closed loop was completed（完成了哪个闭环）
- what remains in the current stage（当前阶段还剩什么）
- what security checks passed（通过了哪些安全检查）
- what robustness measures were added（添加了哪些容错措施）
- **cross-module impact assessment（跨模块影响审核结论，见 Section 10）**
- what was verified（验证了什么）
- whether the result still satisfies: correct + secure + lightweight + fast + simple + no-regression

## 9. Implementation Constraints / 实施约束

When implementing, follow the document's Stage order strictly:
- Stage 1 tasks before Stage 2
- MVP features before enhanced features
- Never jump ahead to Stage N+1 before Stage N is complete

If a task in the current stage seems too large:
- Break it into smaller verifiable slices
- Each slice should be a coherent closed loop
- Report progress after each slice

If the document specifies a default choice table（如"不明确需求时的默认选择"），strictly follow those defaults.

## 10. Cross-Module Impact Review / 跨模块影响审核

**每完成一个模块的开发或修改后，必须执行跨模块影响审核。**

这是模块化开发的最后一道防线——确保新功能不会悄悄破坏已有功能。

### 10.1 审核范围

逐项检查本次改动是否影响了以下已有模块：

| 已有模块 | 关键文件 | 检查要点 |
|----------|----------|----------|
| 首页导航 | `pages/index/*` | 导航入口是否正常、模块卡片是否正常跳转 |
| 家庭食堂 | `pages/canteen/*` | 功能是否独立、数据是否未被污染 |
| 好吃还想去 | `pages/stores/*`, `utils/store.js` | 门店 CRUD 是否正常、数据隔离是否完好 |
| 姨妈助手 | `pages/period/*`, `utils/cycle-engine.js` | 经期记录/预测/日历标记是否正常 |
| 不要忘咯 | `pages/countdown/*`, `utils/countdown-engine.js` | 倒计时计算/提醒/心情记录是否正常 |
| 家庭空间 | `pages/family/*`, `utils/family.js` | 邀请/加入/退出流程是否正常 |
| 全局共享 | `utils/storage.js`, `app.js`, `app.json` | 存储接口是否兼容、路由配置是否正确 |

### 10.2 审核步骤

1. **识别交集**：本次改动修改了哪些文件？这些文件是否被其他模块引用？
2. **检查共享层**：是否修改了 `utils/`、`components/`、`cloudfunctions/` 中被多个模块共用的代码？
3. **检查全局配置**：是否修改了 `app.json`（路由）、`app.wxss`（样式变量）、`app.js`（全局逻辑）？
4. **检查数据隔离**：新增的数据字段/存储键名是否与已有模块的键名冲突？
5. **回归验证**：手动梳理已有模块的核心链路（至少检查首页入口 → 各模块主页 → 核心操作是否可达）。

### 10.3 影响判定

- **无影响**：仅修改了当前模块的独立文件，未触及共享层和全局配置。
- **低风险影响**：修改了共享 utils 但添加的是新函数，未改变已有函数签名。→ 需验证已有模块调用仍正常。
- **高风险影响**：修改了已有函数签名、全局配置、数据存储结构。→ 必须回归验证所有受影响的模块。
- **阻断**：修改导致其他模块不可用。→ 必须回滚或修复后才能继续。

### 10.4 审核结论

在交付报告中**必须**包含跨模块影响审核结论：

```
## 跨模块影响审核
- 修改范围：[列出所有修改的文件]
- 共享层影响：[无 / 有，列出具体函数和模块]
- 全局配置影响：[无 / 有，列出具体配置项]
- 已有模块回归：[全部通过 / 部分受影响，列出具体模块和状态]
- 结论：[通过 / 需修复后重新审核]
```

## 11. Security & Robustness Gate / 安全与健壮性闸门

**每完成一个施工切片后，必须逐条检查以下项目：**

### 安全闸门（Security Gate）

- [ ] 输入校验是否到位（路由参数 / 用户输入 / 云函数参数 / 文件上传）？
- [ ] 敏感数据是否正确分层（本地加密 vs 云端隔离）？
- [ ] openid 是否仅在云函数中通过 `getWXContext()` 获取？
- [ ] 是否有硬编码的密钥、Token 或敏感信息？
- [ ] 云函数是否有权限校验和输入校验？
- [ ] 自由文本输入是否做了长度限制和 XSS 过滤？
- [ ] console.log 是否泄露了用户敏感数据？

### 健壮性闸门（Robustness Gate）

- [ ] 云函数调用是否有 `.catch()` 错误处理？
- [ ] 本地存储操作是否 try-catch 包装？
- [ ] 空数据/空列表状态是否有 UI 引导？
- [ ] 网络失败是否有用户可见的提示和重试入口？
- [ ] 权限被拒绝是否有降级处理？
- [ ] 数据读取是否有默认值兜底（兼容旧版本数据）？
- [ ] 页面 onShow 时是否重新读取最新数据？
- [ ] 删除操作是否有二次确认？

### 审核合规闸门（Compliance Gate）

- [ ] 权限申请是否在用户触发时弹出（非 onLoad 自动弹）？
- [ ] 服务通知文案是否避免了敏感生理词汇？
- [ ] 健康预测结果是否附带"仅供参考"提示？
- [ ] 隐私政策是否覆盖了当前模块的数据收集范围？

**只有四道闸门（跨模块影响 + 安全 + 健壮性 + 合规）全部通过，当前切片才算完成。**

## 12. Manual Operation Notifications / 手动操作主动提醒

本项目的某些操作无法通过代码自动化完成，需要用户在微信公众平台或云开发控制台手动操作。智能体在执行施工时**必须**在到达这些步骤时**主动暂停并提醒用户**，不得跳过或假设用户已完成。

### 12.1 强制提醒时机

| 触发条件 | 必须提醒内容 | 所需信息 |
|---------|-------------|---------|
| 代码中首次调用 `wx.requestSubscribeMessage` | 需要在微信公众平台配置订阅消息模板 | **主动向用户索要**：模板 ID、模板名称、模板详细字段列表 |
| 代码中首次使用新的云数据库集合 | 需要在云开发控制台创建集合并配置安全规则 | 提醒用户按文档 10.5 节的安全规则 JSON 配置 |
| 新建云函数 | 需要上传并部署云函数到微信云开发环境 | 提醒部署步骤 |
| 首次需要用户位置权限 | 需要在 app.json 中声明 `scope.userLocation`，且需通过微信审核 | 提醒权限声明和审核注意事项 |
| 首次涉及隐私数据收集 | 需要更新隐私政策页面 | 提醒更新隐私政策内容 |
| 小程序准备发布前 | 需要检查包大小、类目选择、内容审核等 | 提醒按文档十七节发布前检查清单逐条确认 |

### 12.2 订阅消息模板索要规范

当施工到需要调用 `wx.requestSubscribeMessage` 或 `cloud.openapi.subscribeMessage.send` 时，**必须**：

1. **暂停施工**，输出以下格式的提醒：

```
⚠️ 需要手动操作：配置订阅消息模板

请在微信公众平台（mp.weixin.qq.com）→ 功能 → 订阅消息 → 我的模板中，
确认或新增以下模板，并提供详细内容：

模板名称：_______________
模板 ID：_______________
详细内容：
（请复制黏贴类似以下格式的内容）
详细内容
{{thing1.DATA}}
字段2
{{thing2.DATA}}
字段3
{{date3.DATA}}
...
```

2. **等待用户回复**模板 ID 和详细字段后，再继续施工。
3. 将用户提供的模板信息记录到开发文档的 10.6 通知能力约束章节中。

### 12.3 手动操作追踪

每个 Stage 完成后，交付报告中**必须**列出：

```
## 手动操作提醒
- [ ] 需配置微信公众平台：[具体操作说明]
- [ ] 需配置云开发控制台：[具体操作说明]
- [ ] 需审核相关：[具体操作说明]
- [ ] 已由用户完成：[已确认完成的操作]
```

### 12.4 云函数部署强制提醒

**每次修改云函数代码后，必须主动提醒用户部署。** 云函数不会自动同步——本地改了 ≠ 云端生效。

**提醒格式：**

```
## ⚠️ 手动部署云函数

以下云函数本次有修改，请在微信开发者工具中逐个右键 → "上传并部署：云端安装依赖"：

- [ ] cloudfunctions/homeGenerateToken
- [ ] cloudfunctions/homeJoin
- [ ] cloudfunctions/homeExit
```

**规则：**
- 每次交付报告中，如果涉及云函数修改，必须在末尾列出未部署的云函数清单
- 不允许假设"用户知道要部署"——必须显式提醒
- 如果一个云函数从未被部署过（新建），在提醒中标注"首次部署"

### 12.5 云开发控制台操作清单

以下操作必须由用户在云开发控制台手动完成，智能体无法自动执行：

1. **部署云函数**：右键云函数目录 → "上传并部署：云端安装依赖"（每次修改云函数后必须重新部署）
2. **配置数据库安全规则**：按 10.5 节的 JSON 逐集合配置
3. **创建数据库集合**：如集合不存在，需手动创建
4. **查看云函数日志**：排错时需用户在控制台查看

### 12.5 开发后自动检查（三轮循环 / 3-Pass Loop）

每次完成代码开发后，**必须**执行自动检查脚本，形成闭环：

```
开发代码 → 运行 check-project.ps1 → 分析 FAIL → 修复 → 再检查 → 修复 → 再检查 → 全部通过 → 交付
  │                │                    │              │           │
  └── 第 1 轮 ────┘                    └── 第 2 轮 ──┘           └── 第 3 轮 ──┘
```

**执行命令：**
```powershell
powershell -ExecutionPolicy Bypass -File scripts/check-project.ps1
```

**检查维度（7 项）：** 页面完整性 / require 路径 / JSON 有效性 / 云函数完整性 / 数据隔离 / 入口页 / exports 匹配

**三轮规则：**
- 每轮运行检查脚本，输出通过/失败计数
- 第 1 轮：发现并修复 FAIL 项（预计有少量错误，正常现象）
- 第 2 轮：二次检查，修复残余 FAIL
- 第 3 轮：必须 **0 FAIL**，**122/122 PASS** 才能交付
- 如第 3 轮仍有 FAIL，报告用户需人工介入

**交付报告中必须包含：**
```markdown
| 轮次 | 结果 | 修复内容 |
|------|------|---------|
| 第 1 轮 | X FAIL | [修复的项] |
| 第 2 轮 | X FAIL | [修复的项] |
| 第 3 轮 | 0 FAIL, 122 PASS | 全部通过 |
```

## 13. Refuse Wrong Shortcuts / 拒绝错误捷径

Do not:
- jump ahead to future multi-family systems prematurely
- bolt on complicated publish logic in a family-internal phase
- flatten nuanced daily data into one coarse record just to save effort
- rewrite unrelated modules for convenience
- 擅自把延后功能提前做成当前主线
- 擅自新增大量冗余字段
- 擅自把页面逻辑改成直接查数据库

### 安全红线（绝不允许的捷径）

- 为省事把敏感数据明文存储
- 为省事跳过输入校验
- 为省事把 openid 从前端传入云函数
- 为省事在页面直查云数据库
- 为省事省略错误处理（"反正不会失败"）
- 为省事把密码或 Token 硬编码在代码中
- **为省事在"我们的小家"模块中写不带 ownerOpenId/spaceId 过滤的查询**
- **为省事让页面直接调用 wx.cloud.database().collection()**
- **为省事把通知发送给非空间成员**
