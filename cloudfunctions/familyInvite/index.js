const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { inviteeId } = event
  const inviterId = wxContext.OPENID

  try {
    // 检查邀请对象是否存在
    if (!inviteeId) {
      return { success: false, error: '邀请对象不存在' }
    }

    // 不能邀请自己
    if (inviteeId === inviterId) {
      return { success: false, error: '不能邀请自己' }
    }

    // 获取邀请人的家庭空间
    let family = await getFamilyByUser(inviterId)
    
    // 如果没有家庭空间，创建一个
    if (!family) {
      const familyId = await createFamily(inviterId)
      family = await db.collection('families').doc(familyId).get()
      family = family.data
    }

    // 检查是否已是成员
    if (family.members.includes(inviteeId)) {
      return { success: false, error: '该用户已是家庭成员' }
    }

    // 检查是否已有待处理邀请
    const existingInvite = await db.collection('family_invites')
      .where({
        familyId: family._id,
        inviteeId: inviteeId,
        status: 'pending'
      })
      .get()

    if (existingInvite.data.length > 0) {
      return { success: false, error: '已发送邀请，请等待对方处理' }
    }

    // 创建邀请记录
    const invite = {
      familyId: family._id,
      inviterId: inviterId,
      inviteeId: inviteeId,
      status: 'pending',
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }

    const res = await db.collection('family_invites').add({ data: invite })

    return { 
      success: true, 
      inviteId: res._id,
      familyId: family._id
    }
  } catch (err) {
    console.error('发送邀请失败', err)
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

async function createFamily(userId) {
  const family = {
    ownerId: userId,
    members: [userId],
    maxStores: 50,
    currentStores: 0,
    createTime: db.serverDate(),
    updateTime: db.serverDate()
  }

  const res = await db.collection('families').add({ data: family })
  return res._id
}
