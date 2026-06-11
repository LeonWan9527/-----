function parseDate(dateStr) {
  const parts = String(dateStr || '').split('-').map(Number)
  const date = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1)
  date.setHours(0, 0, 0, 0)
  return date
}

function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function cloneDate(date) {
  return new Date(date.getTime())
}

function addDays(date, days) {
  const next = cloneDate(date)
  next.setDate(next.getDate() + days)
  return next
}

function daysBetween(date1, date2) {
  const d1 = typeof date1 === 'string' ? parseDate(date1) : cloneDate(date1)
  const d2 = typeof date2 === 'string' ? parseDate(date2) : cloneDate(date2)
  d1.setHours(0, 0, 0, 0)
  d2.setHours(0, 0, 0, 0)
  return Math.round((d2 - d1) / (1000 * 60 * 60 * 24))
}

function generateUUID() {
  return 'xxxx-xxxx-xxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16))
}

function buildDailyEntry(base) {
  return {
    id: base.id || generateUUID(),
    date: base.date,
    flow: typeof base.flow === 'number' ? base.flow : 2,
    pain: typeof base.pain === 'number' ? base.pain : 0,
    mood: typeof base.mood === 'number' ? base.mood : 1,
    note: base.note || '',
    createdAt: base.createdAt || new Date().toISOString(),
    updatedAt: base.updatedAt || new Date().toISOString()
  }
}

function expandPeriodRecordToDailyEntries(record) {
  if (!record || !record.start || !record.end) return []

  const entries = []
  let cursor = parseDate(record.start)
  const end = parseDate(record.end)

  while (cursor <= end) {
    entries.push(buildDailyEntry({
      date: formatDate(cursor),
      flow: record.flow,
      pain: record.pain,
      mood: record.mood,
      note: record.note,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt
    }))
    cursor = addDays(cursor, 1)
  }

  return entries
}

function normalizeDailyEntries(records) {
  const source = Array.isArray(records) ? records : []
  const allEntries = []

  source.forEach(record => {
    if (!record) return

    if (record.date) {
      allEntries.push(buildDailyEntry(record))
      return
    }

    if (record.start && record.end) {
      expandPeriodRecordToDailyEntries(record).forEach(entry => {
        allEntries.push(entry)
      })
    }
  })

  const entryMap = {}
  allEntries.forEach(entry => {
    const previous = entryMap[entry.date]
    if (!previous) {
      entryMap[entry.date] = entry
      return
    }

    entryMap[entry.date] = {
      ...previous,
      ...entry,
      id: previous.id || entry.id || generateUUID(),
      date: entry.date,
      createdAt: previous.createdAt || entry.createdAt,
      updatedAt: entry.updatedAt || previous.updatedAt || new Date().toISOString()
    }
  })

  return Object.values(entryMap).sort((a, b) => a.date.localeCompare(b.date))
}

function createDailyEntries(startDate, duration, detail) {
  const safeDuration = Math.max(1, Math.min(10, Number(duration) || 1))
  const start = parseDate(startDate)
  const entries = []

  for (let i = 0; i < safeDuration; i++) {
    entries.push(buildDailyEntry({
      date: formatDate(addDays(start, i)),
      flow: detail.flow,
      pain: detail.pain,
      mood: detail.mood,
      note: detail.note
    }))
  }

  return entries
}

function upsertDailyEntries(existingEntries, incomingEntries) {
  const entryMap = {}

  normalizeDailyEntries(existingEntries).forEach(entry => {
    entryMap[entry.date] = entry
  })

  normalizeDailyEntries(incomingEntries).forEach(entry => {
    const previous = entryMap[entry.date]
    entryMap[entry.date] = {
      ...(previous || {}),
      ...entry,
      id: entry.id || (previous ? previous.id : generateUUID()),
      date: entry.date,
      createdAt: previous ? previous.createdAt : entry.createdAt,
      updatedAt: entry.updatedAt || new Date().toISOString()
    }
  })

  return Object.values(entryMap).sort((a, b) => a.date.localeCompare(b.date))
}

function finalizeSession(session) {
  const length = session.days.length
  const maxFlow = session.days.reduce((max, item) => Math.max(max, item.flow), 0)
  const maxPain = session.days.reduce((max, item) => Math.max(max, item.pain), 0)
  const lastMood = session.days[length - 1].mood

  return {
    id: session.id,
    start: session.start,
    end: session.end,
    length,
    days: session.days,
    maxFlow,
    maxPain,
    lastMood
  }
}

function buildPeriodSessions(entries) {
  const normalized = normalizeDailyEntries(entries)
  if (!normalized.length) return []

  const sessions = []
  let current = null

  normalized.forEach(entry => {
    if (!current) {
      current = {
        id: `session-${entry.date}`,
        start: entry.date,
        end: entry.date,
        days: [entry]
      }
      return
    }

    if (daysBetween(current.end, entry.date) === 1) {
      current.end = entry.date
      current.days.push(entry)
      return
    }

    sessions.push(finalizeSession(current))
    current = {
      id: `session-${entry.date}`,
      start: entry.date,
      end: entry.date,
      days: [entry]
    }
  })

  if (current) {
    sessions.push(finalizeSession(current))
  }

  return sessions
}

function getDailyEntryByDate(entries, dateStr) {
  return normalizeDailyEntries(entries).find(entry => entry.date === dateStr) || null
}

function getSessionByDate(entries, dateStr) {
  return buildPeriodSessions(entries).find(session => dateStr >= session.start && dateStr <= session.end) || null
}

function getCycleLengths(entries) {
  const sessions = buildPeriodSessions(entries)
  const cycles = []

  for (let i = 1; i < sessions.length; i++) {
    const diff = daysBetween(sessions[i - 1].start, sessions[i].start)
    if (diff >= 15 && diff <= 50) {
      cycles.push(diff)
    }
  }

  return cycles
}

function getPeriodLengths(entries) {
  return buildPeriodSessions(entries)
    .map(session => session.length)
    .filter(length => length >= 1 && length <= 15)
}

function calculateStdDev(arr) {
  if (arr.length < 2) return 0

  const mean = arr.reduce((sum, value) => sum + value, 0) / arr.length
  const variance = arr
    .map(value => Math.pow(value - mean, 2))
    .reduce((sum, value) => sum + value, 0) / arr.length

  return Math.sqrt(variance)
}

function average(arr, fallback) {
  if (!arr.length) return fallback
  return Math.round(arr.reduce((sum, value) => sum + value, 0) / arr.length)
}

function assessRegularity(entries) {
  const cycles = getCycleLengths(entries)
  if (cycles.length < 2) {
    return { isRegular: false, stdDev: 0, confidence: 30 }
  }

  const stdDev = calculateStdDev(cycles)
  const isRegular = stdDev < 3
  let confidence = 55 + Math.min(cycles.length * 5, 20) - stdDev * 5
  confidence = Math.max(20, Math.min(95, Math.round(confidence)))

  return { isRegular, stdDev, confidence }
}

function getWeightedAverageCycle(entries, customCycleLength) {
  if (customCycleLength >= 21 && customCycleLength <= 35) {
    return customCycleLength
  }

  const cycles = getCycleLengths(entries)
  if (!cycles.length) return 28
  if (cycles.length < 3) return average(cycles, 28)

  let weightedSum = 0
  let totalWeight = 0
  cycles.forEach((cycle, index) => {
    const weight = index + 1
    weightedSum += cycle * weight
    totalWeight += weight
  })

  return Math.round(weightedSum / totalWeight)
}

function getWeightedAveragePeriodLength(entries, customPeriodLength) {
  if (customPeriodLength >= 1 && customPeriodLength <= 10) {
    return customPeriodLength
  }
  return average(getPeriodLengths(entries), 5)
}

function predictNextPeriod(entries, customCycleLength, customPeriodLength) {
  const sessions = buildPeriodSessions(entries)
  if (!sessions.length) return null

  const lastSession = sessions[sessions.length - 1]
  const cycleLength = getWeightedAverageCycle(entries, customCycleLength)
  const periodLength = getWeightedAveragePeriodLength(entries, customPeriodLength)
  const regularity = assessRegularity(entries)
  const nextStart = addDays(parseDate(lastSession.start), cycleLength)
  const nextEnd = addDays(nextStart, periodLength - 1)

  return {
    start: formatDate(nextStart),
    end: formatDate(nextEnd),
    cycleLength,
    periodLength,
    confidence: regularity.confidence,
    regularity
  }
}

function calculateFertility(entries, customCycleLength, customPeriodLength) {
  const prediction = predictNextPeriod(entries, customCycleLength, customPeriodLength)
  if (!prediction) return null

  const ovulationDate = addDays(parseDate(prediction.start), -14)
  return {
    ovulation: formatDate(ovulationDate),
    fertileWindow: {
      start: formatDate(addDays(ovulationDate, -5)),
      end: formatDate(addDays(ovulationDate, 1))
    }
  }
}

function getCurrentPhase(entries, customCycleLength, customPeriodLength, todayStr) {
  const normalized = normalizeDailyEntries(entries)
  const todayLabel = todayStr || formatDate(new Date())

  if (!normalized.length) {
    return {
      phase: 'unknown',
      dayLabel: '开始记录后会更懂你',
      daysToNext: 0,
      confidence: 0
    }
  }

  const todayEntry = getDailyEntryByDate(normalized, todayLabel)
  const currentSession = getSessionByDate(normalized, todayLabel)
  const prediction = predictNextPeriod(normalized, customCycleLength, customPeriodLength)
  const fertility = calculateFertility(normalized, customCycleLength, customPeriodLength)
  const today = parseDate(todayLabel)
  const daysToNext = prediction ? Math.max(0, daysBetween(today, parseDate(prediction.start))) : 0

  if (todayEntry && currentSession) {
    const dayNumber = daysBetween(currentSession.start, todayLabel) + 1
    return {
      phase: 'period',
      dayLabel: `经期第${dayNumber}天`,
      daysToNext,
      confidence: prediction ? prediction.confidence : 0
    }
  }

  if (!prediction) {
    return {
      phase: 'unknown',
      dayLabel: '记录 2 次以上会更准确',
      daysToNext: 0,
      confidence: 0
    }
  }

  if (fertility) {
    const ovulationDate = parseDate(fertility.ovulation)
    const fertileStart = parseDate(fertility.fertileWindow.start)
    const fertileEnd = parseDate(fertility.fertileWindow.end)

    if (formatDate(today) === fertility.ovulation) {
      return {
        phase: 'ovulation',
        dayLabel: '今天可能处于排卵日',
        daysToNext,
        confidence: prediction.confidence
      }
    }

    if (today >= fertileStart && today <= fertileEnd) {
      const offset = Math.abs(daysBetween(today, ovulationDate))
      return {
        phase: 'ovulation',
        dayLabel: `排卵期，距排卵${offset}天`,
        daysToNext,
        confidence: prediction.confidence
      }
    }
  }

  const sessions = buildPeriodSessions(normalized)
  const lastSession = sessions[sessions.length - 1]
  const midpoint = addDays(parseDate(lastSession.end), 7)

  if (today <= midpoint) {
    return {
      phase: 'follicular',
      dayLabel: '卵泡期，身体在慢慢恢复',
      daysToNext,
      confidence: prediction.confidence
    }
  }

  return {
    phase: 'luteal',
    dayLabel: `黄体期，距下次经期约${daysToNext}天`,
    daysToNext,
    confidence: prediction.confidence
  }
}

function getCalendarMarks(entries, year, month, customCycleLength, customPeriodLength) {
  const marks = {}
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`
  const normalized = normalizeDailyEntries(entries)

  normalized.forEach(entry => {
    if (!entry.date.startsWith(monthPrefix)) return
    marks[entry.date] = {
      type: 'period-recorded',
      flowLevel: typeof entry.flow === 'number' ? entry.flow : 2
    }
  })

  const prediction = predictNextPeriod(normalized, customCycleLength, customPeriodLength)
  if (prediction) {
    let cursor = parseDate(prediction.start)
    const end = parseDate(prediction.end)

    while (cursor <= end) {
      const dateStr = formatDate(cursor)
      if (dateStr.startsWith(monthPrefix) && !marks[dateStr]) {
        marks[dateStr] = {
          type: 'period-predicted'
        }
      }
      cursor = addDays(cursor, 1)
    }
  }

  const todayStr = formatDate(new Date())
  if (todayStr.startsWith(monthPrefix)) {
    const currentMark = marks[todayStr] || {}
    marks[todayStr] = {
      ...currentMark,
      today: true,
      type: currentMark.type || 'today'
    }
  }

  return marks
}

function getCycleTrends(entries, months) {
  const sessions = buildPeriodSessions(entries)
  if (sessions.length < 2) return []

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - (months || 6))
  cutoff.setHours(0, 0, 0, 0)

  return sessions.slice(1)
    .map((session, index) => ({
      date: session.start,
      month: session.start.slice(0, 7),
      length: daysBetween(sessions[index].start, session.start)
    }))
    .filter(item => item.length >= 15 && item.length <= 50)
    .filter(item => parseDate(item.date) >= cutoff)
}

function getMonthlyRecordSummary(entries, months) {
  const normalized = normalizeDailyEntries(entries)
  if (!normalized.length) return []

  const sessionMap = {}
  buildPeriodSessions(normalized).forEach(session => {
    session.days.forEach(day => {
      sessionMap[day.date] = session.id
    })
  })

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - ((months || 6) - 1))
  cutoff.setDate(1)
  cutoff.setHours(0, 0, 0, 0)

  const monthMap = {}
  normalized.forEach(entry => {
    const date = parseDate(entry.date)
    if (date < cutoff) return

    const month = entry.date.slice(0, 7)
    if (!monthMap[month]) {
      monthMap[month] = {
        month,
        totalDays: 0,
        sessionIds: {},
        maxFlow: 0
      }
    }

    monthMap[month].totalDays += 1
    monthMap[month].sessionIds[sessionMap[entry.date] || entry.date] = true
    monthMap[month].maxFlow = Math.max(monthMap[month].maxFlow, entry.flow || 0)
  })

  return Object.values(monthMap)
    .sort((a, b) => b.month.localeCompare(a.month))
    .map(item => ({
      month: item.month,
      totalDays: item.totalDays,
      recordCount: Object.keys(item.sessionIds).length,
      maxFlow: item.maxFlow
    }))
}

function getStatisticsSummary(entries, customCycleLength, customPeriodLength) {
  const sessions = buildPeriodSessions(entries)
  const cycles = getCycleLengths(entries)
  const regularity = assessRegularity(entries)

  return {
    totalRecords: sessions.length,
    totalDays: normalizeDailyEntries(entries).length,
    avgCycle: getWeightedAverageCycle(entries, customCycleLength),
    avgPeriodLength: getWeightedAveragePeriodLength(entries, customPeriodLength),
    shortestCycle: cycles.length ? Math.min.apply(null, cycles) : 0,
    longestCycle: cycles.length ? Math.max.apply(null, cycles) : 0,
    regularityLabel: regularity.isRegular ? '较规律' : '有波动',
    confidence: regularity.confidence
  }
}

function getNextReminderDate(entries, customCycleLength, customPeriodLength) {
  const prediction = predictNextPeriod(entries, customCycleLength, customPeriodLength)
  if (!prediction) return null
  return formatDate(addDays(parseDate(prediction.start), -1))
}

function findRecordByDate(entries, dateStr) {
  return getDailyEntryByDate(entries, dateStr)
}

module.exports = {
  parseDate,
  formatDate,
  cloneDate,
  addDays,
  daysBetween,
  generateUUID,
  buildDailyEntry,
  expandPeriodRecordToDailyEntries,
  normalizeDailyEntries,
  createDailyEntries,
  upsertDailyEntries,
  buildPeriodSessions,
  getSessionByDate,
  getDailyEntryByDate,
  findRecordByDate,
  getCycleLengths,
  getPeriodLengths,
  calculateStdDev,
  assessRegularity,
  getWeightedAverageCycle,
  getWeightedAveragePeriodLength,
  predictNextPeriod,
  calculateFertility,
  getCurrentPhase,
  getCalendarMarks,
  getCycleTrends,
  getMonthlyRecordSummary,
  getStatisticsSummary,
  getNextReminderDate
}
