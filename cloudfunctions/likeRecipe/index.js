const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  try {
    const { OPENID } = cloud.getWXContext()
    const { recipeId, action } = event

    if (!recipeId) {
      return { code: 400, message: '缺少菜谱ID' }
    }

    // 获取当前菜谱的点赞数
    const recipe = await db.collection('recipes').doc(recipeId).get()
    if (!recipe.data) {
      return { code: 404, message: '菜谱不存在' }
    }

    let newLikeCount = recipe.data.likeCount || 0

    if (action === 'like') {
      // 点赞
      newLikeCount += 1
    } else if (action === 'unlike') {
      // 取消点赞
      newLikeCount = Math.max(0, newLikeCount - 1)
    } else {
      return { code: 400, message: '无效的操作类型' }
    }

    // 更新菜谱的点赞数
    await db.collection('recipes')
      .doc(recipeId)
      .update({
        data: {
          likeCount: newLikeCount,
          updateTime: Date.now()
        }
      })

    return {
      code: 200,
      message: action === 'like' ? '点赞成功' : '取消点赞成功',
      data: {
        likeCount: newLikeCount
      }
    }

  } catch (err) {
    console.error('点赞操作失败：', err)
    return {
      code: 500,
      message: `操作失败：${err.message}`
    }
  }
}