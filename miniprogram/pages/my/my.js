Page({
  data: {
    userInfo: {},
    hasUserInfo: false,
    isAuthenticated: false,
    canIUse: wx.canIUse('button.open-type.getUserInfo'),

    // 弹窗控制
    showModal: false,
    showAuthModal: false,
    showLogoutModal: false,
    adminPassword: '',

    // 采购历史
    showPurchaseHistory: false,
    showAddPurchaseHistoryModal: false,
    purchaseHistory: [],
    newPurchaseName: '',
    newPurchaseNote: '',

    // 轮播图编辑
    showSwiperEdit: false,
    swiperList: [],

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
    showAddFridgeItemModal: false,
    showEditFridgeItemModal: false,
    fridgeItems: [],
    newFridgeItemName: '',
    newFridgeItemCategory: 'vegetable',
    newFridgeItemDate: '',
    newFridgeItemNote: '',
    newFridgeItemAmount: '',
    newFridgeItemUnit: '',
    customUnit: '',
    showCustomUnitInput: false,
    fridgeUnits: ['克', '千克', '斤', '个', '袋', '瓶', '盒', '自定义'],
    editingFridgeItemId: null,
    activeFridgeTab: 'vegetable',
    vegetableCount: 0,
    fruitCount: 0,
    snackCount: 0,
    showFridgeEmpty: false
  },

  onLoad() {
    const systemInfo = wx.getSystemInfoSync();
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight || 44
    });

    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({
        userInfo: userInfo,
        hasUserInfo: true
      });
    }

    const isAuthenticated = wx.getStorageSync('isAuthenticated') || false;
    this.setData({ isAuthenticated: isAuthenticated });

    this.loadPurchaseHistory();
    this.loadShopRecords();
    this.loadFridgeItems();
  },

  // 弹窗控制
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
      wx.showToast({ title: '请输入密码', icon: 'none' });
      return;
    }

    if (this.data.adminPassword === adminPassword) {
      this.setData({ isAuthenticated: true });
      wx.setStorageSync('isAuthenticated', true);
      this.closeModal();
      wx.showToast({ title: '验证成功', icon: 'success' });
    } else {
      wx.showToast({ title: '密码错误', icon: 'none' });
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
    wx.showToast({ title: '已退出', icon: 'success' });
  },

  // 菜单功能跳转
  editSwiperImages() {
    if (!this.data.isAuthenticated) {
      wx.showToast({ title: '需要管理员权限', icon: 'none' });
      return;
    }
    this.loadSwiperData();
    this.setData({ showSwiperEdit: true });
  },

  goToFamily() {
    wx.navigateTo({ url: '/pages/family/family' });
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

  // 采购历史功能
  hidePurchaseHistory() { this.setData({ showPurchaseHistory: false }); },

  showAddPurchaseHistory() {
    this.setData({
      showAddPurchaseHistoryModal: true,
      newPurchaseName: '',
      newPurchaseNote: ''
    });
  },

  hideAddPurchaseHistory() { this.setData({ showAddPurchaseHistoryModal: false }); },

  onPurchaseNameInput(e) { this.setData({ newPurchaseName: e.detail.value }); },
  onPurchaseNoteInput(e) { this.setData({ newPurchaseNote: e.detail.value }); },

  addPurchaseHistory() {
    const { newPurchaseName, newPurchaseNote } = this.data;
    if (!newPurchaseName.trim()) {
      wx.showToast({ title: '请输入采购物品名称', icon: 'none' });
      return;
    }

    const newItem = {
      id: Date.now(),
      name: newPurchaseName,
      note: newPurchaseNote,
      time: new Date().toLocaleDateString('zh-CN') + ' ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    };

    const purchaseHistory = [...this.data.purchaseHistory, newItem];
    this.setData({ purchaseHistory });
    wx.setStorageSync('purchaseHistory', purchaseHistory);

    wx.showToast({ title: '添加成功', icon: 'success' });
    this.hideAddPurchaseHistory();
  },

  deletePurchaseHistory(e) {
    const id = e.currentTarget.dataset.id;
    const purchaseHistory = this.data.purchaseHistory.filter(item => item.id !== id);
    this.setData({ purchaseHistory });
    wx.setStorageSync('purchaseHistory', purchaseHistory);
    wx.showToast({ title: '删除成功', icon: 'success' });
  },

  loadPurchaseHistory() {
    try {
      const history = wx.getStorageSync('purchaseHistory') || [];
      this.setData({ purchaseHistory: history });
    } catch (e) {
      console.error('加载采购历史失败', e);
      this.setData({ purchaseHistory: [] });
    }
  },

  // 店铺记录功能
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

  markShopAsVisited(e) {
    const id = e.currentTarget.dataset.id;
    const shop = this.data.wantToVisitShops.find(s => s.id === id);
    if (!shop) return;

    const wantToVisitShops = this.data.wantToVisitShops.filter(s => s.id !== id);
    const visitedShops = [...this.data.visitedShops, shop];

    this.setData({ wantToVisitShops, visitedShops });
    wx.setStorageSync('wantToVisitShops', wantToVisitShops);
    wx.setStorageSync('visitedShops', visitedShops);
    wx.showToast({ title: '已标记为去过', icon: 'success' });
  },

  markShopAsWant(e) {
    const id = e.currentTarget.dataset.id;
    const shop = this.data.visitedShops.find(s => s.id === id);
    if (!shop) return;

    const visitedShops = this.data.visitedShops.filter(s => s.id !== id);
    const wantToVisitShops = [...this.data.wantToVisitShops, shop];

    this.setData({ wantToVisitShops, visitedShops });
    wx.setStorageSync('wantToVisitShops', wantToVisitShops);
    wx.setStorageSync('visitedShops', visitedShops);
    wx.showToast({ title: '已标记为想去', icon: 'success' });
  },

  deleteShop(e) {
    const { id, type } = e.currentTarget.dataset;
    if (type === 'want') {
      const wantToVisitShops = this.data.wantToVisitShops.filter(s => s.id !== id);
      this.setData({ wantToVisitShops });
      wx.setStorageSync('wantToVisitShops', wantToVisitShops);
    } else {
      const visitedShops = this.data.visitedShops.filter(s => s.id !== id);
      this.setData({ visitedShops });
      wx.setStorageSync('visitedShops', visitedShops);
    }
    wx.showToast({ title: '删除成功', icon: 'success' });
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

  // 冰箱食材功能
  hideFridgeItems() { this.setData({ showFridgeItems: false }); },
  switchFridgeTab(e) {
    this.setData({ activeFridgeTab: e.currentTarget.dataset.tab });
    this.updateFridgeCategoryCounts(this.data.fridgeItems);
    this.updateFridgeEmptyState();
  },
  updateFridgeEmptyState() {
    const { fridgeItems, activeFridgeTab } = this.data;
    const filteredItems = fridgeItems.filter(i => i.category === activeFridgeTab);
    this.setData({ showFridgeEmpty: filteredItems.length === 0 });
  },
  showAddFridgeItemModal() {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    this.setData({
      showAddFridgeItemModal: true,
      showEditFridgeItemModal: false,
      editingFridgeItemId: null,
      newFridgeItemName: '',
      newFridgeItemCategory: 'vegetable',
      newFridgeItemDate: todayStr,
      newFridgeItemNote: '',
      newFridgeItemAmount: '',
      newFridgeItemUnit: '',
      customUnit: '',
      showCustomUnitInput: false
    });
  },
  hideAddFridgeItem() {
    this.setData({
      showAddFridgeItemModal: false,
      showEditFridgeItemModal: false
    });
  },
  onFridgeItemNameInput(e) { this.setData({ newFridgeItemName: e.detail.value }); },
  onFridgeItemAmountInput(e) { this.setData({ newFridgeItemAmount: e.detail.value }); },
  onFridgeItemNoteInput(e) { this.setData({ newFridgeItemNote: e.detail.value }); },
  onCustomUnitInput(e) { this.setData({ customUnit: e.detail.value }); },
  switchFridgeCategory(e) { this.setData({ newFridgeItemCategory: e.currentTarget.dataset.category }); },
  onFridgeDateChange(e) { this.setData({ newFridgeItemDate: e.detail.value }); },
  onFridgeUnitChange(e) {
    const unitIndex = e.detail.value;
    const selectedUnit = this.data.fridgeUnits[unitIndex];
    if (selectedUnit === '自定义') {
      this.setData({ showCustomUnitInput: true, newFridgeItemUnit: '' });
    } else {
      this.setData({ showCustomUnitInput: false, newFridgeItemUnit: selectedUnit });
    }
  },

  showEditFridgeItemModal(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.fridgeItems.find(i => i.id === id);
    if (!item) return;

    const showCustomUnitInput = !this.data.fridgeUnits.includes(item.unit) && item.unit;

    this.setData({
      showEditFridgeItemModal: true,
      showAddFridgeItemModal: false,
      editingFridgeItemId: id,
      newFridgeItemName: item.name,
      newFridgeItemCategory: item.category,
      newFridgeItemDate: item.date || '',
      newFridgeItemNote: item.note || '',
      newFridgeItemAmount: item.amount || '',
      newFridgeItemUnit: item.unit || '',
      customUnit: showCustomUnitInput ? item.unit : '',
      showCustomUnitInput: showCustomUnitInput
    });
  },

  addFridgeItem() {
    const { newFridgeItemName, newFridgeItemCategory, newFridgeItemDate, newFridgeItemNote, newFridgeItemAmount, newFridgeItemUnit, customUnit, showCustomUnitInput } = this.data;
    if (!newFridgeItemName.trim()) {
      wx.showToast({ title: '请输入食材名称', icon: 'none' });
      return;
    }

    const finalUnit = showCustomUnitInput ? customUnit : newFridgeItemUnit;

    const newItem = {
      id: Date.now(),
      name: newFridgeItemName,
      category: newFridgeItemCategory,
      date: newFridgeItemDate,
      note: newFridgeItemNote,
      amount: newFridgeItemAmount,
      unit: finalUnit,
      addDate: new Date().toLocaleDateString('zh-CN')
    };

    const fridgeItems = [...this.data.fridgeItems, newItem];
    this.setData({ fridgeItems });
    wx.setStorageSync('fridgeItems', fridgeItems);
    this.updateFridgeCategoryCounts(fridgeItems);
    this.updateFridgeEmptyState();

    wx.showToast({ title: '添加成功', icon: 'success' });
    this.hideAddFridgeItem();
  },

  updateFridgeItem() {
    const { editingFridgeItemId, newFridgeItemName, newFridgeItemCategory, newFridgeItemDate, newFridgeItemNote, newFridgeItemAmount, newFridgeItemUnit, customUnit, showCustomUnitInput } = this.data;
    if (!newFridgeItemName.trim()) {
      wx.showToast({ title: '请输入食材名称', icon: 'none' });
      return;
    }

    const finalUnit = showCustomUnitInput ? customUnit : newFridgeItemUnit;

    const fridgeItems = this.data.fridgeItems.map(item => {
      if (item.id === editingFridgeItemId) {
        return {
          ...item,
          name: newFridgeItemName,
          category: newFridgeItemCategory,
          date: newFridgeItemDate,
          note: newFridgeItemNote,
          amount: newFridgeItemAmount,
          unit: finalUnit
        };
      }
      return item;
    });

    this.setData({ fridgeItems });
    wx.setStorageSync('fridgeItems', fridgeItems);
    this.updateFridgeCategoryCounts(fridgeItems);
    this.updateFridgeEmptyState();

    wx.showToast({ title: '更新成功', icon: 'success' });
    this.hideAddFridgeItem();
  },

  deleteFridgeItem(e) {
    const id = e.currentTarget.dataset.id;
    const fridgeItems = this.data.fridgeItems.filter(item => item.id !== id);
    this.setData({ fridgeItems });
    wx.setStorageSync('fridgeItems', fridgeItems);
    this.updateFridgeCategoryCounts(fridgeItems);
    this.updateFridgeEmptyState();
    wx.showToast({ title: '删除成功', icon: 'success' });
  },

  loadFridgeItems() {
    try {
      const fridgeItems = wx.getStorageSync('fridgeItems') || [];
      this.setData({ fridgeItems });
      this.updateFridgeCategoryCounts(fridgeItems);
      this.checkExpiringItems(fridgeItems);
      this.updateFridgeEmptyState();
    } catch (e) {
      console.error('加载冰箱食材失败', e);
      this.setData({ fridgeItems: [] });
      this.updateFridgeCategoryCounts([]);
      this.updateFridgeEmptyState();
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
      if (!item.date) return false;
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

  // 轮播图编辑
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
  }
});
