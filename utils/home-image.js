/**
 * 根据原图大小返回压缩质量
 * @param {Number} originSizeKB
 * @returns {Number} quality (1-100)
 */
function getCompressQuality(originSizeKB) {
  var originMB = originSizeKB / 1024
  if (originMB <= 3) return 10
  if (originMB <= 6) return 5
  return 1
}

/**
 * 获取文件大小（KB）
 */
function getFileSizeKB(filePath) {
  return new Promise(function (resolve, reject) {
    wx.getFileInfo({
      filePath: filePath,
      success: function (res) { resolve(res.size / 1024) },
      fail: reject
    })
  })
}

/**
 * 执行单次压缩
 */
function doCompress(src, quality) {
  return new Promise(function (resolve, reject) {
    wx.compressImage({
      src: src,
      quality: quality,
      success: function (res) { resolve(res.tempFilePath) },
      fail: function () { reject(new Error('图片处理失败，请重试')) }
    })
  })
}

/**
 * 统一图片选择、压缩、上传（含大小校验 + 二轮压缩）
 * @param {Object} options
 * @param {String} options.folder 云存储文件夹名
 * @param {Number} [options.maxOriginMB=10]
 * @param {Number} [options.maxUploadMB=1]
 * @returns {Promise<{fileID: String, sizeKB: Number}>}
 */
async function chooseAndUploadImage(options) {
  var opts = options || {}
  var folder = opts.folder || 'images'
  var maxOriginMB = opts.maxOriginMB || 10
  var maxUploadMB = opts.maxUploadMB || 1
  var maxOriginBytes = maxOriginMB * 1024 * 1024

  // 1. 选择图片
  var mediaRes = await new Promise(function (resolve, reject) {
    wx.chooseMedia({
      count: 1, mediaType: ['image'],
      success: resolve, fail: function () { reject(new Error('已取消')) }
    })
  })

  var file = mediaRes.tempFiles[0]
  var originSize = file.size

  // 2. 原图大小校验
  if (originSize > maxOriginBytes) {
    throw new Error('图片过大，请选择 ' + maxOriginMB + 'MB 以内的图片')
  }

  wx.showLoading({ title: '压缩上传中...', mask: true })

  try {
    var srcPath = file.tempFilePath
    var originKB = originSize / 1024
    var quality = getCompressQuality(originKB)

    // 3. 第一轮压缩
    var compressedPath = await doCompress(srcPath, quality)
    var compressedKB = await getFileSizeKB(compressedPath)

    // 4. 如果仍超过上限，降档二次压缩
    if (compressedKB > maxUploadMB * 1024) {
      var lowerQuality = Math.max(quality / 2, 1)
      compressedPath = await doCompress(srcPath, lowerQuality)
      compressedKB = await getFileSizeKB(compressedPath)
    }

    // 5. 二次压缩后仍超过上限 → 拒绝
    if (compressedKB > maxUploadMB * 1024) {
      wx.hideLoading()
      throw new Error('图片过大，请选择更小的图片')
    }

    // 6. 上传
    var cloudPath = folder + '/' + Date.now() + '-' + Math.random().toString(36).substr(2, 9) + '.jpg'
    var uploadRes = await new Promise(function (resolve, reject) {
      wx.cloud.uploadFile({
        cloudPath: cloudPath, filePath: compressedPath,
        success: resolve, fail: function () { reject(new Error('上传失败，请重试')) }
      })
    })

    wx.hideLoading()
    return { fileID: uploadRes.fileID, sizeKB: Math.round(compressedKB) }

  } catch (err) {
    wx.hideLoading()
    throw err
  }
}

/**
 * 将云存储 fileID 转为缩略图 URL（列表页用，加载快）
 * @param {String} fileID 云存储 fileID，如 cloud://xxx.jpg
 * @param {Number} [w=200] 宽度
 * @param {Number} [h=200] 高度
 * @returns {String} 带缩略处理的 fileID
 */
function thumbnail(fileID, w, h) {
  if (!fileID || !fileID.startsWith('cloud://')) return fileID || ''
  w = w || 200
  h = h || 200
  return fileID + '?imageView2/1/w/' + w + '/h/' + h + '/q/60'
}

module.exports = { chooseAndUploadImage, getCompressQuality, thumbnail }
