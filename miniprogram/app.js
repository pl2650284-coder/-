App({
  onLaunch() {
    // 初始化云开发
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        traceUser: true,
      })
    }
    console.log('小程序启动');

    // 设置用户标识（简化版，实际项目应使用云函数获取真实 openid）
    const openid = wx.getStorageSync('openid');
    if (!openid) {
      const newOpenid = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      wx.setStorageSync('openid', newOpenid);
    }
  }
});