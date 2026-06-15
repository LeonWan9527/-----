const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { templateId, data } = event
  
  console.log('收到请求', { templateId, data, openid: wxContext.OPENID })

  try {
    await db.collection('subscribers').add({
      data: {
        openid: wxContext.OPENID,
        createTime: db.serverDate()
      }
    })
    console.log('记录订阅用户成功')
  } catch (err) {
    console.log('记录订阅用户失败或已存在', err)
  }

  try {
    const subscribers = await db.collection('subscribers').get()
    const openids = [...new Set(subscribers.data.map(s => s.openid))]
    console.log('订阅用户列表', openids)
    
    const promises = openids.map(openid => {
      console.log(`尝试发送给${openid}`)
      return cloud.openapi.subscribeMessage.send({
        touser: openid,
        templateId,
        data,
        page: '/pages/home/meal-menu/meal-menu'
      }).then(res => {
        console.log(`发送给${openid}成功`, res)
      }).catch(err => {
        console.log(`发送给${openid}失败`, err)
      })
    })

    await Promise.all(promises)
    return { success: true }
  } catch (err) {
    console.error('发送失败', err)
    return { success: false, error: err }
  }
}
