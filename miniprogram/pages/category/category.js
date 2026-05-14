// pages/category/category.js
Page({
  data: {
    categoryType: '', // 分类类型：mostEaten, recentlyAdded, quickSimple
    categoryName: '', // 分类名称
    recipeList: [], // 该分类下的菜品列表
    allRecipes: [], // 所有菜品列表
    loading: true,
    isEditing: false, // 是否处于编辑模式
    touchStartX: 0,
    touchStartY: 0,
    touchStartTime: 0,
    draggedItem: null, // 正在拖动的菜品
    dragOverItem: null, // 拖动目标位置的菜品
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

      // 为每个菜品添加触摸相关属性
      const recipeListWithTouch = recipeList.map(item => ({
        ...item,
        translateX: 0,
        showDelete: false
      }));

      this.setData({
        allRecipes: recipeListWithTouch,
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

  // 添加菜品到分类
  addToCategory(e) {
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

    wx.showToast({ title: '添加成功', icon: 'success' });
  },

  // 从分类中移除菜品
  removeFromCategory(e) {
    const recipeId = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认移除',
      content: '确定要从该分类中移除这个菜品吗？',
      success: (res) => {
        if (res.confirm) {
          const updatedRecipeList = this.data.recipeList.filter(item => item._id !== recipeId);
          this.setData({ recipeList: updatedRecipeList });

          // 保存到本地存储
          wx.setStorageSync(`category_${this.data.categoryType}`, updatedRecipeList);

          wx.showToast({ title: '移除成功', icon: 'success' });
        }
      }
    });
  },

  // 进入编辑模式
  enterEditMode() {
    this.setData({ isEditing: true });
  },

  // 退出编辑模式
  exitEditMode() {
    this.setData({
      isEditing: false,
      draggedItem: null,
      dragOverItem: null
    });
  },

  // 触摸开始（用于拖动）
  touchStart(e) {
    if (!this.data.isEditing) return;

    const touch = e.touches[0];
    const recipeId = e.currentTarget.dataset.id;

    this.setData({
      touchStartX: touch.clientX,
      touchStartY: touch.clientY,
      touchStartTime: Date.now(),
      draggedItem: recipeId
    });

    // 阻止默认滚动行为
    e.preventDefault();
    e.stopPropagation();

    // 添加触摸移动事件监听器
    this.touchMoved = false;
  },

  // 触摸移动（用于拖动）
  touchMove(e) {
    if (!this.data.isEditing || !this.data.draggedItem) return;

    // 阻止默认滚动行为
    e.preventDefault();
    e.stopPropagation();

    const touch = e.touches[0];
    const recipeId = e.currentTarget.dataset.id;
    const recipeList = this.data.recipeList;
    const draggedIndex = recipeList.findIndex(item => item._id === this.data.draggedItem);
    const targetIndex = recipeList.findIndex(item => item._id === recipeId);

    // 计算移动距离
    const deltaX = touch.clientX - this.data.touchStartX;
    const deltaY = touch.clientY - this.data.touchStartY;

    // 标记已经移动
    this.touchMoved = true;

    // 判断垂直拖动阈值
    if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 10) {
      if (draggedIndex !== -1 && targetIndex !== -1 && draggedIndex !== targetIndex) {
        // 创建新数组进行排序
        const newRecipeList = [...recipeList];

        // 计算移动方向
        if (deltaY < 0 && targetIndex === draggedIndex + 1) {
          // 向上移动
          [newRecipeList[draggedIndex], newRecipeList[targetIndex]] = [newRecipeList[targetIndex], newRecipeList[draggedIndex]];
        } else if (deltaY > 0 && targetIndex === draggedIndex - 1) {
          // 向下移动
          [newRecipeList[draggedIndex], newRecipeList[targetIndex]] = [newRecipeList[targetIndex], newRecipeList[draggedIndex]];
        }

        // 只有当位置发生变化时才更新
        if (JSON.stringify(recipeList) !== JSON.stringify(newRecipeList)) {
          this.setData({
            recipeList: newRecipeList
          });

          // 更新触摸起点
          this.setData({
            touchStartX: touch.clientX,
            touchStartY: touch.clientY
          });

          // 保存到本地存储
          wx.setStorageSync(`category_${this.data.categoryType}`, newRecipeList);
        }
      }
    }
  },

  // 触摸结束（用于拖动）
  touchEnd(e) {
    if (!this.data.isEditing) return;

    // 阻止默认滚动行为
    e.preventDefault();
    e.stopPropagation();

    // 重置拖动状态
    this.setData({
      draggedItem: null,
      touchMoved: false
    });
  },

  // 处理拖动排序
  handleDragSort(recipeId, deltaY) {
    const recipeList = [...this.data.recipeList];
    const currentIndex = recipeList.findIndex(item => item._id === recipeId);

    if (currentIndex === -1) return;

    let newIndex = currentIndex;

    // 根据滑动方向确定新位置
    if (deltaY < 0) {
      // 向上滑动，前移
      newIndex = Math.max(0, currentIndex - 1);
    } else if (deltaY > 0) {
      // 向下滑动，后移
      newIndex = Math.min(recipeList.length - 1, currentIndex + 1);
    }

    // 交换位置
    if (newIndex !== currentIndex) {
      const [removed] = recipeList.splice(currentIndex, 1);
      recipeList.splice(newIndex, 0, removed);

      this.setData({
        recipeList: recipeList
      });

      // 保存到本地存储
      wx.setStorageSync(`category_${this.data.categoryType}`, recipeList);
    }
  },

  // 左滑动删除
  handleSwipeToDelete(e) {
    if (!this.data.isEditing) return;

    const recipeId = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认删除',
      content: '确定要从分类中删除这个菜品吗？',
      success: (res) => {
        if (res.confirm) {
          const updatedRecipeList = this.data.recipeList.filter(item => item._id !== recipeId);
          this.setData({ recipeList: updatedRecipeList });

          // 保存到本地存储
          wx.setStorageSync(`category_${this.data.categoryType}`, updatedRecipeList);

          wx.showToast({ title: '删除成功', icon: 'success' });
        }
      }
    });
  },

  
  // 点击处理（防止误触）
  handleTap(e) {
    // 如果正在拖动，不处理点击事件
    if (this.data.draggedItem) {
      return;
    }
  },

  // 处理编辑按钮点击
  handleEditBtn() {
    if (this.data.isEditing) {
      this.exitEditMode();
    } else {
      this.enterEditMode();
    }
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  }
});