// pages/purchase/purchase.js
const FamilySync = require('../../utils/familySync.js');

Page({
  data: {
    shoppingList: [],
    loading: true,
    touchStartX: 0,
    touchStartY: 0,
    touchStartTime: 0, // 记录触摸开始时间
    myFamily: null,
    dataListener: null
  },

  onLoad() {
    this.checkFamilyStatus();
    this.loadShoppingList();
  },

  onShow() {
    // 开始监听家庭数据变化
    this.startFamilyDataListener();
  },

  onHide() {
    // 停止监听
    this.stopFamilyDataListener();
  },

  onUnload() {
    // 停止监听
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
          const shoppingListWithTouch = familyData.shoppingList.map(item => ({
            ...item,
            translateX: 0,
            showButtons: false,
            transition: 'transform 0.3s ease',
            backgroundTransition: ''
          }));
          this.setData({ shoppingList: shoppingListWithTouch });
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

  async loadShoppingList() {
    this.setData({ loading: true });

    // 优先尝试从家庭组加载
    if (this.data.myFamily) {
      try {
        const familyList = await FamilySync.getFamilyShoppingList();
        if (familyList && familyList.length > 0) {
          const shoppingListWithTouch = familyList.map(item => ({
            ...item,
            translateX: 0,
            showButtons: false,
            transition: 'transform 0.3s ease',
            backgroundTransition: ''
          }));
          this.setData({
            shoppingList: shoppingListWithTouch,
            loading: false
          });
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
      const shoppingListWithTouch = shoppingList.map(item => ({
        ...item,
        translateX: 0,
        showButtons: false,
        transition: 'transform 0.3s ease',
        backgroundTransition: ''
      }));
      this.setData({
        shoppingList: shoppingListWithTouch,
        loading: false
      });
    }).catch(err => {
      console.error('加载采购清单失败：', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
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
    const touch = e.touches[0];
    const deltaX = touch.clientX - this.data.touchStartX;
    const deltaY = touch.clientY - this.data.touchStartY;
    const deltaTime = Date.now() - this.data.touchStartTime; // 计算触摸时间
    
    // 判断是否为左右滑动（水平滑动距离大于垂直滑动距离，且滑动时间大于100ms）
    // 或者快速滑动（时间小于100ms但水平滑动距离大于垂直滑动距离且水平距离大于15）
    if ((Math.abs(deltaX) > Math.abs(deltaY) && deltaTime > 100) || 
        (deltaTime <= 100 && Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 15)) {
      const itemId = e.currentTarget.dataset.id;
      const shoppingList = this.data.shoppingList;
      
      // 更新对应采购项的translateX值（只允许右滑，最大滑动距离为80）
      const updatedShoppingList = shoppingList.map(item => {
        if (item._id === itemId) {
          // 限制滑动距离，只允许右滑，最大滑动距离为80
          const translateX = Math.min(80, Math.max(0, deltaX)); // 只允许向右滑动
          
          // 根据滑动距离计算背景颜色过渡值
          let backgroundTransition = '';
          if (translateX < 5) {
            // 接近原始状态，使用当前状态的颜色
            backgroundTransition = item.isPurchased ? 
              'linear-gradient(135deg, rgba(129, 108, 98, 0.5) 0%, rgba(93, 78, 70, 0.5) 100%)' : 
              'linear-gradient(135deg, rgba(238, 120, 39, 0.5) 0%, rgba(209, 101, 26, 0.5) 100%)';
          } else if (translateX > 75) {
            // 接近切换状态，使用切换后的颜色
            backgroundTransition = item.isPurchased ? 
              'linear-gradient(135deg, rgba(238, 120, 39, 0.5) 0%, rgba(209, 101, 26, 0.5) 100%)' : 
              'linear-gradient(135deg, rgba(129, 108, 98, 0.5) 0%, rgba(93, 78, 70, 0.5) 100%)';
          } else {
            // 中间状态，使用更精细的混合颜色
            const progress = translateX / 80;
            
            // 使用缓动函数使过渡更丝滑
            const smoothProgress = 0.5 - 0.5 * Math.cos(Math.PI * progress);
            
            if (item.isPurchased) {
              // 从灰色到橙色
              const colors = [
                {r: 129, g: 108, b: 98},   // 起始色1
                {r: 93, g: 78, b: 70},     // 起始色2
                {r: 238, g: 120, b: 39},   // 结束色1
                {r: 209, g: 101, b: 26}    // 结束色2
              ];
              
              const startR = colors[0].r * (1 - smoothProgress) + colors[2].r * smoothProgress;
              const startG = colors[0].g * (1 - smoothProgress) + colors[2].g * smoothProgress;
              const startB = colors[0].b * (1 - smoothProgress) + colors[2].b * smoothProgress;
              const endR = colors[1].r * (1 - smoothProgress) + colors[3].r * smoothProgress;
              const endG = colors[1].g * (1 - smoothProgress) + colors[3].g * smoothProgress;
              const endB = colors[1].b * (1 - smoothProgress) + colors[3].b * smoothProgress;
              
              backgroundTransition = `linear-gradient(135deg, rgba(${Math.round(startR)}, ${Math.round(startG)}, ${Math.round(startB)}, 0.5) 0%, rgba(${Math.round(endR)}, ${Math.round(endG)}, ${Math.round(endB)}, 0.5) 100%)`;
            } else {
              // 从橙色到灰色
              const colors = [
                {r: 238, g: 120, b: 39},   // 起始色1
                {r: 209, g: 101, b: 26},   // 起始色2
                {r: 129, g: 108, b: 98},   // 结束色1
                {r: 93, g: 78, b: 70}      // 结束色2
              ];
              
              const startR = colors[0].r * (1 - smoothProgress) + colors[2].r * smoothProgress;
              const startG = colors[0].g * (1 - smoothProgress) + colors[2].g * smoothProgress;
              const startB = colors[0].b * (1 - smoothProgress) + colors[2].b * smoothProgress;
              const endR = colors[1].r * (1 - smoothProgress) + colors[3].r * smoothProgress;
              const endG = colors[1].g * (1 - smoothProgress) + colors[3].g * smoothProgress;
              const endB = colors[1].b * (1 - smoothProgress) + colors[3].b * smoothProgress;
              
              backgroundTransition = `linear-gradient(135deg, rgba(${Math.round(startR)}, ${Math.round(startG)}, ${Math.round(startB)}, 0.5) 0%, rgba(${Math.round(endR)}, ${Math.round(endG)}, ${Math.round(endB)}, 0.5) 100%)`;
            }
          }
          
          return {
            ...item,
            translateX: translateX,
            transition: 'none', // 移动过程中不使用过渡动画
            backgroundTransition: backgroundTransition
          };
        }
        return item;
      });
      
      this.setData({ shoppingList: updatedShoppingList });
    }
  },

  // 触摸结束
  touchEnd(e) {
    const itemId = e.currentTarget.dataset.id;
    const shoppingList = this.data.shoppingList;
    const currentItem = shoppingList.find(item => item._id === itemId);
    
    if (!currentItem) return;
    
    const touchEndX = e.changedTouches[0].clientX;
    const deltaX = touchEndX - this.data.touchStartX;
    const deltaY = e.changedTouches[0].clientY - this.data.touchStartY;
    const deltaTime = Date.now() - this.data.touchStartTime; // 计算触摸时间
    
    // 判断是否为有效的滑动操作（考虑滑动距离和时间）
    const isValidSwipe = (Math.abs(deltaX) > Math.abs(deltaY)) && 
                         (deltaTime > 100 && Math.abs(deltaX) > 30) || 
                         (deltaTime <= 100 && Math.abs(deltaX) > 15);
    
    // 判断滑动方向和距离
    let translateX = currentItem.translateX || 0;
    
    // 只响应右滑动 - 标记为已采购
    if (deltaX > 30 && isValidSwipe) { // 右滑触发阈值
      // 先执行向右滑动的动画
      const updatedShoppingList = shoppingList.map(item => {
        if (item._id === itemId) {
          return {
            ...item,
            translateX: 60, // 向右滑动一段距离
            transition: 'transform 0.1s ease'
          };
        }
        return item;
      });
      
      this.setData({ shoppingList: updatedShoppingList });
      
      // 延迟一段时间后再回到原始位置并切换状态
      setTimeout(() => {
        // 切换采购状态
        const isPurchased = !currentItem.isPurchased;

        // 回到原始位置并更新状态
        const finalShoppingList = this.data.shoppingList.map(item => {
          if (item._id === itemId) {
            return {
              ...item,
              isPurchased: isPurchased,
              translateX: 0, // 回到原始位置
              backgroundTransition: '', // 重置背景过渡
              transition: 'transform 0.2s ease'
            };
          }
          return item;
        });

        this.setData({ shoppingList: finalShoppingList });

        // 同步到家庭组
        this.syncToFamily();

        // 更新数据库中的状态
        wx.cloud.callFunction({
          name: 'updateShoppingItem',
          data: {
            itemId: itemId,
            isPurchased: isPurchased
          }
        }).then(res => {
          if (res.result && res.result.code === 200) {
            wx.showToast({
              title: isPurchased ? '已标记为已采购' : '已取消采购标记',
              icon: 'success'
            });
          }
        }).catch(err => {
          console.error('更新采购状态失败：', err);
        });
      }, 150);
    } else {
      // 回到原始位置
      const updatedShoppingList = shoppingList.map(item => {
        if (item._id === itemId) {
          return {
            ...item,
            translateX: 0,
            backgroundTransition: '', // 重置背景过渡
            transition: 'transform 0.3s ease'
          };
        }
        return item;
      });
      
      this.setData({ shoppingList: updatedShoppingList });
    }
  },

  // 添加自定义采购条目
  addCustomItem() {
    wx.showModal({
      title: '添加采购项',
      editable: true,
      placeholderText: '请输入采购项名称',
      success: (res) => {
        if (res.confirm && res.content) {
          const newItem = {
            _id: 'custom_' + Date.now(),
            name: res.content,
            isPurchased: false,
            isCustom: true
          };

          this.setData({
            shoppingList: [...this.data.shoppingList, newItem]
          });

          // 同步到家庭组
          this.syncToFamily();

          wx.showToast({ title: '添加成功', icon: 'success' });
        }
      }
    });
  },
  
  // 批量添加采购物品
  batchAddItems() {
    wx.showModal({
      title: '批量添加',
      editable: true,
      placeholderText: '用逗号或换行分隔多个项目',
      success: (res) => {
        if (res.confirm && res.content) {
          // 支持中英文逗号和换行分隔
          const items = res.content.split(/[,\n，]/).filter(item => item.trim() !== '');

          if (items.length === 0) {
            wx.showToast({ title: '请输入有效的采购项', icon: 'none' });
            return;
          }

          // 显示加载提示
          wx.showLoading({ title: '添加中...' });

          // 调用云函数批量添加
          wx.cloud.callFunction({
            name: 'addShoppingItems',
            data: { items: items.map(name => ({ name, isCustom: true })) }
          }).then(res => {
            wx.hideLoading();
            if (res.result && res.result.code === 200) {
              // 刷新购物清单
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
          const updatedShoppingList = this.data.shoppingList.filter(item => item._id !== itemId);
          this.setData({
            shoppingList: updatedShoppingList
          });
          
          wx.showToast({ title: '删除成功', icon: 'success' });
        }
      }
    });
  },
  
  // 长按删除采购项
  longPressDelete(e) {
    const itemId = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个采购项吗？',
      success: (res) => {
        if (res.confirm) {
          const updatedShoppingList = this.data.shoppingList.filter(item => item._id !== itemId);
          this.setData({
            shoppingList: updatedShoppingList
          });
          
          wx.showToast({ title: '删除成功', icon: 'success' });
        }
      }
    });
  },
  
  // 清空所有采购物品
  clearAllItems() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有采购物品吗？此操作不可恢复',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            shoppingList: []
          });
          wx.showToast({ title: '已清空', icon: 'success' });
        }
      }
    });
  },

  // 切换采购状态
  togglePurchased(e) {
    const itemId = e.currentTarget.dataset.id;
    const shoppingList = this.data.shoppingList;
    const item = shoppingList.find(i => i._id === itemId);

    if (item) {
      const newStatus = !item.isPurchased;

      // 更新本地数据
      const updatedList = shoppingList.map(i => {
        if (i._id === itemId) {
          return { ...i, isPurchased: newStatus };
        }
        return i;
      });

      this.setData({ shoppingList: updatedList });

      // 同步到家庭组
      this.syncToFamily();

      // 更新数据库
      wx.cloud.callFunction({
        name: 'updateShoppingItem',
        data: {
          itemId: itemId,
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

  // 同步到家庭组
  syncToFamily() {
    if (this.data.myFamily) {
      const listToSync = this.data.shoppingList.map(item => {
        const { translateX, showButtons, transition, backgroundTransition, ...rest } = item;
        return rest;
      });
      FamilySync.syncShoppingList(listToSync);
    }
  },

  // 清空已采购物品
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
            shoppingList: updatedList
          });
          // 同步到家庭组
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