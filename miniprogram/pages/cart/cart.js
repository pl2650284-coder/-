// pages/cart/cart.js
Page({
  data: {
    cartItems: [],
    allRecipes: []
  },

  onLoad() {
    this.loadCartItems();
    this.loadAllRecipes();
  },

  onShow() {
    // 每次显示页面时刷新购物车数据
    this.loadCartItems();
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  },

  // 加载所有菜谱数据
  loadAllRecipes() {
    wx.cloud.callFunction({
      name: 'getRecipes',
      data: {
        page: 1,
        pageSize: 1000
      }
    }).then(res => {
      let recipeList = [];
      if (res && res.result && typeof res.result === 'object') {
        if (Array.isArray(res.result)) {
          recipeList = res.result;
        } else if (res.result.data && Array.isArray(res.result.data.list)) {
          recipeList = res.result.data.list;
        } else if (Array.isArray(res.result.data)) {
          recipeList = res.result.data;
        }
      }
      this.setData({ allRecipes: recipeList });
    }).catch(err => {
      console.error('加载菜谱失败：', err);
    });
  },

  // 加载购物车数据
  loadCartItems() {
    const cartItems = wx.getStorageSync('shoppingCart') || [];
    this.setData({ cartItems });
  },

  // 将所需食材添加进采购
  addIngredientsToPurchase() {
    const { cartItems, allRecipes } = this.data;
    const ingredientsToAdd = [];

    // 立即显示加载提示
    wx.showLoading({ title: '添加中...', mask: true });

    // 遍历购物车中的每个菜品
    cartItems.forEach(cartItem => {
      const recipe = allRecipes.find(r => r._id === cartItem.recipeId);
      if (recipe && recipe.ingredients && recipe.ingredients.length > 0) {
        // 添加该菜品的所有食材
        recipe.ingredients.forEach(ing => {
          ingredientsToAdd.push({
            id: 'custom_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            name: ing.name + (ing.amount ? ' (' + ing.amount + ')' : ''),
            isPurchased: false
          });
        });
      }
    });

    if (ingredientsToAdd.length === 0) {
      wx.hideLoading();
      wx.showToast({ title: '没有可添加的食材', icon: 'none' });
      return;
    }

    // 获取现有的采购清单
    let purchaseList = wx.getStorageSync('purchaseList') || [];

    // 添加新的食材
    purchaseList = [...purchaseList, ...ingredientsToAdd];

    // 立即保存到本地存储
    wx.setStorageSync('purchaseList', purchaseList);

    // 先隐藏加载并立即跳转，异步处理家庭组同步
    wx.hideLoading();
    wx.showToast({
      title: `已添加 ${ingredientsToAdd.length} 项`,
      icon: 'success',
      duration: 1000
    });

    setTimeout(() => {
      wx.switchTab({ url: '/pages/purchase/purchase' });
    }, 1000);

    // 异步更新家庭组数据（不阻塞主流程）
    try {
      const FamilySync = require('../../utils/familySync.js');
      const familyData = FamilySync.getCurrentFamily();
      if (familyData) {
        FamilySync.syncShoppingList(purchaseList);
      }
    } catch (e) {
      console.log('家庭组同步失败', e);
    }
  },


  // 从购物车移除
  removeFromCart(e) {
    const index = e.currentTarget.dataset.index;
    const item = this.data.cartItems[index];

    wx.showModal({
      title: '确认移除',
      content: `确定要将「${item.name}」从购物车移除吗？`,
      success: (res) => {
        if (res.confirm) {
          const cartItems = [...this.data.cartItems];
          cartItems.splice(index, 1);

          wx.setStorageSync('shoppingCart', cartItems);

          // 更新采购页面数据
          const pages = getCurrentPages();
          const purchasePage = pages.find(page => page.route === 'pages/purchase/purchase');
          if (purchasePage) {
            purchasePage.loadShoppingList();
          }

          this.setData({
            cartItems,
            selectedItems: cartItems.filter(item => item.selected && !item.isPurchased)
          });
          this.calculateTotal();

          wx.showToast({
            title: '已移除',
            icon: 'success'
          });
        }
      }
    });
  },

  // 标记为已采购
  markAsPurchased(e) {
    const index = e.currentTarget.dataset.index;
    const cartItems = [...this.data.cartItems];
    const item = cartItems[index];

    item.isPurchased = !item.isPurchased;
    if (item.isPurchased) {
      item.selected = false;
    }

    wx.setStorageSync('shoppingCart', cartItems);

    this.setData({
      cartItems,
      selectedItems: cartItems.filter(item => item.selected && !item.isPurchased)
    });
    this.calculateTotal();

    wx.showToast({
      title: item.isPurchased ? '已采购' : '未采购',
      icon: 'success'
    });
  },

  // 清空购物车
  clearCart() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空购物车吗？',
      success: (res) => {
        if (res.confirm) {
          wx.setStorageSync('shoppingCart', []);

          // 更新采购页面数据
          const pages = getCurrentPages();
          const purchasePage = pages.find(page => page.route === 'pages/purchase/purchase');
          if (purchasePage) {
            purchasePage.loadShoppingList();
          }

          this.setData({
            cartItems: [],
            selectedItems: [],
            allSelected: false
          });
          this.calculateTotal();

          wx.showToast({
            title: '已清空',
            icon: 'success'
          });
        }
      }
    });
  },

  // 前往采购页面
  goToPurchase() {
    wx.switchTab({
      url: '/pages/purchase/purchase'
    });
  },

  // 前往点餐页面
  goToShopping() {
    wx.switchTab({
      url: '/pages/menu/menu'
    });
  },

  // 查看详情
  goToDetail(e) {
    const recipeId = e.currentTarget.dataset.recipeId;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${recipeId}`
    });
  }
});