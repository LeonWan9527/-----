const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event) => {
  const wxContext = cloud.getWXContext()
  const { templateId, data, page } = event

  if (!templateId || !data) {
    return { code: 400, message: '缺少 templateId 或 data' }
  }

  try {
    const result = await cloud.openapi.subscribeMessage.send({
      touser: wxContext.OPENID,
      page: page || 'pages/menstrual/index/index',
      data: data,
      templateId: templateId,
      miniprogramState: 'developer'
    })
    return { code: 0, message: 'ok', errCode: result.errCode }
  } catch (err) {
    if (err.errCode === 43101) {
      return { code: 43101, message: '用户未订阅或已拒绝' }
    }
    return { code: 5000, message: err.message || '发送失败', errCode: err.errCode }
  }
}
