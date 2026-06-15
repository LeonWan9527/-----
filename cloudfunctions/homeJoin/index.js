const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID
  const { token } = event

  try {
    if (!token) {
      return { success: false, error: '无效的邀请链接' }
    }

    // 查找令牌
    const inviteRes = await db.collection('home_invites')
      .where({ token: token, status: 'pending' })
      .get()

    if (inviteRes.data.length === 0) {
      return { success: false, error: '邀请不存在或已失效' }
    }

    const invite = inviteRes.data[0]

    // 校验是否过期
    if (invite.expireAt && new Date(invite.expireAt) < new Date()) {
      await db.collection('home_invites').doc(invite._id).update({
        data: { status: 'cancelled', updatedAt: db.serverDate() }
      })
      return { success: false, error: '邀请已过期，请联系邀请人重新发送' }
    }

    // 限制：一个用户只能在一个空间。已在目标空间 → 直接成功；在别的空间 → 拒绝
    const existingSpace = await getSpaceByMember(userId)
    if (existingSpace && existingSpace._id === invite.spaceId) {
      return { success: true, spaceId: invite.spaceId, message: '您已在该空间中了' }
    }
    if (existingSpace && existingSpace._id !== invite.spaceId) {
      return { success: false, error: '您已在另一个家庭空间中，请先退出当前空间再加入新的空间' }
    }

    // 校验是否自己邀请自己
    if (invite.inviterOpenId === userId) {
      return { success: false, error: '不能加入自己创建的空间' }
    }

    const spaceId = invite.spaceId

    // 获取空间信息
    const spaceRes = await db.collection('home_spaces').doc(spaceId).get()
    const space = spaceRes.data

    // 已是成员
    if (space.memberOpenIds.includes(userId)) {
      await db.collection('home_invites').doc(invite._id).update({
        data: { inviteeOpenId: userId, status: 'accepted', updatedAt: db.serverDate() }
      })
      return { success: true, spaceId: spaceId, message: '已是该空间成员' }
    }

    const newMemberCount = space.memberCount + 1

    // 加入空间
    await db.collection('home_spaces').doc(spaceId).update({
      data: {
        memberOpenIds: _.push(userId),
        memberCount: newMemberCount,
        storeQuota: 30 * newMemberCount,
        mealDishQuota: 30 * newMemberCount,
        updatedAt: db.serverDate()
      }
    })

    // 更新邀请状态
    await db.collection('home_invites').doc(invite._id).update({
      data: { inviteeOpenId: userId, status: 'accepted', updatedAt: db.serverDate() }
    })

    // 将该用户在此空间的其他 pending 邀请也标记为 accepted
    await db.collection('home_invites').where({
      spaceId: spaceId,
      inviteeOpenId: null,
      status: 'pending'
    }).update({
      data: { status: 'accepted', updatedAt: db.serverDate() }
    })

    return { success: true, spaceId: spaceId, message: '加入成功' }
  } catch (err) {
    console.error('加入空间失败', err)
    return { success: false, error: err.message }
  }
}

async function getSpaceByMember(openId) {
  const res = await db.collection('home_spaces')
    .where({ memberOpenIds: _.elemMatch(_.eq(openId)), status: 'active' })
    .get()
  return res.data[0] || null
}
