const { STORAGE_MODE, STORAGE_KEYS, setLastSyncTime } = require('./config')
const { normalizeDailyEntries, predictNextPeriod, parseDate, formatDate, addDays } = require('./cycle-engine')

function getDefaultSettings() {
  return {
    storageMode: STORAGE_MODE.LOCAL,
    customCycleLength: 28,
    customPeriodLength: 5,
    periodReminder: true,
    reminderDaysBefore: 1,
    reminderTime: '08:00',
    ovulationReminder: false,
    pillReminder: {
      enabled: false,
      time: '21:00'
    }
  }
}

// ===== 本地存储（始终作为缓存和离线兜底） =====

function getLocalData() {
  try {
    var raw = wx.getStorageSync(STORAGE_KEYS.DATA) || []
    var normalized = normalizeDailyEntries(raw)
    if (JSON.stringify(raw) !== JSON.stringify(normalized)) {
      saveLocalData(normalized)
    }
    return normalized
  } catch (e) {
    return []
  }
}

function saveLocalData(records) {
  try {
    wx.setStorageSync(STORAGE_KEYS.DATA, normalizeDailyEntries(records))
    return true
  } catch (e) {
    return false
  }
}

function getLocalSettings() {
  try {
    var saved = wx.getStorageSync(STORAGE_KEYS.SETTINGS) || {}
    return Object.assign(getDefaultSettings(), saved)
  } catch (e) {
    return getDefaultSettings()
  }
}

function saveLocalSettings(settings) {
  try {
    var safe = Object.assign(getDefaultSettings(), settings)
    wx.setStorageSync(STORAGE_KEYS.SETTINGS, safe)
    return true
  } catch (e) {
    return false
  }
}

// ===== 云端存储（主存储，本地作为缓存兜底） =====

function buildCloudSettings(localSettings) {
  return Object.assign({}, localSettings)
}

/**
 * 计算提醒相关信息：提醒日期 + 预测经期日 + 上一次经期日
 */
function calcReminderInfo(records, settings) {
  var prediction = predictNextPeriod(records, settings.customCycleLength, settings.customPeriodLength)
  if (!prediction || !settings.periodReminder) return null
  var daysBefore = typeof settings.reminderDaysBefore === 'number' ? settings.reminderDaysBefore : 1
  var lastPeriodDate = records.length > 0 ? records[records.length - 1].date || records[records.length - 1].start : ''
  return {
    nextReminderDate: formatDate(addDays(parseDate(prediction.start), -daysBefore)),
    nextPeriodDate: prediction.start,
    lastPeriodDate: lastPeriodDate
  }
}

/**
 * 同步本地数据到云端
 */
async function syncToCloud(records, settings) {
  try {
    var db = wx.cloud.database()
    var cloudRecords = normalizeDailyEntries(records)
    var cloudSettings = buildCloudSettings(settings)
    var reminderInfo = calcReminderInfo(records, settings)
    if (reminderInfo) {
      cloudSettings.nextReminderDate = reminderInfo.nextReminderDate
      cloudSettings.nextPeriodDate = reminderInfo.nextPeriodDate
      cloudSettings.lastPeriodDate = reminderInfo.lastPeriodDate
    }
    cloudSettings._updatedAt = new Date().toISOString()

    // 查询是否已有云端文档
    var existing = await db.collection('menstrual_data').where({}).limit(1).get()

    if (existing.data.length > 0) {
      await db.collection('menstrual_data').doc(existing.data[0]._id).update({
        data: { records: cloudRecords, updatedAt: db.serverDate() }
      })
    } else {
      await db.collection('menstrual_data').add({
        data: { records: cloudRecords, createdAt: db.serverDate(), updatedAt: db.serverDate() }
      })
    }

    // 同步设置
    var existingSettings = await db.collection('menstrual_settings').where({}).limit(1).get()

    if (existingSettings.data.length > 0) {
      await db.collection('menstrual_settings').doc(existingSettings.data[0]._id).update({
        data: { settings: cloudSettings, updatedAt: db.serverDate() }
      })
    } else {
      await db.collection('menstrual_settings').add({
        data: { settings: cloudSettings, createdAt: db.serverDate(), updatedAt: db.serverDate() }
      })
    }

    setLastSyncTime(new Date().toISOString())
    return true
  } catch (e) {
    console.error('syncToCloud 失败', e)
    return false
  }
}

/**
 * 从云端拉取数据
 */
async function downloadFromCloud() {
  try {
    var db = wx.cloud.database()
    var dataRes = await db.collection('menstrual_data').where({}).limit(1).get()
    var settingsRes = await db.collection('menstrual_settings').where({}).limit(1).get()

    if (dataRes.data.length > 0 && dataRes.data[0].records) {
      saveLocalData(dataRes.data[0].records)
    }

    if (settingsRes.data.length > 0 && settingsRes.data[0].settings) {
      saveLocalSettings(settingsRes.data[0].settings)
    }

    setLastSyncTime(new Date().toISOString())
    return true
  } catch (e) {
    console.error('downloadFromCloud 失败', e)
    return false
  }
}

// ===== 统一存储入口（本地优先，云端增强，不阻塞主流程） =====

async function getData() {
  // 始终先返回本地数据，保证秒开
  var localData = getLocalData()

  // 后台尝试云端同步，不阻塞 UI
  try {
    var lastSync = wx.getStorageSync(STORAGE_KEYS.LAST_SYNC) || null
    if (!lastSync || Date.now() - new Date(lastSync).getTime() > 5 * 60 * 1000) {
      downloadFromCloud().catch(function () {})
    }
  } catch (e) { /* 静默 */ }

  return localData
}

async function saveData(records) {
  saveLocalData(records)
  // 后台同步到云端，不阻塞 UI
  var settings = getLocalSettings()
  syncToCloud(records, settings).catch(function () {})
  return true
}

async function getSettings() {
  return getLocalSettings()
}

async function saveSettings(settings) {
  saveLocalSettings(settings)

  // 后台同步到云端
  var records = getLocalData()
  syncToCloud(records, settings).catch(function () {})
  return true
}

async function clearAllData() {
  saveLocalData([])
  saveLocalSettings(getDefaultSettings())

  // 清除云端数据
  try {
    var db = wx.cloud.database()
    var dataRes = await db.collection('menstrual_data').where({}).limit(1).get()
    if (dataRes.data.length > 0) {
      await db.collection('menstrual_data').doc(dataRes.data[0]._id).remove()
    }
    var settingsRes = await db.collection('menstrual_settings').where({}).limit(1).get()
    if (settingsRes.data.length > 0) {
      await db.collection('menstrual_settings').doc(settingsRes.data[0]._id).remove()
    }
  } catch (e) {
    // 云端清除失败不阻塞
  }
  return true
}

module.exports = {
  getData,
  saveData,
  getSettings,
  saveSettings,
  getLocalData,
  saveLocalData,
  getLocalSettings,
  saveLocalSettings,
  getDefaultSettings,
  syncToCloud,
  downloadFromCloud,
  clearAllData
}
