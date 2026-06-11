Page({
  goToMenu() {
    wx.navigateTo({ url: '/pages/menu/menu' })
  },
  goToOrders() {
    wx.navigateTo({ url: '/pages/orders/orders' })
  },
  goToDishManage() {
    wx.navigateTo({ url: '/pages/dish-edit/dish-edit' })
  }
})
