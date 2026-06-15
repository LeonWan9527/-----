var { pickRandomStore, incrementVisitCount } = require('../../../utils/home-store')

function formatDist(m) { if (!m || m === Infinity) return ''; if (m < 1000) return Math.round(m) + 'm'; return (m / 1000).toFixed(1) + 'km' }

Page({
  data: {
    filters: { rating: 0, categories: [], maxDistance: 0, priceMin: 0, priceMax: 0, currentLocation: null, excludeIds: [] },
    allCategories: ['火锅', '烧烤', '菜馆', '麻辣烫', '快餐', '海鲜', '自助餐', '宝藏小店', '苍蝇小馆', '甜品', '其他'],
    showFilters: false, result: null, picking: false, hasSearched: false, distKm: 0
  },

  toggleFilters() { this.setData({ showFilters: !this.data.showFilters }) },

  setStar(e) { this.setData({ 'filters.rating': e.currentTarget.dataset.star }) },

  onDistSlide(e) {
    var km = parseInt(e.detail.value)
    this.setData({ distKm: km, 'filters.maxDistance': km * 1000 })
    if (km > 0 && !this.data.filters.currentLocation) {
      this.requestLocation()
    }
  },
  onPriceMinInput(e) { this.setData({ 'filters.priceMin': parseInt(e.detail.value) || 0 }) },
  onPriceMaxInput(e) { this.setData({ 'filters.priceMax': parseInt(e.detail.value) || 0 }) },

  toggleCategory(e) {
    var cats = this.data.filters.categories.slice(), cat = e.currentTarget.dataset.category, idx = cats.indexOf(cat)
    if (idx >= 0) cats.splice(idx, 1); else cats.push(cat)
    this.setData({ 'filters.categories': cats })
  },

  async doPick() {
    this.setData({ picking: true, result: null, hasSearched: true })
    try {
      var store = await pickRandomStore(this.data.filters)
      if (store && store.distance) store.distanceText = formatDist(store.distance)
      this.setData({ result: store, picking: false })
      if (!store) wx.showToast({ title: '没有符合条件的门店，试试放宽筛选条件~', icon: 'none' })
    } catch (err) { this.setData({ picking: false }); wx.showToast({ title: err.message || '出错了', icon: 'none' }) }
  },

  async rePick() {
    var excludeIds = this.data.filters.excludeIds.slice()
    if (this.data.result) excludeIds.push(this.data.result._id)
    this.setData({ 'filters.excludeIds': excludeIds, picking: true })
    try {
      var store = await pickRandomStore(this.data.filters)
      if (store && store.distance) store.distanceText = formatDist(store.distance)
      this.setData({ result: store, picking: false })
      if (!store) wx.showToast({ title: '没有更多符合条件的门店了~', icon: 'none' })
    } catch (err) { this.setData({ picking: false }) }
  },

  markVisited() {
    if (!this.data.result) return
    var self = this
    incrementVisitCount(this.data.result._id).then(function () {
      wx.vibrateShort({ type: 'light' })
      wx.showToast({ title: '去过了！+1', icon: 'success' })
      self.setData({ 'result.visitCount': (self.data.result.visitCount || 0) + 1 })
    })
  },

  goToDetail() {
    if (!this.data.result) return
    wx.navigateTo({ url: '/pages/home/store-detail/store-detail?id=' + this.data.result._id })
  },

  requestLocation() {
    var self = this
    wx.getLocation({
      type: 'gcj02',
      success: function (res) {
        self.setData({ 'filters.currentLocation': { latitude: res.latitude, longitude: res.longitude } })
      },
      fail: function () {
        wx.showToast({ title: '需要位置权限才能筛选距离', icon: 'none' })
        self.setData({ distKm: 0, 'filters.maxDistance': 0 })
      }
    })
  }
})
