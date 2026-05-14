// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const _ = db.command

    // 获取购物清单
    const result = await db.collection('shoppingList')
      .orderBy('createTime', 'desc')
      .get()

    return {
      code: 200,
      data: result.data,
      total: result.data.length
    }
  } catch (err) {
    console.error('获取购物清单失败：', err)
    return {
      code: 500,
      message: `获取购物清单失败：${err.message}`
    }
  }
}