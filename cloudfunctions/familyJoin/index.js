const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { inviteId } = event
  const userId = wxContext.OPENID

  try {
    // 获取邀请信息
    const inviteRes = await db.collection('family_invites').doc(inviteId).get()
    const invite = inviteRes.data

    // 验证邀请状态
    if (invite.status !== 'pending') {
      return { success: false, error: '邀请已处理' }
    }

    // 验证邀请对象
    if (invite.inviteeId !== userId) {
      return { success: false, error: '无权处理此邀请' }
    }

    const familyId = invite.familyId

    // 获取家庭信息
    const familyRes = await db.collection('families').doc(familyId).get()
    const family = familyRes.data

    // 检查是否已是成员
    if (family.members.includes(userId)) {
      // 更新邀请状态
      await db.collection('family_invites').doc(inviteId).update({
        data: { status: 'accepted', updateTime: db.serverDate() }
      })
      return { success: true, message: '已是成员' }
    }

    // 添加到家庭成员
    await db.collection('families').doc(familyId).update({
      data: {
        members: _.push(userId),
        maxStores: (family.members.length + 1) * 50,
        updateTime: db.serverDate()
      }
    })

    // 更新邀请状态
    await db.collection('family_invites').doc(inviteId).update({
      data: { status: 'accepted', updateTime: db.serverDate() }
    })

    return { 
      success: true, 
      familyId: familyId,
      message: '加入成功'
    }
  } catch (err) {
    console.error('加入家庭失败', err)
    return { success: false, error: err.message }
  }
}
