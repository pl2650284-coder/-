const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  try {
    const { OPENID } = cloud.getWXContext()
    const { recipeId, isLike, checkStatus } = event

    if (!recipeId) {
      return { code: 400, message: '缺少菜谱ID' }
    }

    const likesCollection = db.collection('user_likes')
    
    // 检查点赞状态
    if (checkStatus) {
      const existing = await likesCollection
        .where({ recipeId, userId: OPENID })
        .count()
      return {
        code: 200,
        isLiked: existing.total > 0
      }
    }

    if (isLike) {
      // 收藏
      const existing = await likesCollection
        .where({ recipeId, userId: OPENID })
        .count()
      if (existing.total > 0) {
        return { code: 200, message: '已收藏' }
      }
      await likesCollection.add({
        data: {
          recipeId,
          userId: OPENID,
          createTime: db.serverDate()
        }
      })
    } else {
      // 取消收藏
      await likesCollection
        .where({ recipeId, userId: OPENID })
        .remove()
    }

    // 更新收藏数
    await db.collection('recipes')
      .doc(recipeId)
      .update({
        data: {
          likeCount: isLike ? _.inc(1) : _.inc(-1)
        }
      })

    return {
      code: 200,
      message: isLike ? '收藏成功' : '取消收藏成功'
    }

  } catch (err) {
    return {
      code: 500,
      message: `操作失败：${err.message}`
    }
  }
}