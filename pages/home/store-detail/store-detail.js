var { getStoreDetail, incrementVisitCount, decrementVisitCount, deleteStore } = require('../../../utils/home-store')

Page({
  data: {
    store: null,
    loading: true
  },

  onLoad(options) {
    if (options.id) {
      this.loadStore(options.id)
    }
  },

  async loadStore(id) {
    this.setData({ loading: true })
    try {
      var store = await getStoreDetail(id)
      this.setData({ store: store, loading: false })
    } catch (err) {
      this.setData({ loading: false })
      var msg = err.message || err.errMsg || '未知错误'
      console.error('[store-detail] 加载失败, id=' + id, err)
      wx.showModal({ title: '加载失败', content: msg, showCancel: false })
    }
  },

  async addVisit() {
    var store = this.data.store
    try {
      var newCount = await incrementVisitCount(store._id)
      this.setData({ 'store.visitCount': newCount })
      wx.vibrateShort({ type: 'light' })
      wx.showToast({ title: '去过了！+1', icon: 'success' })
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  async minusVisit() {
    var store = this.data.store
    if (!store.visitCount || store.visitCount <= 0) return
    try {
      var newCount = await decrementVisitCount(store._id)
      this.setData({ 'store.visitCount': newCount })
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  goToEdit() {
    wx.navigateTo({ url: '/pages/home/store-edit/store-edit?id=' + this.data.store._id })
  },

  openLocation() {
    var store = this.data.store
    if (!store.latitude || !store.longitude) return
    wx.openLocation({ latitude: store.latitude, longitude: store.longitude, name: store.name, address: store.address, scale: 16 })
  },

  deleteCurrent() {
    var self = this
    var store = this.data.store
    wx.showModal({
      title: '确认删除',
      content: '确定要删除「' + store.name + '」吗？',
      confirmColor: '#FF6B6B',
      success: function (res) {
        if (res.confirm) {
          deleteStore(store._id).then(function () {
            wx.showToast({ title: '删除成功', icon: 'success' })
            setTimeout(function () { wx.navigateBack() }, 1500)
          }).catch(function (err) {
            wx.showToast({ title: err.message || '删除失败', icon: 'none' })
          })
        }
      }
    })
  }
})
