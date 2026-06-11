Page({
  data: {
    orders: [],
    groupedOrders: [],
    loading: true
  },

  onShow() {
    this.loadOrders()
  },

  loadOrders() {
    this.setData({ loading: true })

    const db = wx.cloud.database()
    db.collection('orders')
      .orderBy('createTime', 'desc')
      .limit(100)
      .get()
      .then(res => {
        const orders = res.data.map(order => ({
          ...order,
          createTime: order.createTime ? new Date(order.createTime).getTime() : Date.now()
        }))
        const groupedOrders = this.groupByDate(orders)
        this.setData({ orders, groupedOrders, loading: false })
      })
      .catch(err => {
        this.setData({ loading: false })
        wx.showToast({ title: '加载失败', icon: 'none' })
        console.error(err)
      })
  },

  deleteOrder(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个订单吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (res.confirm) {
          const db = wx.cloud.database()
          db.collection('orders').doc(id).remove()
            .then(() => {
              wx.showToast({ title: '删除成功', icon: 'success' })
              this.loadOrders()
            })
            .catch(err => {
              wx.showToast({ title: '删除失败', icon: 'none' })
              console.error(err)
            })
        }
      }
    })
  },

  groupByDate(orders) {
    const groups = {}

    orders.forEach(order => {
      const date = this.formatDate(order.createTime)
      if (!groups[date]) {
        groups[date] = []
      }
      groups[date].push({
        ...order,
        time: this.formatTime(order.createTime)
      })
    })

    return Object.keys(groups).map(date => ({
      date,
      orders: groups[date]
    }))
  },

  formatDate(timestamp) {
    const date = new Date(timestamp)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  formatTime(timestamp) {
    const date = new Date(timestamp)
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${hours}:${minutes}`
  }
})
