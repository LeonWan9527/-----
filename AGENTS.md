# 项目开发规范

## 重要提示
在开始任何开发工作前，请先读取 `.codex/skills/` 目录下的所有 SKILL.md 文件，并严格遵守其中的规范。

## 核心原则
- 加载快（fast load）
- 交互简单（simple UX）
- 数据轻量（lightweight data）
- Local-first 优先
- 隐私保护

## 快速规范

### 代码风格
- 使用 emoji 图标，避免 Iconfont
- 使用 rpx 单位
- 使用 catchtap 阻止事件冒泡
- 输入框使用 form-input 类

### UI 设计
- 家庭食堂：粉红色系 #FF6B6B
- 好吃还想去：绿色系 #4ECDC4
- 卡片圆角：24rpx
- 按钮圆角：50rpx

### 数据规范
- 时间字段使用 db.serverDate()
- 查询限制 .limit(100)
- 价格为0显示"免费"，负数报错

### 图标使用
- 📍 定位
-   搜索
- ✏️ 编辑
-  ️ 删除
- ⭐ 评分

## 详细规范
请查看 `.codex/skills/` 目录下的完整规范文档。
