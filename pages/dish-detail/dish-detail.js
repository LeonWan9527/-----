Page({
  data: {
    dish: {}
  },

  onLoad(options) {
    const id = options.id
    this.loadDish(id)
  },

  loadDish(id) {
    const db = wx.cloud.database()
    db.collection('dishes').doc(id).get()
      .then(res => {
        this.setData({ dish: res.data })
      })
      .catch(err => {
        wx.showToast({ title: '加载失败', icon: 'none' })
        console.error(err)
      })
  }
})
