---
name: family-helper-stage-implementer
description: 按当前项目开发文档分阶段、逐文件、逐闭环继续施工的执行规范。特别适用于“继续开发”“往下做”“按文档自动落地”的任务。Use when Codex is asked to continue coding, implement the next file, or execute the next step from the staged module document.
---

# Family Helper Stage Implementer / 家庭小助手阶段化施工规范

## 1. Default Source of Truth / 默认规范来源

When the user says:
- 继续
- 往下做
- 落地
- 自动化开发

You should first inspect:
- current project files
- relevant `ModuleScript/*.md` documents
- existing implementation progress

Default rule:
- continue from the next unfinished step in the current document
- do not invent a brand new route if the document already defines a reasonable staged path

## 2. Build Order / 施工顺序

Preferred order:
1. data contract / ownership rules
2. shared util logic
3. storage and cloud path
4. reusable components
5. page integration
6. acceptance pass

## 3. File-by-file Execution / 逐文件施工

For each step:
1. identify the exact target files
2. state what business behavior those files own
3. implement the minimum correct closed loop
4. verify no unrelated module was changed
5. move to the next file only after the current slice is coherent

Avoid:
- scattering half-finished logic across many files
- pushing UI first when the data model is still wrong

## 4. Correctness Gate / 正确性闸门

Before following an old template from a document, check:
- does the template still match real business behavior?
- does it still fit the current repo architecture?
- does it still preserve correctness?

If the document’s old template is semantically wrong:
- fix the implementation direction first
- then sync the document/skill later if needed

## 5. Lightweight Route / 轻量路线

Always keep:
- lightweight data
- fast load
- simple UX

But also always keep:
- correct behavior
- reasonable semantics
- predictable edits

Rule:
- “lightweight” must reduce complexity, not reduce truthfulness

## 6. Special Rule for `宝宝不难受` / `宝宝不难受` 专项规则

For the `宝宝不难受` module:

- cloud is the formal source-of-truth
- local storage is cache and fallback
- reminders are first-class business capability, not optional decoration

When the feature includes day-varying health data:
- store daily facts by day
- aggregate sessions at runtime for charts/history/summary

Use this split:
- daily detail: `date / flow / pain / mood / note`
- derived session: `start / end / length / maxFlow / maxPain`

Editing rules:
- editing an existing day updates only that day
- quick batch create may create consecutive missing days
- quick batch create should not overwrite already-recorded days by default

Storage rules:
- page files read/write through `storage.js`
- `storage.js` may orchestrate local cache and cloud sync
- reminder-dependent fields should follow the cloud formal chain

## 7. Delivery Format / 每轮交付格式

After a coding slice, report:
- what closed loop was completed
- what remains in the current stage
- what was verified
- whether the result still satisfies: correct + lightweight + fast + simple

## 8. Data Isolation Gate for "我们的小家" / 数据隔离安全闸门

当施工"我们的小家"下任何模块（好吃还想去、今天在家吃、家庭成员，及后续新增子模块）时，每个 Stage 完成后**必须**通过以下数据隔离闸门检查：

### 每个 Stage 的安全闸门

- [ ] **查询带过滤**：所有数据库查询均同时过滤 `ownerOpenId`（私有）和 `spaceId`（共享），无全表查询
- [ ] **写入验身份**：所有写操作均校验 `ownerOpenId === 当前用户 openid`
- [ ] **页面不裸查**：所有数据访问走 util 层（home-store.js / home-meal.js / home-space.js）
- [ ] **通知定向**：通知仅发送给目标空间成员（`spaceId + memberOpenIds`）
- [ ] **跨模块隔离**：未引入对其他模块数据集合的直接访问

### 检查方法

```bash
# 检查是否还有全表查询（裸查）
grep -r "collection.*\.get()" pages/home/ --include="*.js"

# 检查是否还有不带过滤的 where
grep -r "\.where(" pages/home/ --include="*.js" -A2 | grep -v "ownerOpenId\|spaceId"

# 检查页面是否直接使用 wx.cloud.database()
grep -r "wx.cloud.database()" pages/home/ --include="*.js"
```

如果以上任何检查发现命中，该 Stage 不得标记为完成。

详细规范见 `ModuleScript/宝宝不难受/我们的小家开发文档v2.0.md` 第 10.7 节。

### 手动操作主动提醒（Manual Operation Notifications）

以下操作无法通过代码自动化，施工到达相关步骤时**必须暂停并主动提醒用户**：

| 触发条件 | 提醒内容 |
|---------|---------|
| 调用 `wx.requestSubscribeMessage` 或发送订阅消息 | **主动索要模板详情**：模板名称、模板 ID、详细字段列表（如 `{{thing1.DATA}}`） |
| 首次使用新云数据库集合 | 提醒在云开发控制台创建集合并按文档 10.5 节配置安全规则 |
| 新建/修改云函数 | **每次修改云函数代码都必须提醒用户重新部署**。在交付报告末尾列出所有需要部署的云函数清单。提醒格式：`右键 cloudfunctions/xxx → "上传并部署：云端安装依赖"` |
| 首次涉及隐私数据收集 | 提醒更新隐私政策页面 |
| 准备发布前 | 提醒按文档十七节发布前检查清单逐条确认 |

**订阅消息模板索要格式：**

```
⚠️ 需要手动操作：配置订阅消息模板

请在微信公众平台（mp.weixin.qq.com）→ 功能 → 订阅消息 → 我的模板中确认或新增以下模板：

模板名称：_______________
模板 ID：_______________
详细内容：
{{thing1.DATA}}
{{date2.DATA}}
...
```

收到用户回复后方可继续施工。在每个 Stage 交付报告中**必须**列出待手动操作项。

### 开发后自动检查（三轮循环）

每次完成代码开发后，**必须**执行 `scripts/check-project.ps1`：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/check-project.ps1
```

检查 7 个维度：页面完整性 / require 路径 / JSON 有效性 / 云函数 / 数据隔离 / 入口 / exports。

**三轮规则：** 第 1 轮发现修复 → 第 2 轮复查修复 → 第 3 轮必须 0 FAIL 交付。第 3 轮仍有问题则报告用户。

## 9. Refuse Wrong Shortcuts / 拒绝错误捷径

Do not:
- jump ahead to future multi-user systems prematurely
- flatten nuanced daily data into one coarse record just to save effort
- rewrite unrelated modules for convenience
- regress `宝宝不难受` from cloud-primary back to contradictory local-primary assumptions
- write data queries without `ownerOpenId`/`spaceId` filtering in "我们的小家" modules
- let page files directly call `wx.cloud.database().collection()` in "我们的小家" modules
