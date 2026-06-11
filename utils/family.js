/**
 * 家庭空间工具函数
 * 封装家庭空间管理、邀请、退出等逻辑
 */

const { getCurrentUserId } = require('./store')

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
 * 创建家庭空间
 */
async function createFamily() {
  const userId = await getCurrentUserId()
  
  const family = {
    ownerId: userId,
    members: [userId],
    maxStores: 50,  // 初始50（1人）
    currentStores: 0,
    createTime: getDb().serverDate(),
    updateTime: getDb().serverDate()
  }
  
  const res = await getDb().collection('families').add({ data: family })
  return res._id
}

/**
 * 获取用户所属的家庭空间
 */
async function getMyFamily() {
  const userId = await getCurrentUserId()
  
  const res = await getDb().collection('families')
    .where({
      members: getCmd().elemMatch(getCmd().eq(userId))
    })
    .get()
  
  return res.data[0] || null
}

/**
 * 发送邀请
 */
async function sendInvite(inviteeId) {
  const userId = await getCurrentUserId()
  const family = await getMyFamily()
  
  if (!family) {
    // 如果没有家庭空间，先创建
    const familyId = await createFamily()
    return sendInviteToFamily(familyId, inviteeId)
  }
  
  return sendInviteToFamily(family._id, inviteeId)
}

/**
 * 发送邀请到指定家庭
 */
async function sendInviteToFamily(familyId, inviteeId) {
  const userId = await getCurrentUserId()
  
  // 检查是否已是成员
  const family = await getDb().collection('families').doc(familyId).get()
  if (family.data.members.includes(inviteeId)) {
    throw new Error('该用户已是家庭成员')
  }
  
  // 检查是否已有待处理邀请
  const existingInvite = await getDb().collection('family_invites')
    .where({
      familyId: familyId,
      inviteeId: inviteeId,
      status: 'pending'
    })
    .get()
  
  if (existingInvite.data.length > 0) {
    throw new Error('已发送邀请，请等待对方处理')
  }
  
  const invite = {
    familyId: familyId,
    inviterId: userId,
    inviteeId: inviteeId,
    status: 'pending',
    createTime: getDb().serverDate(),
    updateTime: getDb().serverDate()
  }
  
  const res = await getDb().collection('family_invites').add({ data: invite })
  return res._id
}

/**
 * 获取我收到的邀请
 */
async function getMyInvites() {
  const userId = await getCurrentUserId()
  
  const res = await getDb().collection('family_invites')
    .where({
      inviteeId: userId,
      status: 'pending'
    })
    .orderBy('createTime', 'desc')
    .get()
  
  return res.data
}

/**
 * 接受邀请
 */
async function acceptInvite(inviteId) {
  const userId = await getCurrentUserId()
  
  // 获取邀请信息
  const invite = await getDb().collection('family_invites').doc(inviteId).get()
  
  if (invite.data.status !== 'pending') {
    throw new Error('邀请已处理')
  }
  
  if (invite.data.inviteeId !== userId) {
    throw new Error('无权处理此邀请')
  }
  
  const familyId = invite.data.familyId
  const family = await getDb().collection('families').doc(familyId).get()
  
  // 更新家庭成员
  await getDb().collection('families').doc(familyId).update({
    data: {
      members: getCmd().push(userId),
      maxStores: (family.data.members.length + 1) * 50,  // 更新最大容量
      updateTime: getDb().serverDate()
    }
  })
  
  // 更新邀请状态
  await getDb().collection('family_invites').doc(inviteId).update({
    data: {
      status: 'accepted',
      updateTime: getDb().serverDate()
    }
  })
  
  return true
}

/**
 * 拒绝邀请
 */
async function rejectInvite(inviteId) {
  const userId = await getCurrentUserId()
  
  const invite = await getDb().collection('family_invites').doc(inviteId).get()
  
  if (invite.data.status !== 'pending') {
    throw new Error('邀请已处理')
  }
  
  if (invite.data.inviteeId !== userId) {
    throw new Error('无权处理此邀请')
  }
  
  await getDb().collection('family_invites').doc(inviteId).update({
    data: {
      status: 'rejected',
      updateTime: getDb().serverDate()
    }
  })
  
  return true
}

/**
 * 退出家庭空间
 */
async function exitFamily() {
  const userId = await getCurrentUserId()
  const family = await getMyFamily()
  
  if (!family) {
    throw new Error('您不在任何家庭空间中')
  }
  
  // 如果是唯一成员，解散家庭
  if (family.members.length === 1) {
    await getDb().collection('families').doc(family._id).remove()
    return {解散: true}
  }
  
  // 移除成员
  const newMembers = family.members.filter(id => id !== userId)
  
  await getDb().collection('families').doc(family._id).update({
    data: {
      members: newMembers,
      maxStores: newMembers.length * 50,
      updateTime: getDb().serverDate()
    }
  })
  
  // 将该用户的门店移回私有
  await moveUserStoresToPrivate(userId, family._id)
  
  return {退出成功: true}
}

/**
 * 将用户门店从共享空间移回私有
 */
async function moveUserStoresToPrivate(userId, familyId) {
  const res = await getDb().collection('stores')
    .where({
      userId: userId,
      familyId: familyId
    })
    .get()
  
  const updatePromises = res.data.map(store => 
    getDb().collection('stores').doc(store._id).update({
      data: {
        familyId: getCmd().remove(),
        updateTime: getDb().serverDate()
      }
    })
  )
  
  await Promise.all(updatePromises)
  
  // 更新家庭空间门店数
  await getDb().collection('families').doc(familyId).update({
    data: {
      currentStores: getCmd().inc(-res.data.length),
      updateTime: getDb().serverDate()
    }
  })
  
  return res.data.length
}

/**
 * 检查用户空间状态
 */
async function checkUserSpaceStatus() {
  const userId = await getCurrentUserId()
  
  const family = await getMyFamily()
  const privateCount = await getUserPrivateStoreCount(userId)
  
  let maxStores = 50
  let currentStores = privateCount
  let isInFamily = false
  
  if (family) {
    isInFamily = true
    maxStores = family.maxStores
    currentStores = family.currentStores
  }
  
  return {
    userId,
    isInFamily,
    familyId: family?._id,
    maxStores,
    currentStores,
    canAdd: currentStores < maxStores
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

module.exports = {
  createFamily,
  getMyFamily,
  sendInvite,
  sendInviteToFamily,
  getMyInvites,
  acceptInvite,
  rejectInvite,
  exitFamily,
  moveUserStoresToPrivate,
  checkUserSpaceStatus,
  getUserPrivateStoreCount
}
