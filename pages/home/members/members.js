var { getCurrentUserId, getCurrentSpace, getCurrentSpaceStatus, getActiveInviteToken, generateInviteToken, joinByToken, exitCurrentSpace } = require('../../../utils/home-space')

Page({
  data: {
    space: null,
    spaceStatus: null,
    loading: true,
    members: [],
    showInviteCode: false,
    inviteCode: '',
    inviteExpireAt: '',
    inputCode: ''
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  async loadData() {
    this.setData({ loading: true })
    try {
      var [space, status] = await Promise.all([getCurrentSpace(), getCurrentSpaceStatus()])
      var members = []
      if (space && space.memberOpenIds) {
        members = space.memberOpenIds.map(function (id, index) {
          return { openId: id, isOwner: index === 0, name: index === 0 ? '我（管理员）' : '家庭成员' }
        })
      }
      var invite = await getActiveInviteToken()
      if (invite) {
        this.setData({ showInviteCode: true, inviteCode: invite.token, inviteExpireAt: invite.expireAt })
      }
      this.setData({ space: space, spaceStatus: status, members: members, loading: false })
    } catch (err) {
      this.setData({ loading: false })
      console.error('加载家庭成员数据失败', err)
    }
  },

  async generateCode() {
    wx.showLoading({ title: '生成中...', mask: true })
    try {
      var result = await generateInviteToken()
      this.setData({ showInviteCode: true, inviteCode: result.token, inviteExpireAt: result.expireAt })
      wx.hideLoading()
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: err.message || '生成失败', icon: 'none' })
    }
  },

  copyCode() {
    wx.setClipboardData({
      data: this.data.inviteCode,
      success: function () { wx.showToast({ title: '邀请码已复制', icon: 'success' }) }
    })
  },

  hideCode() {
    this.setData({ showInviteCode: false, inviteCode: '', inviteExpireAt: '' })
  },

  onCodeInput(e) {
    this.setData({ inputCode: e.detail.value })
  },

  async joinByCode() {
    var code = this.data.inputCode.trim()
    if (!code) { wx.showToast({ title: '请输入邀请码', icon: 'none' }); return }
    wx.showLoading({ title: '加入中...', mask: true })
    try {
      var result = await joinByToken(code)
      wx.hideLoading()
      wx.showToast({ title: result.message || '加入成功', icon: 'success' })
      this.setData({ inputCode: '' })
      this.loadData()
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: err.message || '加入失败', icon: 'none' })
    }
  },

  async exitFamily() {
    var self = this
    var space = this.data.space
    if (!space) return

    var userId = await getCurrentUserId()
    var isOwner = space.ownerOpenId === userId
    var isOnlyMember = space.memberOpenIds.length <= 1

    if (isOwner && isOnlyMember) {
      // 管理员且唯一成员 → 解散空间
      wx.showModal({
        title: '解散家庭空间',
        content: '确定解散家庭空间吗？您的所有数据都不会丢失。',
        confirmColor: '#FF6B6B',
        success: async function (res) {
          if (res.confirm) {
            wx.showLoading({ title: '解散中...', mask: true })
            try {
              var result = await exitCurrentSpace()
              wx.hideLoading()
              wx.showToast({ title: result.message || '已解散', icon: 'success' })
              setTimeout(function () { self.loadData() }, 1500)
            } catch (err) {
              wx.hideLoading()
              wx.showToast({ title: err.message || '操作失败', icon: 'none' })
            }
          }
        }
      })
    } else if (isOwner && !isOnlyMember) {
      // 管理员但有其他成员 → 提示无法直接退出
      wx.showModal({
        title: '无法退出',
        content: '您是空间管理员，还有' + (space.memberOpenIds.length - 1) + '位成员。请先将管理员身份转让给其他成员后再退出。',
        showCancel: false, confirmText: '知道了'
      })
    } else {
      // 普通成员退出
      wx.showModal({
        title: '退出家庭空间',
        content: '退出后，您创建的门店和菜品将移回私有空间，历史订单将不再可见。确定退出吗？',
        confirmColor: '#FF6B6B',
        success: async function (res) {
          if (res.confirm) {
            wx.showLoading({ title: '退出中...', mask: true })
            try {
              var result = await exitCurrentSpace()
              wx.hideLoading()
              wx.showToast({ title: result.message || '退出成功', icon: 'success' })
              setTimeout(function () { self.loadData() }, 1500)
            } catch (err) {
              wx.hideLoading()
              wx.showToast({ title: err.message || '退出失败', icon: 'none' })
            }
          }
        }
      })
    }
  }
})
