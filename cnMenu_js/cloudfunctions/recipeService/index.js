// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

// 云函数入口函数
exports.main = async (event, context) => {
  const { action, ...data } = event
  
  try {
    switch (action) {
      case 'addRecipe':
        return await addRecipe(data)
      case 'deleteRecipe':
        return await deleteRecipe(data)
      case 'updateRecipe':
        return await updateRecipe(data)
      case 'getRecipes':
        return await getRecipes(data)
      case 'getRecipeDetail':
        return await getRecipeDetail(data)
      case 'likeRecipe':
        return await likeRecipe(data)
      case 'getRandomRecipes':
        return await getRandomRecipes(data)
      case 'getShoppingList':
        return await getShoppingList(data)
      case 'updateShoppingItem':
        return await updateShoppingItem(data)
      default:
        return {
          code: 400,
          message: '无效的操作类型'
        }
    }
  } catch (error) {
    console.error('云函数执行错误:', error)
    return {
      code: 500,
      message: '服务器内部错误',
      error: error.message
    }
  }
}

// 添加菜谱
async function addRecipe(data) {
  const { name, ingredients, coverUrl, tags, steps } = data
  
  const result = await db.collection('recipes').add({
    data: {
      name,
      ingredients,
      coverUrl,
      tags,
      steps,
      likeCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      isDeleted: false
    }
  })
  
  return {
    code: 200,
    message: '添加成功',
    data: result
  }
}

// 删除菜谱
async function deleteRecipe(data) {
  const { recipeId } = data
  
  await db.collection('recipes').doc(recipeId).update({
    data: {
      isDeleted: true,
      updatedAt: new Date()
    }
  })
  
  return {
    code: 200,
    message: '删除成功'
  }
}

// 更新菜谱
async function updateRecipe(data) {
  const { recipeId, name, ingredients, coverUrl, tags, steps } = data
  
  await db.collection('recipes').doc(recipeId).update({
    data: {
      name,
      ingredients,
      coverUrl,
      tags,
      steps,
      updatedAt: new Date()
    }
  })
  
  return {
    code: 200,
    message: '更新成功'
  }
}

// 获取菜谱列表
async function getRecipes(data) {
  const { page = 1, limit = 10, filters = {} } = data
  
  let query = db.collection('recipes').where({ isDeleted: false })
  
  // 应用筛选条件
  if (filters.taste) {
    query = query.where({ 'tags.taste': filters.taste })
  }
  if (filters.meat) {
    query = query.where({ 'tags.meat': filters.meat })
  }
  if (filters.difficulty) {
    query = query.where({ 'tags.difficulty': filters.difficulty })
  }
  
  // 计算总数
  const countResult = await query.count()
  const total = countResult.total
  
  // 分页查询
  const recipes = await query
    .orderBy('createdAt', 'desc')
    .skip((page - 1) * limit)
    .limit(limit)
    .get()
  
  return {
    code: 200,
    data: {
      list: recipes.data,
      total,
      page,
      limit
    }
  }
}

// 获取菜谱详情
async function getRecipeDetail(data) {
  const { recipeId } = data
  
  const recipe = await db.collection('recipes').doc(recipeId).get()
  
  if (!recipe.data || recipe.data.isDeleted) {
    return {
      code: 404,
      message: '菜谱不存在'
    }
  }
  
  return {
    code: 200,
    data: recipe.data
  }
}

// 点赞/取消点赞
async function likeRecipe(data) {
  const { recipeId, isLike } = data
  
  await db.collection('recipes').doc(recipeId).update({
    data: {
      likeCount: _.inc(isLike ? 1 : -1)
    }
  })
  
  return {
    code: 200,
    message: isLike ? '点赞成功' : '取消点赞成功'
  }
}

// 获取随机菜谱
async function getRandomRecipes(data) {
  const { filters = {} } = data
  
  // 构建查询条件
  let whereCondition = { isDeleted: false }
  
  // 应用筛选条件
  if (filters.taste && filters.taste !== '不限') {
    whereCondition['tags.taste'] = filters.taste
  }
  if (filters.meat && filters.meat !== '不限') {
    whereCondition['tags.meat'] = filters.meat
  }
  if (filters.difficulty && filters.difficulty !== '不限') {
    whereCondition['tags.difficulty'] = filters.difficulty
  }
  
  // 查询符合条件的所有菜谱
  const recipes = await db.collection('recipes')
    .where(whereCondition)
    .get()
  
  // 随机排序
  const shuffledRecipes = recipes.data.sort(() => 0.5 - Math.random())
  
  // 返回前3个随机菜谱
  const randomRecipes = shuffledRecipes.slice(0, 3)
  
  return {
    code: 200,
    data: randomRecipes
  }
}

// 获取购物清单
async function getShoppingList(data) {
  const shoppingList = await db.collection('shoppingList').get()
  
  return {
    code: 200,
    data: shoppingList.data
  }
}

// 更新购物项状态
async function updateShoppingItem(data) {
  const { itemId, isPurchased } = data
  
  await db.collection('shoppingList').doc(itemId).update({
    data: {
      isPurchased: isPurchased
    }
  })
  
  return {
    code: 200,
    message: '更新成功'
  }
}
