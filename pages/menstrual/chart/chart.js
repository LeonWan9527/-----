const { getData, getSettings } = require('../../../utils/storage')
const { getCycleTrends, getStatisticsSummary, getMonthlyRecordSummary } = require('../../../utils/cycle-engine')

Page({
  data: {
    summary: null,
    trends: [],
    monthSummary: []
  },

  async onShow() {
    const [records, settings] = await Promise.all([getData(), getSettings()])
    const summary = getStatisticsSummary(records, settings.customCycleLength, settings.customPeriodLength)
    const trends = getCycleTrends(records)
    const monthSummary = getMonthlyRecordSummary(records)
    this.setData({ summary, trends, monthSummary })
  }
})
