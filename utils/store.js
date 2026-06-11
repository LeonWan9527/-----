/**
 * 门店工具函数
 * 封装门店CRUD、查询、排序等逻辑
 */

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
 * 获取当前用户ID（使用云函数，官方推荐方式）
 * 优势：安全、可靠、符合规范
 */
function getCurrentUserId() {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: 'login',
      success: res => {
        if (res.result && res.result.openid) {
          resolve(res.result.openid)
        } else {
          reject(new Error('获取用户ID失败'))
        }
      },
      fail: err => {
        console.error('获取用户ID失败', err)
        reject(err)
      }
    })
  })
}

/**
 * 获取用户可见的所有门店（私有 + 共享）
 */
async function getStores() {
  try {
    const userId = await getCurrentUserId()
    
    // 获取用户所属的家庭空间
    const families = await getFamiliesByUser(userId)
    const familyIds = families.map(f => f._id)
    
    let query
    
    if (familyIds.length > 0) {
      // 有家庭空间：查询私有 + 共享
      query = getCmd().or([
        { userId: userId, familyId: getCmd().exists(false) },
        { familyId: getCmd().in(familyIds) }
      ])
    } else {
      // 无家庭空间：只查询私有
      query = { userId: userId, familyId: getCmd().exists(false) }
    }
    
    const res = await getDb().collection('stores')
      .where(query)
      .orderBy('createTime', 'desc')
      .limit(100)
      .get()
    
    return res.data.map(store => ({
      ...store,
      name: store.name || '未命名门店',
      isSwiped: false
    }))
  } catch (err) {
    console.error('获取门店列表失败', err)
    throw err
  }
}

/**
 * 根据ID获取门店
 */
async function getStoreById(storeId) {
  const res = await getDb().collection('stores').doc(storeId).get()
  return res.data
}

/**
 * 添加门店
 */
async function addStore(storeData) {
  const userId = await getCurrentUserId()
  
  // 检查用户空间容量
  const canAdd = await checkUserCanAdd(userId, storeData.familyId)
  if (!canAdd) {
    throw new Error('空间已满，请先删除门店或扩容')
  }
  
  const newStore = {
    ...storeData,
    userId: userId,
    createTime: getDb().serverDate(),
    updateTime: getDb().serverDate()
  }
  
  const res = await getDb().collection('stores').add({ data: newStore })
  
  // 更新家庭空间当前门店数
  if (storeData.familyId) {
    await updateFamilyStoreCount(storeData.familyId, 1)
  }
  
  return res._id
}

/**
 * 更新门店
 */
async function updateStore(storeId, updateData) {
  const res = await getDb().collection('stores').doc(storeId).update({
    data: {
      ...updateData,
      updateTime: getDb().serverDate()
    }
  })
  return res.stats.updated
}

/**
 * 删除门店
 */
async function deleteStore(storeId) {
  // 先获取门店信息，检查是否在共享空间
  const store = await getStoreById(storeId)
  
  const res = await getDb().collection('stores').doc(storeId).remove()
  
  // 更新家庭空间当前门店数
  if (store.familyId) {
    await updateFamilyStoreCount(store.familyId, -1)
  }
  
  return res.stats.removed
}

/**
 * 检查用户是否可以添加门店
 */
async function checkUserCanAdd(userId, familyId) {
  if (familyId) {
    // 共享空间：检查家庭容量
    const family = await getFamilyById(familyId)
    return family.currentStores < family.maxStores
  } else {
    // 私有空间：检查用户私有容量（50）
    const count = await getUserPrivateStoreCount(userId)
    return count < 50
  }
}

/**
 * 获取用户私有门店数量
 */
async function getUserPrivateStoreCount(userId) {
  const res = await getDb().collection('stores')
    .where({
      userId: userId,
      familyId: getCmd().exists(false)
    })
    .count()
  return res.total
}

/**
 * 获取用户所属的家庭空间列表
 */
async function getFamiliesByUser(userId) {
  const res = await getDb().collection('families')
    .where({
      members: getCmd().elemMatch(getCmd().eq(userId))
    })
    .get()
  return res.data
}

/**
 * 根据ID获取家庭空间
 */
async function getFamilyById(familyId) {
  const res = await getDb().collection('families').doc(familyId).get()
  return res.data
}

/**
 * 更新家庭空间门店数量
 */
async function updateFamilyStoreCount(familyId, delta) {
  await getDb().collection('families').doc(familyId).update({
    data: {
      currentStores: getCmd().inc(delta),
      updateTime: getDb().serverDate()
    }
  })
}

/**
 * 导入分享的门店
 */
async function importSharedStore(storeId) {
  const originalStore = await getStoreById(storeId)
  
  const newStore = {
    name: originalStore.name,
    category: originalStore.category,
    address: originalStore.address,
    latitude: originalStore.latitude,
    longitude: originalStore.longitude,
    image: originalStore.image,
    rating: originalStore.rating,
    remark: originalStore.remark,
    fromShare: storeId
    // 不复制 familyId，存入私有
  }
  
  return addStore(newStore)
}

/**
 * 按距离排序门店（本地计算）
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
 * 计算两点距离（米）
 */
function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * 格式化距离
 */
function formatDistance(meters) {
  if (meters === Infinity) return '未知距离'
  if (meters < 1000) return `${Math.round(meters)}m`
  return `${(meters / 1000).toFixed(1)}km`
}

module.exports = {
  getCurrentUserId,
  getStores,
  getStoreById,
  addStore,
  updateStore,
  deleteStore,
  checkUserCanAdd,
  getUserPrivateStoreCount,
  getFamiliesByUser,
  getFamilyById,
  importSharedStore,
  sortStoresByDistance,
  getDistance,
  formatDistance
}
