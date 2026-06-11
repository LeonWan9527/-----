---
name: family-helper-stage-implementer
description: 按当前项目开发文档分阶段、逐文件、逐闭环继续施工的执行规范。特别适用于“继续开发”“往下做”“按文档自动落地”的任务。 Use when Codex is asked to continue coding, implement the next file, or execute the next step from the staged module document.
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
1. data contract / storage shape
2. shared util logic
3. reusable components
4. page integration
5. export/import or settings
6. acceptance pass

Reason:
- page UI should not outrun the data semantics underneath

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
- does it preserve correctness?

If the document’s old template is now semantically wrong:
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

Rule:
- “lightweight” must reduce complexity, not reduce truthfulness

## 6. Special Rule for Menstrual-style Modules / 经期类模块专项规则

When a feature includes day-varying health data:
- store daily facts by day
- aggregate sessions at runtime for charts/history/summary

Use this split:
- daily detail: `date / flow / pain / mood / note`
- derived session: `start / end / length / maxFlow / maxPain`

Editing rules:
- editing an existing day updates only that day
- quick batch create may create consecutive missing days
- quick batch create should not overwrite already-recorded days by default

## 7. Delivery Format / 每轮交付格式

After a coding slice, report:
- what closed loop was completed
- what remains in the current stage
- what was verified
- whether the result still satisfies: correct + lightweight + fast + simple

## 8. Refuse Wrong Shortcuts / 拒绝错误捷径

Do not:
- jump ahead to future multi-user systems prematurely
- bolt on complicated publish logic in a family-internal phase
- flatten nuanced daily data into one coarse record just to save effort
- rewrite unrelated modules for convenience
