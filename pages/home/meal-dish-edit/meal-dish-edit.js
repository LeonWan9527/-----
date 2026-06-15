var { getVisibleDishes, saveDish } = require('../../../utils/home-meal')
var { chooseAndUploadImage } = require('../../../utils/home-image')

var CATEGORIES = ['🥗 减脂', '🥩 吃肉', '🥬 素菜', '🍚 主食', '🥣 汤羹', '🍲 凉菜', '🍮 甜品', '🥤 饮品']

Page({
  data: {
    isEdit: false, editId: '',
    categories: CATEGORIES, categoryIndex: 0,
    formData: { name: '', category: CATEGORIES[0], image: '', imageSizeKB: 0, calories: '', description: '', ingredients: '' }
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ isEdit: true, editId: options.id })
      this.loadDish(options.id)
    }
  },

  async loadDish(id) {
    var dishes = await getVisibleDishes()
    var dish = dishes.find(function (d) { return d._id === id })
    if (!dish) { wx.showToast({ title: '菜品不存在', icon: 'none' }); return }
    var idx = CATEGORIES.indexOf(dish.category)
    this.setData({
      categoryIndex: idx >= 0 ? idx : 0,
      formData: { name: dish.name || '', category: dish.category || CATEGORIES[0], image: dish.image || '', imageSizeKB: dish.imageSizeKB || 0, calories: dish.calories || '', description: dish.description || '', ingredients: dish.ingredients || '' }
    })
  },

  onInput(e) {
    var data = {}
    data['formData.' + e.currentTarget.dataset.field] = e.detail.value
    this.setData(data)
  },
  onCategoryChange(e) {
    this.setData({ categoryIndex: parseInt(e.detail.value), 'formData.category': CATEGORIES[e.detail.value] })
  },

  chooseImage() {
    var self = this
    chooseAndUploadImage({ folder: 'dishes' }).then(function (r) {
      self.setData({ 'formData.image': r.fileID, 'formData.imageSizeKB': r.sizeKB })
      wx.showToast({ title: '上传成功', icon: 'success' })
    }).catch(function (err) {
      wx.showToast({ title: err.message || '上传失败', icon: 'none' })
    })
  },

  async saveDish() {
    var form = this.data.formData
    if (!form.name.trim()) { wx.showToast({ title: '请输入菜品名称', icon: 'none' }); return }
    wx.showLoading({ title: '保存中...', mask: true })
    try {
      var payload = { name: form.name.trim(), category: form.category, image: form.image, imageSizeKB: form.imageSizeKB, calories: form.calories, description: form.description, ingredients: form.ingredients }
      if (this.data.isEdit) payload._id = this.data.editId
      await saveDish(payload)
      wx.hideLoading(); wx.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(function () { wx.navigateBack() }, 1500)
    } catch (err) { wx.hideLoading(); wx.showToast({ title: err.message || '保存失败', icon: 'none' }) }
  }
})
