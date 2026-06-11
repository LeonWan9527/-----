const { getMyFamily, getMyInvites, acceptInvite, rejectInvite, exitFamily, checkUserSpaceStatus } = require('../../utils/family')

Page({
  data: {
    family: null,
    invites: [],
    spaceStatus: null,
    loading: true,
    showInviteInput: false,
    inviteeId: ''
  },

  async onLoad() {
    await this.loadData()
  },

  async onShow() {
    await this.loadData()
  },

  async loadData() {
    this.setData({ loading: true })
    
    try {
      const [family, invites, spaceStatus] = await Promise.all([
        getMyFamily(),
        getMyInvites(),
        checkUserSpaceStatus()
      ])
      
      this.setData({
        family,
        invites,
        spaceStatus,
        loading: false
      })
    } catch (err) {
      this.setData({ loading: false })
      console.error('加载数据失败', err)
    }
  },

  showInvite() {
    this.setData({ showInviteInput: true })
  },

  hideInvite() {
    this.setData({ showInviteInput: false, inviteeId: '' })
  },

  onInviteInput(e) {
    this.setData({ inviteeId: e.detail.value })
  },

  async sendInvite() {
    const { inviteeId } = this.data
    
    if (!inviteeId) {
      wx.showToast({ title: '请输入用户ID', icon: 'none' })
      return
    }
    
    wx.showLoading({ title: '发送中...' })
    
    try {
      const res = await wx.cloud.callFunction({
        name: 'familyInvite',
        data: { inviteeId }
      })
      
      wx.hideLoading()
      
      if (res.result.success) {
        wx.showToast({ title: '邀请已发送', icon: 'success' })
        this.hideInvite()
      } else {
        wx.showToast({ title: res.result.error || '邀请失败', icon: 'none' })
      }
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: '邀请失败', icon: 'none' })
      console.error(err)
    }
  },

  async acceptInvite(e) {
    const inviteId = e.currentTarget.dataset.id
    
    wx.showLoading({ title: '加入中...' })
    
    try {
      const res = await wx.cloud.callFunction({
        name: 'familyJoin',
        data: { inviteId }
      })
      
      wx.hideLoading()
      
      if (res.result.success) {
        wx.showToast({ title: '加入成功', icon: 'success' })
        await this.loadData()
      } else {
        wx.showToast({ title: res.result.error || '加入失败', icon: 'none' })
      }
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: '加入失败', icon: 'none' })
      console.error(err)
    }
  },

  async rejectInvite(e) {
    const inviteId = e.currentTarget.dataset.id
    
    wx.showModal({
      title: '拒绝邀请',
      content: '确定要拒绝这个邀请吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await wx.cloud.callFunction({
              name: 'familyJoin',
              data: { inviteId, action: 'reject' }
            })
            
            wx.showToast({ title: '已拒绝', icon: 'success' })
            await this.loadData()
          } catch (err) {
            wx.showToast({ title: '操作失败', icon: 'none' })
            console.error(err)
          }
        }
      }
    })
  },

  async exitFamily() {
    wx.showModal({
      title: '退出家庭空间',
      content: '退出后，您的门店将移回私有空间。确定退出吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '退出中...' })
          
          try {
            const result = await exitFamily()
            wx.hideLoading()
            
            if (result.解散) {
              wx.showToast({ title: '家庭已解散', icon: 'success' })
            } else {
              wx.showToast({ title: '退出成功', icon: 'success' })
            }
            
            await this.loadData()
          } catch (err) {
            wx.hideLoading()
            wx.showToast({ title: err.message || '退出失败', icon: 'none' })
            console.error(err)
          }
        }
      }
    })
  },

  goToStores() {
    wx.navigateTo({ url: '/pages/stores/stores' })
  }
})
