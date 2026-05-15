// pages/my/my.js
Page({
  data: {
    userInfo: {},
    hasUserInfo: false,
    isAuthenticated: false, // 管理员权限验证状态
    canIUse: wx.canIUse('button.open-type.getUserInfo'),
    showPurchaseHistory: false, // 是否显示采购历史
    purchaseHistory: [], // 采购历史数据
    showSwiperEdit: false, // 是否显示轮播图编辑页面
    swiperList: [], // 轮播图数据
    showAuthModal: false, // 是否显示验证模态框
    activeAuthTab: 'password', // 当前验证方式 tab
    password: '', // 输入的密码
    showOperationLogs: false, // 是否显示操作日志
    operationLogs: [], // 操作日志数据
    
    // 新增功能数据
    showShopRecords: false, // 是否显示店铺记录页面
    wantToVisitShops: [], // 想探店列表
    visitedShops: [], // 已探店列表
    showFridgeItems: false, // 是否显示冰箱食材页面
    fridgeItems: [], // 冰箱食材列表
    showAddShopModal: false, // 是否显示添加店铺模态框
    showAddFridgeItemModal: false, // 是否显示添加食材模态框
    newShopName: '', // 新店铺名称
    newShopType: 'want', // 新店铺类型 (want-想探店, visited-已探店)
    newShopNote: '', // 新店铺备注
    newFridgeItemName: '', // 新食材名称
    newFridgeItemCategory: 'vegetable', // 新食材分类 (vegetable-蔬菜, fruit-水果, snack-零食)
    newFridgeItemDate: '', // 新食材入箱日期
    newFridgeItemNote: '', // 新食材备注
    activeShopTab: 'want', // 当前店铺记录标签页
    activeFridgeTab: 'vegetable', // 当前冰箱食材标签页
    
    // 冰箱食材分类计数
    vegetableCount: 0,
    fruitCount: 0,
    snackCount: 0
  },

  onLoad() {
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
    
    // 加载采购历史数据
    this.loadPurchaseHistory();
    
    // 加载店铺记录数据
    this.loadShopRecords();
    
    // 加载冰箱食材数据
    this.loadFridgeItems();
  },

  // 加载采购历史数据
  loadPurchaseHistory() {
    try {
      const history = wx.getStorageSync('purchaseHistory') || [];
      this.setData({
        purchaseHistory: history
      });
    } catch (e) {
      console.error('加载采购历史失败', e);
      this.setData({
        purchaseHistory: []
      });
    }
  },

  // 加载店铺记录数据
  loadShopRecords() {
    try {
      const wantToVisitShops = wx.getStorageSync('wantToVisitShops') || [];
      const visitedShops = wx.getStorageSync('visitedShops') || [];
      this.setData({
        wantToVisitShops: wantToVisitShops,
        visitedShops: visitedShops
      });
    } catch (e) {
      console.error('加载店铺记录失败', e);
      this.setData({
        wantToVisitShops: [],
        visitedShops: []
      });
    }
  },

  // 加载冰箱食材数据
  loadFridgeItems() {
    try {
      const fridgeItems = wx.getStorageSync('fridgeItems') || [];
      this.setData({
        fridgeItems: fridgeItems
      });
      
      // 更新分类计数
      this.updateFridgeCategoryCounts(fridgeItems);
      
      // 检查是否有即将过期的食材
      this.checkExpiringItems(fridgeItems);
    } catch (e) {
      console.error('加载冰箱食材失败', e);
      this.setData({
        fridgeItems: []
      });
      this.updateFridgeCategoryCounts([]);
    }
  },

  // 更新冰箱食材分类计数
  updateFridgeCategoryCounts(items) {
    const vegetableCount = items.filter(item => item.category === 'vegetable').length;
    const fruitCount = items.filter(item => item.category === 'fruit').length;
    const snackCount = items.filter(item => item.category === 'snack').length;
    
    this.setData({
      vegetableCount: vegetableCount,
      fruitCount: fruitCount,
      snackCount: snackCount
    });
  },

  // 检查即将过期的食材
  checkExpiringItems(items) {
    const today = new Date();
    const expiringItems = items.filter(item => {
      const expireDate = new Date(item.date);
      const timeDiff = expireDate.getTime() - today.getTime();
      const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
      return daysDiff <= 3 && daysDiff >= 0; // 3天内过期的食材
    });
    
    if (expiringItems.length > 0) {
      wx.showToast({
        title: `有${expiringItems.length}个食材即将过期`,
        icon: 'none',
        duration: 3000
      });
    }
  },

  getUserInfo(e) {
    if (e.detail.userInfo) {
      // 用户同意授权
      this.setData({
        userInfo: e.detail.userInfo,
        hasUserInfo: true
      });
      
      // 保存用户信息到本地存储
      wx.setStorageSync('userInfo', e.detail.userInfo);
      
      // 默认不是管理员，需要额外验证
      this.setData({ isAuthenticated: false });
      wx.setStorageSync('isAuthenticated', false);
    } else {
      // 用户拒绝授权
      wx.showToast({
        title: '需要授权才能使用完整功能',
        icon: 'none'
      });
    }
  },

  // 显示验证模态框
  showAuthModal() {
    if (!this.data.hasUserInfo) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    this.setData({
      showAuthModal: true,
      activeAuthTab: 'password',
      password: ''
    });
  },

  // 隐藏验证模态框
  hideAuthModal() {
    this.setData({
      showAuthModal: false
    });
  },

  // 切换验证方式 tab
  switchAuthTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      activeAuthTab: tab
    });
  },

  // 输入密码
  onPasswordInput(e) {
    this.setData({
      password: e.detail.value
    });
  },

  // 密码验证
  verifyPassword() {
    // 预设的管理员密码
    const adminPassword = '122603';
    
    if (!this.data.password) {
      wx.showToast({
        title: '请输入密码',
        icon: 'none'
      });
      return;
    }
    
    if (this.data.password === adminPassword) {
      // 验证成功
      this.setData({ 
        isAuthenticated: true,
        showAuthModal: false
      });
      
      wx.setStorageSync('isAuthenticated', true);
      
      wx.showToast({
        title: '验证成功',
        icon: 'success'
      });
    } else {
      // 验证失败
      wx.showToast({
        title: '密码错误',
        icon: 'none'
      });
    }
  },

  // 微信验证
  verifyWechat(e) {
    if (e.detail.userInfo) {
      // 用户同意授权
      // 这里可以添加更复杂的微信验证逻辑
      // 比如验证用户是否为指定的管理员
      this.setData({ 
        isAuthenticated: true,
        showAuthModal: false
      });
      
      wx.setStorageSync('isAuthenticated', true);
      
      wx.showToast({
        title: '验证成功',
        icon: 'success'
      });
    } else {
      // 用户拒绝授权
      wx.showToast({
        title: '授权失败',
        icon: 'none'
      });
    }
  },

  // 阻止模态框内容区域点击事件冒泡
  preventModalTap(e) {
    // 阻止事件冒泡，避免点击模态框内部时关闭模态框
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    return false;
  },

  // 退出管理员权限
  logoutAdmin() {
    wx.showModal({
      title: '退出管理员',
      content: '确定要退出管理员权限吗？退出后将无法执行敏感操作',
      success: (res) => {
        if (res.confirm) {
          this.setData({ isAuthenticated: false });
          wx.setStorageSync('isAuthenticated', false);
          
          wx.showToast({
            title: '已退出管理员权限',
            icon: 'success'
          });
        }
      }
    });
  },

  // 管理员功能：查看操作日志
  viewOperationLogs() {
    if (this.data.isAuthenticated) {
      // 模拟操作日志数据
      const operationLogs = [
        {
          id: 1,
          action: '添加菜谱',
          target: '宫保鸡丁',
          operator: '管理员',
          time: '2024-05-14 10:30:00'
        },
        {
          id: 2,
          action: '修改轮播图',
          target: '今日推荐：宫保鸡丁',
          operator: '管理员',
          time: '2024-05-14 09:15:00'
        },
        {
          id: 3,
          action: '删除菜谱',
          target: '测试菜谱',
          operator: '管理员',
          time: '2024-05-13 16:45:00'
        },
        {
          id: 4,
          action: '点赞',
          target: '红烧肉',
          operator: '用户123',
          time: '2024-05-13 14:20:00'
        },
        {
          id: 5,
          action: '标记采购',
          target: '西红柿',
          operator: '用户456',
          time: '2024-05-13 11:30:00'
        }
      ];

      this.setData({
        showOperationLogs: true,
        operationLogs: operationLogs
      });
    } else {
      wx.showToast({
        title: '需要管理员权限',
        icon: 'none'
      });
    }
  },

  // 普通用户功能：编辑轮播图
  editSwiperImages() {
    if (!this.data.isAuthenticated) {
      wx.showToast({
        title: '需要管理员权限',
        icon: 'none'
      });
      return;
    }

    // 加载轮播图数据
    this.loadSwiperData();

    this.setData({
      showSwiperEdit: true
    });
  },

  // 跳转到家庭组页面
  goToFamily() {
    wx.navigateTo({
      url: '/pages/family/family'
    });
  },

  // 加载轮播图数据
  loadSwiperData() {
    // 从本地存储加载轮播图数据，如果没有则使用默认数据
    try {
      const swiperList = wx.getStorageSync('swiperList');
      if (swiperList && swiperList.length > 0) {
        this.setData({
          swiperList: swiperList
        });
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
        this.setData({
          swiperList: defaultSwiperList
        });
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
      this.setData({
        swiperList: defaultSwiperList
      });
    }
  },

  // 隐藏轮播图编辑页面
  hideSwiperEdit() {
    this.setData({
      showSwiperEdit: false
    });
  },

  // 保存轮播图数据
  saveSwiperData() {
    try {
      wx.setStorageSync('swiperList', this.data.swiperList);
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });
      
      // 通知首页更新轮播图数据
      const pages = getCurrentPages();
      const indexPage = pages.find(page => page.route === 'pages/index/index');
      if (indexPage) {
        indexPage.loadSwiperData();
      }
      
      this.hideSwiperEdit();
    } catch (e) {
      console.error('保存轮播图数据失败', e);
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      });
    }
  },

  // 添加新轮播图
  addNewSwiper() {
    if (this.data.swiperList.length >= 9) {
      wx.showToast({
        title: '最多支持9张轮播图',
        icon: 'none'
      });
      return;
    }
    
    const newSwiper = {
      id: Date.now(), // 使用时间戳作为唯一ID
      url: '/images/default-cover.png',
      title: ''
    };
    
    this.setData({
      swiperList: [...this.data.swiperList, newSwiper]
    });
  },

  // 删除轮播图
  deleteSwiper(e) {
    const index = e.currentTarget.dataset.index;
    const swiperList = [...this.data.swiperList];
    swiperList.splice(index, 1);
    
    this.setData({
      swiperList: swiperList
    });
  },

  // 上移轮播图
  moveSwiperUp(e) {
    const index = e.currentTarget.dataset.index;
    if (index <= 0) return;
    
    const swiperList = [...this.data.swiperList];
    const temp = swiperList[index];
    swiperList[index] = swiperList[index - 1];
    swiperList[index - 1] = temp;
    
    this.setData({
      swiperList: swiperList
    });
  },

  // 下移轮播图
  moveSwiperDown(e) {
    const index = e.currentTarget.dataset.index;
    if (index >= this.data.swiperList.length - 1) return;
    
    const swiperList = [...this.data.swiperList];
    const temp = swiperList[index];
    swiperList[index] = swiperList[index + 1];
    swiperList[index + 1] = temp;
    
    this.setData({
      swiperList: swiperList
    });
  },

  // 选择图片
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
        
        this.setData({
          swiperList: swiperList
        });
      },
      fail: (err) => {
        console.error('选择图片失败', err);
        wx.showToast({
          title: '选择图片失败',
          icon: 'none'
        });
      }
    });
  },

  // 输入标题
  onTitleInput(e) {
    const index = e.currentTarget.dataset.index;
    const value = e.detail.value;
    
    const swiperList = [...this.data.swiperList];
    swiperList[index].title = value;
    
    this.setData({
      swiperList: swiperList
    });
  },

  // 普通用户功能：查看采购历史
  viewPurchaseHistory() {
    this.loadPurchaseHistory();
    this.setData({
      showPurchaseHistory: true
    });
  },

  // 隐藏采购历史
  hidePurchaseHistory() {
    this.setData({
      showPurchaseHistory: false
    });
  },

  // 删除采购历史项
  deletePurchaseHistory(e) {
    const id = e.currentTarget.dataset.id;
    const history = this.data.purchaseHistory.filter(item => item.id !== id);
    
    this.setData({
      purchaseHistory: history
    });
    
    // 保存到本地存储
    try {
      wx.setStorageSync('purchaseHistory', history);
      wx.showToast({
        title: '删除成功',
        icon: 'success'
      });
    } catch (e) {
      console.error('保存采购历史失败', e);
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      });
    }
  },

  // 新增功能：显示店铺记录页面
  viewShopRecords() {
    this.loadShopRecords();
    this.setData({
      showShopRecords: true
    });
  },

  // 隐藏店铺记录页面
  hideShopRecords() {
    this.setData({
      showShopRecords: false
    });
  },

  // 切换店铺记录标签页
  switchShopTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      activeShopTab: tab
    });
  },

  // 显示添加店铺模态框
  showAddShopModal() {
    this.setData({
      showAddShopModal: true,
      newShopName: '',
      newShopType: 'want',
      newShopNote: '' // 清空备注
    });
  },

  // 隐藏添加店铺模态框
  hideAddShopModal() {
    this.setData({
      showAddShopModal: false
    });
  },

  // 输入店铺名称
  onShopNameInput(e) {
    this.setData({
      newShopName: e.detail.value
    });
  },

  // 输入店铺备注
  onShopNoteInput(e) {
    this.setData({
      newShopNote: e.detail.value
    });
  },

  // 切换店铺类型
  switchShopType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      newShopType: type
    });
  },

  // 添加店铺
  addShop() {
    const { newShopName, newShopType, newShopNote } = this.data;
    
    if (!newShopName.trim()) {
      wx.showToast({
        title: '请输入店铺名称',
        icon: 'none'
      });
      return;
    }
    
    const newShop = {
      id: Date.now(),
      name: newShopName,
      note: newShopNote, // 添加备注
      date: new Date().toLocaleDateString('zh-CN')
    };
    
    if (newShopType === 'want') {
      const wantToVisitShops = [...this.data.wantToVisitShops, newShop];
      this.setData({
        wantToVisitShops: wantToVisitShops
      });
      wx.setStorageSync('wantToVisitShops', wantToVisitShops);
    } else {
      const visitedShops = [...this.data.visitedShops, newShop];
      this.setData({
        visitedShops: visitedShops
      });
      wx.setStorageSync('visitedShops', visitedShops);
    }
    
    wx.showToast({
      title: '添加成功',
      icon: 'success'
    });
    
    this.hideAddShopModal();
  },

  // 删除店铺记录
  deleteShop(e) {
    const { id, type } = e.currentTarget.dataset;
    
    if (type === 'want') {
      const wantToVisitShops = this.data.wantToVisitShops.filter(shop => shop.id !== id);
      this.setData({
        wantToVisitShops: wantToVisitShops
      });
      wx.setStorageSync('wantToVisitShops', wantToVisitShops);
    } else {
      const visitedShops = this.data.visitedShops.filter(shop => shop.id !== id);
      this.setData({
        visitedShops: visitedShops
      });
      wx.setStorageSync('visitedShops', visitedShops);
    }
    
    wx.showToast({
      title: '删除成功',
      icon: 'success'
    });
  },

  // 新增功能：显示冰箱食材页面
  viewFridgeItems() {
    this.loadFridgeItems();
    this.setData({
      showFridgeItems: true
    });
  },

  // 隐藏冰箱食材页面
  hideFridgeItems() {
    this.setData({
      showFridgeItems: false
    });
  },

  // 切换冰箱食材标签页
  switchFridgeTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      activeFridgeTab: tab
    });
    
    // 更新对应分类的计数显示
    this.updateFridgeCategoryCounts(this.data.fridgeItems);
  },

  // 显示添加食材模态框
  showAddFridgeItemModal() {
    // 获取当前日期
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;
    
    this.setData({
      showAddFridgeItemModal: true,
      newFridgeItemName: '',
      newFridgeItemCategory: 'vegetable',
      newFridgeItemDate: todayStr,
      newFridgeItemNote: '' // 清空备注
    });
  },

  // 隐藏添加食材模态框
  hideAddFridgeItemModal() {
    this.setData({
      showAddFridgeItemModal: false
    });
  },

  // 输入食材名称
  onFridgeItemNameInput(e) {
    this.setData({
      newFridgeItemName: e.detail.value
    });
  },

  // 输入食材备注
  onFridgeItemNoteInput(e) {
    this.setData({
      newFridgeItemNote: e.detail.value
    });
  },

  // 切换食材分类
  switchFridgeCategory(e) {
    const category = e.currentTarget.dataset.category;
    this.setData({
      newFridgeItemCategory: category
    });
  },

  // 选择入箱日期
  onFridgeDateChange(e) {
    this.setData({
      newFridgeItemDate: e.detail.value
    });
  },

  // 添加冰箱食材
  addFridgeItem() {
    const { newFridgeItemName, newFridgeItemCategory, newFridgeItemDate, newFridgeItemNote } = this.data;
    
    if (!newFridgeItemName.trim()) {
      wx.showToast({
        title: '请输入食材名称',
        icon: 'none'
      });
      return;
    }
    
    if (!newFridgeItemDate) {
      wx.showToast({
        title: '请选择入箱日期',
        icon: 'none'
      });
      return;
    }
    
    const newItem = {
      id: Date.now(),
      name: newFridgeItemName,
      category: newFridgeItemCategory,
      date: newFridgeItemDate,
      note: newFridgeItemNote, // 添加备注
      addDate: new Date().toLocaleDateString('zh-CN')
    };
    
    const fridgeItems = [...this.data.fridgeItems, newItem];
    this.setData({
      fridgeItems: fridgeItems
    });
    wx.setStorageSync('fridgeItems', fridgeItems);
    
    // 更新分类计数
    this.updateFridgeCategoryCounts(fridgeItems);
    
    wx.showToast({
      title: '添加成功',
      icon: 'success'
    });
    
    this.hideAddFridgeItemModal();
  },

  // 删除冰箱食材
  deleteFridgeItem(e) {
    const id = e.currentTarget.dataset.id;
    const fridgeItems = this.data.fridgeItems.filter(item => item.id !== id);
    
    this.setData({
      fridgeItems: fridgeItems
    });
    wx.setStorageSync('fridgeItems', fridgeItems);
    
    // 更新分类计数
    this.updateFridgeCategoryCounts(fridgeItems);
    
    wx.showToast({
      title: '删除成功',
      icon: 'success'
    });
  },

  // 普通用户功能：设置
  viewSettings() {
    wx.showToast({
      title: '设置功能开发中',
      icon: 'none'
    });
  },

  // 隐藏操作日志
  hideOperationLogs() {
    this.setData({
      showOperationLogs: false
    });
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('userInfo');
          wx.removeStorageSync('isAuthenticated');
          wx.removeStorageSync('isAdmin');
          wx.removeStorageSync('purchaseHistory');
          wx.removeStorageSync('swiperList');
          wx.removeStorageSync('wantToVisitShops');
          wx.removeStorageSync('visitedShops');
          wx.removeStorageSync('fridgeItems');
          
          this.setData({
            userInfo: {},
            hasUserInfo: false,
            isAuthenticated: false,
            purchaseHistory: [],
            swiperList: [],
            wantToVisitShops: [],
            visitedShops: [],
            fridgeItems: [],
            vegetableCount: 0,
            fruitCount: 0,
            snackCount: 0
          });
          
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          });
        }
      }
    });
  }
});