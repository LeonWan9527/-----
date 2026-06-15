var { getStoreDetail, saveStore } = require('../../../utils/home-store')
var { chooseAndUploadImage } = require('../../../utils/home-image')

Page({
  data: {
    isEdit: false,
    editId: '',
    categories: ['火锅', '烧烤', '菜馆', '麻辣烫', '快餐', '海鲜', '自助餐', '宝藏小店', '苍蝇小馆', '甜品', '其他'],
    categoryIndex: 0,
    formData: { name: '', category: '火锅', image: '', imageSizeKB: 0, address: '', latitude: '', longitude: '', rating: 5, avgPricePerPerson: '', remark: '' }
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ isEdit: true, editId: options.id })
      this.loadStore(options.id)
    }
  },

  async loadStore(id) {
    try {
      var store = await getStoreDetail(id)
      var catIdx = this.data.categories.indexOf(store.category)
      this.setData({
        categoryIndex: catIdx >= 0 ? catIdx : 0,
        formData: {
          name: store.name || '',
          category: store.category || '火锅',
          image: store.image || '',
          imageSizeKB: store.imageSizeKB || 0,
          address: store.address || '',
          latitude: store.latitude || '',
          longitude: store.longitude || '',
          rating: store.rating || 5,
          avgPricePerPerson: store.avgPricePerPerson ? store.avgPricePerPerson.toString() : '',
          remark: store.remark || ''
        }
      })
    } catch (err) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  onInput(e) {
    var field = e.currentTarget.dataset.field
    var data = {}
    data['formData.' + field] = e.detail.value
    this.setData(data)
  },

  onCategoryChange(e) {
    var idx = e.detail.value
    this.setData({ categoryIndex: idx, 'formData.category': this.data.categories[idx] })
  },

  setRating(e) {
    this.setData({ 'formData.rating': e.currentTarget.dataset.rating })
  },

  chooseImage() {
    var self = this
    chooseAndUploadImage({ folder: 'stores' }).then(function (result) {
      self.setData({ 'formData.image': result.fileID, 'formData.imageSizeKB': result.sizeKB })
      wx.showToast({ title: '上传成功', icon: 'success' })
    }).catch(function (err) {
      wx.showToast({ title: err.message || '上传失败', icon: 'none' })
    })
  },

  chooseLocation() {
    var self = this
    wx.chooseLocation({
      success: function (res) {
        self.setData({
          'formData.name': res.name || self.data.formData.name,
          'formData.address': res.address || res.name,
          'formData.latitude': res.latitude,
          'formData.longitude': res.longitude
        })
      }
    })
  },

  async saveStore() {
    var form = this.data.formData
    if (!form.name.trim()) {
      wx.showToast({ title: '请输入门店名称', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...', mask: true })
    try {
      var payload = {
        name: form.name.trim(),
        category: form.category,
        image: form.image,
        imageSizeKB: form.imageSizeKB,
        address: form.address,
        latitude: parseFloat(form.latitude) || 0,
        longitude: parseFloat(form.longitude) || 0,
        rating: form.rating,
        avgPricePerPerson: parseFloat(form.avgPricePerPerson) || 0,
        remark: form.remark
      }
      if (this.data.isEdit) {
        payload._id = this.data.editId
      }
      await saveStore(payload)
      wx.hideLoading()
      wx.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(function () { wx.navigateBack() }, 1500)
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: err.message || '保存失败', icon: 'none' })
    }
  }
})
