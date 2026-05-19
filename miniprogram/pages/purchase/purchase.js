// pages/purchase/purchase.js
const FamilySync = require('../../utils/familySync.js');

Page({
  data: {
    shoppingList: [],
    displayList: [],
    loading: true,
    touchStartX: 0,
    touchStartY: 0,
    touchStartTime: 0,
    myFamily: null,
    dataListener: null,
    currentSwipedId: null,
    statusBarHeight: 0
  },

  onLoad() {
    // 获取状态栏高度
    const systemInfo = wx.getSystemInfoSync();
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight || 44
    });

    this.checkFamilyStatus();
    this.loadShoppingList();
  },

  onShow() {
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
        if (familyData.shoppingList) {
          this.mergeAndUpdateList(familyData.shoppingList);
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

  // 合并并更新列表
  mergeAndUpdateList(sourceList) {
    const listWithState = sourceList.map((item, index) => ({
      ...item,
      id: item._id || item.id || `item_${index}`,
      isSwiped: false
    }));
    this.setData({
      shoppingList: listWithState,
      displayList: listWithState,
      loading: false
    });
  },

  async loadShoppingList() {
    this.setData({ loading: true });

    // 优先从本地存储加载（包含从购物车添加的食材）
    try {
      const localList = wx.getStorageSync('purchaseList');
      if (localList && localList.length > 0) {
        this.mergeAndUpdateList(localList);
        return;
      }
    } catch (e) {
      console.log('从本地存储加载失败');
    }

    // 优先尝试从家庭组加载
    if (this.data.myFamily) {
      try {
        const familyList = await FamilySync.getFamilyShoppingList();
        if (familyList && familyList.length > 0) {
          this.mergeAndUpdateList(familyList);
          return;
        }
      } catch (e) {
        console.log('从家庭组加载失败，尝试云函数');
      }
    }

    // 从云函数加载
    wx.cloud.callFunction({
      name: 'getShoppingList',
      data: {}
    }).then(res => {
      const shoppingList = (res.result && res.result.data) || [];
      if (shoppingList.length === 0) {
        // 如果没有数据，使用示例数据
        this.setDemoData();
      } else {
        this.mergeAndUpdateList(shoppingList);
      }
    }).catch(err => {
      console.error('加载采购清单失败：', err);
      // 出错时也使用示例数据
      this.setDemoData();
    });
  },

  // 设置示例数据
  setDemoData() {
    const demoData = [
      { id: 'demo_1', name: '算法', isPurchased: true },
      { id: 'demo_2', name: '阿萨法撒', isPurchased: true },
      { id: 'demo_3', name: '算法', isPurchased: true },
      { id: 'demo_4', name: '沙发发', isPurchased: true }
    ];
    this.setData({
      shoppingList: demoData,
      displayList: demoData,
      loading: false
    });
  },

  // 触摸开始
  touchStart(e) {
    const touch = e.touches[0];
    this.setData({
      touchStartX: touch.clientX,
      touchStartY: touch.clientY,
      touchStartTime: Date.now()
    });
  },

  // 触摸移动
  touchMove(e) {
    // 可以添加拖拽跟随效果
  },

  // 触摸结束
  touchEnd(e) {
    const itemId = e.currentTarget.dataset.id;
    const touchEndX = e.changedTouches[0].clientX;
    const deltaX = touchEndX - this.data.touchStartX;
    const deltaY = e.changedTouches[0].clientY - this.data.touchStartY;

    // 判断是否为有效的滑动操作
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 30) {
      if (deltaX < 0) {
        // 左滑 - 显示删除
        this.setSwipeState(itemId, true);
      } else {
        // 右滑 - 隐藏删除
        this.setSwipeState(itemId, false);
      }
    }
  },

  // 点击项
  onItemTap(e) {
    const itemId = e.currentTarget.dataset.id;
    const currentItem = this.data.displayList.find(item => item.id === itemId);

    if (currentItem && currentItem.isSwiped) {
      // 如果已经滑动，则关闭
      this.setSwipeState(itemId, false);
    } else if (this.data.currentSwipedId) {
      // 如果有其他项处于滑动状态，则关闭其他项
      this.setSwipeState(this.data.currentSwipedId, false);
    }
  },

  // 设置滑动状态
  setSwipeState(itemId, isSwiped) {
    const updatedList = this.data.displayList.map(item => {
      if (isSwiped) {
      // 打开模式：只打开指定项，关闭其他项
        return {
          ...item,
          isSwiped: item.id === itemId
        };
      } else {
      // 关闭模式：关闭指定项
        if (item.id === itemId) {
          return { ...item, isSwiped: false };
        }
        return item;
      }
    });

    this.setData({
      displayList: updatedList,
      currentSwipedId: isSwiped ? itemId : null
    });
  },

  // 添加自定义采购项
  addCustomItem() {
    wx.showModal({
      title: '添加采购项',
      editable: true,
      placeholderText: '请输入采购项名称',
      success: (res) => {
        if (res.confirm && res.content) {
          const newItem = {
            id: 'custom_' + Date.now(),
            _id: 'custom_' + Date.now(),
            name: res.content,
            isPurchased: false,
            isSwiped: false,
            isCustom: true
          };

          const newList = [...this.data.displayList, newItem];
          this.setData({
            shoppingList: newList,
            displayList: newList
          });

          this.syncToFamily();
          wx.showToast({ title: '添加成功', icon: 'success' });
        }
      }
    });
  },

  // 批量添加
  batchAddItems() {
    wx.showModal({
      title: '批量添加',
      editable: true,
      placeholderText: '用逗号或换行分隔多个项目',
      success: (res) => {
        if (res.confirm && res.content) {
          const items = res.content.split(/[,\n，]/).filter(item => item.trim() !== '');

          if (items.length === 0) {
            wx.showToast({ title: '请输入有效的采购项', icon: 'none' });
            return;
          }

          wx.showLoading({ title: '添加中...' });

          wx.cloud.callFunction({
            name: 'addShoppingItems',
            data: { items: items.map(name => ({ name, isCustom: true })) }
          }).then(res => {
            wx.hideLoading();
            if (res.result && res.result.code === 200) {
              this.loadShoppingList();
              wx.showToast({
                title: res.result.message,
                icon: 'success'
              });
            } else {
              wx.showToast({
                title: (res.result && res.result.message) || '添加失败',
                icon: 'none'
              });
            }
          }).catch(err => {
            wx.hideLoading();
            console.error('批量添加失败：', err);
            wx.showToast({ title: '添加失败', icon: 'none' });
          });
        }
      }
    });
  },

  // 删除采购项
  deleteItem(e) {
    const itemId = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个采购项吗？',
      success: (res) => {
        if (res.confirm) {
          const updatedList = this.data.displayList.filter(item => item.id !== itemId);
          this.setData({
            shoppingList: updatedList,
            displayList: updatedList,
            currentSwipedId: null
          });

          this.syncToFamily();
          wx.showToast({ title: '删除成功', icon: 'success' });
        }
      }
    });
  },

  // 清空所有
  clearAllItems() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有采购物品吗？此操作不可恢复',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            shoppingList: [],
            displayList: []
          });
          this.syncToFamily();
          wx.showToast({ title: '已清空', icon: 'success' });
        }
      }
    });
  },

  // 切换采购状态
  togglePurchased(e) {
    const itemId = e.currentTarget.dataset.id;
    const list = this.data.displayList;
    const item = list.find(i => i.id === itemId);

    if (item) {
      const newStatus = !item.isPurchased;

      const updatedList = list.map(i => {
        if (i.id === itemId) {
          return { ...i, isPurchased: newStatus };
        }
        return i;
      });

      this.setData({
        shoppingList: updatedList,
        displayList: updatedList
      });

      // 如果标记为已采购，同步到采购历史
      if (newStatus) {
        this.addToPurchaseHistory(item.name);
      }

      this.syncToFamily();

      wx.cloud.callFunction({
        name: 'updateShoppingItem',
        data: {
          itemId: item._id || itemId,
          isPurchased: newStatus
        }
      }).catch(err => {
        console.error('更新采购状态失败：', err);
      });

      wx.showToast({
        title: newStatus ? '已标记为已采购' : '已取消采购标记',
        icon: 'success'
      });
    }
  },

  // 添加到采购历史
  addToPurchaseHistory(itemName) {
    try {
      const purchaseHistory = wx.getStorageSync('purchaseHistory') || [];
      const today = new Date();
      const todayStr = today.toLocaleDateString('zh-CN');
      const timeStr = today.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      
      // 检查当天是否已有记录
      const todayIndex = purchaseHistory.findIndex(item => item.date === todayStr);
      
      if (todayIndex >= 0) {
        // 如果当天已有记录，添加到items数组
        const updatedHistory = [...purchaseHistory];
        if (!updatedHistory[todayIndex].items) {
          updatedHistory[todayIndex].items = [];
        }
        updatedHistory[todayIndex].items.push({
          id: Date.now(),
          name: itemName,
          time: timeStr
        });
        wx.setStorageSync('purchaseHistory', updatedHistory);
      } else {
        // 如果当天没有记录，创建新的记录
        const newRecord = {
          id: Date.now(),
          date: todayStr,
          dateSort: today.getTime(),
          items: [{
            id: Date.now(),
            name: itemName,
            time: timeStr
          }]
        };
        purchaseHistory.push(newRecord);
        // 按日期排序（最新的在前面）
        purchaseHistory.sort((a, b) => b.dateSort - a.dateSort);
        wx.setStorageSync('purchaseHistory', purchaseHistory);
      }
    } catch (e) {
      console.error('添加到采购历史失败', e);
    }
  },

  // 同步到家庭组和本地存储
  syncToFamily() {
    // 保存到本地存储
    try {
      wx.setStorageSync('purchaseList', this.data.shoppingList);
    } catch (e) {
      console.error('保存到本地存储失败', e);
    }

    // 同步到家庭组
    if (this.data.myFamily) {
      const listToSync = this.data.shoppingList.map(item => {
        const { isSwiped, id, ...rest } = item;
        return {
          ...rest,
          _id: item._id || item.id
        };
      });
      FamilySync.syncShoppingList(listToSync);
    }
  },

  // 清空已采购
  clearCompletedItems() {
    const completedItems = this.data.shoppingList.filter(item => item.isPurchased);
    if (completedItems.length === 0) {
      wx.showToast({
        title: '没有已采购的物品',
        icon: 'none'
      });
      return;
    }

    wx.showModal({
      title: '确认清空',
      content: `确定要清空${completedItems.length}个已采购物品吗？`,
      success: (res) => {
        if (res.confirm) {
          const updatedList = this.data.shoppingList.filter(item => !item.isPurchased);
          this.setData({
            shoppingList: updatedList,
            displayList: updatedList
          });
          this.syncToFamily();
          wx.showToast({
            title: `已清空${completedItems.length}项`,
            icon: 'success'
          });
        }
      }
    });
  }
});
