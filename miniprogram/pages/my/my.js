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
    otherCount: 0,
    showFridgeEmpty: false,
    // 保质期计算相关
    newFridgeItemBuyDate: '',
    newFridgeItemShelfLife: '',
    shelfLifeUnits: ['天', '周', '月'],
    showExpireDate: ''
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

    // 支持批量添加（用逗号或换行分隔）
    const items = newPurchaseName.split(/[,\n，]/).filter(item => item.trim() !== '');
    
    if (items.length === 0) {
      wx.showToast({ title: '请输入有效的采购物品', icon: 'none' });
      return;
    }

    let purchaseHistory = [...this.data.purchaseHistory];
    const today = new Date();
    const todayStr = today.toLocaleDateString('zh-CN');
    const timeStr = today.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

    // 检查当天是否已有记录
    const todayIndex = purchaseHistory.findIndex(item => item.date === todayStr);

    if (todayIndex >= 0) {
      // 如果当天已有记录，添加到items数组
      if (!purchaseHistory[todayIndex].items) {
        purchaseHistory[todayIndex].items = [];
      }
      items.forEach(name => {
        purchaseHistory[todayIndex].items.push({
          id: Date.now(),
          name: name.trim(),
          note: newPurchaseNote,
          time: timeStr
        });
      });
    } else {
      // 如果当天没有记录，创建新的记录
      const newRecord = {
        id: Date.now(),
        date: todayStr,
        dateSort: today.getTime(),
        items: items.map(name => ({
          id: Date.now(),
          name: name.trim(),
          note: newPurchaseNote,
          time: timeStr
        }))
      };
      purchaseHistory.push(newRecord);
      // 按日期排序（最新的在前面）
      purchaseHistory.sort((a, b) => b.dateSort - a.dateSort);
    }

    this.setData({ purchaseHistory });
    wx.setStorageSync('purchaseHistory', purchaseHistory);

    wx.showToast({ title: `成功添加 ${items.length} 个物品`, icon: 'success' });
    this.hideAddPurchaseHistory();
  },

  deletePurchaseHistory(e) {
    const { id, type, parentId } = e.currentTarget.dataset;
    
    let purchaseHistory = [...this.data.purchaseHistory];
    
    if (type === 'item') {
      // 删除单个采购项
      purchaseHistory = purchaseHistory.map(day => {
        if (day.id === parentId && day.items) {
          return {
            ...day,
            items: day.items.filter(item => item.id !== id)
          };
        }
        return day;
      });
      
      // 如果某天的items为空，删除该天记录
      purchaseHistory = purchaseHistory.filter(day => !day.items || day.items.length > 0);
    } else {
      // 删除整天天记录
      purchaseHistory = purchaseHistory.filter(item => item.id !== id);
    }

    this.setData({ purchaseHistory });
    wx.setStorageSync('purchaseHistory', purchaseHistory);
    wx.showToast({ title: '删除成功', icon: 'success' });
  },

  loadPurchaseHistory() {
    try {
      let history = wx.getStorageSync('purchaseHistory') || [];
      
      // 数据迁移：将旧格式转换为新格式（按天分组）
      history = this.migratePurchaseHistory(history);
      
      // 按日期排序（最新的在前面）
      history.sort((a, b) => b.dateSort - a.dateSort);
      
      this.setData({ purchaseHistory: history });
    } catch (e) {
      console.error('加载采购历史失败', e);
      this.setData({ purchaseHistory: [] });
    }
  },

  // 数据迁移：将旧格式转换为按天分组的新格式
  migratePurchaseHistory(history) {
    if (!history || history.length === 0) return [];
    
    // 检查是否已经是新格式
    const firstItem = history[0];
    if (firstItem && firstItem.date && firstItem.items) {
      return history; // 已经是新格式
    }
    
    // 旧格式转换为新格式
    const newHistory = [];
    const dateMap = {};
    
    history.forEach(item => {
      // 从旧格式的time中提取日期
      let dateStr = '';
      if (item.time) {
        dateStr = item.time.split(' ')[0];
      } else {
        dateStr = new Date().toLocaleDateString('zh-CN');
      }
      
      if (!dateMap[dateStr]) {
        dateMap[dateStr] = {
          id: Date.now(),
          date: dateStr,
          dateSort: new Date(dateStr).getTime(),
          items: []
        };
        newHistory.push(dateMap[dateStr]);
      }
      
      dateMap[dateStr].items.push({
        id: item.id || Date.now(),
        name: item.name,
        note: item.note || '',
        time: item.time ? item.time.split(' ')[1] || '' : ''
      });
    });
    
    // 按日期排序
    newHistory.sort((a, b) => b.dateSort - a.dateSort);
    return newHistory;
  },

  // 展开/收起某天的详情
  toggleDayDetail(e) {
    const dayId = e.currentTarget.dataset.id;
    this.setData({
      expandedDayId: this.data.expandedDayId === dayId ? null : dayId
    });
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
      showCustomUnitInput: false,
      newFridgeItemBuyDate: todayStr,
      newFridgeItemShelfLife: '',
      showExpireDate: ''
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
  onFridgeBuyDateChange(e) { 
    this.setData({ newFridgeItemBuyDate: e.detail.value });
    this.calculateExpireDate();
  },
  onFridgeShelfLifeInput(e) { 
    this.setData({ newFridgeItemShelfLife: e.detail.value });
    this.calculateExpireDate();
  },
  calculateExpireDate() {
    const { newFridgeItemBuyDate, newFridgeItemShelfLife } = this.data;
    if (!newFridgeItemBuyDate || !newFridgeItemShelfLife) {
      this.setData({ showExpireDate: '' });
      return;
    }

    const days = parseInt(newFridgeItemShelfLife);
    if (isNaN(days) || days <= 0) {
      this.setData({ showExpireDate: '' });
      return;
    }

    const buyDate = new Date(newFridgeItemBuyDate);
    buyDate.setDate(buyDate.getDate() + days);
    
    const expireDateStr = `${buyDate.getFullYear()}-${String(buyDate.getMonth() + 1).padStart(2, '0')}-${String(buyDate.getDate()).padStart(2, '0')}`;
    this.setData({ 
      showExpireDate: expireDateStr,
      newFridgeItemDate: expireDateStr
    });
  },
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
    const otherCount = items.filter(item => item.category === 'other').length;
    this.setData({ vegetableCount, fruitCount, snackCount, otherCount });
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
