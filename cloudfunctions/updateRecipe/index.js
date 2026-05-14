const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const { recipeId, name, ingredients, coverUrl, tags, steps } = event;
    const { OPENID } = cloud.getWXContext();

    // 校验参数
    if (!recipeId) {
      return { code: 400, message: '缺少菜谱ID' };
    }
    if (!name || !ingredients || !steps.length) {
      return { code: 400, message: '菜名、原料和步骤为必填项' };
    }

    // 菜谱详情
    const recipe = await db.collection('recipes').doc(recipeId).get();
    if (!recipe.data) {
      return { code: 404, message: '菜谱不存在' };
    }

    // 执行更新
    await db.collection('recipes').doc(recipeId).update({
      data: {
        name,
        coverUrl,
        ingredients,
        tags: tags || {},
        steps: steps || [],
        updateTime: Date.now()
      }
    });

    return {
      code: 200,
      message: '更新成功',
      data: {
        _id: recipeId,
        name,
        coverUrl,
        ingredients,
        tags,
        steps,
        updateTime: Date.now()
      }
    };
  } catch (err) {
    console.error('更新菜谱失败：', err);
    return {
      code: 500,
      message: `更新失败：${err.message}`
    };
  }
}