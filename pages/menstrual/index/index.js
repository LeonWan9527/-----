const { getData, saveData, getSettings } = require('../../../utils/storage')
const {
  getCurrentPhase,
  getCalendarMarks,
  predictNextPeriod,
  parseDate,
  daysBetween,
  findRecordByDate,
  getSessionByDate,
  createDailyEntries,
  upsertDailyEntries
} = require('../../../utils/cycle-engine')

Page({
  data: {
    year: 0,
    month: 0,
    records: [],
    marks: {},
    phase: 'unknown',
    dayLabel: '开始记录后会更懂你',
    daysToNext: 0,
    showRecord: false,
    currentRecord: null,
    currentSession: null,
    selectedDate: ''
  },

  async onLoad() {
    const now = new Date()
    this.setData({
      year: now.getFullYear(),
      month: now.getMonth() + 1
    })
    await this.loadData()
  },

  async onShow() {
    await this.loadData()
  },

  async loadData() {
    const records = await getData()
    const settings = await getSettings()
    const { year, month } = this.data
    const marks = getCalendarMarks(records, year, month, settings.customCycleLength, settings.customPeriodLength)
    const phaseInfo = getCurrentPhase(records, settings.customCycleLength, settings.customPeriodLength)
    const prediction = predictNextPeriod(records, settings.customCycleLength, settings.customPeriodLength)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    this.setData({
      records,
      marks,
      phase: phaseInfo.phase,
      dayLabel: phaseInfo.dayLabel,
      daysToNext: prediction ? Math.max(0, daysBetween(today, parseDate(prediction.start))) : 0
    })
  },

  onDayClick(e) {
    const { date } = e.detail
    const record = findRecordByDate(this.data.records, date)
    const session = getSessionByDate(this.data.records, date)

    this.setData({
      selectedDate: date,
      currentRecord: record ? { ...record } : null,
      currentSession: session ? {
        start: session.start,
        end: session.end,
        length: session.length,
        currentDay: daysBetween(session.start, date) + 1
      } : null,
      showRecord: true
    })
  },

  async onRecordSave(e) {
    const { record } = e.detail
    let nextRecords = this.data.records
    let toastTitle = '记录好了'

    if (record.id) {
      nextRecords = upsertDailyEntries(this.data.records, [{
        ...record,
        updatedAt: new Date().toISOString()
      }])
      toastTitle = '已更新当天'
    } else {
      const draftEntries = createDailyEntries(record.date, record.duration, record)
      const newEntries = draftEntries.filter(item => !findRecordByDate(this.data.records, item.date))

      if (!newEntries.length) {
        wx.showToast({ title: '这些日期已记录', icon: 'none' })
        return
      }

      nextRecords = upsertDailyEntries(this.data.records, newEntries)
      toastTitle = newEntries.length > 1 ? `已补记${newEntries.length}天` : '记录好了'
    }

    await saveData(nextRecords)
    this.setData({
      showRecord: false,
      currentRecord: null,
      currentSession: null
    })
    await this.loadData()
    wx.vibrateShort({ type: 'light' })
    wx.showToast({ title: toastTitle, icon: 'success' })
  },

  async onRecordDelete(e) {
    const { id } = e.detail
    wx.showModal({
      title: '删除记录',
      content: '确定删除这一天的记录吗？',
      confirmColor: '#FF6B6B',
      success: async res => {
        if (!res.confirm) return
        const records = this.data.records.filter(record => record.id !== id)
        await saveData(records)
        this.setData({
          showRecord: false,
          currentRecord: null,
          currentSession: null
        })
        await this.loadData()
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  async onMonthChange(e) {
    const { year, month } = e.detail
    this.setData({ year, month })
    await this.updateMarks()
  },

  async updateMarks() {
    const settings = await getSettings()
    const { records, year, month } = this.data
    const marks = getCalendarMarks(records, year, month, settings.customCycleLength, settings.customPeriodLength)
    this.setData({ marks })
  },

  closeRecord() {
    this.setData({
      showRecord: false,
      currentRecord: null,
      currentSession: null
    })
  },

  goToHistory() {
    wx.navigateTo({ url: '/pages/menstrual/history/history' })
  },

  goToChart() {
    wx.navigateTo({ url: '/pages/menstrual/chart/chart' })
  },

  goToSettings() {
    wx.navigateTo({ url: '/pages/menstrual/settings/settings' })
  }
})
