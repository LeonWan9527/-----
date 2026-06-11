const { getData } = require('../../../utils/storage')
const { buildPeriodSessions } = require('../../../utils/cycle-engine')

const FLOW_LABELS = { 0: '点滴', 1: '少量', 2: '中量', 3: '大量' }
const PAIN_LABELS = { 0: '无', 1: '轻微', 2: '明显', 3: '强烈' }
const MOOD_LABELS = { 0: '开心', 1: '平静', 2: '低落', 3: '烦躁' }

Page({
  data: {
    records: []
  },

  async onShow() {
    const records = await getData()
    const sessions = buildPeriodSessions(records)
      .sort((a, b) => b.start.localeCompare(a.start))
      .map(session => {
        const notedDay = [...session.days].reverse().find(item => item.note)
        return {
          id: session.id,
          rangeLabel: session.length > 1 ? `${session.start} ~ ${session.end}` : session.start,
          lengthLabel: `共 ${session.length} 天`,
          note: notedDay ? notedDay.note : `本次记录 ${session.length} 天`,
          flowLabel: FLOW_LABELS[session.maxFlow] || '中量',
          painLabel: PAIN_LABELS[session.maxPain] || '无',
          moodLabel: MOOD_LABELS[session.lastMood] || '平静'
        }
      })

    this.setData({ records: sessions })
  }
})
