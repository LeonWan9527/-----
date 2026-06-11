---
name: family-helper-bug-fixer
description: 家庭小助手 Bug 修复规范。用于定位、分析、修复并验证问题，尤其适合“现象在 UI，根因在数据模型”的问题。 Use when debugging issues, fixing bugs, troubleshooting errors, or investigating unexpected behavior in this family-helper WeChat mini-program.
---

# Family Helper Bug Fixer / 家庭小助手修复规范

## 1. Fixing Principles / 修复原则

- minimum necessary change
- do not break unrelated modules
- preserve lightweight architecture
- verify behavior, not just code shape

Important:
- if the bug is caused by a wrong data model, do not only patch the UI symptom

## 2. Diagnosis Flow / 排查流程

1. confirm the visible symptom
2. identify the user action that triggers it
3. check the page state involved
4. check the shared util/storage logic involved
5. decide whether the bug is:
   - UI-only
   - state-sync issue
   - data-model issue
   - derived-summary issue

## 3. Menstrual-style Module Rules / 经期类模块专项规则

If the issue involves daily records:
- first confirm whether the code is accidentally treating multiple days as one record
- check whether editing one day leaks into adjacent days
- check whether charts/history are reading daily facts or derived sessions

Correct default:
- day-level facts remain day-level
- summaries are derived

Wrong shortcut:
- merging neighboring days into one editable source record when the day details can differ

## 4. Safe Fix Pattern / 安全修复模式

Prefer this order:
1. repair the source-of-truth model
2. update storage normalization if needed
3. align page/component editing behavior
4. align derived displays such as history/chart/export
5. re-check the original user scenario

## 5. Validation Checklist / 修复验收清单

After the fix, verify:
- the original issue is gone
- adjacent data no longer changes unexpectedly
- existing records are preserved
- batch create does not overwrite recorded days by default
- history/chart/export still match the new truth model
- the implementation remains simple for the user

## 6. Reporting Format / 修复汇报格式

When summarizing a fix, include:
- symptom
- root cause
- what layer was corrected
- what behavior changed for the user
- what verification was completed
