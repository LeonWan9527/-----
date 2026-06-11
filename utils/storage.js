const { STORAGE_MODE, STORAGE_KEYS, setLastSyncTime } = require('./config')
const { normalizeDailyEntries } = require('./cycle-engine')

function getDefaultSettings() {
  return {
    storageMode: STORAGE_MODE.LOCAL,
    customCycleLength: 28,
    customPeriodLength: 5,
    periodReminder: true,
    ovulationReminder: false,
    pillReminder: {
      enabled: false,
      time: '21:00'
    },
    lockEnabled: false
  }
}

function getLocalData() {
  try {
    const raw = wx.getStorageSync(STORAGE_KEYS.DATA) || []
    const normalized = normalizeDailyEntries(raw)
    if (JSON.stringify(raw) !== JSON.stringify(normalized)) {
      saveLocalData(normalized)
    }
    return normalized
  } catch (error) {
    return []
  }
}

function saveLocalData(records) {
  try {
    wx.setStorageSync(STORAGE_KEYS.DATA, normalizeDailyEntries(records))
    return true
  } catch (error) {
    return false
  }
}

function getLocalSettings() {
  try {
    const saved = wx.getStorageSync(STORAGE_KEYS.SETTINGS) || {}
    return { ...getDefaultSettings(), ...saved }
  } catch (error) {
    return getDefaultSettings()
  }
}

function saveLocalSettings(settings) {
  try {
    const safeSettings = { ...getDefaultSettings(), ...settings }
    wx.setStorageSync(STORAGE_KEYS.SETTINGS, safeSettings)
    return true
  } catch (error) {
    return false
  }
}

async function getData() {
  return getLocalData()
}

async function saveData(records) {
  return saveLocalData(records)
}

async function getSettings() {
  return getLocalSettings()
}

async function saveSettings(settings) {
  return saveLocalSettings(settings)
}

async function syncToCloud() {
  setLastSyncTime(new Date().toISOString())
  return false
}

async function downloadFromCloud() {
  return false
}

async function clearAllData() {
  saveLocalData([])
  saveLocalSettings(getDefaultSettings())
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
