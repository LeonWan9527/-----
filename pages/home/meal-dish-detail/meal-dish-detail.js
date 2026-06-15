var { getVisibleDishes, deleteDish } = require('../../../utils/home-meal')

Page({
  data: { dish: null, loading: true },

  onLoad(options) {
    if (options.id) this.loadDish(options.id)
  },

  async loadDish(id) {
    try {
      var dishes = await getVisibleDishes()
      var dish = dishes.find(function (d) { return d._id === id })
      this.setData({ dish: dish || null, loading: false })
    } catch (err) { this.setData({ loading: false }) }
  },

  goToEdit() {
    wx.navigateTo({ url: '/pages/home/meal-dish-edit/meal-dish-edit?id=' + this.data.dish._id })
  },

  deleteCurrent() {
    var self = this
    wx.showModal({
      title: '确认删除', content: '确定要删除这道菜吗？', confirmColor: '#FF6B6B',
      success: function (res) {
        if (res.confirm) {
          deleteDish(self.data.dish._id).then(function () {
            wx.showToast({ title: '删除成功', icon: 'success' })
            setTimeout(function () { wx.navigateBack() }, 1500)
          })
        }
      }
    })
  }
})
