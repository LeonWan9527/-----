---
name: family-helper-ui-designer
description: 家庭小助手UI/UX设计规范，统一视觉风格、交互模式、动画效果、安全UI模式、隐私提示、审核合规UI要求。Use when designing new pages, creating UI components, implementing animations, or reviewing visual consistency and security UI for this family-helper WeChat mini-program.
---

# Family Helper UI Designer / 家庭小助手UI设计师

## 设计原则

- 温馨家庭风格
- 简洁易用
- 视觉舒适
- 交互流畅
- 一步操作原则（核心操作不超过2次点击）
- **安全可见原则（敏感操作有明确提示，数据流向透明）**
- **合规优先原则（权限申请在上下文中触发，文案不含敏感词）**

## 色彩系统

### 全局主题变量（app.wxss）

```css
--primary-color: #FF6B6B;      /* 主色-粉红 */
--primary-light: #FFE8E8;      /* 主色-浅色 */
--secondary-color: #FFA07A;    /* 次色-橙 */
--accent-color: #FFD93D;       /* 强调色-黄 */
--bg-color: #FFF5F5;           /* 背景色 */
--card-bg: #FFFFFF;            /* 卡片背景 */
--text-primary: #333333;       /* 主文字 */
--text-secondary: #666666;     /* 次文字 */
--text-light: #999999;         /* 浅文字 */
--border-color: #FFE0E0;       /* 边框色 */
--success-color: #4CAF50;      /* 成功色 */
--danger-color: #E74C3C;       /* 危险/删除色 */
--warning-color: #F39C12;      /* 警告色 */
--info-color: #3498DB;         /* 信息色 */
--disabled-bg: #F5F5F5;        /* 禁用背景 */
--disabled-text: #CCCCCC;      /* 禁用文字 */
```

### 模块专属色

- 首页导航：渐变背景（粉色系）
- 家庭食堂：粉红色系 `#FF6B6B`
- 好吃还想去：薄荷绿系 `#4ECDC4` / `#44B09E`
- 姨妈助手：珊瑚红系 `#E74C3C` / `#F1948A`
- 不要忘咯：温暖红 `#FF6B6B`
- 各模块色系保持独立，不混合使用

### 姨妈助手专属色

```css
--period-recorded: #E74C3C;         /* 已记录经期-红色 */
--period-predicted: #F1948A;        /* 预测经期-浅红 */
--ovulation-day: #3498DB;           /* 排卵日-蓝色 */
--fertile-window: rgba(52,152,219,0.15);  /* 可孕期-浅蓝半透明 */
```

### 不要忘咯事件标签颜色（用户可选）

`#FF6B6B` 珊瑚红 / `#4ECDC4` 薄荷绿 / `#45B7D1` 天蓝 / `#F9CA24` 暖黄 / `#A29BFE` 淡紫 / `#FF9FF3` 粉红

## 字体规范

### 字号（使用 rpx）
- 页面标题：44-48rpx，font-weight: 700
- 副标题：32-36rpx，font-weight: 600
- 正文：28rpx，font-weight: 400
- 辅助文字：24rpx，font-weight: 400
- 标签：22rpx，font-weight: 500
- 倒计时大数字：72-96rpx，font-weight: 700
- 免责声明/法律文本：20rpx，font-weight: 400，color: #999

### 字重
- 标题：700（bold）
- 强调：600（semibold）
- 正文：400（normal）
- 标签：500（medium）

### 文字截断
- 单行截断：`text-overflow: ellipsis; white-space: nowrap; overflow: hidden;`
- 多行截断：`-webkit-line-clamp: 2;`

## 间距系统

### 页面间距
- 页面边距：32rpx
- 卡片间距：24rpx
- 区块间距：40rpx

### 内部间距
- 卡片内边距：24rpx
- 按钮内边距：16rpx 28rpx
- 输入框内边距：24rpx

### 安全区域
- 底部安全距离：120rpx（适配 iPhone X+）
- 顶部状态栏：避免自定义 navigation bar 遮罩

## 圆角规范

- 大卡片：24rpx
- 小卡片：16rpx
- 按钮（胶囊型）：50rpx
- 按钮（方型）：16rpx
- 标签/徽章：12rpx
- 头像：50%（圆形）
- 输入框：16rpx
- 弹窗：24rpx

## 阴影规范

- 卡片阴影：`0 8rpx 24rpx rgba(0,0,0,0.08)`
- 浮动按钮：`0 8rpx 24rpx rgba(78, 205, 196, 0.4)`（好吃还想去）
- 浮动按钮：`0 8rpx 24rpx rgba(255, 107, 107, 0.4)`（默认/其他模块）
- 弹窗阴影：`0 12rpx 40rpx rgba(0,0,0,0.15)`

## 组件规范

### 按钮

```css
/* 主按钮 — 所有模块通用 */
.btn-primary {
  background: linear-gradient(135deg, #FF6B6B, #FFA07A);
  color: #fff;
  border-radius: 50rpx;
  padding: 20rpx 40rpx;
  font-size: 28rpx;
  box-shadow: 0 4rpx 12rpx rgba(255, 107, 107, 0.3);
  transition: transform 0.1s;
}

/* 次按钮 */
.btn-secondary {
  background: #f5f5f5;
  color: #666;
  border-radius: 16rpx;
  padding: 16rpx 28rpx;
  font-size: 28rpx;
}

/* 禁用按钮 */
.btn-disabled {
  background: #F5F5F5;
  color: #CCCCCC;
  border-radius: 50rpx;
  padding: 20rpx 40rpx;
  font-size: 28rpx;
  pointer-events: none;
}

/* 模块色按钮（好吃还想去用） */
.btn-stores {
  background: linear-gradient(135deg, #4ECDC4, #44B09E);
  box-shadow: 0 4rpx 12rpx rgba(78, 205, 196, 0.3);
}

/* 危险按钮 */
.btn-danger {
  background: #E74C3C;
  color: #fff;
  border-radius: 50rpx;
}
```

### 输入框

```css
.form-input {
  width: 100%;
  height: 88rpx;
  padding: 0 24rpx;
  border: 2rpx solid #FFE0E0;
  border-radius: 16rpx;
  font-size: 28rpx;
  background: #fff;
}

.form-input:focus {
  border-color: #FF6B6B;
}

.form-input.error {
  border-color: #E74C3C;
  background: #FFF5F5;
}
```

### 卡片

```css
.card {
  background: #fff;
  border-radius: 24rpx;
  padding: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.08);
}
```

### 标签

```css
.tag {
  display: inline-block;
  padding: 8rpx 16rpx;
  border-radius: 12rpx;
  font-size: 22rpx;
  font-weight: 500;
}

.tag-stores {
  background: rgba(78, 205, 196, 0.15);
  color: #4ECDC4;
}

.tag-period {
  background: rgba(231, 76, 60, 0.1);
  color: #E74C3C;
}

.tag-default {
  background: rgba(255, 107, 107, 0.1);
  color: #FF6B6B;
}

.tag-warning {
  background: rgba(243, 156, 18, 0.15);
  color: #F39C12;
}
```

### 安全提示横幅（Security Banner）

```css
.security-banner {
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx;
  background: #FFF9E6;
  border-left: 6rpx solid #F39C12;
  border-radius: 8rpx;
  font-size: 24rpx;
  color: #666;
  margin-bottom: 24rpx;
}
```

### 免责声明文本

```css
.disclaimer {
  font-size: 20rpx;
  color: #999;
  text-align: center;
  padding: 32rpx;
  line-height: 1.6;
}
```

## 图标规范

### 使用 emoji 图标（禁止 Iconfont 和图片图标）

**通用：**
- 定位：📍
- 搜索：🔍
- 编辑：✏️
- 删除：🗑️
- 评分：⭐
- 购物车：🛒
- 时钟：⏰
- 图片：🖼️
- 设置：⚙️
- 收藏：❤️
- 空状态：📭
- 加载中：⏳
- 添加：➕
- 返回：⬅️
- 分享：📤
- 安全/锁：🔒
- 警告：⚠️
- 信息：ℹ️
- 成功：✅
- 失败：❌
- 网络错误：🔌
- 重试：🔄
- 隐私：🛡️

**经期模块专用：**
- 流量-少量：🩸
- 流量-中量：🩸🩸
- 流量-大量：🩸🩸🩸
- 痛经-无：😊
- 痛经-轻微：😐
- 痛经-明显：😣
- 痛经-剧烈：😫
- 情绪-开心：😄
- 情绪-平静：😐
- 情绪-低落：😔
- 情绪-烦躁：😤

**不要忘咯模块专用：**
- 预设图标：🎂🎁💍💒✈️🚗📚📝🏠💊🐱🐶🎓💰💼🎵🎬🏖️🎄🎃🎉❤️🌟🌙🍰👶🤰👵📅✅

### 避免使用
- ❌ Iconfont 字体文件（增加加载时间）
- ❌ 图片图标（增加加载时间和维护成本）
- ❌ SVG 图标（小程序兼容性差）

## 动画规范

### 页面动画

```css
/* 淡入上移 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(30rpx); }
  to { opacity: 1; transform: translateY(0); }
}

/* 上滑弹窗 */
@keyframes slideUp {
  from { opacity: 0; transform: translateY(100%); }
  to { opacity: 1; transform: translateY(0); }
}

/* 弹跳 */
@keyframes bounce {
  0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-20rpx); }
  60% { transform: translateY(-10rpx); }
}

/* 旋转加载 */
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 抖动（输入错误） */
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-10rpx); }
  75% { transform: translateX(10rpx); }
}
```

### 交互动画

- 按钮点击：`transform: scale(0.95)` + 阴影减弱（transition: 0.1s）
- 列表项入场：fadeIn + `animation-delay` 递增 0.05s
- 弹窗入场：slideUp 0.3s ease-out
- 弹窗退场：slideUp reverse 0.2s ease-in
- 加载状态：旋转动画 + ⏳ emoji
- 日历月份切换：左右滑动（touchmove + swiper 或自实现）
- 输入校验失败：shake 0.3s + 输入框变红

### 触感反馈

- 记录操作成功：`wx.vibrateShort()`
- 删除操作：`wx.vibrateLong()`（需谨慎使用，仅用于不可逆操作）
- 输入校验失败：`wx.vibrateShort()`（轻量提示）
- 弹窗出现：轻微震动（可选）

## 布局规范

### 页面结构

```html
<view class="container">
  <view class="header">...</view>
  <scroll-view class="content" scroll-y>...</scroll-view>
  <view class="footer">...</view>
</view>
```

### 列表布局
- 使用 flex 布局
- 支持滚动加载
- 空状态：居中 emoji 图标 + "创建第一个xxx吧" 提示文字
- 加载状态：居中 loading 提示
- 错误状态：错误图标 + 错误信息 + 重试按钮
- 网络错误状态：🔌 emoji + "网络连接失败，请检查网络后重试" + 重试按钮

### 日历布局（经期模块）
- 月历/周历切换
- 月份切换支持左右滑动
- 日历格子至少 40×40rpx
- "今天"按钮快速回到当前月份
- 长按日期弹出快速记录菜单

## 交互规范

### 点击反馈
- 按钮：缩放(0.95) + 阴影变化
- 列表项：背景色微变
- 卡片：轻微缩放或阴影增强

### 手势操作
- 左滑：显示操作按钮（编辑/删除/暂停）
- 右滑：关闭操作按钮
- 点击其他区域：关闭操作

### 状态反馈
- 加载中：⏳ loading 提示（wx.showLoading）
- 成功：✅ toast 提示（wx.showToast + icon: 'success'）
- 失败：❌ toast 提示 + 用户友好的错误信息（wx.showToast + icon: 'error'）
- 空状态：📭 emoji + 引导文字
- **网络错误**：🔌 emoji + "网络连接失败" + 重试按钮
- **权限拒绝**：⚠️ emoji + 权限说明 + 引导去设置页开启
- **存储空间不足**：💾 emoji + "存储空间不足" + 清理建议

### 二次确认
- 删除操作：`wx.showModal` 二次确认，标题明确说明后果
- 清除数据：输入确认文字（如"确认删除"）
- 退出家庭空间：确认对话框 + 溢出警告（如有数据溢出风险）
- 开启云同步：确认对话框 + 说明数据将上传云端

## 安全UI模式（Security UI Patterns）

### 敏感数据脱敏显示

```html
<!-- 经期记录列表：不显示具体日期范围，仅显示相对时间 -->
<view class="period-item">
  <text>最近一次记录 · 3天前</text>
  <!-- 不显示：2026-06-01 至 2026-06-05 -->
</view>
```

### 隐私提示

在敏感模块首页或首次使用时展示：

```html
<view class="security-banner">
  <text>🔒 你的数据仅存储在本机，不会上传到任何服务器</text>
</view>
```

### 权限申请引导

```html
<!-- 位置权限被拒绝后的降级UI -->
<view class="permission-denied">
  <text>⚠️ 无法获取位置信息</text>
  <text class="text-light">开启位置权限后可按距离排序门店</text>
  <button open-type="openSetting">去设置</button>
</view>
```

### 密码输入安全

- 密码输入框使用 `type="password"`，不显示明文。
- 密码锁页面不显示应用内容（背景模糊或遮罩）。

### 分享安全UI

- 分享卡片预览不包含敏感数据。
- 分享前显示预览，让用户确认分享内容。

## 审核合规UI要求

### 隐私政策入口

- 设置页**必须**包含"隐私政策"入口（navigator 跳转或显示弹窗）。
- 首次启动可在首页底部显示隐私政策简要说明 + 完整版链接。

### 免责声明

- 经期/健康模块**必须**在设置页底部显示免责声明（灰色小字，20rpx）：

> 本小程序提供的经期、排卵期预测基于统计模型计算，仅供生活参考，不可作为避孕或备孕的医学依据。如长期周期不规律，请咨询专业医生。

### 权限申请时机

- 订阅消息：在用户点击"开启提醒"按钮时触发，不得在 onLoad 自动弹出。
- 位置权限：在用户点击"距离排序"或"选择位置"时触发，不得在 onLoad 自动弹出。
- 权限申请前应有说明文字，解释为什么需要该权限。

### 文案禁忌词

以下词汇**不得**出现在服务通知、分享卡片和公开页面中：
- "月经""排卵""避孕""备孕""治疗""药物""诊断"
- 替代方案：
  - 经期 → "周期" / "特殊日子"
  - 排卵期 → "易孕期" / "特殊时期"
  - 经期提醒 → "明日注意休息，多喝热水☕"
  - 排卵期提醒 → "近期身体可能有变化，留意情绪"

## 响应式规范

### 适配原则
- 使用 rpx 单位（禁止使用 px）
- 弹性布局（flex）
- 图片自适应（mode="aspectFill" / mode="widthFix"）
- 文字截断处理

### 安全区域
- 底部安全距离：120rpx（适配 iPhone X+）
- 顶部状态栏：避免自定义 navigation bar 遮罩

## 设计检查清单

### 视觉一致性
- [ ] 主题色统一使用 CSS 变量
- [ ] 字号符合规范
- [ ] 间距一致
- [ ] 圆角统一
- [ ] 阴影一致
- [ ] 模块专属色不混乱

### 交互体验
- [ ] 点击有反馈（缩放/阴影/触感）
- [ ] 动画流畅（无卡顿，使用 transform 和 opacity）
- [ ] 加载有提示
- [ ] 错误有提示（且文案用户友好）
- [ ] 网络错误有重试入口
- [ ] 权限拒绝有降级处理和设置引导
- [ ] 空状态有引导
- [ ] 删除有二次确认

### 安全UI
- [ ] 敏感数据在列表/分享中已脱敏
- [ ] 隐私提示在首次使用时可见
- [ ] 密码输入框使用密文模式
- [ ] 分享前有预览确认
- [ ] 云同步开启前有二次确认

### 审核合规
- [ ] 隐私政策有明确入口
- [ ] 医疗免责声明在设置页可见
- [ ] 服务通知文案不含敏感词
- [ ] 权限申请在用户触发时弹出（非自动）
- [ ] 页面文案无医疗诊断性描述

### 性能表现
- [ ] 无 Iconfont 字体文件加载
- [ ] 无大图图标
- [ ] 动画使用 GPU 加速属性（transform/opacity）
- [ ] setData 数据量小且频率合理
- [ ] 页面首屏渲染 < 1s

### 隐私保护
- [ ] 服务通知文案不含敏感词
- [ ] 分享卡片不暴露具体敏感数据
- [ ] 密码/凭据不显示在 UI 上
- [ ] 经期具体日期不在公开页面展示
