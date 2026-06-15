var { getVisibleDishes, getRecentOrders, createMealOrder, reorderFromHistory, deleteDish, deleteOrder, confirmOrderDone } = require('../../../utils/home-meal')

var CATEGORIES = ['🥗 减脂', '🥩 吃肉', '🥬 素菜', '🍚 主食', '🥣 汤羹', '🍲 凉菜', '🍮 甜品', '🥤 饮品']

Page({
  data: {
    currentTab: 'order',
    categories: CATEGORIES,
    currentCategory: CATEGORIES[0],
    allDishes: [],
    filteredDishes: [],
    cartItems: [],
    showCartPopup: false,
    showRemarkModal: false,
    remark: '',
    orders: [],
    groupedOrders: [],
    managedDishes: [],
    orderLoading: true,
    dishLoading: true
  },

  onLoad() { this.loadAll() },
  onShow() { this.loadAll() },

  async loadAll() {
    try {
      var [dishes, orders] = await Promise.all([getVisibleDishes(), getRecentOrders()])
      var dishList = dishes.map(function (d) { return Object.assign({}, d, { count: 0 }) })
      this.setData({ allDishes: dishList, managedDishes: dishes, orders: orders, dishLoading: false, orderLoading: false })
      this.applyDishFilter()
      this.groupOrders()
    } catch (err) {
      this.setData({ dishLoading: false, orderLoading: false })
      console.error('[meal-menu] 加载失败:', err)
      wx.showToast({ title: '加载失败，请检查网络或数据库配置', icon: 'none', duration: 2500 })
    }
  },

  // === Tab ===
  switchTab(e) { this.setData({ currentTab: e.currentTarget.dataset.tab }) },

  // === 点餐 ===
  switchCategory(e) {
    this.setData({ currentCategory: e.currentTarget.dataset.cat })
    this.applyDishFilter()
  },
  applyDishFilter() {
    var cat = this.data.currentCategory
    var list = cat === CATEGORIES[0] ? this.data.allDishes : this.data.allDishes.filter(function (d) { return d.category === cat })
    this.setData({ filteredDishes: list })
  },

  addDish(e) {
    var id = e.currentTarget.dataset.id
    var allDishes = this.data.allDishes.map(function (d) {
      if (d._id === id) { d.count = (d.count || 0) + 1 }; return d
    })
    this.updateCart(allDishes)
    wx.vibrateShort({ type: 'light' })
  },
  minusDish(e) {
    var id = e.currentTarget.dataset.id
    var allDishes = this.data.allDishes.map(function (d) {
      if (d._id === id && d.count > 0) { d.count -= 1 }; return d
    })
    this.updateCart(allDishes)
  },
  updateCart(allDishes) {
    var cartItems = []
    allDishes.forEach(function (d) {
      if (d.count > 0) cartItems.push({ dishId: d._id, name: d.name, count: d.count, category: d.category })
    })
    var filteredDishes = this.data.currentCategory === CATEGORIES[0]
      ? allDishes
      : allDishes.filter(function (d) { return d.category === this.data.currentCategory }.bind(this))
    this.setData({ allDishes: allDishes, filteredDishes: filteredDishes, cartItems: cartItems })
  },

  openCart() { this.setData({ showCartPopup: true }) },
  closeCart() { this.setData({ showCartPopup: false }) },
  cartMinus(e) {
    var id = e.currentTarget.dataset.id
    var allDishes = this.data.allDishes.map(function (d) {
      if (d._id === id && d.count > 0) { d.count -= 1 }; return d
    })
    this.updateCart(allDishes)
    if (!this.data.cartItems.length) this.setData({ showCartPopup: false })
  },

  /**
   * 每日下单次数限制（预留接口，当前测试阶段不限制）
   * 发布前调用 getTodayOrderCount() 检查是否超过 MAX_DAILY_ORDERS
   */
  MAX_DAILY_ORDERS: 99,  // 发布前改为实际限制值（如 10）
  async getTodayOrderCount() { return 0 },  // TODO: 发布前实现

  submitOrder() {
    if (!this.data.cartItems.length) { wx.showToast({ title: '请先选择菜品', icon: 'none' }); return }
    // TODO 发布前启用:
    // var count = await this.getTodayOrderCount()
    // if (count >= this.MAX_DAILY_ORDERS) { wx.showToast({ title: '今日下单次数已用完', icon: 'none' }); return }
    this.setData({ showRemarkModal: true, remark: '' })
  },
  onRemarkInput(e) { this.setData({ remark: e.detail.value }) },
  closeRemark() { this.setData({ showRemarkModal: false }) },
  confirmOrder() {
    var self = this
    var totalCount = this.data.cartItems.reduce(function (s, it) { return s + it.count }, 0)
    wx.showLoading({ title: '下单中...', mask: true })
    createMealOrder({ dishes: this.data.cartItems.map(function (d) { return { dishId: d.dishId, name: d.name, count: d.count } }), remark: this.data.remark, totalCount: totalCount })
      .then(function () {
        wx.hideLoading(); wx.showToast({ title: '下单成功', icon: 'success' })
        // 发送订阅消息通知
        var dishNames = self.data.cartItems.map(function (d) { return d.name + 'x' + d.count }).join('、')
        var now = new Date()
        var timeStr = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0')
        wx.cloud.callFunction({
          name: 'sendMessage',
          data: {
            templateId: 'y34MpUTcyn7LhBPC66lIxyL5nYdR5uaOHUyR1IbVc8s',
            data: {
              thing2: { value: dishNames.length > 20 ? dishNames.substring(0, 20) + '...' : dishNames },
              thing27: { value: self.data.remark || '无' },
              phrase28: { value: '已下单' },
              thing32: { value: '家庭成员' },
              time31: { value: timeStr }
            }
          }
        }).catch(function () {})
        self.setData({ cartItems: [], showRemarkModal: false, remark: '' })
        var reset = self.data.allDishes.map(function (d) { d.count = 0; return d })
        self.setData({ allDishes: reset })
        self.applyDishFilter()
        self.loadAll()
      }).catch(function (err) { wx.hideLoading(); wx.showToast({ title: err.message || '下单失败', icon: 'none' }) })
  },

  // === 订单 ===
  groupOrders() {
    var groups = {}
    var self = this
    this.data.orders.forEach(function (o) {
      var date = self.formatDate(o.createdAt)
      if (!groups[date]) groups[date] = []
      groups[date].push(Object.assign({}, o, { time: self.formatTime(o.createdAt), isSwiped: false }))
    })
    var grouped = Object.keys(groups).map(function (d) { return { date: d, orders: groups[d] } })
    this.setData({ groupedOrders: grouped })
  },
  formatDate(ts) {
    if (!ts) return ''
    var d = new Date(ts)
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
  },
  formatTime(ts) { if (!ts) return ''; var d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') },

  touchStartX: 0,
  touchStart(e) {
    this.touchStartX = e.touches[0].clientX
  },
  touchEnd(e) {
    var delta = this.touchStartX - e.changedTouches[0].clientX
    var gi = e.currentTarget.dataset.gi
    var oi = e.currentTarget.dataset.oi
    var grouped = this.data.groupedOrders
    grouped.forEach(function (g) { g.orders.forEach(function (o) { o.isSwiped = false }) })
    if (delta > 60) {
      grouped[gi].orders[oi].isSwiped = true
    }
    this.setData({ groupedOrders: grouped })
  },
  tapOrderBody(e) {
    var gi = e.currentTarget.dataset.gi
    var oi = e.currentTarget.dataset.oi
    var grouped = this.data.groupedOrders
    // 如果当前卡片已展开 → 收起；否则不做什么（留给子按钮处理）
    if (grouped[gi].orders[oi].isSwiped) {
      grouped[gi].orders[oi].isSwiped = false
      this.setData({ groupedOrders: grouped })
    }
  },

  reorder(e) {
    var self = this
    var orderId = e.currentTarget.dataset.id
    if (this.data.cartItems.length > 0) {
      wx.showModal({
        title: '确认操作',
        content: '将清空当前购物车内容并替换为该订单内容，是否继续？',
        success: function (res) {
          if (res.confirm) self.doReorder(orderId)
        }
      })
    } else { this.doReorder(orderId) }
  },
  async doReorder(orderId) {
    try {
      var items = await reorderFromHistory(orderId)
      var allDishes = this.data.allDishes.map(function (d) { d.count = 0; return d })
      items.forEach(function (item) {
        var found = allDishes.find(function (d) { return d._id === item.dishId || d.name === item.name })
        if (found) found.count = (found.count || 0) + item.count
      })
      this.updateCart(allDishes)
      this.setData({ currentTab: 'order' })
      wx.showToast({ title: '已加入购物车', icon: 'success' })
    } catch (err) { wx.showToast({ title: err.message || '操作失败', icon: 'none' }) }
  },

  // === 确认完成 ===
  async confirmDone(e) {
    var orderId = e.currentTarget.dataset.id
    var gi = e.currentTarget.dataset.gi
    var oi = e.currentTarget.dataset.oi
    try {
      await confirmOrderDone(orderId)
      // 更新本地订单状态
      var grouped = this.data.groupedOrders
      grouped[gi].orders[oi].status = 'completed'
      this.setData({ groupedOrders: grouped })
      wx.showToast({ title: '已完成', icon: 'success' })
      // 重新加载菜品以更新已点次数
      var dishes = await getVisibleDishes()
      var dishList = dishes.map(function (d) { return Object.assign({}, d, { count: 0 }) })
      this.setData({ allDishes: dishList, managedDishes: dishes, dishLoading: false })
      this.applyDishFilter()
    } catch (err) {
      wx.showToast({ title: err.message || '操作失败', icon: 'none' })
    }
  },

  // === 管理 ===
  goToAddDish() { wx.navigateTo({ url: '/pages/home/meal-dish-edit/meal-dish-edit' }) },
  goToEditDish(e) { wx.navigateTo({ url: '/pages/home/meal-dish-edit/meal-dish-edit?id=' + e.currentTarget.dataset.id }) },
  goToDishDetail(e) { wx.navigateTo({ url: '/pages/home/meal-dish-detail/meal-dish-detail?id=' + e.currentTarget.dataset.id }) },

  deleteOrderItem(e) {
    var self = this
    wx.showModal({
      title: '确认删除', content: '确定要删除这个订单吗？', confirmColor: '#FF6B6B',
      success: function (res) {
        if (res.confirm) {
          deleteOrder(e.currentTarget.dataset.id).then(function () {
            wx.showToast({ title: '删除成功', icon: 'success' })
            self.loadAll()
          })
        }
      }
    })
  },

  deleteDishItem(e) {
    var self = this
    wx.showModal({
      title: '确认删除', content: '确定要删除这个菜品吗？', confirmColor: '#FF6B6B',
      success: function (res) { if (res.confirm) { deleteDish(e.currentTarget.dataset.id).then(function () { wx.showToast({ title: '删除成功', icon: 'success' }); self.loadAll() }) } }
    })
  }
})
