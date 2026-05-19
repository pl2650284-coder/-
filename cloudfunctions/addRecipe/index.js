// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境
const db = cloud.database()
const _ = db.command

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const {
      name,
      coverUrl,
      ingredients,
      steps,
      tags,
      likeCount = 0
    } = event

    // 验证必填字段
    if (!name || !coverUrl) {
      return {
        code: 400,
        message: '菜谱名称和封面图不能为空'
      }
    }

    // 检查是否有重复的菜品名称
    const existingRecipe = await db.collection('recipes')
      .where({
        name: name,
        isDeleted: _.neq(true)
      })
      .get()

    if (existingRecipe.data && existingRecipe.data.length > 0) {
      return {
        code: 400,
        message: '菜品名称已存在，请使用不同的名称'
      }
    }

    // 构造菜谱数据
    const recipeData = {
      name,
      coverUrl,
      ingredients: ingredients || [],
      steps: steps || [],
      tags: tags || {},
      likeCount,
      createTime: Date.now(),
      updateTime: Date.now(),
      isDeleted: false,
      createdBy: (cloud.getWXContext()).OPENID
    }

    // 添加菜谱到数据库
    const result = await db.collection('recipes').add({
      data: recipeData
    })

    return {
      code: 200,
      message: '添加成功',
      data: {
        _id: result._id,
        ...recipeData
      }
    }
  } catch (err) {
    console.error('添加菜谱失败：', err)
    return {
      code: 500,
      message: `添加菜谱失败：${err.message}`
    }
  }
}
