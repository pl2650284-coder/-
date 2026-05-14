// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const _ = db.command
    const { filters = {} } = event

    // 构建查询条件
    let whereCondition = { isDeleted: false }

    // 如果有筛选条件，添加到查询中
    if (filters.taste) whereCondition['tags.taste'] = filters.taste
    if (filters.meat) whereCondition['tags.meat'] = filters.meat
    if (filters.difficulty) whereCondition['tags.difficulty'] = filters.difficulty

    // 查询符合条件的菜谱总数
    const countResult = await db.collection('recipes')
      .where(whereCondition)
      .count()

    // 如果没有符合条件的菜谱，返回空数组
    if (countResult.total === 0) {
      return {
        code: 200,
        data: [],
        message: '没有找到符合条件的菜谱'
      }
    }

    // 生成随机索引
    const randomCount = Math.min(3, countResult.total) // 最多返回3个
    const randomIndexes = []
    const usedIndexes = new Set()

    while (randomIndexes.length < randomCount) {
      const randomIndex = Math.floor(Math.random() * countResult.total)
      if (!usedIndexes.has(randomIndex)) {
        usedIndexes.add(randomIndex)
        randomIndexes.push(randomIndex)
      }
    }

    // 查询所有符合条件的菜谱
    const allRecipes = await db.collection('recipes')
      .where(whereCondition)
      .get()

    // 随机选择菜谱
    const randomRecipes = randomIndexes.map(index => ({
      ...allRecipes.data[index],
      _random: Math.random() // 用于保持随机顺序
    })).sort((a, b) => a._random - b._random)
      .slice(0, randomCount)
      .map(({ _random, ...recipe }) => recipe)

    return {
      code: 200,
      data: randomRecipes,
      total: randomRecipes.length
    }
  } catch (err) {
    console.error('获取随机菜谱失败：', err)
    return {
      code: 500,
      message: `获取随机菜谱失败：${err.message}`
    }
  }
}