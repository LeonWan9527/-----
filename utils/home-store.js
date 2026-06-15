var { getCurrentUserId, getCurrentUserSpaceIds } = require('./home-space')

var _db, __

function getDb() {
  if (!_db) { _db = wx.cloud.database(); __ = _db.command }
  return _db
}

function getCmd() {
  if (!__) { _db = wx.cloud.database(); __ = _db.command }
  return __
}

/**
 * 获取当前用户可见的所有门店（私有 + 共享空间）
 * @returns {Promise<Array>}
 */
function getVisibleStores() {
  return Promise.all([getCurrentUserId(), getCurrentUserSpaceIds()]).then(function (results) {
    var userId = results[0]
    var spaceIds = results[1]

    var conditions = [{ ownerOpenId: userId }]
    if (spaceIds.length > 0) {
      conditions.push({ spaceId: getCmd().in(spaceIds), scopeType: 'shared' })
    }

    return getDb().collection('home_store_items')
      .where(getCmd().or(conditions))
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get()
      .then(function (res) {
        return res.data.map(function (store) {
          return Object.assign({}, store, { isSwiped: false })
        })
      })
  })
}

/**
 * 获取门店详情
 * @param {String} storeId
 * @returns {Promise<Object>}
 */
function getStoreDetail(storeId) {
  if (!storeId) return Promise.reject(new Error('门店ID为空'))
  // 用 where 而非 doc().get()，避免 CloudBase 安全规则对单文档查询的兼容问题
  return getDb().collection('home_store_items').where({ _id: storeId }).get().then(function (res) {
    if (res.data.length === 0) throw new Error('门店不存在')
    return res.data[0]
  }).catch(function (err) {
    console.error('[home-store] 获取门店详情失败, id=', storeId, err)
    throw err
  })
}

/**
 * 新增或更新门店
 * @param {Object} payload
 * @returns {Promise<String>} storeId
 */
function saveStore(payload) {
  return Promise.all([getCurrentUserId(), getCurrentUserSpaceIds()]).then(function (results) {
    var userId = results[0]
    var spaceIds = results[1]
    var isEdit = !!payload._id
    var storeId = payload._id

    var data = {
      name: payload.name,
      category: payload.category || '其他',
      address: payload.address || '',
      latitude: payload.latitude || 0,
      longitude: payload.longitude || 0,
      image: payload.image || '',
      imageSizeKB: payload.imageSizeKB || 0,
      rating: payload.rating || 5,
      avgPricePerPerson: payload.avgPricePerPerson || 0,
      visitCount: payload.visitCount || 0,
      remark: payload.remark || '',
      scopeType: payload.scopeType || (spaceIds.length > 0 ? 'shared' : 'private'),
      updatedAt: getDb().serverDate()
    }

    if (isEdit) {
      return getDb().collection('home_store_items').doc(storeId).update({ data: data }).then(function () {
        console.log('[home-store] 更新门店成功', storeId)
        return storeId
      })
    } else {
      data.ownerOpenId = userId
      data.spaceId = spaceIds.length > 0 ? spaceIds[0] : null
      data.createdAt = getDb().serverDate()
      console.log('[home-store] 准备新增门店, ownerOpenId=', userId, 'spaceId=', data.spaceId)
      return getDb().collection('home_store_items').add({ data: data }).then(function (res) {
        console.log('[home-store] 新增门店成功, _id=', res._id)
        return res._id
      }).catch(function (err) {
        console.error('[home-store] 新增门店失败', err)
        throw err
      })
    }
  })
}

/**
 * 删除门店
 * @param {String} storeId
 * @returns {Promise<Number>}
 */
function deleteStore(storeId) {
  return getDb().collection('home_store_items').doc(storeId).remove().then(function (res) {
    return res.stats.removed
  })
}

/**
 * 去过次数 +1
 * @param {String} storeId
 * @returns {Promise<Number>}
 */
function incrementVisitCount(storeId) {
  return getDb().collection('home_store_items').doc(storeId).update({
    data: { visitCount: getCmd().inc(1), updatedAt: getDb().serverDate() }
  }).then(function () {
    return getStoreDetail(storeId).then(function (s) { return s.visitCount })
  })
}

/**
 * 去过次数 -1（不低于 0）
 * @param {String} storeId
 * @returns {Promise<Number>}
 */
function decrementVisitCount(storeId) {
  return getStoreDetail(storeId).then(function (store) {
    if (!store.visitCount || store.visitCount <= 0) return 0
    return getDb().collection('home_store_items').doc(storeId).update({
      data: { visitCount: getCmd().inc(-1), updatedAt: getDb().serverDate() }
    }).then(function () {
      return store.visitCount - 1
    })
  })
}

/**
 * 按距离排序门店（本地计算）
 */
/**
 * 生成/更新分享码。已有未使用码则更新内容复用原码，否则新建。
 * @returns {Promise<{code: String, storeCount: Number}>}
 */
function shareStoresByCode() {
  return Promise.all([getCurrentUserId(), exportAllStores()]).then(function (results) {
    var userId = results[0]
    var bundle = results[1]
    if (bundle.storeCount === 0) throw new Error('没有门店可分享')

    // 查是否已有分享码 → 有则更新内容复用原码
    return getDb().collection('home_share_bundles')
      .where({ ownerOpenId: userId })
      .get()
      .then(function (res) {
        if (res.data.length > 0) {
          var existing = res.data[0]
          // 更新内容 + 刷新24h有效期
          return getDb().collection('home_share_bundles').doc(existing._id).update({
            data: { bundle: bundle, updatedAt: getDb().serverDate(), createdAt: getDb().serverDate() }
          }).then(function () {
            return { code: existing.code, storeCount: bundle.storeCount }
          })
        }
        // 新建
        var code = ''
        var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
        for (var i = 0; i < 6; i++) { code += chars.charAt(Math.floor(Math.random() * chars.length)) }
        return getDb().collection('home_share_bundles').add({
          data: { code: code, ownerOpenId: userId, bundle: bundle, createdAt: getDb().serverDate() }
        }).then(function () { return { code: code, storeCount: bundle.storeCount } })
      })
  })
}

/**
 * 通过分享码获取门店包（导入成功后删除）
 * @param {String} code
 * @returns {Promise<Object>}
 */
var SHARE_TTL = 24 * 60 * 60 * 1000  // 24h

function getShareBundle(code) {
  return getDb().collection('home_share_bundles').where({ code: code.toUpperCase() }).get().then(function (res) {
    if (res.data.length === 0) throw new Error('分享码无效')
    var item = res.data[0]
    var age = Date.now() - (item.createdAt ? new Date(item.createdAt).getTime() : 0)
    if (age > SHARE_TTL) {
      // 过期自动删
      getDb().collection('home_share_bundles').doc(item._id).remove().catch(function () {})
      throw new Error('分享码已过期，请联系好友重新生成')
    }
    return { _id: item._id, bundle: item.bundle }
  })
}

/**
 * 删除当前用户的所有分享码
 */
function cancelShareCode() {
  return getCurrentUserId().then(function (userId) {
    return getDb().collection('home_share_bundles').where({ ownerOpenId: userId }).remove()
  })
}

function sortStoresByDistance(stores, currentLocation) {
  if (!currentLocation || !currentLocation.latitude) return stores
  return stores.map(function (store) {
    var dist = Infinity
    if (store.latitude && store.longitude) {
      dist = getDistance(currentLocation.latitude, currentLocation.longitude, store.latitude, store.longitude)
    }
    return Object.assign({}, store, { distance: dist })
  }).sort(function (a, b) { return a.distance - b.distance })
}

/** Haversine 距离计算 */
function getDistance(lat1, lng1, lat2, lng2) {
  var R = 6371000
  var dLat = (lat2 - lat1) * Math.PI / 180
  var dLng = (lng2 - lng1) * Math.PI / 180
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function formatDistance(meters) {
  if (meters === Infinity) return '未知距离'
  if (meters < 1000) return Math.round(meters) + 'm'
  return (meters / 1000).toFixed(1) + 'km'
}

/**
 * 随机抽选门店
 * @param {Object} filters
 * @returns {Promise<Object|null>}
 */
function pickRandomStore(filters) {
  return getVisibleStores().then(function (stores) {
    var list = stores

    if (filters.rating && filters.rating > 0) {
      list = list.filter(function (s) { return s.rating >= filters.rating })
    }
    if (filters.categories && filters.categories.length > 0) {
      list = list.filter(function (s) { return filters.categories.indexOf(s.category) !== -1 })
    }
    if (filters.priceMin > 0 || filters.priceMax > 0) {
      list = list.filter(function (s) {
        var p = s.avgPricePerPerson || 0
        if (p <= 0) return false
        if (filters.priceMin > 0 && p < filters.priceMin) return false
        if (filters.priceMax > 0 && p > filters.priceMax) return false
        return true
      })
    }
    if (filters.maxDistance > 0 && filters.currentLocation) {
      list = sortStoresByDistance(list, filters.currentLocation)
      list = list.filter(function (s) { return s.distance <= filters.maxDistance })
    }
    if (filters.excludeIds && filters.excludeIds.length > 0) {
      list = list.filter(function (s) { return filters.excludeIds.indexOf(s._id) === -1 })
    }

    if (list.length === 0) return null
    var idx = Math.floor(Math.random() * list.length)
    return list[idx]
  })
}

/**
 * 导出所有可见门店
 * @returns {Promise<Object>}
 */
function exportAllStores() {
  return getVisibleStores().then(function (stores) {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      storeCount: stores.length,
      stores: stores.map(function (s) {
        return {
          name: s.name,
          category: s.category,
          address: s.address,
          latitude: s.latitude,
          longitude: s.longitude,
          image: s.image,
          rating: s.rating,
          avgPricePerPerson: s.avgPricePerPerson,
          remark: s.remark
        }
      })
    }
  })
}

/**
 * 批量导入门店包
 * @param {Object} bundleData
 * @returns {Promise<Object>}
 */
function importStoresBundle(bundleData) {
  if (!bundleData.stores || !Array.isArray(bundleData.stores)) {
    return Promise.reject(new Error('数据格式不正确'))
  }
  return getVisibleStores().then(function (existing) {
    var existingKeys = existing.map(function (s) { return s.name + '|' + s.address })
    var imported = 0, skipped = 0, failed = 0
    var toImport = []

    bundleData.stores.forEach(function (item) {
      var key = item.name + '|' + (item.address || '')
      if (existingKeys.indexOf(key) >= 0) {
        skipped++
      } else {
        toImport.push(item)
      }
    })

    var promises = toImport.map(function (item) {
      return saveStore({
        name: item.name,
        category: item.category,
        address: item.address,
        latitude: item.latitude,
        longitude: item.longitude,
        rating: item.rating,
        image: item.image,
        avgPricePerPerson: item.avgPricePerPerson,
        remark: item.remark,
        scopeType: 'private'
      }).then(function () { imported++ }).catch(function () { failed++ })
    })

    return Promise.all(promises).then(function () {
      return { imported: imported, skipped: skipped, failed: failed }
    })
  })
}

module.exports = {
  getVisibleStores, getStoreDetail, saveStore, deleteStore,
  incrementVisitCount, decrementVisitCount,
  pickRandomStore, sortStoresByDistance, formatDistance,
  exportAllStores, importStoresBundle,
  shareStoresByCode, getShareBundle, cancelShareCode
}
