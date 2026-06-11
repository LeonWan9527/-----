// 必须在所有模块加载前初始化云环境，防止 store.js/family.js 顶层
// wx.cloud.database() 因云环境未就绪而超时
wx.cloud.init({
  env: 'cloud1-d9gcw4kdta6a6282f',
  traceUser: true
})

App({
  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 以上的基础库以使用云能力')
    }
  }
})
