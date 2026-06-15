/**
 * 根据成员数计算基础配额
 * @param {Number} memberCount 家庭成员数（至少为 1）
 * @returns {Number} 基础配额
 */
function getBaseQuotaByMemberCount(memberCount) {
  var count = Math.max(memberCount || 1, 1)
  return 30 * count
}

/**
 * 计算最终配额（基础 + 扩容）
 * @param {Number} memberCount 家庭成员数
 * @param {Number} extraQuota 扩容配额
 * @returns {Number} 最终配额
 */
function getFinalQuota(memberCount, extraQuota) {
  return getBaseQuotaByMemberCount(memberCount) + Math.max(extraQuota || 0, 0)
}

module.exports = { getBaseQuotaByMemberCount, getFinalQuota }
