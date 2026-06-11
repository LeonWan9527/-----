const { addStore, updateStore, getStoreById } = require('../../utils/store')
const { getMyFamily, checkUserSpaceStatus } = require('../../utils/family')

Page({
  data: {
    isEdit: false,
    editId: '',
    categories: ['火锅', '烧烤', '川菜', '粤菜', '日料', '西餐', '甜品', '其他'],
    categoryIndex: 0,
    priceError: '',
    spaceStatus: null,
    formData: {
      name: '',
      category: '',
      image: '',
      address: '',
      latitude: '',
      longitude: '',
      rating: 5,
      remark: ''
    }
  },

  async onLoad(options) {
    if (options.id && options.id !== 'new') {
      this.setData({ isEdit: true, editId: options.id })
      await this.loadStore(options.id)
    }
    
    await this.loadSpaceStatus()
  },

  async loadSpaceStatus() {
    try {
      const status = await checkUserSpaceStatus()
      this.setData({ spaceStatus: status })
    } catch (err) {
      console.error('获取空间状态失败', err)
    }
  },

  async loadStore(id) {
    try {
      const store = await getStoreById(id)
      const categoryIndex = this.data.categories.indexOf(store.category)
      this.setData({
        formData: {
          name: store.name || '',
          category: store.category || '',
          image: store.image || '',
          address: store.address || '',
          latitude: store.latitude || '',
          longitude: store.longitude || '',
          rating: store.rating || 5,
          remark: store.remark || ''
        },
        categoryIndex: categoryIndex >= 0 ? categoryIndex : 0
      })
    } catch (err) {
      wx.showToast({ title: '加载失败', icon: 'none' })
      console.error(err)
    }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    
    this.setData({
      [`formData.${field}`]: value
    })
  },

  onCategoryChange(e) {
    const index = e.detail.value
    this.setData({
      categoryIndex: index,
      'formData.category': this.data.categories[index]
    })
  },

  setRating(e) {
    const rating = e.currentTarget.dataset.rating
    this.setData({ 'formData.rating': rating })
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        const fileSize = res.tempFiles[0].size
        
        // 检查文件大小，限制10MB
        if (fileSize > 10 * 1024 * 1024) {
          wx.showToast({ title: '宝宝图片太大了，超过10MB咯', icon: 'none', duration: 2000 })
          return
        }
        
        wx.showLoading({ title: '压缩上传中...' })
        
        // 压缩图片，质量20%
        wx.compressImage({
          src: tempFilePath,
          quality: 20,
          success: (compressRes) => {
            const compressedPath = compressRes.tempFilePath
            const cloudPath = `stores/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`
            
            wx.cloud.uploadFile({
              cloudPath,
              filePath: compressedPath
            }).then(uploadRes => {
              wx.hideLoading()
              this.setData({
                'formData.image': uploadRes.fileID
              })
              wx.showToast({ title: '上传成功', icon: 'success' })
            }).catch(err => {
              wx.hideLoading()
              wx.showToast({ title: '上传失败', icon: 'none' })
              console.error(err)
            })
          },
          fail: (err) => {
            console.log('压缩失败，上传原图', err)
            const cloudPath = `stores/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`
            wx.cloud.uploadFile({
              cloudPath,
              filePath: tempFilePath
            }).then(uploadRes => {
              wx.hideLoading()
              this.setData({
                'formData.image': uploadRes.fileID
              })
            }).catch(uploadErr => {
              wx.hideLoading()
              wx.showToast({ title: '上传失败', icon: 'none' })
              console.error(uploadErr)
            })
          }
        })
      }
    })
  },

  chooseLocation() {
    wx.chooseLocation({
      success: (res) => {
        console.log('选择位置成功', res)
        const name = res.name || ''
        const address = res.address || ''
        
        this.setData({
          'formData.name': name || this.data.formData.name,
          'formData.address': address || name,
          'formData.latitude': res.latitude,
          'formData.longitude': res.longitude
        })
        wx.showToast({ title: '位置已选择', icon: 'success' })
      },
      fail: (err) => {
        console.log('选择位置失败', err)
        if (err.errMsg.indexOf('cancel') !== -1) {
          wx.showToast({ title: '已取消选择', icon: 'none' })
        } else {
          wx.showToast({ title: '选择位置失败', icon: 'none' })
        }
      }
    })
  },

  async saveStore() {
    const { formData, editId, spaceStatus } = this.data
    
    if (!formData.name.trim()) {
      wx.showToast({ title: '请输入门店名称', icon: 'none' })
      return
    }

    // 检查空间容量（新增时）
    if (!editId && spaceStatus && !spaceStatus.canAdd) {
      wx.showToast({ title: '空间已满，请先删除门店或扩容', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })

    const category = formData.category || this.data.categories[0] || '其他'

    const storeData = {
      name: formData.name.trim(),
      category: category,
      image: formData.image,
      address: formData.address,
      latitude: formData.latitude,
      longitude: formData.longitude,
      rating: formData.rating,
      remark: formData.remark
    }

    try {
      if (editId) {
        await updateStore(editId, storeData)
      } else {
        await addStore(storeData)
      }
      
      wx.hideLoading()
      wx.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: err.message || '保存失败', icon: 'none' })
      console.error(err)
    }
  }
})
