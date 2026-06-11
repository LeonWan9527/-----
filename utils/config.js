const STORAGE_MODE = {
  LOCAL: 'local',
  CLOUD: 'cloud',
  HYBRID: 'hybrid'
}

const STORAGE_KEYS = {
  DATA: 'comfort_cycle_data',
  SETTINGS: 'comfort_cycle_settings',
  MODE: 'comfort_storage_mode',
  LAST_SYNC: 'comfort_last_sync_time'
}

function getStorageMode() {
  return wx.getStorageSync(STORAGE_KEYS.MODE) || STORAGE_MODE.LOCAL
}

function setStorageMode(mode) {
  wx.setStorageSync(STORAGE_KEYS.MODE, mode)
}

function getLastSyncTime() {
  return wx.getStorageSync(STORAGE_KEYS.LAST_SYNC) || null
}

function setLastSyncTime(time) {
  wx.setStorageSync(STORAGE_KEYS.LAST_SYNC, time)
}

module.exports = {
  STORAGE_MODE,
  STORAGE_KEYS,
  getStorageMode,
  setStorageMode,
  getLastSyncTime,
  setLastSyncTime
}
