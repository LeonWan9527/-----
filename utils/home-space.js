var _db, _openId, __

function getDb() {
  if (!_db) { _db = wx.cloud.database(); __ = _db.command }
  return _db
}

function getCmd() {
  if (!__) { _db = wx.cloud.database(); __ = _db.command }
  return __
}

/**
 * 获取当前用户 openid（缓存）
 * @returns {Promise<String>}
 */
function getCurrentUserId() {
  if (_openId) return Promise.resolve(_openId)
  return wx.cloud.callFunction({ name: 'login' }).then(function (res) {
    if (res.result && res.result.openid) {
      _openId = res.result.openid
      return _openId
    }
    throw new Error('获取用户ID失败')
  }).catch(function (err) {
    console.error('获取用户ID失败', err)
    throw err
  })
}

/**
 * 获取当前用户所属的所有 spaceId
 * @returns {Promise<String[]>}
 */
function getCurrentUserSpaceIds() {
  return getCurrentUserId().then(function (userId) {
    return getDb().collection('home_spaces')
      .where({ memberOpenIds: getCmd().elemMatch(getCmd().eq(userId)), status: 'active' })
      .get()
      .then(function (res) { return res.data.map(function (s) { return s._id }) })
      .catch(function (err) {
        console.warn('[home-space] 查询 home_spaces 失败，以单人模式运行:', err.errMsg || err.message)
        return []  // home_spaces 不存在时降级为空数组，仅查私有数据
      })
  })
}

/**
 * 获取当前空间（返回第一个）
 * @returns {Promise<Object|null>}
 */
function getCurrentSpace() {
  return getCurrentUserId().then(function (userId) {
    return getDb().collection('home_spaces')
      .where({ memberOpenIds: getCmd().elemMatch(getCmd().eq(userId)), status: 'active' })
      .get()
      .then(function (res) { return res.data[0] || null })
      .catch(function (err) {
        console.warn('[home-space] 查询 home_spaces 失败，返回单人模式:', err.errMsg || err.message)
        return null
      })
  })
}

/**
 * 获取空间状态摘要
 * @returns {Promise<Object>}
 */
function getCurrentSpaceStatus() {
  return Promise.all([getCurrentSpace(), getCurrentUserId()]).then(function (results) {
    var space = results[0]
    var userId = results[1]
    var db = getDb()

    if (!space) {
      return Promise.all([
        db.collection('home_store_items').where({ ownerOpenId: userId }).count(),
        db.collection('home_meal_dishes').where({ ownerOpenId: userId }).count()
      ]).then(function (counts) {
        return {
          isInFamily: false,
          memberCount: 1,
          storeQuota: 30, storeUsed: counts[0].total,
          mealDishQuota: 30, mealDishUsed: counts[1].total,
          expansionInfo: null
        }
      }).catch(function () {
        return { isInFamily: false, memberCount: 1, storeQuota: 30, storeUsed: 0, mealDishQuota: 30, mealDishUsed: 0, expansionInfo: null }
      })
    }

    return Promise.all([
      db.collection('home_store_items').where(getCmd().or([{ ownerOpenId: userId }, { spaceId: space._id }])).count(),
      db.collection('home_meal_dishes').where(getCmd().or([{ ownerOpenId: userId }, { spaceId: space._id }])).count()
    ]).then(function (counts) {
      return {
        isInFamily: true,
        spaceId: space._id,
        spaceName: space.spaceName || '我们的小家',
        memberCount: space.memberCount || 1,
        storeQuota: (space.storeQuota || 30) + (space.expansionStoreQuota || 0),
        storeUsed: counts[0].total,
        mealDishQuota: (space.mealDishQuota || 30) + (space.expansionMealDishQuota || 0),
        mealDishUsed: counts[1].total,
        canAddStore: (counts[0].total < (space.storeQuota || 30)),
        canAddDish: (counts[1].total < (space.mealDishQuota || 30)),
        expansionInfo: null
      }
    }).catch(function () {
      return { isInFamily: true, memberCount: space.memberCount || 1, storeQuota: space.storeQuota || 30, storeUsed: 0, mealDishQuota: space.mealDishQuota || 30, mealDishUsed: 0, expansionInfo: null }
    })
  })
}

/**
 * 获取当前有效的邀请令牌（24h内未使用）
 * @returns {Promise<{token: String, expireAt: String}|null>}
 */
function getActiveInviteToken() {
  return getCurrentUserId().then(function (userId) {
    return getDb().collection('home_invites')
      .where({ ownerOpenId: userId, status: 'pending' })
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get()
      .then(function (res) {
        if (res.data.length === 0) return null
        var invite = res.data[0]
        if (invite.expireAt && new Date(invite.expireAt) < new Date()) return null
        return { token: invite.token, expireAt: invite.expireAt }
      })
      .catch(function () { return null })
  })
}

/**
 * 生成邀请令牌
 * @returns {Promise<{token: String, expireAt: String}>}
 */
function generateInviteToken() {
  return wx.cloud.callFunction({ name: 'homeGenerateToken' }).then(function (res) {
    if (!res.result.success) throw new Error(res.result.error || '生成邀请失败')
    return { token: res.result.token, expireAt: res.result.expireAt }
  })
}

/**
 * 通过令牌加入空间
 * @param {String} token
 * @returns {Promise<{spaceId: String, message: String}>}
 */
function joinByToken(token) {
  return wx.cloud.callFunction({ name: 'homeJoin', data: { token: token } }).then(function (res) {
    if (!res.result.success) throw new Error(res.result.error || '加入失败')
    return { spaceId: res.result.spaceId, message: res.result.message }
  })
}

/**
 * 退出当前空间
 * @returns {Promise<Object>}
 */
function exitCurrentSpace() {
  return wx.cloud.callFunction({ name: 'homeExit' }).then(function (res) {
    if (!res.result.success) throw new Error(res.result.error || '退出失败')
    return { message: res.result.message, movedStores: res.result.movedStores || 0, movedDishes: res.result.movedDishes || 0 }
  })
}

/**
 * 获取当前扩容权益（v1 预留，返回 null）
 * @returns {Promise<Object|null>}
 */
function getCurrentEntitlement() {
  return getCurrentUserId().then(function (userId) {
    return getDb().collection('home_entitlements')
      .where({ ownerOpenId: userId, status: 'active' }).get()
      .then(function (res) { return res.data[0] || null })
  })
}

module.exports = {
  getCurrentUserId,
  getCurrentUserSpaceIds,
  getCurrentSpace,
  getCurrentSpaceStatus,
  getActiveInviteToken,
  generateInviteToken,
  joinByToken,
  exitCurrentSpace,
  getCurrentEntitlement
}
