const { getStoreById, importSharedStore } = require('../../utils/store')
const { formatDistance } = require('../../utils/distance')

Page({
  data: {
    store: {},
    createTime: '暂无',
    updateTime: '暂无',
    fromShare: false,
    canImport: false
  },

  async onLoad(options) {
    const id = options.id
    const fromShare = options.from === 'share'
    
    this.setData({ fromShare })
    await this.loadStore(id)
  },

  async onShow() {
    if (this.data.store._id) {
      await this.loadStore(this.data.store._id)
    }
  },

  async loadStore(id) {
    try {
      const store = await getStoreById(id)
      this.setData({
        store,
        createTime: store.createTime ? this.formatTime(store.createTime) : '暂无',
        updateTime: store.updateTime ? this.formatTime(store.updateTime) : '暂无',
        canImport: this.data.fromShare && store._id
      })
    } catch (err) {
      wx.showToast({ title: '加载失败', icon: 'none' })
      console.error(err)
    }
  },

  formatTime(timestamp) {
    if (!timestamp) return '暂无'
    
    let date
    if (typeof timestamp === 'object' && timestamp.$date) {
      date = new Date(timestamp.$date)
    } else if (typeof timestamp === 'number') {
      date = new Date(timestamp)
    } else if (typeof timestamp === 'string') {
      date = new Date(timestamp)
    } else {
      return '暂无'
    }
    
    if (isNaN(date.getTime())) return '暂无'
    
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hours}:${minutes}`
  },

  copyAddress() {
    const address = this.data.store.address
    if (address) {
      wx.setClipboardData({
        data: address,
        success: () => {
          wx.showToast({ title: '已复制', icon: 'success' })
        }
      })
    }
  },

  navigateToStore() {
    const { latitude, longitude, name } = this.data.store
    if (latitude && longitude) {
      wx.openLocation({
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        name: name || '门店位置',
        scale: 18
      })
    } else {
      wx.showToast({ title: '暂无位置信息', icon: 'none' })
    }
  },

  async importStore() {
    const storeId = this.data.store._id
    if (!storeId) return
    
    wx.showModal({
      title: '收藏门店',
      content: `确定要将"${this.data.store.name}"收藏到你的门店列表吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '收藏中...' })
            await importSharedStore(storeId)
            wx.hideLoading()
            wx.showToast({ title: '收藏成功', icon: 'success' })
            
            setTimeout(() => {
              wx.navigateTo({ url: '/pages/stores/stores' })
            }, 1500)
          } catch (err) {
            wx.hideLoading()
            wx.showToast({ title: err.message || '收藏失败', icon: 'none' })
            console.error(err)
          }
        }
      }
    })
  },

  editStore() {
    const id = this.data.store._id
    wx.navigateTo({ url: `/pages/store-edit/store-edit?id=${id}` })
  },

  onShareAppMessage() {
    const store = this.data.store
    return {
      title: `推荐一家好吃的：${store.name}`,
      path: `/pages/store-detail/store-detail?id=${store._id}&from=share`,
      imageUrl: store.image || '/images/share-default.png'
    }
  }
})
