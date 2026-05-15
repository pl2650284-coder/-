const db = wx.cloud.database();

Page({
  data: {
    myFamily: null,
    showCreateModal: false,
    showJoinModal: false,
    showInviteModal: false,
    newFamilyName: '',
    joinFamilyId: '',
    inviteLink: '',
    loading: false
  },

  onLoad() {
    this.loadMyFamily();
  },

  onShow() {
    // 每次显示页面都刷新数据
    if (this.data.myFamily) {
      this.loadFamilyFromCloud(this.data.myFamily._id);
    }
  },

  // 加载我的家庭组
  loadMyFamily() {
    try {
      const myFamily = wx.getStorageSync('myFamily');
      if (myFamily && myFamily._id) {
        // 从云数据库加载最新数据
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
        // 更新本地存储
        wx.setStorageSync('myFamily', res.data);
      }
    } catch (e) {
      console.error('从云端加载家庭组失败', e);
    }
  },

  // 生成邀请链接
  generateInviteLink(familyId) {
    const inviteLink = `https://www.example.com/join?familyId=${familyId}`;
    this.setData({ inviteLink });
  },

  // 显示创建模态框
  showCreateModal() {
    this.setData({
      showCreateModal: true,
      newFamilyName: ''
    });
  },

  hideCreateModal() {
    this.setData({ showCreateModal: false });
  },

  onFamilyNameInput(e) {
    this.setData({ newFamilyName: e.detail.value });
  },

  // 创建家庭组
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
            _id: openid,
            name: userInfo ? userInfo.nickName : '我',
            isCreator: true,
            joinTime: new Date()
          }
        ],
        // 家庭共享数据
        shoppingCart: [],
        menuOrder: {}
      };

      // 保存到云数据库
      const res = await db.collection('families').add({
        data: myFamily
      });

      // 保存到本地存储（包含云数据库的_id）
      const savedFamily = { ...myFamily, _id: res._id };
      wx.setStorageSync('myFamily', savedFamily);

      this.setData({
        myFamily: savedFamily,
        loading: false
      });
      this.generateInviteLink(familyId);
      this.hideCreateModal();

      wx.hideLoading();
      wx.showToast({
        title: '创建成功',
        icon: 'success'
      });
    } catch (e) {
      console.error('创建家庭组失败', e);
      wx.hideLoading();
      wx.showToast({
        title: '创建失败',
        icon: 'none'
      });
      this.setData({ loading: false });
    }
  },

  // 生成6位随机ID
  generateFamilyId() {
    const chars = '0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  },

  // 显示加入模态框
  showJoinModal() {
    this.setData({
      showJoinModal: true,
      joinFamilyId: ''
    });
  },

  hideJoinModal() {
    this.setData({ showJoinModal: false });
  },

  onJoinIdInput(e) {
    this.setData({ joinFamilyId: e.detail.value });
  },

  // 加入家庭组
  async joinFamily() {
    const { joinFamilyId } = this.data;
    if (!joinFamilyId.trim()) {
      wx.showToast({
        title: '请输入家庭组ID',
        icon: 'none'
      });
      return;
    }

    if (joinFamilyId.length !== 6) {
      wx.showToast({
        title: '请输入6位ID',
        icon: 'none'
      });
      return;
    }

    this.setData({ loading: true });
    wx.showLoading({ title: '加入中...' });

    try {
      // 在云数据库中查找家庭组
      const res = await db.collection('families').where({
        id: joinFamilyId
      }).get();

      if (res.data.length === 0) {
        wx.hideLoading();
        wx.showToast({
          title: '找不到该家庭组',
          icon: 'none'
        });
        this.setData({ loading: false });
        return;
      }

      const targetFamily = res.data[0];
      const userInfo = wx.getStorageSync('userInfo');
      const openid = wx.getStorageSync('openid') || `user_${Date.now()}`;

      // 检查是否已经是成员
      const existingMember = targetFamily.members.find(m => m._id === openid);
      if (existingMember) {
        wx.hideLoading();
        wx.showToast({
          title: '已经是成员了',
          icon: 'none'
        });
        this.setData({ loading: false });
        return;
      }

      // 新成员信息
      const newMember = {
        _id: openid,
        name: userInfo ? userInfo.nickName : '新成员',
        isCreator: false,
        joinTime: new Date()
      };

      // 更新家庭组成员
      const updatedMembers = [...targetFamily.members, newMember];
      await db.collection('families').doc(targetFamily._id).update({
        data: {
          members: updatedMembers,
          updateTime: new Date()
        }
      });

      // 保存到本地
      const myFamily = { ...targetFamily, members: updatedMembers };
      wx.setStorageSync('myFamily', myFamily);

      this.setData({
        myFamily,
        loading: false
      });
      this.generateInviteLink(joinFamilyId);
      this.hideJoinModal();

      wx.hideLoading();
      wx.showToast({
        title: '加入成功',
        icon: 'success'
      });
    } catch (e) {
      console.error('加入家庭组失败', e);
      wx.hideLoading();
      wx.showToast({
        title: '加入失败',
        icon: 'none'
      });
      this.setData({ loading: false });
    }
  },

  // 显示邀请模态框
  showInviteModal() {
    this.setData({ showInviteModal: true });
  },

  hideInviteModal() {
    this.setData({ showInviteModal: false });
  },

  // 复制家庭组ID
  copyFamilyId() {
    const { myFamily } = this.data;
    wx.setClipboardData({
      data: myFamily.id,
      success: () => {
        wx.showToast({
          title: '已复制',
          icon: 'success'
        });
      }
    });
  },

  // 复制邀请链接
  copyInviteLink() {
    const { inviteLink } = this.data;
    wx.setClipboardData({
      data: inviteLink,
      success: () => {
        wx.showToast({
          title: '已复制',
          icon: 'success'
        });
      }
    });
  },

  // 退出家庭组
  async leaveFamily() {
    wx.showModal({
      title: '退出家庭组',
      content: '确定要退出家庭组吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const { myFamily } = this.data;
            const openid = wx.getStorageSync('openid') || `user_${Date.now()}`;

            // 从云数据库中移除成员
            if (myFamily && myFamily._id) {
              const updatedMembers = myFamily.members.filter(m => m._id !== openid);
              await db.collection('families').doc(myFamily._id).update({
                data: {
                  members: updatedMembers,
                  updateTime: new Date()
                }
              });
            }

            // 清除本地存储
            wx.removeStorageSync('myFamily');
            this.setData({ myFamily: null });

            wx.showToast({
              title: '已退出',
              icon: 'success'
            });
          } catch (e) {
            console.error('退出家庭组失败', e);
            wx.showToast({
              title: '退出失败',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  // 阻止事件冒泡
  preventTap() {
    return false;
  }
});
