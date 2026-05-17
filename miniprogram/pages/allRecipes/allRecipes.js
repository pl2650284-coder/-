// 所有菜品管理页面
Page({
  data: {
    allRecipes: [],
    loading: true,
    isEditing: false,
    selectedIds: [],
    isAllSelected: false
  },

  onLoad() {
    this.loadAllRecipes();
  },

  onShow() {
    // 页面显示时重新加载数据，确保显示最新的菜谱
    this.loadAllRecipes();
  },

  // 加载所有菜谱
  loadAllRecipes() {
    this.setData({ loading: true });

    wx.cloud.callFunction({
      name: 'getRecipes',
      data: {
        page: 1,
        pageSize: 1000 // 一次性加载所有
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

      this.setData({
        allRecipes: recipeList,
        loading: false
      });
    }).catch(err => {
      console.error('加载所有菜谱失败：', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  // 切换编辑模式
  toggleEditMode() {
    this.setData({
      isEditing: !this.data.isEditing,
      selectedIds: [],
      isAllSelected: false
    });
  },

  // 切换单个选中状态
  toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    const selectedIds = [...this.data.selectedIds];
    const index = selectedIds.indexOf(id);

    if (index > -1) {
      selectedIds.splice(index, 1);
    } else {
      selectedIds.push(id);
    }

    this.setData({
      selectedIds: selectedIds,
      isAllSelected: selectedIds.length === this.data.allRecipes.length && this.data.allRecipes.length > 0
    });
  },

  // 全选/取消全选
  toggleSelectAll() {
    if (this.data.isAllSelected) {
      this.setData({
        selectedIds: [],
        isAllSelected: false
      });
    } else {
      const allIds = this.data.allRecipes.map(item => item._id);
      this.setData({
        selectedIds: allIds,
        isAllSelected: true
      });
    }
  },

  // 批量删除
  batchDelete() {
    if (this.data.selectedIds.length === 0) return;

    wx.showModal({
      title: '确认删除',
      content: `确定要删除选中的 ${this.data.selectedIds.length} 个菜品吗？`,
      confirmColor: '#ff4444',
      success: (res) => {
        if (res.confirm) {
          this.doBatchDelete();
        }
      }
    });
  },

  // 执行批量删除
  doBatchDelete() {
    wx.showLoading({ title: '删除中...' });

    const deletePromises = this.data.selectedIds.map(id => {
      return wx.cloud.callFunction({
        name: 'deleteRecipe',
        data: { recipeId: id }
      }).catch(err => {
        console.error(`删除 ${id} 失败：`, err);
        return null; // 继续执行其他删除
      });
    });

    Promise.all(deletePromises).then(() => {
      wx.hideLoading();
      wx.showToast({ title: '删除成功', icon: 'success' });

      // 重新加载数据
      this.setData({
        selectedIds: [],
        isAllSelected: false,
        isEditing: false
      });
      this.loadAllRecipes();
    }).catch(err => {
      wx.hideLoading();
      console.error('批量删除失败：', err);
      wx.showToast({ title: '删除失败', icon: 'none' });
    });
  },

  // 跳转到详情页
  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${id}`
    });
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  }
});
