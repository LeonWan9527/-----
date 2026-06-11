const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { dishes, totalPrice, totalCount } = event
  const wxContext = cloud.getWXContext()

  try {
    const result = await db.collection('orders').add({
      data: {
        dishes,
        totalPrice,
        totalCount,
        openid: wxContext.OPENID,
        createTime: db.serverDate()
      }
    })
    return { success: true, orderId: result._id }
  } catch (err) {
    return { success: false, error: err }
  }
}
