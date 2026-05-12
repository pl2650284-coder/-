// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境
const db = cloud.database()
const _ = db.command

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const { filters = {} } = event
    const { mealTime, taste, meat, difficulty, type } = filters
    
    // 构建查询条件
    let whereCondition = { isDeleted: false }
    if (taste) whereCondition['tags.taste'] = taste
    if (meat) whereCondition['tags.meat'] = meat
    if (difficulty) whereCondition['tags.difficulty'] = difficulty
    if (type) whereCondition['tags.type'] = type
    if (mealTime) whereCondition['tags.mealTime'] = mealTime
    
    // 执行查询（添加容错处理）
    let queryResult
    try {
      queryResult = await db.collection('recipes')
        .where(whereCondition)
        .get()
    } catch (err) {
      // 若集合不存在，返回空列表
      if (err.errCode === -502005) {
        queryResult = { data: [] }
      } else {
        throw err
      }
    }
    
    const recipes = queryResult.data
    
    // 随机排序
    const shuffledRecipes = recipes.sort(() => 0.5 - Math.random())
    
    // 返回前3个随机菜谱
    const randomRecipes = shuffledRecipes.slice(0, 3)
    
    return {
      code: 200,
      data: randomRecipes
    }
  } catch (err) {
    return {
      code: 500,
      message: `获取随机菜谱失败：${err.message}`
    }
  }
}