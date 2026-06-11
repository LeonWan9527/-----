/**
 * 距离计算工具函数
 * 本地计算，不增加服务器负担
 */

/**
 * 计算两点距离（米）- Haversine公式
 * @param {number} lat1 - 纬度1
 * @param {number} lng1 - 经度1
 * @param {number} lat2 - 纬度2
 * @param {number} lng2 - 经度2
 * @returns {number} 距离（米）
 */
function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000 // 地球半径（米）
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * 角度转弧度
 */
function toRad(deg) {
  return deg * Math.PI / 180
}

/**
 * 格式化距离
 * @param {number} meters - 距离（米）
 * @returns {string} 格式化后的距离
 */
function formatDistance(meters) {
  if (meters === undefined || meters === null || meters === Infinity) {
    return '未知距离'
  }
  if (meters < 1000) {
    return `${Math.round(meters)}m`
  }
  return `${(meters / 1000).toFixed(1)}km`
}

/**
 * 按距离排序门店
 * @param {Array} stores - 门店列表
 * @param {Object} currentLocation - 当前位置 {latitude, longitude}
 * @returns {Array} 排序后的门店列表
 */
function sortStoresByDistance(stores, currentLocation) {
  if (!currentLocation || !currentLocation.latitude || !currentLocation.longitude) {
    return stores
  }
  
  return stores.map(store => {
    let distance = Infinity
    if (store.latitude && store.longitude) {
      distance = getDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        store.latitude,
        store.longitude
      )
    }
    return { ...store, distance }
  }).sort((a, b) => a.distance - b.distance)
}

/**
 * 获取当前位置
 * @returns {Promise} 位置信息
 */
function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    wx.getLocation({
      type: 'gcj02',
      success: res => {
        resolve({
          latitude: res.latitude,
          longitude: res.longitude
        })
      },
      fail: err => {
        console.error('获取位置失败', err)
        reject(err)
      }
    })
  })
}

module.exports = {
  getDistance,
  formatDistance,
  sortStoresByDistance,
  getCurrentLocation
}
