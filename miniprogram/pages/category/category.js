// pages/category/category.js
Page({
  data: {
    categoryType: '', // 分类类型：mostEaten, recentlyAdded, quickSimple
    categoryName: '', // 分类名称
    recipeList: [], // 该分类下的菜品列表
    allRecipes: [], // 所有菜品列表
    loading: true,
    isEditing: false, // 是否处于编辑模式
  },

  onLoad(options) {
    const categoryType = options.type || 'mostEaten';
    const categoryNames = {
      'mostEaten': '最常吃',
      'recentlyAdded': '想吃榜',
      'quickSimple': '简快菜'
    };

    this.setData({
      categoryType: categoryType,
      categoryName: categoryNames[categoryType] || '自定义分类'
    });

    this.loadAllRecipes();
    this.loadCategoryRecipes();
  },

  // 加载所有菜品
  loadAllRecipes() {
    wx.cloud.callFunction({
      name: 'getRecipes',
      data: {}
    }).then(res => {
      const recipeList = (res.result && res.result.data && res.result.data.list) || [];

      this.setData({
        allRecipes: recipeList,
        loading: false
      });
    }).catch(err => {
      console.error('加载所有菜品失败：', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  // 加载当前分类的菜品
  loadCategoryRecipes() {
    // 从本地存储获取分类菜品
    const categoryRecipes = wx.getStorageSync(`category_${this.data.categoryType}`) || [];
    this.setData({
      recipeList: categoryRecipes
    });
  },

  // 检查某个菜品是否已在分类中
  isRecipeInCategory(recipeId) {
    return this.data.recipeList.some(item => item._id === recipeId);
  },

  // 添加菜品到分类
  addNewItem(e) {
    if (this.data.isEditing) {
      wx.showToast({
        title: '请先点击右上角“完成”再进行添加',
        icon: 'none'
      });
      return;
    }

    const recipeId = e.currentTarget.dataset.id;
    const recipe = this.data.allRecipes.find(item => item._id === recipeId);

    if (!recipe) return;

    // 检查是否已在该分类中
    const isInCategory = this.data.recipeList.some(item => item._id === recipeId);
    if (isInCategory) {
      wx.showToast({ title: '该菜品已在分类中', icon: 'none' });
      return;
    }

    // 添加到分类
    const newRecipeList = [...this.data.recipeList, recipe];
    this.setData({ recipeList: newRecipeList });

    // 保存到本地存储
    wx.setStorageSync(`category_${this.data.categoryType}`, newRecipeList);

    wx.showToast({
      title: `已成功添加【${recipe.name}】`,
      icon: 'success'
    });
  },

  // 移除卡片
  removeItem(e) {
    if (!this.data.isEditing) return;

    const recipeId = e.currentTarget.dataset.id;
    const item = this.data.recipeList.find(r => r._id === recipeId);

    wx.showModal({
      title: '确认移除',
      content: '确定要从该分类中移除这个菜品吗？',
      success: (res) => {
        if (res.confirm) {
          const updatedRecipeList = this.data.recipeList.filter(i => i._id !== recipeId);
          this.setData({ recipeList: updatedRecipeList });

          // 保存到本地存储
          wx.setStorageSync(`category_${this.data.categoryType}`, updatedRecipeList);

          wx.showToast({
            title: '已从分类中移除',
            icon: 'success'
          });
        }
      }
    });
  },

  // 切换编辑/管理模式
  toggleEditMode() {
    this.setData({
      isEditing: !this.data.isEditing
    });
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  }
});
