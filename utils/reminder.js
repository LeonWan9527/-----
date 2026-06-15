var engine = require('./cycle-engine')
var parseDate = engine.parseDate
var formatDate = engine.formatDate
var addDays = engine.addDays

var DAYS_OPTIONS = [
  { value: 0, label: '当天' },
  { value: 1, label: '提前1天' },
  { value: 3, label: '提前3天' },
  { value: 7, label: '提前7天' }
]

function buildReminderContent(type, daysBefore) {
  if (type === 'ovulation') {
    return '近期身体可能有变化，记得多照顾自己'
  }
  if (type === 'pill') {
    return '到时间啦，别忘了照顾好自己'
  }

  if (daysBefore === 0) return '今天注意休息哦，不要太劳累啦~'
  if (daysBefore <= 1) return '明天可能需要多休息一下'
  if (daysBefore <= 3) return '过几天可能需要多休息，提前准备哦'
  return '一周后左右可能需要多休息，心中有数就好'
}

function getReminderDate(nextPeriodStart, daysBefore) {
  if (!nextPeriodStart) return null
  var before = typeof daysBefore === 'number' ? daysBefore : 1
  return formatDate(addDays(parseDate(nextPeriodStart), -before))
}

function getReminderHint(daysBefore) {
  var opt = DAYS_OPTIONS.find(function (o) { return o.value === daysBefore })
  return opt ? opt.label : '提前1天'
}

/**
 * 检查今天是否需要发送提醒
 * @param {Array} records 经期记录
 * @param {Object} settings 用户设置
 * @param {string} todayStr 今天的日期字符串 YYYY-MM-DD
 * @returns {Object|null} 需要提醒时返回 { type, content, daysBefore }，否则返回 null
 */
function checkTodayReminder(records, settings, todayStr) {
  if (!settings.periodReminder && !settings.ovulationReminder) return null

  var prediction = engine.predictNextPeriod(
    records,
    settings.customCycleLength,
    settings.customPeriodLength
  )
  if (!prediction) return null

  var daysBefore = typeof settings.reminderDaysBefore === 'number' ? settings.reminderDaysBefore : 1
  var reminderDate = getReminderDate(prediction.start, daysBefore)

  if (reminderDate === todayStr) {
    return {
      type: 'period',
      content: buildReminderContent('period', daysBefore),
      daysBefore: daysBefore
    }
  }

  return null
}

module.exports = {
  DAYS_OPTIONS: DAYS_OPTIONS,
  buildReminderContent: buildReminderContent,
  getReminderDate: getReminderDate,
  getReminderHint: getReminderHint,
  checkTodayReminder: checkTodayReminder
}
