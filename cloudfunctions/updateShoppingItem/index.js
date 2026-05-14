// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const { itemId, isPurchased } = event

    if (!itemId) {
      return {
        code: 400,
        message: '缺少采购项ID'
      }
    }

    // 更新采购状态
    const result = await db.collection('shoppingList')
      .doc(itemId)
      .update({
        data: {
          isPurchased: isPurchased,
          updateTime: Date.now()
        }
      })

    if (result.stats.updated === 0) {
      return {
        code: 404,
        message: '采购项不存在'
      }
    }

    return {
      code: 200,
      message: isPurchased ? '已标记为已采购' : '已取消采购标记',
      data: {
        itemId,
        isPurchased
      }
    }
  } catch (err) {
    console.error('更新采购项失败：', err)
    return {
      code: 500,
      message: `更新采购项失败：${err.message}`
    }
  }
}