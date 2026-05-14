// pages/randomResult/randomResult.js
Page({
  data: {
    recipe: null, // 随机选中的菜品
    loading: true,
    description: ''
  },

  onLoad(options) {
    // 接收传递的菜品数据
    const recipeData = JSON.parse(decodeURIComponent(options.recipe || '{}'));

    if (recipeData._id) {
      // 生成描述
      const description = this.generateRecipeDescription(recipeData);

      this.setData({
        recipe: recipeData,
        description: description,
        loading: false,
        lastFilters: JSON.parse(decodeURIComponent(options.filters || '{}{}'))
      });
    } else {
      // 如果没有传递数据，关闭页面
      wx.showToast({
        title: '数据错误',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  // 生成菜品描述
  generateRecipeDescription(recipe) {
    const taste = recipe.tags.taste || '';
    const difficulty = recipe.tags.difficulty || '';
    const meat = recipe.tags.meat || '';

    let descriptions = [
      `这是一道${taste}味的${meat}菜，制作难度${difficulty}`,
      `${taste}口味，${difficulty}制作，${meat}的美味佳肴`,
      `${difficulty}制作的${taste}味${meat}，值得一试`
    ];

    return descriptions[Math.floor(Math.random() * descriptions.length)];
  },

  // 返回首页
  goBack() {
    // 直接切换到首页标签页
    wx.switchTab({
      url: '/pages/index/index'
    });
  },

  // 重新随机
  reRandomize() {
    // 直接获取新的随机结果
    wx.showLoading({
      title: '随机中...'
    });

    // 获取筛选条件
    const filters = this.data.lastFilters || {};

    wx.cloud.callFunction({
      name: 'getRandomRecipes',
      data: { filters: filters }
    }).then(res => {
      const randomRecipes = (res.result && res.result.data) || [];

      wx.hideLoading();

      if (randomRecipes.length > 0) {
        const singleResult = randomRecipes[0];
        // 直接跳转到新的随机结果页面
        wx.navigateTo({
          url: `/pages/randomResult/randomResult?recipe=${encodeURIComponent(JSON.stringify(singleResult))}&filters=${encodeURIComponent(JSON.stringify(filters))}`
        });
      } else {
        wx.showToast({
          title: '没有符合条件的菜谱',
          icon: 'none'
        });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('获取随机菜谱失败：', err);
      wx.showToast({ title: '获取失败', icon: 'none' });
    });
  },

  // 添加到购物车
  addToCart() {
    if (!this.data.recipe) return;

    wx.showModal({
      title: '加入购物车',
      content: `确定将「${this.data.recipe.name}」加入购物车吗？`,
      success: (res) => {
        if (res.confirm) {
          // 添加到购物清单
          const newItem = {
            _id: 'cart_' + Date.now(),
            name: this.data.recipe.name,
            isPurchased: false,
            recipeId: this.data.recipe._id,
            addTime: new Date().toLocaleString('zh-CN')
          };

          // 更新本地购物车数据
          const currentCart = wx.getStorageSync('shoppingCart') || [];
          currentCart.push(newItem);
          wx.setStorageSync('shoppingCart', currentCart);

          // 同时更新采购页面数据
          const pages = getCurrentPages();
          const purchasePage = pages.find(page => page.route === 'pages/purchase/purchase');
          if (purchasePage) {
            purchasePage.loadShoppingList();
          }

          wx.showToast({
            title: '已加入购物车',
            icon: 'success'
          });

          // 返回首页，传递重新随机指令
          this.reRandomize();
        }
      }
    });
  },

  // 查看详情
  goToDetail() {
    if (this.data.recipe) {
      wx.navigateTo({
        url: `/pages/detail/detail?id=${this.data.recipe._id}`
      });
    }
  }
});