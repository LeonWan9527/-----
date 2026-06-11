const { getSettings, saveSettings } = require('../../../utils/storage')

Page({
  data: {
    hasLock: false,
    isSettingUp: false,
    password: '',
    confirmPassword: '',
    inputPassword: '',
    errorMsg: '',
    errorCount: 0,
    lockedUntil: 0
  },

  async onShow() {
    const settings = await getSettings()
    const hasLock = !!(settings.lockEnabled && settings.lockPassword)
    this.setData({ hasLock, isSettingUp: !hasLock })
    if (hasLock) {
      this.tryBiometricAuth()
    }
  },

  async tryBiometricAuth() {
    // 仅在真机上尝试生物认证，模拟器上直接跳过
    try {
      const sysInfo = wx.getSystemInfoSync()
      if (sysInfo.platform === 'devtools') return
    } catch (e) { return }

    try {
      const res = await Promise.race([
        wx.startSoterAuthentication({
          requestAuthModes: ['fingerPrint', 'facial'],
          challenge: 'verify_menstrual_lock',
          authContent: '验证身份以解锁宝宝不难受'
        }),
        new Promise((_, reject) => setTimeout(function() { reject(new Error('timeout')) }, 5000))
      ])
      if (res && res.authMode) {
        this.unlock()
      }
    } catch (e) {
      // 生物认证失败或超时，用户手动输入密码
    }
  },

  unlock() {
    const pages = getCurrentPages()
    const prevPage = pages[pages.length - 2]
    if (prevPage) {
      prevPage.setData({ lockVerified: true })
    }
    wx.navigateBack()
  },

  onPasswordInput(e) {
    const value = e.detail.value.replace(/\D/g, '').slice(0, 4)
    if (this.data.isSettingUp) {
      this.setData({ password: value, errorMsg: '' })
    } else {
      this.setData({ inputPassword: value, errorMsg: '' })
    }
  },

  onConfirmPasswordInput(e) {
    this.setData({ confirmPassword: e.detail.value.replace(/\D/g, '').slice(0, 4), errorMsg: '' })
  },

  async setPassword() {
    const { password, confirmPassword } = this.data
    if (password.length !== 4) {
      this.setData({ errorMsg: '请设置4位数字密码' })
      return
    }
    if (password !== confirmPassword) {
      this.setData({ errorMsg: '两次密码不一致' })
      return
    }
    await saveSettings({ lockEnabled: true, lockPassword: password })
    wx.showToast({ title: '密码已设置', icon: 'success' })
    wx.navigateBack()
  },

  verifyPassword() {
    const now = Date.now()
    if (now < this.data.lockedUntil) {
      const remain = Math.ceil((this.data.lockedUntil - now) / 1000)
      this.setData({ errorMsg: `请等待 ${remain} 秒后再试` })
      return
    }

    const settings = wx.getStorageSync('comfort_cycle_settings') || {}
    if (this.data.inputPassword === settings.lockPassword) {
      this.unlock()
    } else {
      const count = this.data.errorCount + 1
      const lockedUntil = count >= 5 ? now + 30000 : 0
      this.setData({
        errorCount: count,
        errorMsg: count >= 5 ? '已锁定30秒' : `密码错误，还剩 ${5 - count} 次机会`,
        lockedUntil,
        inputPassword: ''
      })
      if (count >= 5) {
        setTimeout(() => {
          this.setData({ errorCount: 0, lockedUntil: 0, errorMsg: '' })
        }, 30000)
      }
    }
  },

  goBack() {
    wx.navigateBack()
  },

  async disableLock() {
    wx.showModal({
      title: '关闭密码锁',
      content: '关闭后将不再需要密码即可进入，确定吗？',
      confirmColor: '#FF6B6B',
      success: async res => {
        if (!res.confirm) return
        await saveSettings({ lockEnabled: false, lockPassword: '' })
        wx.showToast({ title: '密码锁已关闭', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 800)
      }
    })
  }
})
