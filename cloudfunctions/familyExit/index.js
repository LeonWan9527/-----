const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  try {
    // 获取用户所属的家庭空间
    const family = await getFamilyByUser(userId)
    
    if (!family) {
      return { success: false, error: '您不在任何家庭空间中' }
    }

    const familyId = family._id

    // 如果是唯一成员，解散家庭
    if (family.members.length === 1) {
      // 删除家庭空间
      await db.collection('families').doc(familyId).remove()
      
      // 清除该用户门店的familyId
      await clearUserStoresFamilyId(userId, familyId)
      
      return { success: true, message: '家庭已解散' }
    }

    // 移除成员
    const newMembers = family.members.filter(id => id !== userId)
    const newMaxStores = newMembers.length * 50

    await db.collection('families').doc(familyId).update({
      data: {
        members: newMembers,
        maxStores: newMaxStores,
        updateTime: db.serverDate()
      }
    })

    // 将该用户的门店移回私有
    const movedCount = await moveUserStoresToPrivate(userId, familyId)

    return { 
      success: true, 
      message: '退出成功',
      movedStores: movedCount
    }
  } catch (err) {
    console.error('退出家庭失败', err)
    return { success: false, error: err.message }
  }
}

async function getFamilyByUser(userId) {
  const res = await db.collection('families')
    .where({
      members: _.elemMatch(_.eq(userId))
    })
    .get()
  return res.data[0] || null
}

async function clearUserStoresFamilyId(userId, familyId) {
  const res = await db.collection('stores')
    .where({
      userId: userId,
      familyId: familyId
    })
    .get()

  const updatePromises = res.data.map(store => 
    db.collection('stores').doc(store._id).update({
      data: {
        familyId: _.remove(),
        updateTime: db.serverDate()
      }
    })
  )

  await Promise.all(updatePromises)
  return res.data.length
}

async function moveUserStoresToPrivate(userId, familyId) {
  const res = await db.collection('stores')
    .where({
      userId: userId,
      familyId: familyId
    })
    .get()

  const updatePromises = res.data.map(store => 
    db.collection('stores').doc(store._id).update({
      data: {
        familyId: _.remove(),
        updateTime: db.serverDate()
      }
    })
  )

  await Promise.all(updatePromises)

  // 更新家庭空间门店数
  await db.collection('families').doc(familyId).update({
    data: {
      currentStores: _.inc(-res.data.length),
      updateTime: db.serverDate()
    }
  })

  return res.data.length
}
