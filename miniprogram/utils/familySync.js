const db = wx.cloud.database();

// 家庭数据同步工具
const FamilySync = {
  // 获取当前家庭组
  getCurrentFamily() {
    try {
      return wx.getStorageSync('myFamily');
    } catch (e) {
      return null;
    }
  },

  // 同步购物车到云端
  async syncShoppingCart(cartItems) {
    const family = this.getCurrentFamily();
    if (!family || !family._id) {
      console.log('未加入家庭组，不同步购物车');
      return;
    }

    try {
      await db.collection('families').doc(family._id).update({
        data: {
          shoppingCart: cartItems,
          updateTime: new Date()
        }
      });
      console.log('购物车已同步到家庭组');
    } catch (e) {
      console.error('同步购物车失败', e);
    }
  },

  // 从云端获取家庭购物车
  async getFamilyShoppingCart() {
    const family = this.getCurrentFamily();
    if (!family || !family._id) {
      return [];
    }

    try {
      const res = await db.collection('families').doc(family._id).get();
      if (res.data && res.data.shoppingCart) {
        return res.data.shoppingCart;
      }
      return [];
    } catch (e) {
      console.error('获取家庭购物车失败', e);
      return [];
    }
  },

  // 同步点餐到云端
  async syncMenuOrder(orderData) {
    const family = this.getCurrentFamily();
    if (!family || !family._id) {
      console.log('未加入家庭组，不同步点餐');
      return;
    }

    try {
      await db.collection('families').doc(family._id).update({
        data: {
          menuOrder: orderData,
          updateTime: new Date()
        }
      });
      console.log('点餐已同步到家庭组');
    } catch (e) {
      console.error('同步点餐失败', e);
    }
  },

  // 从云端获取家庭点餐
  async getFamilyMenuOrder() {
    const family = this.getCurrentFamily();
    if (!family || !family._id) {
      return {};
    }

    try {
      const res = await db.collection('families').doc(family._id).get();
      if (res.data && res.data.menuOrder) {
        return res.data.menuOrder;
      }
      return {};
    } catch (e) {
      console.error('获取家庭点餐失败', e);
      return {};
    }
  },

  // 同步采购清单
  async syncShoppingList(listItems) {
    const family = this.getCurrentFamily();
    if (!family || !family._id) {
      console.log('未加入家庭组，不同步采购清单');
      return;
    }

    try {
      await db.collection('families').doc(family._id).update({
        data: {
          shoppingList: listItems,
          updateTime: new Date()
        }
      });
      console.log('采购清单已同步到家庭组');
    } catch (e) {
      console.error('同步采购清单失败', e);
    }
  },

  // 从云端获取家庭采购清单
  async getFamilyShoppingList() {
    const family = this.getCurrentFamily();
    if (!family || !family._id) {
      return [];
    }

    try {
      const res = await db.collection('families').doc(family._id).get();
      if (res.data && res.data.shoppingList) {
        return res.data.shoppingList;
      }
      return [];
    } catch (e) {
      console.error('获取家庭采购清单失败', e);
      return [];
    }
  },

  // 监听家庭数据变化（简化版，通过轮询实现）
  startFamilyDataListener(callback, interval = 5000) {
    const family = this.getCurrentFamily();
    if (!family || !family._id) {
      return;
    }

    // 先获取一次
    this.loadFamilyData(callback);

    // 设置定时轮询
    return setInterval(() => {
      this.loadFamilyData(callback);
    }, interval);
  },

  async loadFamilyData(callback) {
    const family = this.getCurrentFamily();
    if (!family || !family._id) {
      return;
    }

    try {
      const res = await db.collection('families').doc(family._id).get();
      if (res.data && callback) {
        callback(res.data);
      }
    } catch (e) {
      console.error('加载家庭数据失败', e);
    }
  }
};

module.exports = FamilySync;
