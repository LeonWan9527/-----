const { getSettings, saveSettings, clearAllData } = require('../../../utils/storage')

Page({
  data: {
    customCycleLength: 28,
    customPeriodLength: 5,
    periodReminder: true,
    ovulationReminder: false,
    lockEnabled: false
  },

  async onLoad() {
    await this.loadSettings()
  },

  async loadSettings() {
    const settings = await getSettings()
    this.setData({
      customCycleLength: settings.customCycleLength,
      customPeriodLength: settings.customPeriodLength,
      periodReminder: settings.periodReminder,
      ovulationReminder: settings.ovulationReminder,
      lockEnabled: settings.lockEnabled
    })
  },

  onCycleInput(e) {
    this.setData({
      customCycleLength: Number(e.detail.value) || 28
    })
  },

  onPeriodInput(e) {
    this.setData({
      customPeriodLength: Number(e.detail.value) || 5
    })
  },

  async onReminderChange(e) {
    this.setData({ periodReminder: e.detail.value })
    await this.saveCurrentSettings()
  },

  async onOvulationChange(e) {
    this.setData({ ovulationReminder: e.detail.value })
    await this.saveCurrentSettings()
  },

  async saveCurrentSettings() {
    await saveSettings({
      customCycleLength: this.data.customCycleLength,
      customPeriodLength: this.data.customPeriodLength,
      periodReminder: this.data.periodReminder,
      ovulationReminder: this.data.ovulationReminder,
      lockEnabled: this.data.lockEnabled
    })
  },

  async saveNumbers() {
    await this.saveCurrentSettings()
    wx.showToast({ title: '已保存' })
  },

  clearData() {
    wx.showModal({
      title: '清除记录',
      content: '确定清除”宝宝不难受”的所有本地记录吗？',
      confirmColor: '#FF6B6B',
      success: async res => {
        if (!res.confirm) return
        await clearAllData()
        await this.loadSettings()
        wx.showToast({ title: '已清除' })
      }
    })
  },

  goToLock() {
    wx.navigateTo({ url: '/pages/menstrual/lock/lock' })
  }
})
