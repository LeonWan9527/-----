var { getCurrentSpaceStatus } = require('../../../utils/home-space')

Page({
  data: {
    spaceStatus: null,
    loading: true
  },

  onLoad() {
    this.loadStatus()
  },

  onShow() {
    this.loadStatus()
  },

  async loadStatus() {
    this.setData({ loading: true })
    try {
      var status = await getCurrentSpaceStatus()
      this.setData({ spaceStatus: status, loading: false })
    } catch (err) {
      this.setData({ loading: false })
      console.error('加载空间状态失败', err)
    }
  },

  goToStores() {
    wx.navigateTo({ url: '/pages/home/store-list/store-list' })
  },

  goToMeal() {
    wx.navigateTo({ url: '/pages/home/meal-menu/meal-menu' })
  },

  goToMembers() {
    wx.navigateTo({ url: '/pages/home/members/members' })
  }
})
