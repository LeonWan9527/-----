const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const inviterOpenId = wxContext.OPENID

  try {
    let space = await getSpaceByMember(inviterOpenId)
    if (!space) {
      space = await createSpace(inviterOpenId)
    }

    const token = generateToken()
    const now = new Date()

    await db.collection('home_invites').add({
      data: {
        token: token,
        spaceId: space._id,
        ownerOpenId: inviterOpenId,
        inviterOpenId: inviterOpenId,
        inviteeOpenId: null,
        status: 'pending',
        createdAt: db.serverDate(),
        updatedAt: db.serverDate(),
        expireAt: new Date(now.getTime() + TOKEN_TTL_MS)
      }
    })

    return {
      success: true,
      token: token,
      spaceId: space._id,
      expireAt: new Date(now.getTime() + TOKEN_TTL_MS).toISOString()
    }
  } catch (err) {
    console.error('生成邀请令牌失败', err)
    return { success: false, error: err.message }
  }
}

async function getSpaceByMember(openId) {
  const res = await db.collection('home_spaces')
    .where({ memberOpenIds: _.elemMatch(_.eq(openId)), status: 'active' })
    .get()
  return res.data[0] || null
}

async function createSpace(openId) {
  const space = {
    ownerOpenId: openId,
    schemaVersion: 1,
    spaceName: '我们的小家',
    memberOpenIds: [openId],
    memberCount: 1,
    storeQuota: 30,
    mealDishQuota: 30,
    expansionStoreQuota: 0,
    expansionMealDishQuota: 0,
    status: 'active',
    createdAt: db.serverDate(),
    updatedAt: db.serverDate()
  }
  const res = await db.collection('home_spaces').add({ data: space })
  space._id = res._id
  return space
}

function generateToken() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let token = ''
  for (let i = 0; i < 24; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return token
}
