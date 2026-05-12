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

    // 校验权限（仅作者可修改）
    const recipe = await db.collection('recipes').doc(recipeId).get();
    if (!recipe.data) {
      return { code: 404, message: '菜谱不存在' };
    }
    if (recipe.data.authorOpenid !== OPENID) {
      return { code: 403, message: '没有修改权限' };
    }

    // 执行更新
    await db.collection('recipes').doc(recipeId).update({
      data: {
        name,
        ingredients,
        coverUrl,
        tags,
        steps: steps.map(step => ({
          description: step.description || '',
          image: step.image || ''
        })),
        updateTime: db.serverDate() // 新增更新时间
      }
    });

    return {
      code: 200,
      message: '更新成功'
    };
  } catch (err) {
    return {
      code: 500,
      message: `更新失败：${err.message}`
    };
  }
}