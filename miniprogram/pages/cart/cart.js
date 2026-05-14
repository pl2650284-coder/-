// pages/cart/cart.js
Page({
  data: {
    cartItems: [],
    selectedItems: [],
    totalPrice: 0,
    totalCount: 0,
    allSelected: false
  },

  onLoad() {
    this.loadCartItems();
  },

  onShow() {
    // 每次显示页面时刷新购物车数据
    this.loadCartItems();
  },

  // 加载购物车数据
  loadCartItems() {
    const cartItems = wx.getStorageSync('shoppingCart') || [];
    this.setData({
      cartItems: cartItems,
      selectedItems: cartItems.filter(item => !item.isPurchased)
    });

    // 计算总价和数量
    this.calculateTotal();
  },

  // 计算总价和数量
  calculateTotal() {
    const { selectedItems } = this.data;
    const totalCount = selectedItems.length;
    const totalPrice = selectedItems.reduce((sum, item) => sum + 1, 0); // 每个菜品按1计算

    this.setData({
      totalCount,
      totalPrice,
      allSelected: totalCount > 0 && totalCount === this.data.cartItems.length
    });
  },

  // 选择/取消选择单个商品
  toggleSelect(e) {
    const index = e.currentTarget.dataset.index;
    const cartItems = [...this.data.cartItems];
    const item = cartItems[index];

    if (!item.isPurchased) {
      item.selected = !item.selected;
      this.setData({
        cartItems,
        selectedItems: cartItems.filter(item => item.selected && !item.isPurchased)
      });
      this.calculateTotal();
    }
  },

  // 全选/取消全选
  toggleSelectAll() {
    const { allSelected, cartItems } = this.data;
    const newSelectedState = !allSelected;

    const updatedCartItems = cartItems.map(item => {
      if (!item.isPurchased) {
        return { ...item, selected: newSelectedState };
      }
      return item;
    });

    this.setData({
      cartItems: updatedCartItems,
      selectedItems: updatedCartItems.filter(item => item.selected && !item.isPurchased),
      allSelected: newSelectedState
    });
    this.calculateTotal();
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