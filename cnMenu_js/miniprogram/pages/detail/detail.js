Page({
  data: {
    recipe: null,
    loading: true,
    isLiked: false
  },

  onLoad(options) {
    const recipeId = options.id;
    this.loadRecipeDetail(recipeId);
  },

  // 加载菜谱详情
  loadRecipeDetail(recipeId) {
    wx.cloud.callFunction({
      name: 'recipeService',
      data: {
        action: 'getRecipeDetail',
        recipeId
      }
    }).then(res => {
      const result = res.result;
      if (result.code === 200) {
        this.setData({
          recipe: result.data,
          loading: false
        });
        // 检查用户是否已点赞
        this.checkLikeStatus(recipeId);
      } else {
        wx.showToast({ title: result.message || '获取详情失败', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 1500);
      }
    }).catch(err => {
      console.error('获取详情失败：', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
    });
  },

  // 检查用户是否已点赞
  checkLikeStatus(recipeId) {
    // 暂时跳过点赞状态检查，因为recipeService云函数尚未实现此功能
    // 实际项目中需要在recipeService中添加checkLikeStatus功能
    this.setData({ isLiked: false });
  },

  // 切换点赞状态
  toggleLike() {
    const recipeId = this.data.recipe._id;
    const isLiked = this.data.isLiked;
    
    wx.cloud.callFunction({
      name: 'recipeService',
      data: {
        action: 'likeRecipe',
        recipeId: recipeId,
        isLike: !isLiked
      }
    }).then(res => {
      if (res.result.code === 200) {
        this.setData({
          isLiked: !isLiked,
          'recipe.likeCount': (this.data.recipe.likeCount || 0) + (isLiked ? -1 : 1)
        });
        wx.showToast({ title: res.result.message, icon: 'success' });
      } else {
        wx.showToast({ title: res.result.message || '操作失败', icon: 'none' });
      }
    }).catch(err => {
      console.error('点赞操作失败：', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  // 跳转到编辑页
  goToEdit() {
    const recipeId = this.data.recipe._id;
    wx.navigateTo({
      url: `/pages/recipeForm/recipeForm?id=${recipeId}`
    });
  }
});