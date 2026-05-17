const db = wx.cloud.database();

Page({
  data: {
    myFamily: null,
    showModal: false,
    showCreateModal: false,
    showJoinModal: false,
    showInviteModal: false,
    showExitModal: false,
    newFamilyName: '',
    joinFamilyId: '',
    inviteLink: '',
    loading: false
  },

  onLoad() {
    this.loadMyFamily();
  },

  onShow() {
    if (this.data.myFamily) {
      this.loadFamilyFromCloud(this.data.myFamily._id);
    }
  },

  goBack() {
    wx.navigateBack();
  },

  // 加载我的家庭组
  loadMyFamily() {
    try {
      const myFamily = wx.getStorageSync('myFamily');
      if (myFamily && myFamily._id) {
        this.loadFamilyFromCloud(myFamily._id);
      }
    } catch (e) {
      console.error('加载家庭组失败', e);
    }
  },

  // 从云数据库加载家庭组
  async loadFamilyFromCloud(familyId) {
    try {
      const res = await db.collection('families').doc(familyId).get();
      if (res.data) {
        this.setData({ myFamily: res.data });
        this.generateInviteLink(res.data.id);
        wx.setStorageSync('myFamily', res.data);
      }
    } catch (e) {
      console.error('从云端加载家庭组失败', e);
    }
  },

  generateInviteLink(familyId) {
    const inviteLink = `https://www.example.com/join?familyId=${familyId}`;
    this.setData({ inviteLink });
  },

  // ========== 弹窗控制 ==========
  showCreateModal() {
    this.setData({
      showModal: true,
      showCreateModal: true,
      showJoinModal: false,
      showInviteModal: false,
      showExitModal: false,
      newFamilyName: ''
    });
  },

  showJoinModal() {
    this.setData({
      showModal: true,
      showCreateModal: false,
      showJoinModal: true,
      showInviteModal: false,
      showExitModal: false,
      joinFamilyId: ''
    });
  },

  showInviteModal() {
    this.setData({
      showModal: true,
      showCreateModal: false,
      showJoinModal: false,
      showInviteModal: true,
      showExitModal: false
    });
  },

  showExitModal() {
    this.setData({
      showModal: true,
      showCreateModal: false,
      showJoinModal: false,
      showInviteModal: false,
      showExitModal: true
    });
  },

  closeModal() {
    this.setData({
      showModal: false,
      showCreateModal: false,
      showJoinModal: false,
      showInviteModal: false,
      showExitModal: false
    });
  },

  preventTap() {
    return false;
  },

  onFamilyNameInput(e) {
    this.setData({ newFamilyName: e.detail.value });
  },

  onJoinIdInput(e) {
    this.setData({ joinFamilyId: e.detail.value });
  },

  // ========== 创建家庭组 ==========
  async createFamily() {
    const { newFamilyName } = this.data;
    if (!newFamilyName.trim()) {
      wx.showToast({
        title: '请输入家庭组名称',
        icon: 'none'
      });
      return;
    }

    this.setData({ loading: true });
    wx.showLoading({ title: '创建中...' });

    try {
      const familyId = this.generateFamilyId();
      const userInfo = wx.getStorageSync('userInfo');
      const openid = wx.getStorageSync('openid') || `user_${Date.now()}`;

      const myFamily = {
        id: familyId,
        name: newFamilyName,
        createTime: new Date(),
        updateTime: new Date(),
        creatorOpenid: openid,
        members: [
          {
            id: openid,
            _id: openid,
            name: userInfo ? userInfo.nickName : '微信用户',
            isCreator: true,
            joinTime: new Date()
          }
        ],
        shoppingCart: [],
        menuOrder: {}
      };

      const res = await db.collection('families').add({ data: myFamily });
      const savedFamily = { ...myFamily, _id: res._id };
      wx.setStorageSync('myFamily', savedFamily);

      this.setData({ myFamily: savedFamily, loading: false });
      this.generateInviteLink(familyId);
      this.closeModal();
      wx.hideLoading();
      wx.showToast({ title: '创建成功', icon: 'success' });
    } catch (e) {
      console.error('创建家庭组失败', e);
      wx.hideLoading();
      wx.showToast({ title: '创建失败', icon: 'none' });
      this.setData({ loading: false });
    }
  },

  generateFamilyId() {
    const chars = '0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  },

  // ========== 加入家庭组 ==========
  async joinFamily() {
    const { joinFamilyId } = this.data;
    if (!joinFamilyId.trim()) {
      wx.showToast({ title: '请输入家庭组ID', icon: 'none' });
      return;
    }
    if (joinFamilyId.length !== 6) {
      wx.showToast({ title: '请输入6位ID', icon: 'none' });
      return;
    }

    this.setData({ loading: true });
    wx.showLoading({ title: '加入中...' });

    try {
      const res = await db.collection('families').where({ id: joinFamilyId }).get();
      if (res.data.length === 0) {
        wx.hideLoading();
        wx.showToast({ title: '找不到该家庭组', icon: 'none' });
        this.setData({ loading: false });
        return;
      }

      const targetFamily = res.data[0];
      const userInfo = wx.getStorageSync('userInfo');
      const openid = wx.getStorageSync('openid') || `user_${Date.now()}`;

      const existingMember = targetFamily.members.find(m => m._id === openid);
      if (existingMember) {
        wx.hideLoading();
        wx.showToast({ title: '已经是成员了', icon: 'none' });
        this.setData({ loading: false });
        return;
      }

      const newMember = {
        id: openid,
        _id: openid,
        name: userInfo ? userInfo.nickName : '新成员',
        isCreator: false,
        joinTime: new Date()
      };

      const updatedMembers = [...targetFamily.members, newMember];
      await db.collection('families').doc(targetFamily._id).update({
        data: { members: updatedMembers, updateTime: new Date() }
      });

      const myFamily = { ...targetFamily, members: updatedMembers };
      wx.setStorageSync('myFamily', myFamily);

      this.setData({ myFamily, loading: false });
      this.generateInviteLink(joinFamilyId);
      this.closeModal();
      wx.hideLoading();
      wx.showToast({ title: '加入成功', icon: 'success' });
    } catch (e) {
      console.error('加入家庭组失败', e);
      wx.hideLoading();
      wx.showToast({ title: '加入失败', icon: 'none' });
      this.setData({ loading: false });
    }
  },

  // ========== 复制ID ==========
  copyFamilyId() {
    const { myFamily } = this.data;
    wx.setClipboardData({
      data: myFamily.id,
      success: () => {
        this.closeModal();
        wx.showToast({
          title: '已复制邀请码',
          icon: 'success'
        });
      }
    });
  },

  // ========== 退出家庭组 ==========
  confirmExit() {
    this.closeModal();
    this.leaveFamily();
  },

  async leaveFamily() {
    try {
      const { myFamily } = this.data;
      const openid = wx.getStorageSync('openid') || `user_${Date.now()}`;

      if (myFamily && myFamily._id) {
        const updatedMembers = myFamily.members.filter(m => m._id !== openid);
        await db.collection('families').doc(myFamily._id).update({
          data: { members: updatedMembers, updateTime: new Date() }
        });
      }

      wx.removeStorageSync('myFamily');
      this.setData({ myFamily: null });
      wx.showToast({ title: '已成功退出家庭', icon: 'success' });
    } catch (e) {
      console.error('退出家庭组失败', e);
      wx.showToast({ title: '退出失败', icon: 'none' });
    }
  }
});
