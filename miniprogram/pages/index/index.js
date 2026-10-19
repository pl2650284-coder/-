// pages/index/index.js
Page({
  data: {
    swiperList: [], // 轮播图数据
    recommendedRecipes: [], // 推荐菜谱
    filteredRecipes: [], // 分类筛选后的菜谱
    loading: true,
    showRandomModal: false, // 是否显示随机选菜模态框
    randomRecipes: [], // 随机推荐的菜谱
    singleRandomRecipe: null, // 单个随机选菜结果
    randomLoading: false, // 随机推荐加载状态
    cartCount: 0, // 购物车数量
    page: 1, // 当前页码
    pageSize: 50, // 每页数量 - 增加到50以确保显示所有
    hasMore: true, // 是否还有更多数据
    activeCategory: 'mostEaten', // 当前激活的分类
    categoryTitle: '最常吃', // 当前分类标题
    touchStartX: 0,
    touchStartY: 0,
    touchStartTime: 0, // 记录触摸开始时间
    isEditing: false, // 是否处于编辑状态
    isShaking: false, // 是否正在抖动
    shakeTimer: null, // 抖动定时器
    selectedFilters: {
      mealTime: '',
      taste: '',
      meat: '',
      difficulty: '',
      type: ''
    }
  },

  onLoad() {
    this.loadRecommendedRecipes();
    this.loadSwiperData();
    // 初始化显示最常吃的菜
    this.filterRecipesByCategory('mostEaten');
  },

  onShow() {
    this.updateCartCount();
    // 每次显示页面时重新加载菜谱和轮播图，确保显示最新数据
    this.loadRecommendedRecipes();
    this.loadSwiperData();
  },

  // 加载轮播图数据
  loadSwiperData() {
    // 从本地存储加载轮播图数据，如果没有则使用默认数据
    try {
      const swiperList = wx.getStorageSync('swiperList');
      if (swiperList && swiperList.length > 0) {
        this.setData({ swiperList: swiperList });
      } else {
        // 默认轮播图数据
        const defaultSwiperList = [
          {
            id: 1,
            url: '/images/default-cover.png',
            title: '今日推荐：宫保鸡丁'
          },
          {
            id: 2,
            url: '/images/default-cover.png',
            title: '热门菜谱：红烧肉'
          },
          {
            id: 3,
            url: '/images/default-cover.png',
            title: '新手入门：西红柿鸡蛋'
          },
          {
            id: 4,
            url: '/images/default-cover.png',
            title: '节气美食：冬至汤圆'
          }
        ];
        this.setData({ swiperList: defaultSwiperList });
      }
    } catch (e) {
      console.error('加载轮播图数据失败', e);
      // 默认轮播图数据
      const defaultSwiperList = [
        {
          id: 1,
          url: '/images/default-cover.png',
          title: '今日推荐：宫保鸡丁'
        },
        {
          id: 2,
          url: '/images/default-cover.png',
          title: '热门菜谱：红烧肉'
        },
        {
          id: 3,
          url: '/images/default-cover.png',
          title: '新手入门：西红柿鸡蛋'
        },
        {
          id: 4,
          url: '/images/default-cover.png',
          title: '节气美食：冬至汤圆'
        }
      ];
      this.setData({ swiperList: defaultSwiperList });
    }
  },

  // 加载推荐菜谱
  loadRecommendedRecipes() {
    this.setData({ loading: true });
    wx.cloud.callFunction({
      name: 'getRecipes',
      data: {
        page: 1,
        pageSize: 1000 // 加载所有菜谱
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

      // 为每个菜谱添加滑动相关属性
      const recipeListWithTouch = recipeList.map(item => ({
        ...item,
        translateX: 0,
        transition: 'transform 0.3s ease'
      }));

      this.setData({
        recommendedRecipes: recipeListWithTouch,
        loading: false,
        page: 1,
        hasMore: false // 已经加载了所有，不需要更多
      });
      // 根据当前分类筛选菜谱
      this.filterRecipesByCategory(this.data.activeCategory);
    }).catch(err => {
      console.error('加载推荐菜谱失败：', err);
      console.error('错误详情：', err.message, err.stack);
      this.setData({ loading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none',
        duration: 2000
      });
    });
  },

  // 根据分类筛选菜谱
  filterRecipesByCategory(category) {
    let filtered = [];
    const allRecipes = this.data.recommendedRecipes;

    switch (category) {
      case 'mostEaten':
        // 最常吃的菜 - 显示前6个
        filtered = allRecipes.slice(0, 6);
        break;
      case 'recentlyAdded':
        // 最近添加的菜 - 按创建时间倒序显示前6个
        filtered = [...allRecipes]
          .sort((a, b) => (b.createTime || 0) - (a.createTime || 0))
          .slice(0, 6);
        break;
      case 'quickSimple':
        // 快速简单的菜 - 显示标签为简单的前6个
        filtered = allRecipes
          .filter(r => r.tags && r.tags.difficulty === '简单')
          .slice(0, 6);
        // 如果没有足够的简单菜品，就显示所有的前6个
        if (filtered.length === 0) {
          filtered = allRecipes.slice(0, 6);
        }
        break;
      default:
        filtered = allRecipes.slice(0, 6);
    }

    // 为每个菜谱添加滑动相关属性
    const filteredWithTouch = filtered.map(item => ({
      ...item,
      translateX: item.translateX || 0,
      transition: item.transition || 'transform 0.3s ease'
    }));

    // 直接更新数据
    this.setData({
      filteredRecipes: filteredWithTouch
    });
  },

  // 切换分类 - Tab切换模式
  switchCategory(e) {
    const category = e.currentTarget.dataset.category;

    // 如果点击的是当前已激活的分类，不做任何操作
    if (this.data.activeCategory === category) {
      return;
    }

    // 获取分类标题
    const categoryTitles = {
      'mostEaten': '最常吃',
      'recentlyAdded': '想吃榜',
      'quickSimple': '简快菜'
    };

    // 切换分类并更新显示内容
    this.setData({
      activeCategory: category,
      categoryTitle: categoryTitles[category] || '推荐菜谱'
    });

    // 使用 wx.nextTick 确保 DOM 更新完成后再筛选菜谱
    wx.nextTick(() => {
      this.filterRecipesByCategory(category);
    });
  },

  // 触摸开始
  touchStart(e) {
    const touch = e.touches[0];
    this.setData({
      touchStartX: touch.clientX,
      touchStartY: touch.clientY,
      touchStartTime: Date.now() // 记录触摸开始时间
    });
  },

  // 触摸移动
  touchMove(e) {
    // 如果处于编辑状态，禁用滑动
    if (this.data.isEditing) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - this.data.touchStartX;
    const deltaY = touch.clientY - this.data.touchStartY;
    const deltaTime = Date.now() - this.data.touchStartTime; // 计算触摸时间

    // 判断是否为左右滑动（水平滑动距离大于垂直滑动距离，且滑动时间大于100ms）
    // 或者快速滑动（时间小于100ms但水平滑动距离大于垂直滑动距离且水平距离大于15）
    if ((Math.abs(deltaX) > Math.abs(deltaY) && deltaTime > 100) ||
      (deltaTime <= 100 && Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 15)) {
      const recipeId = e.currentTarget.dataset.id;
      const filteredRecipes = this.data.filteredRecipes;

      // 更新对应菜谱项的translateX值
      const updatedRecipes = filteredRecipes.map(item => {
        if (item._id === recipeId) {
          // 限制滑动距离，右滑最大0，左滑最大0（禁用左滑）
          const translateX = Math.min(0, Math.max(0, deltaX));
          return {
            ...item,
            translateX: translateX,
            transition: 'none' // 移动过程中不使用过渡动画
          };
        }
        return item;
      });

      this.setData({ filteredRecipes: updatedRecipes });
    }
  },

  // 触摸结束
  touchEnd(e) {
    // 如果处于编辑状态，禁用滑动
    if (this.data.isEditing) return;

    const recipeId = e.currentTarget.dataset.id;
    const filteredRecipes = this.data.filteredRecipes;
    const currentItem = filteredRecipes.find(item => item._id === recipeId);

    if (!currentItem) return;

    const touchEndX = e.changedTouches[0].clientX;
    const deltaX = touchEndX - this.data.touchStartX;
    const deltaY = e.changedTouches[0].clientY - this.data.touchStartY;
    const deltaTime = Date.now() - this.data.touchStartTime; // 计算触摸时间

    // 判断是否为有效的滑动操作（考虑滑动距离和时间）
    const isValidSwipe = (Math.abs(deltaX) > Math.abs(deltaY)) &&
      (deltaTime > 100 && Math.abs(deltaX) > 50) ||
      (deltaTime <= 100 && Math.abs(deltaX) > 30);

    // 如果不是有效的滑动操作，重置位置
    if (!isValidSwipe) {
      const updatedRecipes = filteredRecipes.map(item => {
        if (item._id === recipeId) {
          return {
            ...item,
            translateX: 0,
            transition: 'transform 0.3s ease'
          };
        }
        return item;
      });

      this.setData({ filteredRecipes: updatedRecipes });
      return;
    }

    // 判断滑动方向和距离
    let translateX = currentItem.translateX || 0;

    // 右滑动 - 恢复原界面
    if (deltaX > 50) { // 增加触发阈值到50
      translateX = 0;

      const updatedRecipes = filteredRecipes.map(item => {
        if (item._id === recipeId) {
          return {
            ...item,
            translateX: translateX,
            transition: 'transform 0.3s ease'
          };
        }
        return item;
      });

      this.setData({ filteredRecipes: updatedRecipes });
    }
    // 左滑动 - 禁用左滑功能
    else if (deltaX < -50) {
      // 禁用左滑功能，不执行任何操作，直接重置位置
      const updatedRecipes = filteredRecipes.map(item => {
        if (item._id === recipeId) {
          return {
            ...item,
            translateX: 0, // 保持原位置
            transition: 'transform 0.3s ease'
          };
        }
        return item;
      });

      this.setData({ filteredRecipes: updatedRecipes });
    }
    // 轻微滑动，保持当前状态
    else {
      const updatedRecipes = filteredRecipes.map(item => {
        if (item._id === recipeId) {
          return {
            ...item,
            translateX: 0,
            transition: 'transform 0.3s ease'
          };
        }
        return item;
      });

      this.setData({ filteredRecipes: updatedRecipes });
    }
  },

  // 长按事件处理
  handleLongPress(e) {
    // 如果已经在编辑状态，则不处理
    if (this.data.isEditing) return;

    // 进入编辑状态，显示删除按钮并开始抖动
    this.setData({
      isEditing: true,
      isShaking: true
    });

    // 设置3秒后停止抖动
    const timer = setTimeout(() => {
      this.setData({
        isShaking: false
      });
    }, 3000);

    this.setData({
      shakeTimer: timer
    });
  },

  // 取消编辑状态
  cancelEditing() {
    // 清除定时器
    if (this.data.shakeTimer) {
      clearTimeout(this.data.shakeTimer);
    }

    // 重置所有菜谱的抖动和位置
    const filteredRecipes = this.data.filteredRecipes.map(item => ({
      ...item,
      translateX: 0,
      transition: 'transform 0.3s ease'
    }));

    this.setData({
      filteredRecipes: filteredRecipes,
      isEditing: false,
      isShaking: false
    });
  },

  // 删除菜谱项（新的删除方式）
  deleteRecipeByButton(e) {
    const recipeId = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个菜谱吗？',
      success: (res) => {
        if (res.confirm) {
          // 调用云函数删除
          wx.cloud.callFunction({
            name: 'deleteRecipe',
            data: { recipeId: recipeId }
          }).then(() => {
            // 从 filteredRecipes 中删除
            const updatedFilteredRecipes = this.data.filteredRecipes.filter(item => item._id !== recipeId);
            // 从 recommendedRecipes 中删除
            const updatedRecommendedRecipes = this.data.recommendedRecipes.filter(item => item._id !== recipeId);

            this.setData({
              filteredRecipes: updatedFilteredRecipes,
              recommendedRecipes: updatedRecommendedRecipes
            });

            // 如果删除后没有菜谱了，退出编辑状态
            if (updatedFilteredRecipes.length === 0) {
              this.cancelEditing();
            }

            // 同时从购物车中移除该菜品
            const currentCart = wx.getStorageSync('shoppingCart') || [];
            const updatedCart = currentCart.filter(item => item.recipeId !== recipeId);
            wx.setStorageSync('shoppingCart', updatedCart);

            wx.showToast({ title: '删除成功', icon: 'success' });
          }).catch(err => {
            console.error('删除失败', err);
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  },

  // 加载更多推荐菜谱（下滑加载更多）
  loadMoreRecipes() {
    if (!this.data.hasMore || this.data.loading) return;

    this.setData({ loading: true });
    const nextPage = this.data.page + 1;

    wx.cloud.callFunction({
      name: 'getRecipes',
      data: {
        page: nextPage,
        pageSize: this.data.pageSize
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

      // 为每个菜谱添加滑动相关属性
      const recipeListWithTouch = recipeList.map(item => ({
        ...item,
        translateX: 0,
        transition: 'transform 0.3s ease'
      }));

      this.setData({
        recommendedRecipes: [...this.data.recommendedRecipes, ...recipeListWithTouch],
        loading: false,
        page: nextPage,
        hasMore: recipeList.length >= this.data.pageSize
      });
      // 重新筛选当前分类的菜谱
      this.filterRecipesByCategory(this.data.activeCategory);
    }).catch(err => {
      console.error('加载更多菜谱失败：', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  // 处理筛选条件变化
  onFilterChange: function (e) {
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

    // 如果选择了"不限"，则设为空字符串，否则设置为选中的值
    selectedFilters[filterType] = selectedValue === '不限' ? '' : selectedValue;

    this.setData({ selectedFilters });
  },

  // 显示随机选菜模态框
  showRandomRecipeModal() {
    this.setData({
      showRandomModal: true,
      randomRecipes: [],
      selectedFilters: {
        mealTime: '',
        taste: '',
        meat: '',
        difficulty: '',
        type: ''
      }
    });
  },

  // 随机选菜
  getRandomRecipes() {
    this.setData({ randomLoading: true });

    // 使用实际的筛选条件
    const filters = this.data.selectedFilters;

    wx.cloud.callFunction({
      name: 'getRandomRecipes',
      data: { filters: filters }
    }).then(res => {
      const randomRecipes = (res.result && res.result.data) || [];

      // 如果有结果，取第一个作为显示结果
      if (randomRecipes.length > 0) {
        const singleResult = randomRecipes[0];
        // 跳转到随机结果页面（描述在结果页面生成）
        wx.navigateTo({
          url: `/pages/randomResult/randomResult?recipe=${encodeURIComponent(JSON.stringify(singleResult))}&filters=${encodeURIComponent(JSON.stringify(filters))}`
        });
      } else {
        this.setData({
          randomLoading: false,
          showRandomModal: false,
          noResults: true
        });
        wx.showToast({ title: '没有符合条件的菜谱', icon: 'none' });
      }
    }).catch(err => {
      console.error('获取随机菜谱失败：', err);
      this.setData({ randomLoading: false });
      wx.showToast({ title: '获取失败', icon: 'none' });
    });
  },

  // 重新随机 - 供其他页面调用
  reRandomize() {
    this.getRandomRecipes();
  },

  // 隐藏随机选菜模态框
  hideRandomModal() {
    this.setData({
      showRandomModal: false,
      singleRandomRecipe: null
    });
  },

  // 阻止模态框内容区域点击事件冒泡
  preventModalTap(e) {
    // 阻止事件冒泡，避免点击模态框内部时关闭模态框
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    return false;
  },

  // 跳转到菜谱详情页
  goToDetail(e) {
    const recipeId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${recipeId}`
    });
  },

  // 加入购物车
  addToCart(e) {
    const recipe = e.currentTarget.dataset.recipe;
    wx.showModal({
      title: '加入购物车',
      content: `确定将「${recipe.name}」加入购物车吗？`,
      success: (res) => {
        if (res.confirm) {
          // 添加到购物清单
          const newItem = {
            _id: 'cart_' + Date.now(),
            name: recipe.name,
            isPurchased: false,
            recipeId: recipe._id,
            addTime: new Date().toLocaleString('zh-CN')
          };

          // 更新本地购物车数据
          const currentCart = wx.getStorageSync('shoppingCart') || [];
          currentCart.push(newItem);
          wx.setStorageSync('shoppingCart', currentCart);

          // 更新购物车数量
          this.updateCartCount();

          wx.showToast({
            title: '已加入购物车',
            icon: 'success'
          });
        }
      }
    });
  },

  // 跳转到点餐页
  goToMenu() {
    wx.switchTab({
      url: '/pages/menu/menu'
    });
  },

  // 跳转到添加菜谱页
  goToAddRecipe() {
    wx.navigateTo({
      url: '/pages/add/add'
    });
  },

  // 跳转到分类管理页面
  goToCategoryManage(e) {
    const categoryType = e.currentTarget.dataset.type;
    wx.navigateTo({
      url: `/pages/category/category?type=${categoryType}`
    });
  },

  // 跳转到购物车页面
  goToCart() {
    wx.navigateTo({
      url: '/pages/cart/cart'
    });
  },

  // 跳转到所有菜品管理页面
  goToAllRecipes() {
    wx.navigateTo({
      url: '/pages/allRecipes/allRecipes'
    });
  },

  // 更新购物车数量
  updateCartCount() {
    const cartItems = wx.getStorageSync('shoppingCart') || [];
    this.setData({ cartCount: cartItems.length });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadRecommendedRecipes();
    wx.stopPullDownRefresh();
  },

  // 上拉加载更多
  onReachBottom() {
    this.loadMoreRecipes();
  },

  // 获取分类标题
  getCategoryTitle() {
    const titles = {
      mostEaten: '最常吃',
      recentlyAdded: '想吃榜',
      quickSimple: '简快菜'
    };
    return titles[this.data.activeCategory] || '推荐';
  },

  // 获取分类副标题
  getCategorySubtitle() {
    const subtitles = {
      mostEaten: '你的日常最爱',
      recentlyAdded: '新发现的美食',
      quickSimple: '快速上手的美味'
    };
    return subtitles[this.data.activeCategory] || '发现美味';
  }
});
