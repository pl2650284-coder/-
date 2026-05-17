Page({
  data: {
    recipe: null,
    loading: true,
    hasLiked: false // 是否已点赞
  },

  goBack() {
    wx.navigateBack();
  },

  onLoad(options) {
    const recipeId = options.id;
    this.loadRecipeDetail(recipeId);
    // 检查是否已点赞
    this.checkLikeStatus(recipeId);
  },

  // 加载菜谱详情
  loadRecipeDetail(recipeId) {
    wx.cloud.callFunction({
      name: 'getRecipeDetail',
      data: { recipeId }
    }).then(res => {
      const result = res.result;
      if (result.code === 200) {
        this.setData({
          recipe: result.data,
          loading: false
        });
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

  // 检查点赞状态
  checkLikeStatus(recipeId) {
    try {
      const likedRecipes = wx.getStorageSync('likedRecipes') || [];
      this.setData({
        hasLiked: likedRecipes.includes(recipeId)
      });
    } catch (e) {
      console.error('检查点赞状态失败', e);
    }
  },

  // 点赞/取消点赞
  toggleLike() {
    const recipeId = this.data.recipe._id;
    const hasLiked = this.data.hasLiked;

    wx.cloud.callFunction({
      name: 'likeRecipe',
      data: {
        recipeId: recipeId,
        action: hasLiked ? 'unlike' : 'like'
      }
    }).then(res => {
      if (res.result && res.result.code === 200) {
        const newLikeCount = hasLiked ?
          this.data.recipe.likeCount - 1 :
          this.data.recipe.likeCount + 1;

        const likedRecipes = wx.getStorageSync('likedRecipes') || [];
        if (hasLiked) {
          // 取消点赞
          const index = likedRecipes.indexOf(recipeId);
          if (index > -1) {
            likedRecipes.splice(index, 1);
          }
        } else {
          // 点赞
          likedRecipes.push(recipeId);
        }

        wx.setStorageSync('likedRecipes', likedRecipes);

        this.setData({
          recipe: {
            ...this.data.recipe,
            likeCount: newLikeCount
          },
          hasLiked: !hasLiked
        });

        wx.showToast({
          title: hasLiked ? '已取消点赞' : '点赞成功',
          icon: 'success'
        });
      } else {
        wx.showToast({
          title: (res.result && res.result.message) || '操作失败',
          icon: 'none'
        });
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
      url: `/pages/edit/edit?id=${recipeId}`
    });
  }
});