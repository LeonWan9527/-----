---
name: family-helper-ui-designer
description: 家庭小助手UI/UX设计规范，统一视觉风格、交互模式、动画效果。Use when designing new pages, creating UI components, implementing animations, or reviewing visual consistency.
---

# Family Helper UI Designer / 家庭小助手UI设计师

## 设计原则

- 温馨家庭风格
- 简洁易用
- 视觉舒适
- 交互流畅

## 色彩系统

### 主题变量（app.wxss）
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
```

### 模块专属色
- 家庭食堂：粉红色系 `#FF6B6B`
- 好吃还想去：绿色系 `#4ECDC4`
- 首页导航：渐变背景

## 字体规范

### 字号
- 标题：44-48rpx，font-weight: 700
- 副标题：32-36rpx，font-weight: 600
- 正文：28rpx，font-weight: 400
- 辅助：24rpx，font-weight: 400
- 标签：22rpx，font-weight: 500

### 字重
- 标题：700（bold）
- 强调：600（semibold）
- 正文：400（normal）
- 标签：500（medium）

## 间距系统

### 页面间距
- 页面边距：32rpx
- 卡片间距：24rpx
- 区块间距：40rpx

### 内部间距
- 卡片内边距：24rpx
- 按钮内边距：16rpx 28rpx
- 输入框内边距：24rpx

## 圆角规范

- 大卡片：24rpx
- 小卡片：16rpx
- 按钮：50rpx（胶囊）/ 16rpx（方形）
- 标签：12rpx
- 头像：50%（圆形）
- 输入框：16rpx

## 阴影规范

- 卡片阴影：`0 8rpx 24rpx rgba(0,0,0,0.08)`
- 浮动按钮：`0 8rpx 24rpx rgba(78, 205, 196, 0.4)`
- 弹窗阴影：`0 12rpx 40rpx rgba(0,0,0,0.15)`

## 组件规范

### 按钮
```css
/* 主按钮 */
.btn-primary {
  background: linear-gradient(135deg, #FF6B6B, #FFA07A);
  color: #fff;
  border-radius: 50rpx;
  padding: 20rpx 40rpx;
  box-shadow: 0 4rpx 12rpx rgba(255, 107, 107, 0.3);
}

/* 次按钮 */
.btn-secondary {
  background: #f5f5f5;
  color: #666;
  border-radius: 16rpx;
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
  padding: 8rpx 16rpx;
  background: rgba(78, 205, 196, 0.15);
  border-radius: 12rpx;
  font-size: 22rpx;
  color: #4ECDC4;
}
```

## 图标规范

### 使用 emoji 图标
- 定位：📍
- 搜索： 
- 编辑：✏️
- 删除： ️
- 评分：⭐
- 购物车： 
- 时钟： 
- 图片： ️
- 设置：⚙️
- 收藏： 
- 空状态： 

### 避免使用
- ❌ Iconfont 字体文件
- ❌ 图片图标（增加加载时间）

## 动画规范

### 页面动画
```css
/* 淡入 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(30rpx); }
  to { opacity: 1; transform: translateY(0); }
}

/* 上滑 */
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
```

### 交互动画
- 按钮点击：`transform: scale(0.95)`
- 列表项：fadeIn + delay 递增 0.05s
- 弹窗：slideUp 0.3s ease-out
- 加载：旋转动画

## 布局规范

### 页面结构
```html
<view class="container">
  <view class="header">...</view>
  <view class="content">...</view>
  <view class="footer">...</view>
</view>
```

### 列表布局
- 使用 flex 布局
- 支持滚动加载
- 空状态提示
- 加载状态提示

## 交互规范

### 点击反馈
- 按钮：缩放 + 阴影变化
- 列表项：背景色变化
- 卡片：轻微缩放

### 手势操作
- 左滑：显示操作按钮
- 右滑：关闭操作按钮
- 点击其他区域：关闭操作

### 状态反馈
- 加载中：loading 提示
- 成功：toast 提示
- 失败：toast 提示 + 错误信息
- 空状态：图标 + 文字提示

## 响应式规范

### 适配原则
- 使用 rpx 单位
- 弹性布局
- 图片自适应
- 文字截断处理

### 安全区域
- 底部安全距离：120rpx
- 顶部状态栏：避免遮罩

## 设计检查清单

### 视觉一致性
- [ ] 主题色统一
- [ ] 字号规范
- [ ] 间距一致
- [ ] 圆角统一
- [ ] 阴影一致

### 交互体验
- [ ] 点击有反馈
- [ ] 动画流畅
- [ ] 加载有提示
- [ ] 错误有提示
- [ ] 空状态处理

### 性能表现
- [ ] 图片压缩
- [ ] 动画流畅
- [ ] 无卡顿
- [ ] 加载快速
