const { getSettings, saveSettings, clearAllData, getData, saveData, syncToCloud } = require('../../../utils/storage')
const { exportToCSV, exportToJSON, importFromCSV, importFromJSON } = require('../../../utils/export')
const { DAYS_OPTIONS, getReminderHint } = require('../../../utils/reminder')

const REMINDER_TEMPLATE_ID = 'c2rIyr3xXKzmzweB56ikByeaDUX8DoDcxLwWaKmLhQE'

Page({
  data: {
    customCycleLength: 28,
    customPeriodLength: 5,
    periodReminder: true,
    reminderDaysBefore: 1,
    reminderDaysIndex: 1,
    reminderHint: '提前1天',
    reminderTime: '08:00',
    ovulationReminder: false
  },

  async onLoad() {
    await this.loadSettings()
  },

  async loadSettings() {
    const settings = await getSettings()
    var daysBefore = settings.reminderDaysBefore || 1
    this.setData({
      customCycleLength: settings.customCycleLength,
      customPeriodLength: settings.customPeriodLength,
      periodReminder: settings.periodReminder,
      reminderDaysBefore: daysBefore,
      reminderDaysIndex: daysBefore === 0 ? 0 : daysBefore === 1 ? 1 : daysBefore === 3 ? 2 : 3,
      reminderHint: getReminderHint(daysBefore),
      reminderTime: settings.reminderTime || '08:00',
      ovulationReminder: settings.ovulationReminder,
    })
  },

  onCycleInput(e) {
    this.setData({ customCycleLength: Number(e.detail.value) || 28 })
  },

  onPeriodInput(e) {
    this.setData({ customPeriodLength: Number(e.detail.value) || 5 })
  },

  async onReminderChange(e) {
    this.setData({ periodReminder: e.detail.value === true || e.detail.value === 'true' })
    await this.saveCurrentSettings()
  },

  async onOvulationChange(e) {
    this.setData({ ovulationReminder: e.detail.value })
    await this.saveCurrentSettings()
  },

  async saveCurrentSettings() {
    var settings = {
      customCycleLength: this.data.customCycleLength,
      customPeriodLength: this.data.customPeriodLength,
      periodReminder: this.data.periodReminder,
      reminderDaysBefore: this.data.reminderDaysBefore,
      reminderTime: this.data.reminderTime,
      ovulationReminder: this.data.ovulationReminder
    }
    await saveSettings(settings)

    // 强制同步到云端，确保定时器能读到最新设置
    var records = await getData()
    var result = await syncToCloud(records, settings)
    if (!result) {
      console.error('云同步失败，设置未上传')
    }
  },

  // ===== 提醒天数选择（picker 返回下标，需转为实际天数） =====
  onDaysBeforeChange(e) {
    var DAYS_VALUES = [0, 1, 3, 7]
    var index = Number(e.detail.value)
    var value = DAYS_VALUES[index]
    this.setData({
      reminderDaysIndex: index,
      reminderDaysBefore: value,
      reminderHint: getReminderHint(value)
    })
    this.saveCurrentSettings()
  },

  // ===== 提醒时间选择 =====
  onReminderTimeChange(e) {
    this.setData({ reminderTime: e.detail.value })
    this.saveCurrentSettings()
  },

  async saveNumbers() {
    await this.saveCurrentSettings()
    wx.showToast({ title: '已保存' })
  },

  // ===== 数据导出 =====
  async exportCSV() {
    const records = await getData()
    if (!records.length) {
      wx.showToast({ title: '暂无记录可导出', icon: 'none' })
      return
    }
    const csv = exportToCSV(records)
    this.copyToClipboard(csv, 'CSV')
  },

  async exportJSON() {
    const records = await getData()
    const settings = await getSettings()
    if (!records.length) {
      wx.showToast({ title: '暂无记录可导出', icon: 'none' })
      return
    }
    const json = exportToJSON(records, settings)
    this.copyToClipboard(json, 'JSON')
  },

  copyToClipboard(content, label) {
    wx.setClipboardData({
      data: content,
      success: function () {
        wx.showToast({ title: label + ' 已复制到剪贴板' })
      },
      fail: function () {
        wx.showToast({ title: '复制失败，请重试', icon: 'none' })
      }
    })
  },

  // ===== 数据导入 =====
  importData() {
    var self = this
    wx.showActionSheet({
      itemList: ['从剪贴板导入 JSON', '从剪贴板导入 CSV'],
      success: function (res) {
        wx.getClipboardData({
          success: function (clipRes) {
            var content = clipRes.data
            if (!content) {
              wx.showToast({ title: '剪贴板为空', icon: 'none' })
              return
            }
            var imported = res.tapIndex === 0
              ? importFromJSON(content)
              : importFromCSV(content)

            if (!imported || (Array.isArray(imported) && !imported.length)) {
              wx.showToast({ title: '无法识别数据格式', icon: 'none' })
              return
            }

            var records = Array.isArray(imported) ? imported : imported.records
            self.doImport(records)
          },
          fail: function () {
            wx.showToast({ title: '读取剪贴板失败', icon: 'none' })
          }
        })
      }
    })
  },

  async doImport(incomingRecords) {
    var existing = await getData()
    var existingDates = {}
    existing.forEach(function (r) { existingDates[r.date] = true })

    var newRecords = incomingRecords.filter(function (r) { return !existingDates[r.date] })
    var skipped = incomingRecords.length - newRecords.length

    if (!newRecords.length) {
      wx.showToast({ title: '所有日期已有记录，无需导入', icon: 'none' })
      return
    }

    var self = this
    wx.showModal({
      title: '导入确认',
      content: '将导入 ' + newRecords.length + ' 条新记录' + (skipped > 0 ? '（跳过 ' + skipped + ' 条已有日期）' : '') + '，确定吗？',
      confirmColor: '#FF6B6B',
      success: async function (res) {
        if (!res.confirm) return
        var merged = existing.concat(newRecords)
        await saveData(merged)
        await self.loadSettings()
        wx.showToast({ title: '已导入 ' + newRecords.length + ' 条' })
      }
    })
  },

  // ===== 提醒订阅 =====
  subscribeReminder() {
    var templateId = REMINDER_TEMPLATE_ID
    wx.requestSubscribeMessage({
      tmplIds: [templateId],
      success: function (res) {
        var status = res[templateId]
        if (status === 'accept') {
          wx.showToast({ title: '已订阅，提醒生效中' })
        } else if (status === 'reject') {
          wx.showToast({ title: '你拒绝了订阅，提醒无法发送', icon: 'none' })
        } else {
          wx.showToast({ title: '未授权，请勾选后点允许', icon: 'none' })
        }
      },
      fail: function () {
        wx.showToast({ title: '订阅失败，可稍后重试', icon: 'none' })
      }
    })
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

})
