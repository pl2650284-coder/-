const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  try {
    const {
      page = 1,
      pageSize = 10,
      taste = '',
      meat = '',
      difficulty = ''
    } = event
    const skip = (page - 1) * pageSize

    // 构建查询条件
    let whereCondition = { isDeleted: false }
    if (taste) whereCondition['tags.taste'] = taste
    if (meat) whereCondition['tags.meat'] = meat
    if (difficulty) whereCondition['tags.difficulty'] = difficulty

    // 执行查询（添加容错处理）
    let queryResult
    try {
      queryResult = await db.collection('recipes')
        .where(whereCondition)
        .orderBy('createTime', 'desc')
        .skip(skip)
        .limit(pageSize)
        .get()
    } catch (err) {
      // 若集合不存在，返回空列表
      if (err.errCode === -502005) {
        queryResult = { data: [] }
      } else {
        throw err
      }
    }

    // 查询总条数（添加容错处理）
    let totalResult = { total: 0 }
    try {
      totalResult = await db.collection('recipes')
        .where(whereCondition)
        .count()
    } catch (err) {
      if (err.errCode !== -502005) {
        throw err
      }
    }

    return {
      code: 200,
      data: {
        list: queryResult.data,
        total: totalResult.total,
        page,
        pageSize,
        totalPages: Math.ceil(totalResult.total / pageSize)
      }
    }

  } catch (err) {
    return {
      code: 500,
      message: `获取列表失败：${err.message}`
    }
  }
}