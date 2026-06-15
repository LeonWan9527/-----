var { shareStoresByCode, getShareBundle, cancelShareCode, importStoresBundle } = require('../../../utils/home-store')

Page({
  data: {
    mode: 'export',
    shareCode: '', storeCount: 0, hasExisting: false,
    inputCode: '', preview: [], importResult: null,
    loading: false
  },

  onLoad() { this.checkExisting() },
  onShow() { if (this.data.mode === 'export') this.checkExisting() },

  async checkExisting() {
    try {
      var stores = await getVisibleStores()
      this.setData({ storeCount: stores.length })
    } catch (err) { }
  },

  switchTab(e) {
    this.setData({ mode: e.currentTarget.dataset.tab, importResult: null, preview: [], inputCode: '' })
    if (e.currentTarget.dataset.tab === 'export') this.checkExisting()
  },

  async doShare() {
    this.setData({ loading: true })
    try {
      var result = await shareStoresByCode()
      this.setData({ shareCode: result.code, storeCount: result.storeCount, hasExisting: true, loading: false })
    } catch (err) {
      this.setData({ loading: false })
      wx.showToast({ title: err.message || '生成失败', icon: 'none' })
    }
  },

  copyCode() {
    wx.setClipboardData({ data: this.data.shareCode, success: function () { wx.showToast({ title: '已复制', icon: 'success' }) } })
  },

  async cancelShare() {
    var self = this
    wx.showModal({
      title: '取消分享',
      content: '取消后分享码将失效，已分享的朋友也无法再导入。确定取消吗？',
      confirmColor: '#FF6B6B',
      success: async function (res) {
        if (res.confirm) {
          try {
            await cancelShareCode()
            self.setData({ shareCode: '', hasExisting: false })
            wx.showToast({ title: '已取消', icon: 'success' })
          } catch (err) {
            wx.showToast({ title: '操作失败', icon: 'none' })
          }
        }
      }
    })
  },

  onCodeInput(e) { this.setData({ inputCode: e.detail.value.toUpperCase() }) },

  async previewImport() {
    var code = this.data.inputCode.trim()
    if (!code) { wx.showToast({ title: '请输入分享码', icon: 'none' }); return }
    this.setData({ loading: true, importResult: null })
    try {
      var result = await getShareBundle(code)
      this.setData({ preview: result.bundle.stores || [], storeCount: result.bundle.storeCount, loading: false })
    } catch (err) {
      this.setData({ loading: false })
      wx.showToast({ title: '分享码无效', icon: 'none' })
    }
  },

  async doImport() {
    wx.showLoading({ title: '导入中...', mask: true })
    try {
      var bundle = { version: 1, storeCount: this.data.preview.length, stores: this.data.preview }
      var result = await importStoresBundle(bundle)
      wx.hideLoading()
      this.setData({ importResult: result, preview: [] })
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: err.message || '导入失败', icon: 'none' })
    }
  }
})
