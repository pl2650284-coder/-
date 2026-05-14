const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const { recipeId } = event;
    if (!recipeId) {
      return { code: 400, message: '缺少菜谱ID' };
    }

    // 执行删除（逻辑删除，保留数据）
    await db.collection('recipes')
      .doc(recipeId)
      .update({
        data: { isDeleted: true }
      });

    return {
      code: 200,
      message: '删除成功'
    };
  } catch (err) {
    return {
      code: 500,
      message: `删除失败：${err.message}`
    };
  }
}