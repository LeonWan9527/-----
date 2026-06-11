Page({
  data: {
    dishes: [],
    loading: true,
    isEdit: false,
    editId: '',
    categories: ['牛肉', '羊肉', '海鲜', '凉菜', '汤品'],
    categoryIndex: 0,
    priceError: '',
    formData: {
      name: '',
      category: '牛肉',
      price: '',
      image: '',
      calories: '',
      description: '',
      ingredients: ''
    }
  },

  onLoad(options) {
    if (options.id === 'new') {
      this.setData({ isEdit: true, editId: '' })
    }
  },

  onShow() {
    if (!this.data.isEdit) {
      this.loadDishes()
    }
  },

  loadDishes() {
    this.setData({ loading: true })
    const db = wx.cloud.database()
    db.collection('dishes')
      .orderBy('category', 'asc')
      .get()
      .then(res => {
        this.setData({ dishes: res.data, loading: false })
      })
      .catch(err => {
        this.setData({ loading: false })
        console.error(err)
      })
  },

  addDish() {
    this.setData({
      isEdit: true,
      editId: '',
      categoryIndex: 0,
      priceError: '',
      formData: {
        name: '',
        category: '牛肉',
        price: '',
        image: '',
        calories: '',
        description: '',
        ingredients: ''
      }
    })
  },

  editDish(e) {
    const id = e.currentTarget.dataset.id
    const dish = this.data.dishes.find(d => d._id === id)
    if (dish) {
      const categoryIndex = this.data.categories.indexOf(dish.category)
      this.setData({
        isEdit: true,
        editId: id,
        categoryIndex: categoryIndex >= 0 ? categoryIndex : 0,
        priceError: '',
        formData: {
          name: dish.name || '',
          category: dish.category || '牛肉',
          price: dish.price !== undefined ? dish.price.toString() : '',
          image: dish.image || '',
          calories: dish.calories || '',
          description: dish.description || '',
          ingredients: dish.ingredients || ''
        }
      })
    }
  },

  goBack() {
    this.setData({ isEdit: false, priceError: '' })
    this.loadDishes()
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    
    this.setData({
      [`formData.${field}`]: value
    })

    if (field === 'price') {
      this.validatePrice(value)
    }
  },

  validatePrice(value) {
    if (value === '') {
      this.setData({ priceError: '' })
      return true
    }
    
    const price = parseFloat(value)
    if (isNaN(price)) {
      this.setData({ priceError: '请输入有效数字' })
      return false
    }
    
    if (price < 0) {
      this.setData({ priceError: '价格不能为负数' })
      return false
    }
    
    this.setData({ priceError: '' })
    return true
  },

  onCategoryChange(e) {
    const index = e.detail.value
    this.setData({
      categoryIndex: index,
      'formData.category': this.data.categories[index]
    })
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        wx.showLoading({ title: '上传中...' })
        
        const cloudPath = `dishes/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`
        wx.cloud.uploadFile({
          cloudPath,
          filePath: tempFilePath
        }).then(uploadRes => {
          wx.hideLoading()
          this.setData({
            'formData.image': uploadRes.fileID
          })
        }).catch(err => {
          wx.hideLoading()
          wx.showToast({ title: '上传失败', icon: 'none' })
          console.error(err)
        })
      }
    })
  },

  saveDish() {
    const { formData, editId } = this.data
    
    if (!formData.name.trim()) {
      wx.showToast({ title: '请输入菜品名称', icon: 'none' })
      return
    }

    if (formData.price !== '' && !this.validatePrice(formData.price)) {
      wx.showToast({ title: '请输入正确的价格', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })
    const db = wx.cloud.database()

    const price = formData.price === '' ? 0 : parseFloat(formData.price)

    const dishData = {
      name: formData.name.trim(),
      category: formData.category,
      price: price,
      image: formData.image,
      calories: formData.calories,
      description: formData.description,
      ingredients: formData.ingredients
    }

    let promise
    if (editId) {
      promise = db.collection('dishes').doc(editId).update({ data: dishData })
    } else {
      promise = db.collection('dishes').add({ data: dishData })
    }

    promise.then(() => {
      wx.hideLoading()
      wx.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(() => {
        this.setData({ isEdit: false, priceError: '' })
        this.loadDishes()
      }, 1500)
    }).catch(err => {
      wx.hideLoading()
      wx.showToast({ title: '保存失败', icon: 'none' })
      console.error(err)
    })
  },

  deleteDish(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个菜品吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (res.confirm) {
          const db = wx.cloud.database()
          db.collection('dishes').doc(id).remove()
            .then(() => {
              wx.showToast({ title: '删除成功', icon: 'success' })
              this.loadDishes()
            })
            .catch(err => {
              wx.showToast({ title: '删除失败', icon: 'none' })
              console.error(err)
            })
        }
      }
    })
  }
})
