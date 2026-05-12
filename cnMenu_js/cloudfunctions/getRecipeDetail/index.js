const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const { recipeId } = event
    if (!recipeId) {
      return { code: 400, message: '缺少菜谱ID' }
    }

    const result = await db.collection('recipes')
      .where({
        _id: recipeId,
        isDeleted: false
      })
      .get()

    if (result.data.length === 0) {
      return { code: 404, message: '菜谱不存在或已删除' }
    }

    return {
      code: 200,
      data: result.data[0]
    }

  } catch (err) {
    return {
      code: 500,
      message: `获取详情失败：${err.message}`
    }
  }
}