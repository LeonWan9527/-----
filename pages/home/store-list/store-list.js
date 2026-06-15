var { getVisibleStores } = require('../../../utils/home-store')
var { convertImages } = require('../../../utils/home-image')

var ALL_CATEGORIES = [
  { icon: '🍲', label: '火锅', value: '火锅' },
  { icon: '🔥', label: '烧烤', value: '烧烤' },
  { icon: '🥢', label: '菜馆', value: '菜馆' },
  { icon: '🌶️', label: '麻辣烫', value: '麻辣烫' },
  { icon: '🍔', label: '快餐', value: '快餐' },
  { icon: '🦞', label: '海鲜', value: '海鲜' },
  { icon: '🍣', label: '自助餐', value: '自助餐' },
  { icon: '💎', label: '宝藏小店', value: '宝藏小店' },
  { icon: '🏚️', label: '苍蝇小馆', value: '苍蝇小馆' },
  { icon: '🍰', label: '甜品', value: '甜品' },
  { icon: '📌', label: '其他', value: '其他' }
]

Page({
  data: {
    stores: [],
    filteredStores: [],
    currentCategory: '全部',
    categories: [{ icon: '📋', label: '全部', value: '全部' }].concat(ALL_CATEGORIES),
    loading: true
  },

  onLoad() { this.loadStores() },
  onShow() { this.loadStores() },

  async loadStores() {
    this.setData({ loading: true })
    try {
      var stores = await getVisibleStores()
      this.setData({ stores: stores, loading: false })
      this.applyFilter()
    } catch (err) {
      this.setData({ loading: false })
      wx.showToast({ title: err.message || '加载失败', icon: 'none' })
    }
  },

  switchCategory(e) {
    this.setData({ currentCategory: e.currentTarget.dataset.category })
    this.applyFilter()
  },

  applyFilter() {
    var cat = this.data.currentCategory
    var stores = cat === '全部' ? this.data.stores : this.data.stores.filter(function (s) { return s.category === cat })
    this.setData({ filteredStores: stores })
  },

  goToDetail(e) { wx.navigateTo({ url: '/pages/home/store-detail/store-detail?id=' + e.currentTarget.dataset.id }) },
  goToAdd() { wx.navigateTo({ url: '/pages/home/store-edit/store-edit' }) },
  goToPick() { wx.navigateTo({ url: '/pages/home/store-pick/store-pick' }) },
  goToShare() { wx.navigateTo({ url: '/pages/home/store-share/store-share' }) }
})
