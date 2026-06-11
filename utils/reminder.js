const { parseDate, formatDate, addDays } = require('./cycle-engine')

function buildReminderContent(type = 'period') {
  if (type === 'ovulation') {
    return '近期身体可能有变化，记得多照顾自己'
  }
  if (type === 'pill') {
    return '到时间啦，别忘了照顾好自己'
  }
  return '明天可能需要多休息一下'
}

function getReminderDate(nextPeriodStart) {
  if (!nextPeriodStart) return null
  return formatDate(addDays(parseDate(nextPeriodStart), -1))
}

module.exports = {
  buildReminderContent,
  getReminderDate
}
