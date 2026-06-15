const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const DB = cloud.database()
const TEMPLATE_ID = 'c2rIyr3xXKzmzweB56ikByeaDUX8DoDcxLwWaKmLhQE'

function httpGet(url) {
  return new Promise(function (resolve, reject) {
    require('https').get(url, function (res) {
      var body = ''
      res.on('data', function (c) { body += c })
      res.on('end', function () {
        try { resolve(JSON.parse(body)) } catch (e) { reject(new Error(body)) }
      })
    }).on('error', reject)
  })
}

function httpPost(url, data) {
  return new Promise(function (resolve, reject) {
    var json = JSON.stringify(data)
    var u = new (require('url').URL)(url)
    var req = require('https').request({
      hostname: u.hostname, path: u.pathname + u.search, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) }
    }, function (res) {
      var body = ''
      res.on('data', function (c) { body += c })
      res.on('end', function () {
        try { resolve(JSON.parse(body)) } catch (e) { reject(new Error(body)) }
      })
    })
    req.on('error', reject)
    req.write(json)
    req.end()
  })
}

var tokenCache = { value: '', expires: 0 }

async function getAccessToken(appid, secret) {
  var now = Date.now()
  if (tokenCache.value && now < tokenCache.expires) return tokenCache.value
  var url = 'https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=' + appid + '&secret=' + secret
  var res = await httpGet(url)
  if (res.errcode) throw new Error('获取token失败: ' + JSON.stringify(res))
  tokenCache = { value: res.access_token, expires: now + (res.expires_in - 300) * 1000 }
  return tokenCache.value
}

exports.main = async (event) => {
  // 云函数默认 UTC 时间，需转为北京时间 (UTC+8)
  var now = new Date()
  now = new Date(now.getTime() + 8 * 60 * 60 * 1000)
  var today = formatDate(now)
  var nowHour = now.getHours()
  var nowMinute = now.getMinutes()
  var force = !!(event && event.force)
  var log = []

  var APPID = process.env.APPID || ''
  var SECRET = process.env.SECRET || ''
  if (!APPID || !SECRET) {
    return { sent: 0, log: ['请在云函数环境变量中配置 APPID 和 SECRET'], msg: '配置缺失' }
  }

  try {
    var accessToken = await getAccessToken(APPID, SECRET)
    log.push('token 获取成功')

    var where = { 'settings.periodReminder': true }
    if (!force) where['settings.nextReminderDate'] = today

    var res = await DB.collection('menstrual_settings').where(where).get()
    log.push('匹配到 ' + res.data.length + ' 个用户')
    if (!res.data.length) return { sent: 0, log: log, msg: '无匹配用户' }

    var sent = 0
    for (var i = 0; i < res.data.length; i++) {
      var doc = res.data[i]
      var s = doc.settings || {}

      if (!force) {
        if ((s.nextReminderDate || '') !== today) {
          log.push('跳过: 提醒日期=' + (s.nextReminderDate || '无') + ' != ' + today)
          continue
        }
        var p = (s.reminderTime || '08:00').split(':')
        if (nowHour !== parseInt(p[0]) || nowMinute !== parseInt(p[1])) {
          log.push('跳过: 当前 ' + nowHour + ':' + String(nowMinute).padStart(2, '0') + ' != 配置 ' + p[0] + ':' + p[1])
          continue
        }
      }

      try {
        var sendRes = await httpPost(
          'https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=' + accessToken,
          {
            touser: doc._openid,
            template_id: TEMPLATE_ID,
            page: 'pages/menstrual/index/index',
            data: {
              thing3: { value: force ? '测试消息' : '今天注意休息哦，不要太劳累啦~' },
              date1: { value: s.nextPeriodDate || today },
              time4: { value: s.reminderTime || '08:00' }
            },
            miniprogram_state: 'trial'
          }
        )

        if (sendRes.errcode === 0) {
          sent++
          log.push('发送成功: ' + doc._openid)
        } else {
          log.push('发送失败: ' + doc._openid + ' errcode=' + sendRes.errcode + ' ' + (sendRes.errmsg || ''))
        }
      } catch (e) {
        log.push('异常: ' + doc._openid + ' ' + (e.message || ''))
      }
    }

    return { sent: sent, log: log, msg: force ? '手动测试' : '定时触发' }
  } catch (e) {
    return { code: 5000, msg: e.message, log: log }
  }
}

function formatDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
