const { getStores, deleteStore, importSharedStore, sortStoresByDistance, formatDistance } = require('../../utils/store')
const { getCurrentLocation } = require('../../utils/distance')

Page({
  data: {
    stores: [],
    filteredStores: [],
    loading: true,
    searchKey: '',
    currentCategory: '',
    categories: ['全部', '火锅', '烧烤', '川菜', '粤菜', '日料', '西餐', '甜品', '其他'],
    startX: 0,
    startY: 0,
    currentIndex: -1,
    isSwiping: false,
    currentLocation: null,
    sortByDistance: false
  },

  onLoad() {
    this.loadStores()
  },

  onShow() {
    this.loadStores()
    this.getLocation()
  },

  async getLocation() {
    try {
      const location = await getCurrentLocation()
      this.setData({ currentLocation: location })
    } catch (err) {
      console.log('获取位置失败，距离排序不可用', err)
    }
  },

  async loadStores() {
    this.setData({ loading: true })
    
    try {
      const stores = await getStores()
      this.setData({ 
        stores, 
        filteredStores: stores,
        loading: false 
      })
      this.filterStores()
    } catch (err) {
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
      console.error(err)
    }
  },

  onSearchInput(e) {
    this.setData({ searchKey: e.detail.value })
    this.filterStores()
  },

  clearSearch() {
    this.setData({ searchKey: '' })
    this.filterStores()
  },

  filterByCategory(e) {
    const category = e.currentTarget.dataset.category
    this.setData({ currentCategory: category })
    this.filterStores()
  },

  filterStores() {
    const { stores, searchKey, currentCategory, sortByDistance, currentLocation } = this.data
    let filtered = [...stores]
    
    // 分类筛选
    if (currentCategory && currentCategory !== '全部') {
      filtered = filtered.filter(store => store.category === currentCategory)
    }
    
    // 搜索筛选
    if (searchKey) {
      const key = searchKey.toLowerCase()
      filtered = filtered.filter(store => 
        (store.name && store.name.toLowerCase().includes(key)) ||
        (store.address && store.address.toLowerCase().includes(key))
      )
    }
    
    // 距离排序
    if (sortByDistance && currentLocation) {
      filtered = sortStoresByDistance(filtered, currentLocation)
    }
    
    this.setData({ filteredStores: filtered })
  },

  toggleSortByDistance() {
    this.setData({ sortByDistance: !this.data.sortByDistance })
    this.filterStores()
  },

  onTouchStart(e) {
    this.setData({
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      currentIndex: e.currentTarget.dataset.index,
      isSwiping: false
    })
  },

  onTouchMove(e) {
    const { startX, startY, currentIndex, filteredStores } = this.data
    const moveX = e.touches[0].clientX
    const moveY = e.touches[0].clientY
    const diffX = moveX - startX
    const diffY = moveY - startY
    
    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 10) {
      this.setData({ isSwiping: true })
      
      const key = `filteredStores[${currentIndex}].isSwiped`
      
      if (diffX < -30) {
        this.setData({ [key]: true })
      } else if (diffX > 30) {
        this.setData({ [key]: false })
      }
    }
  },

  onTouchEnd(e) {
    this.setData({ currentIndex: -1 })
  },

  onCardTap(e) {
    if (this.data.isSwiping) {
      return
    }
    const index = e.currentTarget.dataset.cardindex
    const key = `filteredStores[${index}].isSwiped`
    this.setData({ [key]: false })
  },

  resetAllSwipe() {
    const { filteredStores } = this.data
    const updated = filteredStores.map(store => ({
      ...store,
      isSwiped: false
    }))
    this.setData({ filteredStores: updated })
  },

  addStore() {
    this.resetAllSwipe()
    wx.navigateTo({ url: '/pages/store-edit/store-edit?id=new' })
  },

  goToDetail(e) {
    const id = e.currentTarget.dataset.id
    this.resetAllSwipe()
    wx.navigateTo({ url: `/pages/store-detail/store-detail?id=${id}` })
  },

  editStore(e) {
    const id = e.currentTarget.dataset.id
    this.resetAllSwipe()
    wx.navigateTo({ url: `/pages/store-edit/store-edit?id=${id}` })
  },

  navigateToStore(e) {
    const { latitude, longitude, id } = e.currentTarget.dataset
    const store = this.data.stores.find(s => s._id === id)
    
    if (latitude && longitude) {
      wx.openLocation({
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        name: store ? store.name : '门店位置',
        scale: 18
      })
    } else {
      wx.showToast({ title: '暂无位置信息', icon: 'none' })
    }
  },

  async deleteStore(e) {
    const id = e.currentTarget.dataset.id
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个门店吗？',
      confirmColor: '#4ECDC4',
      success: async (res) => {
        if (res.confirm) {
          try {
            await deleteStore(id)
            wx.showToast({ title: '删除成功', icon: 'success' })
            this.loadStores()
          } catch (err) {
            wx.showToast({ title: '删除失败', icon: 'none' })
            console.error(err)
          }
        }
      }
    })
  },

  onShareAppMessage(e) {
    const storeId = e.target?.dataset?.id
    if (!storeId) return {}
    
    const store = this.data.stores.find(s => s._id === storeId)
    if (!store) return {}
    
    return {
      title: `推荐一家好吃的：${store.name}`,
      path: `/pages/store-detail/store-detail?id=${storeId}&from=share`,
      imageUrl: store.image || '/images/share-default.png'
    }
  }
})
