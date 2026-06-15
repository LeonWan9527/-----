Page({
  data: {
    greeting: '你好呀',
    greetingEmoji: ' '
  },

  onLoad() {
    this.setGreeting()
  },

  setGreeting() {
    const hour = new Date().getHours()
    let greeting = '你好呀'
    let emoji = ' '
    
    if (hour < 6) {
      greeting = '夜深了'
      emoji = ' '
    } else if (hour < 9) {
      greeting = '早上好'
      emoji = '☀️'
    } else if (hour < 12) {
      greeting = '上午好'
      emoji = ' '
    } else if (hour < 14) {
      greeting = '中午好'
      emoji = ' ️'
    } else if (hour < 18) {
      greeting = '下午好'
      emoji = ' '
    } else if (hour < 22) {
      greeting = '晚上好'
      emoji = ' '
    } else {
      greeting = '夜深了'
      emoji = ' '
    }
    
    this.setData({ greeting, greetingEmoji: emoji })
  },

  goToCafeteria() {
    wx.navigateTo({ url: '/pages/cafeteria/cafeteria' })
  },

  goToFavorites() {
    wx.navigateTo({ url: '/pages/stores/stores' })
  },

  goToFamily() {
    wx.navigateTo({ url: '/pages/family/family' })
  },

  goToHome() {
    wx.navigateTo({ url: '/pages/home/index/index' })
  },

  goToMenstrual() {
    wx.navigateTo({ url: '/pages/menstrual/index/index' })
  }
})
