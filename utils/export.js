const { normalizeDailyEntries } = require('./cycle-engine')

const flowMap = { 0: '点滴', 1: '少量', 2: '中量', 3: '大量' }
const painMap = { 0: '无', 1: '轻微', 2: '明显', 3: '强烈' }
const moodMap = { 0: '开心', 1: '平静', 2: '低落', 3: '烦躁' }

const flowReverseMap = { 点滴: 0, 少量: 1, 中量: 2, 大量: 3 }
const painReverseMap = { 无: 0, 轻微: 1, 明显: 2, 强烈: 3 }
const moodReverseMap = { 开心: 0, 平静: 1, 低落: 2, 烦躁: 3 }

function escapeCSVValue(value) {
  const text = String(value == null ? '' : value)
  return `"${text.replace(/"/g, '""')}"`
}

function parseCSVLine(line) {
  const columns = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    const next = line[i + 1]

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      columns.push(current)
      current = ''
      continue
    }

    current += char
  }

  columns.push(current)
  return columns
}

function parseLevel(rawValue, mapping, fallback) {
  if (rawValue == null || rawValue === '') return fallback
  if (/^\d+$/.test(rawValue)) return Number(rawValue)
  return Object.prototype.hasOwnProperty.call(mapping, rawValue) ? mapping[rawValue] : fallback
}

function exportToCSV(records) {
  const normalized = normalizeDailyEntries(records)
  const header = '日期,流量,痛经,情绪,备注,创建时间,更新时间\n'
  const rows = normalized.map(record => (
    [
      record.date,
      flowMap[record.flow] || '中量',
      painMap[record.pain] || '无',
      moodMap[record.mood] || '平静',
      escapeCSVValue(record.note || ''),
      record.createdAt || '',
      record.updatedAt || ''
    ].join(',')
  ))

  return header + rows.join('\n')
}

function exportToJSON(records, settings) {
  return JSON.stringify({
    version: '3.0',
    exportTime: new Date().toISOString(),
    records: normalizeDailyEntries(records || []),
    settings: settings || {}
  }, null, 2)
}

function importFromJSON(content) {
  try {
    const parsed = JSON.parse(content || '')
    return Array.isArray(parsed.records) ? parsed : null
  } catch (error) {
    return null
  }
}

function importFromCSV(content) {
  const lines = String(content || '').split(/\r?\n/).filter(Boolean)
  if (lines.length < 2) return []

  return normalizeDailyEntries(lines.slice(1).map(line => {
    const columns = parseCSVLine(line)
    return {
      date: columns[0] ? columns[0].trim() : '',
      flow: parseLevel(columns[1] ? columns[1].trim() : '', flowReverseMap, 2),
      pain: parseLevel(columns[2] ? columns[2].trim() : '', painReverseMap, 0),
      mood: parseLevel(columns[3] ? columns[3].trim() : '', moodReverseMap, 1),
      note: columns[4] ? columns[4].trim() : '',
      createdAt: columns[5] ? columns[5].trim() : '',
      updatedAt: columns[6] ? columns[6].trim() : ''
    }
  }).filter(record => record.date))
}

module.exports = {
  exportToCSV,
  exportToJSON,
  importFromCSV,
  importFromJSON
}
