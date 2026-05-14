// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const { items } = event

    if (!items || !Array.isArray(items) || items.length === 0) {
      return {
        code: 400,
        message: '缺少采购项数据'
      }
    }

    // 批量添加采购项
    const addPromises = items.map(item => {
      const newItem = {
        name: item.name.trim(),
        isPurchased: false,
        createTime: Date.now(),
        updateTime: Date.now()
      }

      // 如果是自定义项，添加标记
      if (item.isCustom) {
        newItem.isCustom = true
      }

      return db.collection('shoppingList').add({
        data: newItem
      })
    })

    const results = await Promise.all(addPromises)

    return {
      code: 200,
      message: `成功添加${items.length}项`,
      data: {
        addedCount: items.length,
        results: results
      }
    }
  } catch (err) {
    console.error('批量添加采购项失败：', err)
    return {
      code: 500,
      message: `批量添加采购项失败：${err.message}`
    }
  }
}