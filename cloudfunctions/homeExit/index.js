const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  try {
    // 找用户所属的空间
    const spaceRes = await db.collection('home_spaces')
      .where({ memberOpenIds: _.elemMatch(_.eq(userId)), status: 'active' })
      .get()

    if (spaceRes.data.length === 0) {
      return { success: false, error: '您不在任何家庭空间中' }
    }

    const space = spaceRes.data[0]
    const isOwner = space.ownerOpenId === userId

    if (isOwner) {
      // 管理员退出
      const otherMembers = space.memberOpenIds.filter(function (id) { return id !== userId })
      if (otherMembers.length > 0) {
        return { success: false, error: '您是空间管理员，请先将管理员转让给其他成员后再退出，或解散家庭空间' }
      }
      // 唯一成员 → 解散空间
      await dissolveSpace(space._id, userId)
      return { success: true, message: '家庭空间已解散' }
    } else {
      // 普通成员退出
      var result = await removeMember(space, userId)
      return {
        success: true,
        message: '退出成功',
        movedStores: result.movedStores,
        movedDishes: result.movedDishes
      }
    }
  } catch (err) {
    console.error('退出空间失败', err)
    return { success: false, error: err.message }
  }
}

/** 唯一成员 → 解散空间：清理数据中的 spaceId，删除空间和邀请 */
async function dissolveSpace(spaceId, userId) {
  // 清掉该空间下所有数据的 spaceId（否则数据会因为 spaceId 是无效引用而查不到）
  await db.collection('home_store_items')
    .where({ spaceId: spaceId })
    .update({ data: { spaceId: _.remove(), updatedAt: db.serverDate() } })
  await db.collection('home_meal_dishes')
    .where({ spaceId: spaceId })
    .update({ data: { spaceId: _.remove(), updatedAt: db.serverDate() } })

  await db.collection('home_invites').where({ spaceId: spaceId }).remove()
  await db.collection('home_spaces').doc(spaceId).remove()
}

/** 普通成员退出 → 共享资产迁回私有，订单保留在空间 */
async function removeMember(space, userId) {
  const newMembers = space.memberOpenIds.filter(function (id) { return id !== userId })
  const newCount = newMembers.length

  // 门店迁回私有
  const storeRes = await db.collection('home_store_items')
    .where({ ownerOpenId: userId, spaceId: space._id, scopeType: 'shared' })
    .get()
  var storeUpdates = storeRes.data.map(function (s) {
    return db.collection('home_store_items').doc(s._id).update({
      data: { spaceId: _.remove(), scopeType: 'private', updatedAt: db.serverDate() }
    })
  })

  // 菜品迁回私有
  const dishRes = await db.collection('home_meal_dishes')
    .where({ ownerOpenId: userId, spaceId: space._id, scopeType: 'shared' })
    .get()
  var dishUpdates = dishRes.data.map(function (d) {
    return db.collection('home_meal_dishes').doc(d._id).update({
      data: { spaceId: _.remove(), scopeType: 'private', updatedAt: db.serverDate() }
    })
  })

  await Promise.all(storeUpdates.concat(dishUpdates))

  // 更新空间
  await db.collection('home_spaces').doc(space._id).update({
    data: {
      memberOpenIds: newMembers,
      memberCount: newCount,
      storeQuota: 30 * Math.max(newCount, 1),
      mealDishQuota: 30 * Math.max(newCount, 1),
      updatedAt: db.serverDate()
    }
  })

  return { movedStores: storeRes.data.length, movedDishes: dishRes.data.length }
}
