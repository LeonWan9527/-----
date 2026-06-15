var { joinByToken } = require('../../../utils/home-space')

Page({
  data: {
    status: 'loading',  // loading / success / expired / used / self / error
    message: '',
    spaceId: ''
  },

  onLoad(options) {
    var token = options.token
    if (!token) {
      this.setData({ status: 'error', message: '无效的邀请链接' })
      return
    }
    this.joinFamily(token)
  },

  async joinFamily(token) {
    try {
      var result = await joinByToken(token)
      this.setData({ status: 'success', message: result.message, spaceId: result.spaceId })
      setTimeout(function () {
        wx.redirectTo({ url: '/pages/home/members/members' })
      }, 1500)
    } catch (err) {
      var msg = err.message || '加入失败'
      var status = 'error'

      if (msg.indexOf('过期') !== -1) {
        status = 'expired'
      } else if (msg.indexOf('已失效') !== -1 || msg.indexOf('不存在') !== -1) {
        status = 'expired'
      } else if (msg.indexOf('自己') !== -1) {
        status = 'self'
      } else if (msg.indexOf('已是') !== -1) {
        status = 'success'
        this.setData({ status: 'success', message: '你已在该家庭空间中' })
        setTimeout(function () {
          wx.redirectTo({ url: '/pages/home/members/members' })
        }, 1500)
        return
      }

      this.setData({ status: status, message: msg })
    }
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' }).catch(function () {
      wx.redirectTo({ url: '/pages/index/index' })
    })
  },

  goMembers() {
    wx.redirectTo({ url: '/pages/home/members/members' })
  }
})
