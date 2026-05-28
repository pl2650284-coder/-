const FamilySync = require('../../utils/familySync.js');

Page({
  data: {
    recipeList: [],
    loading: true,
    searchKey: '',
    touchStartX: 0,
    touchStartY: 0,
    touchStartTime: 0,
    cartCount: 0, // 购物车数量
    showRandomModal: false, // 是否显示随机选菜模态框
    randomLoading: false, // 随机推荐加载状态
    selectedFilters: {
      mealTime: '',
      taste: '',
      meat: '',
      difficulty: '',
      type: ''
    },
    myFamily: null,
    dataListener: null
  },

  onLoad() {
    this.checkFamilyStatus();
    this.loadRecipes();
    this.updateCartCount();
  },

  onShow() {
    this.updateCartCount();
    this.startFamilyDataListener();
  },

  onHide() {
    this.stopFamilyDataListener();
  },

  onUnload() {
    this.stopFamilyDataListener();
  },

  // 检查家庭组状态
  checkFamilyStatus() {
    const family = FamilySync.getCurrentFamily();
    this.setData({ myFamily: family });
  },

  // 开始监听家庭数据变化
  startFamilyDataListener() {
    if (this.data.myFamily) {
      this.data.dataListener = FamilySync.startFamilyDataListener((familyData) => {
        if (familyData.shoppingCart) {
          this.setData({ cartCount: familyData.shoppingCart.length });
        }
      });
    }
  },

  // 停止监听
  stopFamilyDataListener() {
    if (this.data.dataListener) {
      clearInterval(this.data.dataListener);
      this.setData({ dataListener: null });
    }
  },

  loadRecipes() {
    this.setData({ loading: true });
    wx.cloud.callFunction({
      name: 'getRecipes',
      data: {
        page: 1,
        pageSize: 1000
      }
    }).then(res => {
      // 确保正确解析云函数返回的数据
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

      // 为每个菜品添加滑动相关属性
      const recipeListWithTouch = recipeList.map(item => ({
        ...item,
        translateX: 0,
        showWatermark: false,
        showInfoArea: true,
        showOrderButton: true,
        showButtons: false,
        transition: 'transform 0.3s ease',
        orderCount: 0 // 添加点菜计数
      }));

      this.setData({
        recipeList: recipeListWithTouch,
        loading: false
      });
    }).catch(err => {
      console.error('加载菜品失败：', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  onSearchInput(e) {
    const searchKey = e.detail.value.trim();
    this.setData({ searchKey });

    wx.cloud.callFunction({
      name: 'getRecipes',
      data: {
        page: 1,
        pageSize: 1000
      }
    }).then(res => {
      // 确保正确解析云函数返回的数据
      let allRecipes = [];
      if (res && res.result && typeof res.result === 'object') {
        if (Array.isArray(res.result)) {
          allRecipes = res.result;
        } else if (res.result.data && Array.isArray(res.result.data.list)) {
          allRecipes = res.result.data.list;
        } else if (Array.isArray(res.result.data)) {
          allRecipes = res.result.data;
        }
      }

      const filteredRecipes = searchKey
        ? allRecipes.filter(recipe =>
            recipe.name.toLowerCase().includes(searchKey.toLowerCase())
          )
        : allRecipes;

      // 为每个菜品添加滑动相关属性
      const recipeListWithTouch = filteredRecipes.map(item => ({
        ...item,
        translateX: 0,
        showWatermark: false,
        showInfoArea: true,
        showOrderButton: true,
        showButtons: false,
        transition: 'transform 0.3s ease',
        orderCount: 0 // 添加点菜计数
      }));

      this.setData({ recipeList: recipeListWithTouch });
    });
  },

  // 触摸开始
  touchStart(e) {
    const touch = e.touches[0];
    const currentTime = new Date().getTime();

    this.setData({
      touchStartX: touch.clientX,
      touchStartY: touch.clientY,
      touchStartTime: currentTime
    });
  },

  // 触摸移动
  touchMove(e) {
    const touch = e.touches[0];
    const deltaX = touch.clientX - this.data.touchStartX;
    const deltaY = touch.clientY - this.data.touchStartY;

    // 判断是否为左右滑动（水平滑动距离大于垂直滑动距离）
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      const recipeId = e.currentTarget.dataset.id;
      const recipeList = this.data.recipeList;

      // 更新对应菜品的translateX值，保持最大滑动距离为120rpx
      const updatedRecipeList = recipeList.map(item => {
        if (item._id === recipeId) {
          // 限制滑动距离不超过120rpx（保持不变）
          const translateX = Math.min(0, Math.max(-120, deltaX));
          return {
            ...item,
            translateX: translateX,
            transition: 'none' // 移动过程中不使用过渡动画
          };
        }
        return item;
      });

      this.setData({ recipeList: updatedRecipeList });
    }
  },

  // 触摸结束
  touchEnd(e) {
    const recipeId = e.currentTarget.dataset.id;
    const recipeList = this.data.recipeList;
    const currentItem = recipeList.find(item => item._id === recipeId);

    if (!currentItem) return;

    const touchEndX = e.changedTouches[0].clientX;
    const deltaX = touchEndX - this.data.touchStartX;
    const deltaTime = new Date().getTime() - this.data.touchStartTime;

    // 判断滑动方向和距离
    let translateX = currentItem.translateX || 0;
    let showWatermark = currentItem.showWatermark || false;
    let showInfoArea = currentItem.showInfoArea !== false;
    let showOrderButton = currentItem.showOrderButton !== false;
    let showButtons = currentItem.showButtons || false;

    // 左滑动 - 展开功能页面（降低阈值，提高灵敏度）
    if (deltaX < -30 || (deltaTime < 150 && deltaX < -15)) {
      translateX = -120; // 保持120rpx不变
      showWatermark = true;
      showInfoArea = false;
      showOrderButton = false;
      showButtons = true;
    }
    // 右滑动 - 收起功能页面（降低阈值，提高灵敏度）
    else if (deltaX > 30 || (deltaTime < 150 && deltaX > 15)) {
      translateX = 0;
      showWatermark = false;
      showInfoArea = true;
      showOrderButton = true;
      showButtons = false;
    }
    // 轻微滑动，根据当前状态决定最终状态
    else {
      // 如果当前已经是展开状态，则保持展开
      if (currentItem.showButtons) {
        translateX = -120; // 保持120rpx不变
        showWatermark = true;
        showInfoArea = false;
        showOrderButton = false;
        showButtons = true;
      }
      // 如果当前是收起状态，则保持收起
      else {
        translateX = 0;
        showWatermark = false;
        showInfoArea = true;
        showOrderButton = true;
        showButtons = false;
      }
    }

    // 更新对应菜品的状态
    const updatedRecipeList = recipeList.map(item => {
      if (item._id === recipeId) {
        return {
          ...item,
          translateX: translateX,
          showWatermark: showWatermark,
          showInfoArea: showInfoArea,
          showOrderButton: showOrderButton,
          showButtons: showButtons,
          transition: 'transform 0.3s ease'
        };
      }
      return item;
    });

    this.setData({ recipeList: updatedRecipeList });
  },

  // 增加点菜数量并添加到购物车
  increaseOrder(e) {
    const recipeId = e.currentTarget.dataset.id;
    const recipeList = this.data.recipeList;
    const recipe = recipeList.find(item => item._id === recipeId);

    if (!recipe) return;

    const updatedRecipeList = recipeList.map(item => {
      if (item._id === recipeId) {
        return {
          ...item,
          orderCount: (item.orderCount || 0) + 1
        };
      }
      return item;
    });

    this.setData({ recipeList: updatedRecipeList });

    // 添加到购物车
    const newItem = {
      _id: 'cart_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      name: recipe.name,
      isPurchased: false,
      recipeId: recipe._id,
      addTime: new Date().toLocaleString('zh-CN')
    };

    // 更新本地购物车数据
    const currentCart = wx.getStorageSync('shoppingCart') || [];
    currentCart.push(newItem);
    wx.setStorageSync('shoppingCart', currentCart);

    // 同步到家庭组
    if (this.data.myFamily) {
      try {
        FamilySync.syncShoppingCart(currentCart);
      } catch (e) {
        console.log('家庭组同步失败', e);
      }
    }

    // 更新购物车数量
    this.updateCartCount();

    wx.showToast({
      title: `已添加「${recipe.name}」`,
      icon: 'success',
      duration: 1000
    });
  },

  // 减少点菜数量
  decreaseOrder(e) {
    const recipeId = e.currentTarget.dataset.id;
    const recipeList = this.data.recipeList;
    const recipe = recipeList.find(item => item._id === recipeId);

    if (!recipe || (recipe.orderCount || 0) <= 0) return;

    const updatedRecipeList = recipeList.map(item => {
      if (item._id === recipeId && (item.orderCount || 0) > 0) {
        return {
          ...item,
          orderCount: (item.orderCount || 0) - 1
        };
      }
      return item;
    });

    this.setData({ recipeList: updatedRecipeList });

    // 从购物车中移除一个该菜品
    const currentCart = wx.getStorageSync('shoppingCart') || [];
    const itemIndex = currentCart.findIndex(item => item.recipeId === recipeId);
    if (itemIndex > -1) {
      currentCart.splice(itemIndex, 1);
      wx.setStorageSync('shoppingCart', currentCart);

      // 同步到家庭组
      if (this.data.myFamily) {
        try {
          FamilySync.syncShoppingCart(currentCart);
        } catch (e) {
          console.log('家庭组同步失败', e);
        }
      }

      this.updateCartCount();
    }
  },

  // 点菜功能
  async orderDish(e) {
    const dishId = e.currentTarget.dataset.id;
    const dish = this.data.recipeList.find(item => item._id === dishId);
    if (dish) {
      // 添加到购物车
      const newItem = {
        _id: 'cart_' + Date.now(),
        name: dish.name,
        isPurchased: false,
        recipeId: dish._id,
        addTime: new Date().toLocaleString('zh-CN')
      };

      // 更新本地购物车数据
      const currentCart = wx.getStorageSync('shoppingCart') || [];
      currentCart.push(newItem);
      wx.setStorageSync('shoppingCart', currentCart);

      // 同步到家庭组
      if (this.data.myFamily) {
        FamilySync.syncShoppingCart(currentCart);
      }

      // 更新购物车数量
      this.updateCartCount();

      wx.showToast({
        title: `已点：${dish.name}`,
        icon: 'success',
        duration: 1500
      });
    }
  },

  // 删除菜品
  deleteRecipe(e) {
    const recipeId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这道菜谱吗？',
      success: (res) => {
        if (res.confirm) {
          wx.cloud.callFunction({
            name: 'deleteRecipe',
            data: { recipeId }
          }).then(res => {
            // 移除可选链操作符，使用传统方式访问属性
            if (res.result && res.result.code === 200) {
              // 同时从购物车中移除该菜品
              const currentCart = wx.getStorageSync('shoppingCart') || [];
              const updatedCart = currentCart.filter(item => item.recipeId !== recipeId);
              wx.setStorageSync('shoppingCart', updatedCart);
              
              wx.showToast({ title: '删除成功', icon: 'success' });
              this.loadRecipes();
              this.updateCartCount();
            } else {
              wx.showToast({ title: '删除失败', icon: 'none' });
            }
          }).catch(err => {
            console.error('删除失败：', err);
            wx.showToast({ title: '网络错误', icon: 'none' });
          });
        }
      }
    });
  },

  // 跳转到详情页
  goToDetail(e) {
    const recipeId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${recipeId}`
    });
  },

  // 跳转到编辑页
  goToEdit(e) {
    const recipeId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?id=${recipeId}`
    });
  },

  // 跳转到购物车页面
  goToCart() {
    // 获取购物车数据
    const cartItems = wx.getStorageSync('shoppingCart') || [];
    this.setData({ cartCount: cartItems.length });

    wx.navigateTo({
      url: '/pages/cart/cart'
    });
  },

  // 更新购物车数量
  async updateCartCount() {
    // 优先从家庭组获取
    if (this.data.myFamily) {
      try {
        const familyCart = await FamilySync.getFamilyShoppingCart();
        if (familyCart && familyCart.length > 0) {
          wx.setStorageSync('shoppingCart', familyCart);
          this.setData({ cartCount: familyCart.length });
          return;
        }
      } catch (e) {
        console.log('从家庭组获取购物车失败');
      }
    }
    // 从本地存储获取
    const cartItems = wx.getStorageSync('shoppingCart') || [];
    this.setData({ cartCount: cartItems.length });
  },

  // 显示随机选菜模态框
  showRandomRecipeModal() {
    this.setData({
      showRandomModal: true,
      randomLoading: false,
      selectedFilters: {
        mealTime: '',
        taste: '',
        meat: '',
        difficulty: '',
        type: ''
      }
    });
  },

  // 隐藏随机选菜模态框
  hideRandomModal() {
    this.setData({ showRandomModal: false });
  },

  // 随机选菜
  getRandomRecipes() {
    this.setData({ randomLoading: true });
    const filters = this.data.selectedFilters;

    wx.cloud.callFunction({
      name: 'getRandomRecipes',
      data: { filters: filters }
    }).then(res => {
      const randomRecipes = (res.result && res.result.data) || [];

      if (randomRecipes.length > 0) {
        const singleResult = randomRecipes[0];
        wx.navigateTo({
          url: `/pages/randomResult/randomResult?recipe=${encodeURIComponent(JSON.stringify(singleResult))}`
        });
      } else {
        wx.showToast({ title: '没有符合条件的菜谱', icon: 'none' });
      }
    }).catch(err => {
      console.error('获取随机菜谱失败：', err);
      this.setData({ randomLoading: false });
      wx.showToast({ title: '获取失败', icon: 'none' });
    });
  },

  // 处理筛选条件变化
  onFilterChange(e) {
    const filterType = e.currentTarget.dataset.filterType;
    const selectedIndex = e.detail.value;
    const filterOptions = {
      mealTime: ['不限', '早餐', '午餐', '晚餐', '夜宵'],
      taste: ['不限', '辣', '甜', '酸', '咸', '清淡'],
      meat: ['不限', '荤', '素', '混合'],
      difficulty: ['不限', '简单', '中等', '困难'],
      type: ['不限', '家常菜', '汤羹', '主食', '小吃', '烘焙']
    };

    const selectedValue = filterOptions[filterType][selectedIndex];
    const selectedFilters = this.data.selectedFilters;
    selectedFilters[filterType] = selectedValue === '不限' ? '' : selectedValue;
    this.setData({ selectedFilters });
  },

  // 阻止模态框内容区域点击事件冒泡
  preventModalTap(e) {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    return false;
  },

  // 跳转到添加菜谱页
  goToAddRecipe() {
    wx.navigateTo({
      url: '/pages/add/add'
    });
  }
});
