const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const result = await db.collection('orders')
      .orderBy('createTime', 'desc')
      .limit(100)
      .get()
    return { success: true, orders: result.data }
  } catch (err) {
    return { success: false, error: err }
  }
}
