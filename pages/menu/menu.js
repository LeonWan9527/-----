Page({
  data: {
    categories: ['全部', '牛肉', '羊肉', '海鲜', '凉菜', '汤品'],
    currentCategory: '全部',
    allDishes: [],
    filteredDishes: [],
    totalCount: 0,
    totalPrice: 0,
    showRemarkModal: false,
    remark: '',
    pendingOrder: null
  },

  onLoad() {
    this.loadDishes()
  },

  loadDishes() {
    const db = wx.cloud.database()
    db.collection('dishes')
      .orderBy('category', 'asc')
      .get()
      .then(res => {
        const dishes = res.data.map(d => ({ ...d, count: 0 }))
        this.setData({
          allDishes: dishes,
          filteredDishes: dishes
        })
      })
      .catch(err => {
        console.error(err)
      })
  },

  switchCategory(e) {
    const category = e.currentTarget.dataset.category
    const filteredDishes = category === '全部' 
      ? this.data.allDishes 
      : this.data.allDishes.filter(d => d.category === category)
    
    this.setData({
      currentCategory: category,
      filteredDishes
    })
  },

  goToDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/dish-detail/dish-detail?id=${id}` })
  },

  addDish(e) {
    const id = e.currentTarget.dataset.id
    const allDishes = this.data.allDishes.map(item => {
      if (item._id === id) {
        item.count = (item.count || 0) + 1
      }
      return item
    })
    this.updateCart(allDishes)
    
    wx.vibrateShort({ type: 'light' })
  },

  minusDish(e) {
    const id = e.currentTarget.dataset.id
    const allDishes = this.data.allDishes.map(item => {
      if (item._id === id && item.count > 0) {
        item.count -= 1
      }
      return item
    })
    this.updateCart(allDishes)
    
    wx.vibrateShort({ type: 'light' })
  },

  updateCart(allDishes) {
    let totalCount = 0
    let totalPrice = 0
    allDishes.forEach(item => {
      totalCount += item.count
      totalPrice += item.count * (item.price || 0)
    })
    
    const filteredDishes = this.data.currentCategory === '全部' 
      ? allDishes 
      : allDishes.filter(d => d.category === this.data.currentCategory)
    
    this.setData({ allDishes, filteredDishes, totalCount, totalPrice })
  },

  submitOrder() {
    const selectedDishes = this.data.allDishes.filter(item => item.count > 0)
    if (selectedDishes.length === 0) {
      wx.showToast({ title: '请先选择菜品', icon: 'none' })
      return
    }

    const order = {
      dishes: selectedDishes.map(d => ({
        _id: d._id,
        name: d.name,
        price: d.price || 0,
        count: d.count,
        image: d.image
      })),
      totalPrice: this.data.totalPrice,
      totalCount: this.data.totalCount
    }

    wx.requestSubscribeMessage({
      tmplIds: ['y34MpUTcyn7LhBPC66lIxyL5nYdR5uaOHUyR1IbVc8s'],
      success: (res) => {
        console.log('订阅消息授权结果', res)
      },
      fail: (err) => {
        console.error('订阅消息授权失败', err)
      },
      complete: () => {
        this.setData({
          showRemarkModal: true,
          pendingOrder: order,
          remark: ''
        })
      }
    })
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  closeRemarkModal() {
    this.setData({ showRemarkModal: false })
    if (this.data.pendingOrder) {
      this.saveOrder(this.data.pendingOrder, this.data.remark || '无')
    }
  },

  confirmRemark() {
    this.setData({ showRemarkModal: false })
    if (this.data.pendingOrder) {
      this.saveOrder(this.data.pendingOrder, this.data.remark || '无')
    }
  },

  saveOrder(order, remark) {
    wx.showLoading({ title: '下单中...' })

    const db = wx.cloud.database()
    db.collection('orders').add({
      data: {
        dishes: order.dishes,
        totalPrice: order.totalPrice,
        totalCount: order.totalCount,
        remark: remark,
        createTime: db.serverDate()
      }
    }).then(() => {
      wx.hideLoading()
      wx.showToast({ title: '下单成功', icon: 'success' })
      
      this.sendNotification(order, remark)
      
      const allDishes = this.data.allDishes.map(item => ({ ...item, count: 0 }))
      this.setData({ 
        allDishes, 
        filteredDishes: allDishes, 
        totalCount: 0, 
        totalPrice: 0,
        pendingOrder: null,
        remark: ''
      })
      
      setTimeout(() => {
        wx.navigateTo({ url: '/pages/orders/orders' })
      }, 1500)
    }).catch(err => {
      wx.hideLoading()
      wx.showToast({ title: '下单失败', icon: 'none' })
      console.error(err)
    })
  },

  sendNotification(order, remark) {
    const dishNames = order.dishes.map(d => `${d.name}x${d.count}`).join('、')
    const now = new Date()
    const hours = String(now.getHours()).padStart(2, '0')
    const minutes = String(now.getMinutes()).padStart(2, '0')
    
    wx.cloud.callFunction({
      name: 'sendMessage',
      data: {
        templateId: 'y34MpUTcyn7LhBPC66lIxyL5nYdR5uaOHUyR1IbVc8s',
        data: {
          thing2: { value: dishNames.length > 20 ? dishNames.substring(0, 20) + '...' : dishNames },
          thing27: { value: remark || '无' },
          phrase28: { value: '已下单' },
          thing32: { value: '家庭成员' },
          time31: { value: `${hours}:${minutes}` }
        }
      }
    }).then(res => {
      console.log('发送通知成功', res)
    }).catch(err => {
      console.error('发送通知失败', err)
    })
  }
})
