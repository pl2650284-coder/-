// pages/my/my.js
Page({
  data: {
    userInfo: {},
    hasUserInfo: false,
    isAuthenticated: false, // 管理员权限验证状态
    canIUse: wx.canIUse('button.open-type.getUserInfo'),

    // 弹窗控制
    showModal: false,
    showAuthModal: false,
    showLogoutModal: false,
    adminPassword: '',

    // 采购历史
    showPurchaseHistory: false,
    purchaseHistory: [],

    // 轮播图编辑
    showSwiperEdit: false,
    swiperList: [],

    // 操作日志
    showOperationLogs: false,
    operationLogs: [],

    // 店铺记录
    showShopRecords: false,
    wantToVisitShops: [],
    visitedShops: [],
    showAddShopModal: false,
    newShopName: '',
    newShopType: 'want',
    newShopNote: '',
    activeShopTab: 'want',

    // 冰箱食材
    showFridgeItems: false,
    fridgeItems: [],
    showAddFridgeItemModal: false,
    newFridgeItemName: '',
    newFridgeItemCategory: 'vegetable',
    newFridgeItemDate: '',
    newFridgeItemNote: '',
    activeFridgeTab: 'vegetable',
    vegetableCount: 0,
    fruitCount: 0,
    snackCount: 0
  },

  onLoad() {
    // 获取状态栏高度
    const systemInfo = wx.getSystemInfoSync();
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight || 44
    });

    // 检查是否已登录
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({
        userInfo: userInfo,
        hasUserInfo: true
      });
    }

    // 检查是否已验证管理员权限
    const isAuthenticated = wx.getStorageSync('isAuthenticated') || false;
    this.setData({ isAuthenticated: isAuthenticated });

    // 加载各类数据
    this.loadPurchaseHistory();
    this.loadShopRecords();
    this.loadFridgeItems();
  },

  // ========== 弹窗控制 ==========
  showAuthModal() {
    this.setData({
      showModal: true,
      showAuthModal: true,
      showLogoutModal: false,
      adminPassword: ''
    });
  },

  showLogoutModal() {
    this.setData({
      showModal: true,
      showAuthModal: false,
      showLogoutModal: true
    });
  },

  closeModal() {
    this.setData({
      showModal: false,
      showAuthModal: false,
      showLogoutModal: false,
      adminPassword: ''
    });
  },

  preventModalTap() {
    return false;
  },

  onAdminPasswordInput(e) {
    this.setData({
      adminPassword: e.detail.value
    });
  },

  verifyAdmin() {
    const adminPassword = '122603';

    if (!this.data.adminPassword) {
      wx.showToast({
        title: '请输入密码',
        icon: 'none'
      });
      return;
    }

    if (this.data.adminPassword === adminPassword) {
      this.setData({
        isAuthenticated: true
      });
      wx.setStorageSync('isAuthenticated', true);

      this.closeModal();

      wx.showToast({
        title: '验证成功',
        icon: 'success'
      });
    } else {
      wx.showToast({
        title: '密码错误',
        icon: 'none'
      });
    }
  },

  confirmLogout() {
    wx.removeStorageSync('userInfo');
    wx.removeStorageSync('isAuthenticated');

    this.setData({
      userInfo: {},
      hasUserInfo: false,
      isAuthenticated: false
    });

    this.closeModal();

    wx.showToast({
      title: '已退出',
      icon: 'success'
    });
  },

  // ========== 菜单功能跳转 ==========
  editSwiperImages() {
    if (!this.data.isAuthenticated) {
      wx.showToast({
        title: '需要管理员权限',
        icon: 'none'
      });
      return;
    }
    this.loadSwiperData();
    this.setData({ showSwiperEdit: true });
  },

  goToFamily() {
    wx.navigateTo({
      url: '/pages/family/family'
    });
  },

  viewShopRecords() {
    this.loadShopRecords();
    this.setData({ showShopRecords: true });
  },

  viewFridgeItems() {
    this.loadFridgeItems();
    this.setData({ showFridgeItems: true });
  },

  viewPurchaseHistory() {
    this.loadPurchaseHistory();
    this.setData({ showPurchaseHistory: true });
  },

  // ========== 数据加载 ==========
  loadPurchaseHistory() {
    try {
      const history = wx.getStorageSync('purchaseHistory') || [];
      this.setData({ purchaseHistory: history });
    } catch (e) {
      console.error('加载采购历史失败', e);
      this.setData({ purchaseHistory: [] });
    }
  },

  loadShopRecords() {
    try {
      const wantToVisitShops = wx.getStorageSync('wantToVisitShops') || [];
      const visitedShops = wx.getStorageSync('visitedShops') || [];
      this.setData({ wantToVisitShops, visitedShops });
    } catch (e) {
      console.error('加载店铺记录失败', e);
      this.setData({ wantToVisitShops: [], visitedShops: [] });
    }
  },

  loadFridgeItems() {
    try {
      const fridgeItems = wx.getStorageSync('fridgeItems') || [];
      this.setData({ fridgeItems });
      this.updateFridgeCategoryCounts(fridgeItems);
      this.checkExpiringItems(fridgeItems);
    } catch (e) {
      console.error('加载冰箱食材失败', e);
      this.setData({ fridgeItems: [] });
      this.updateFridgeCategoryCounts([]);
    }
  },

  loadSwiperData() {
    try {
      const swiperList = wx.getStorageSync('swiperList');
      if (swiperList && swiperList.length > 0) {
        this.setData({ swiperList });
      } else {
        const defaultSwiperList = [
          { id: 1, url: '/images/default-cover.png', title: '今日推荐：宫保鸡丁' },
          { id: 2, url: '/images/default-cover.png', title: '热门菜谱：红烧肉' },
          { id: 3, url: '/images/default-cover.png', title: '新手入门：西红柿鸡蛋' }
        ];
        this.setData({ swiperList: defaultSwiperList });
      }
    } catch (e) {
      console.error('加载轮播图失败', e);
    }
  },

  updateFridgeCategoryCounts(items) {
    const vegetableCount = items.filter(item => item.category === 'vegetable').length;
    const fruitCount = items.filter(item => item.category === 'fruit').length;
    const snackCount = items.filter(item => item.category === 'snack').length;
    this.setData({ vegetableCount, fruitCount, snackCount });
  },

  checkExpiringItems(items) {
    const today = new Date();
    const expiringItems = items.filter(item => {
      const expireDate = new Date(item.date);
      const timeDiff = expireDate.getTime() - today.getTime();
      const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
      return daysDiff <= 3 && daysDiff >= 0;
    });
    if (expiringItems.length > 0) {
      wx.showToast({
        title: `有${expiringItems.length}个食材即将过期`,
        icon: 'none',
        duration: 3000
      });
    }
  },

  // ========== 店铺记录操作 ==========
  hideShopRecords() { this.setData({ showShopRecords: false }); },
  switchShopTab(e) { this.setData({ activeShopTab: e.currentTarget.dataset.tab }); },
  showAddShopModal() {
    this.setData({
      showAddShopModal: true,
      newShopName: '',
      newShopType: 'want',
      newShopNote: ''
    });
  },
  hideAddShopModal() { this.setData({ showAddShopModal: false }); },
  onShopNameInput(e) { this.setData({ newShopName: e.detail.value }); },
  onShopNoteInput(e) { this.setData({ newShopNote: e.detail.value }); },
  switchShopType(e) { this.setData({ newShopType: e.currentTarget.dataset.type }); },

  addShop() {
    const { newShopName, newShopType, newShopNote } = this.data;
    if (!newShopName.trim()) {
      wx.showToast({ title: '请输入店铺名称', icon: 'none' });
      return;
    }

    const newShop = {
      id: Date.now(),
      name: newShopName,
      note: newShopNote,
      date: new Date().toLocaleDateString('zh-CN')
    };

    if (newShopType === 'want') {
      const wantToVisitShops = [...this.data.wantToVisitShops, newShop];
      this.setData({ wantToVisitShops });
      wx.setStorageSync('wantToVisitShops', wantToVisitShops);
    } else {
      const visitedShops = [...this.data.visitedShops, newShop];
      this.setData({ visitedShops });
      wx.setStorageSync('visitedShops', visitedShops);
    }

    wx.showToast({ title: '添加成功', icon: 'success' });
    this.hideAddShopModal();
  },

  deleteShop(e) {
    const { id, type } = e.currentTarget.dataset;
    if (type === 'want') {
      const wantToVisitShops = this.data.wantToVisitShops.filter(shop => shop.id !== id);
      this.setData({ wantToVisitShops });
      wx.setStorageSync('wantToVisitShops', wantToVisitShops);
    } else {
      const visitedShops = this.data.visitedShops.filter(shop => shop.id !== id);
      this.setData({ visitedShops });
      wx.setStorageSync('visitedShops', visitedShops);
    }
    wx.showToast({ title: '删除成功', icon: 'success' });
  },

  // ========== 冰箱食材操作 ==========
  hideFridgeItems() { this.setData({ showFridgeItems: false }); },
  switchFridgeTab(e) {
    this.setData({ activeFridgeTab: e.currentTarget.dataset.tab });
    this.updateFridgeCategoryCounts(this.data.fridgeItems);
  },
  showAddFridgeItemModal() {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    this.setData({
      showAddFridgeItemModal: true,
      newFridgeItemName: '',
      newFridgeItemCategory: 'vegetable',
      newFridgeItemDate: todayStr,
      newFridgeItemNote: ''
    });
  },
  hideAddFridgeItemModal() { this.setData({ showAddFridgeItemModal: false }); },
  onFridgeItemNameInput(e) { this.setData({ newFridgeItemName: e.detail.value }); },
  onFridgeItemNoteInput(e) { this.setData({ newFridgeItemNote: e.detail.value }); },
  switchFridgeCategory(e) { this.setData({ newFridgeItemCategory: e.currentTarget.dataset.category }); },
  onFridgeDateChange(e) { this.setData({ newFridgeItemDate: e.detail.value }); },

  addFridgeItem() {
    const { newFridgeItemName, newFridgeItemCategory, newFridgeItemDate, newFridgeItemNote } = this.data;
    if (!newFridgeItemName.trim()) {
      wx.showToast({ title: '请输入食材名称', icon: 'none' });
      return;
    }

    const newItem = {
      id: Date.now(),
      name: newFridgeItemName,
      category: newFridgeItemCategory,
      date: newFridgeItemDate,
      note: newFridgeItemNote,
      addDate: new Date().toLocaleDateString('zh-CN')
    };

    const fridgeItems = [...this.data.fridgeItems, newItem];
    this.setData({ fridgeItems });
    wx.setStorageSync('fridgeItems', fridgeItems);
    this.updateFridgeCategoryCounts(fridgeItems);

    wx.showToast({ title: '添加成功', icon: 'success' });
    this.hideAddFridgeItemModal();
  },

  deleteFridgeItem(e) {
    const id = e.currentTarget.dataset.id;
    const fridgeItems = this.data.fridgeItems.filter(item => item.id !== id);
    this.setData({ fridgeItems });
    wx.setStorageSync('fridgeItems', fridgeItems);
    this.updateFridgeCategoryCounts(fridgeItems);
    wx.showToast({ title: '删除成功', icon: 'success' });
  },

  // ========== 采购历史操作 ==========
  hidePurchaseHistory() { this.setData({ showPurchaseHistory: false }); },

  deletePurchaseHistory(e) {
    const id = e.currentTarget.dataset.id;
    const history = this.data.purchaseHistory.filter(item => item.id !== id);
    this.setData({ purchaseHistory: history });
    wx.setStorageSync('purchaseHistory', history);
    wx.showToast({ title: '删除成功', icon: 'success' });
  },

  // ========== 轮播图编辑操作 ==========
  hideSwiperEdit() { this.setData({ showSwiperEdit: false }); },

  saveSwiperData() {
    try {
      wx.setStorageSync('swiperList', this.data.swiperList);
      wx.showToast({ title: '保存成功', icon: 'success' });
      const pages = getCurrentPages();
      const indexPage = pages.find(page => page.route === 'pages/index/index');
      if (indexPage && indexPage.loadSwiperData) {
        indexPage.loadSwiperData();
      }
      this.hideSwiperEdit();
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  addNewSwiper() {
    if (this.data.swiperList.length >= 9) {
      wx.showToast({ title: '最多支持9张轮播图', icon: 'none' });
      return;
    }
    const newSwiper = { id: Date.now(), url: '/images/default-cover.png', title: '' };
    this.setData({ swiperList: [...this.data.swiperList, newSwiper] });
  },

  deleteSwiper(e) {
    const index = e.currentTarget.dataset.index;
    const swiperList = [...this.data.swiperList];
    swiperList.splice(index, 1);
    this.setData({ swiperList });
  },

  moveSwiperUp(e) {
    const index = e.currentTarget.dataset.index;
    if (index <= 0) return;
    const swiperList = [...this.data.swiperList];
    [swiperList[index], swiperList[index - 1]] = [swiperList[index - 1], swiperList[index]];
    this.setData({ swiperList });
  },

  moveSwiperDown(e) {
    const index = e.currentTarget.dataset.index;
    if (index >= this.data.swiperList.length - 1) return;
    const swiperList = [...this.data.swiperList];
    [swiperList[index], swiperList[index + 1]] = [swiperList[index + 1], swiperList[index]];
    this.setData({ swiperList });
  },

  chooseImage(e) {
    const index = e.currentTarget.dataset.index;
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];
        const swiperList = [...this.data.swiperList];
        swiperList[index].url = tempFilePath;
        this.setData({ swiperList });
      }
    });
  },

  onTitleInput(e) {
    const index = e.currentTarget.dataset.index;
    const swiperList = [...this.data.swiperList];
    swiperList[index].title = e.detail.value;
    this.setData({ swiperList });
  }
});
