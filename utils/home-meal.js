var { getCurrentUserId, getCurrentUserSpaceIds } = require('./home-space')

var _db, __
function getDb() { if (!_db) { _db = wx.cloud.database(); __ = _db.command }; return _db }
function getCmd() { if (!__) { _db = wx.cloud.database(); __ = _db.command }; return __ }

/**
 * 获取可见菜品（私有 + 共享）
 */
function getVisibleDishes() {
  return Promise.all([getCurrentUserId(), getCurrentUserSpaceIds()]).then(function (results) {
    var userId = results[0]
    var spaceIds = results[1]
    var conditions = [{ ownerOpenId: userId }]
    if (spaceIds.length > 0) {
      conditions.push({ spaceId: getCmd().in(spaceIds), scopeType: 'shared' })
    }
    return getDb().collection('home_meal_dishes')
      .where(getCmd().or(conditions))
      .orderBy('category', 'asc')
      .get()
      .then(function (res) { return res.data })
  })
}

/**
 * 新增或更新菜品
 */
function saveDish(payload) {
  return Promise.all([getCurrentUserId(), getCurrentUserSpaceIds()]).then(function (results) {
    var userId = results[0]
    var spaceIds = results[1]
    var isEdit = !!payload._id
    var data = {
      name: payload.name,
      category: payload.category || '🥩 吃肉',
      image: payload.image || '',
      imageSizeKB: payload.imageSizeKB || 0,
      calories: payload.calories || '',
      description: payload.description || '',
      ingredients: payload.ingredients || '',
      scopeType: payload.scopeType || (spaceIds.length > 0 ? 'shared' : 'private'),
      updatedAt: getDb().serverDate()
    }
    if (isEdit) {
      return getDb().collection('home_meal_dishes').doc(payload._id).update({ data: data }).then(function () {
        console.log('[home-meal] 更新菜品成功', payload._id)
        return payload._id
      })
    } else {
      data.ownerOpenId = userId
      data.spaceId = spaceIds.length > 0 ? spaceIds[0] : null
      data.createdAt = getDb().serverDate()
      console.log('[home-meal] 准备新增菜品, ownerOpenId=', userId, 'spaceId=', data.spaceId)
      return getDb().collection('home_meal_dishes').add({ data: data }).then(function (res) {
        console.log('[home-meal] 新增菜品成功, _id=', res._id)
        return res._id
      }).catch(function (err) {
        console.error('[home-meal] 新增菜品失败', err)
        throw err
      })
    }
  })
}

/**
 * 删除订单（已完成订单同步扣减菜品已点次数）
 */
function deleteOrder(orderId) {
  return getDb().collection('home_meal_orders').doc(orderId).get().then(function (res) {
    var order = res.data
    // 已完成 → 扣减已点次数
    if (order.status === 'completed') {
      var decPromises = order.dishes.map(function (d) {
        return getDb().collection('home_meal_dishes').doc(d.dishId).update({
          data: { orderCount: getCmd().inc(-d.count), updatedAt: getDb().serverDate() }
        })
      })
      return Promise.all(decPromises).then(function () { return order })
    }
    return order
  }).then(function () {
    return getDb().collection('home_meal_orders').doc(orderId).remove()
  }).then(function (res) { return res.stats.removed })
}

/**
 * 删除菜品
 */
function deleteDish(dishId) {
  return getDb().collection('home_meal_dishes').doc(dishId).remove().then(function (res) { return res.stats.removed })
}

/**
 * 获取最近订单（最近 100 条）
 */
function getRecentOrders() {
  return Promise.all([getCurrentUserId(), getCurrentUserSpaceIds()]).then(function (results) {
    var userId = results[0]
    var spaceIds = results[1]
    var conditions = [{ ownerOpenId: userId }]
    if (spaceIds.length > 0) {
      conditions.push({ spaceId: getCmd().in(spaceIds) })
    }
    return getDb().collection('home_meal_orders')
      .where(getCmd().or(conditions))
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get()
      .then(function (res) { return res.data })
  })
}

/**
 * 创建点单
 */
function createMealOrder(payload) {
  return Promise.all([getCurrentUserId(), getCurrentUserSpaceIds()]).then(function (results) {
    var userId = results[0]
    var spaceIds = results[1]
    return getDb().collection('home_meal_orders').add({
      data: {
        ownerOpenId: userId,
        spaceId: spaceIds.length > 0 ? spaceIds[0] : null,
        totalCount: payload.totalCount,
        remark: payload.remark || '',
        dishes: payload.dishes,
        status: 'pending',
        createdAt: getDb().serverDate()
      }
    }).then(function (res) { return res._id })
  })
}

/**
 * 从历史订单回填购物车
 */
function reorderFromHistory(orderId) {
  return getDb().collection('home_meal_orders').where({ _id: orderId }).get().then(function (res) {
    if (res.data.length === 0) throw new Error('订单不存在')
    return res.data[0].dishes.map(function (d) {
      return { dishId: d.dishId, name: d.name, count: d.count }
    })
  })
}

/**
 * 确认订单完成，标记状态 + 菜品已点次数+1
 * @param {String} orderId
 */
function confirmOrderDone(orderId) {
  return getDb().collection('home_meal_orders').where({ _id: orderId }).update({
    data: { status: 'completed', updatedAt: getDb().serverDate() }
  }).then(function () {
    return getDb().collection('home_meal_orders').where({ _id: orderId }).get()
  }).then(function (res) {
    if (res.data.length === 0) return
    var order = res.data[0]
    var promises = order.dishes.map(function (d) {
      return getDb().collection('home_meal_dishes').where({ _id: d.dishId }).update({
        data: { orderCount: getCmd().inc(d.count), updatedAt: getDb().serverDate() }
      })
    })
    return Promise.all(promises)
  })
}

module.exports = {
  getVisibleDishes, saveDish, deleteDish, deleteOrder,
  getRecentOrders, createMealOrder, reorderFromHistory,
  confirmOrderDone
}
