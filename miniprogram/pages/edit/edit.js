Page({
  data: {
    name: '',
    ingredients: '',
    coverUrl: '',
    // 标签数据
    tasteTags: ['清淡', '麻辣', '酸甜', '咸鲜', '酱香'],
    meatTags: ['荤菜', '素菜', '荤素搭配'],
    difficultyTags: ['简单', '中等', '复杂'],
    selectedTags: {
      taste: '',
      meat: '',
      difficulty: ''
    },
    // 步骤数据
    steps: [{ desc: '', img: '' }],
    recipeId: '' // 当前编辑的菜谱ID
  },

  goBack() {
    wx.navigateBack();
  },

  onLoad(options) {
    const recipeId = options.id; // 从URL获取菜谱ID
    this.setData({ recipeId });
    this.loadRecipeData(recipeId); // 加载原有数据
  },

  // 加载菜谱原有数据
  loadRecipeData(recipeId) {
    wx.showLoading({ title: '加载中...' });
    wx.cloud.callFunction({
      name: 'getRecipeDetail',
      data: { recipeId }
    }).then(res => {
      wx.hideLoading();
      const result = res.result;
      if (result.code === 200 && result.data) {
        const recipe = result.data;
        // 填充表单数据
        this.setData({
          name: recipe.name,
          ingredients: recipe.ingredients,
          coverUrl: recipe.coverUrl,
          selectedTags: recipe.tags || {},
          steps: recipe.steps || [{ desc: '', img: '' }]
        });
      } else {
        wx.showToast({ title: '菜谱不存在', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 1500);
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('加载失败：', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  // 菜名输入
  onNameChange(e) {
    this.setData({ name: e.detail.value });
  },

  // 原料输入
  onIngredientsChange(e) {
    this.setData({ ingredients: e.detail.value });
  },

  // 标签选择（支持选中/取消/切换）
  selectTag(e) {
    const { type, value } = e.currentTarget.dataset;
    const currentSelected = this.data.selectedTags[type];
    this.setData({
      [`selectedTags.${type}`]: currentSelected === value ? '' : value
    });
  },

  // 选择封面图
  chooseCover() {
    wx.chooseImage({
      count: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ coverUrl: res.tempFilePaths[0] });
      }
    });
  },

  // 添加步骤
  addStep() {
    const { steps } = this.data;
    if (steps.length < 10) {
      steps.push({ desc: '', img: '' });
      this.setData({ steps });
    } else {
      wx.showToast({ title: '最多添加10个步骤', icon: 'none' });
    }
  },

  // 删除步骤
  deleteStep(e) {
    const { index } = e.currentTarget.dataset;
    let { steps } = this.data;
    steps.splice(index, 1);
    this.setData({ steps });
  },

  // 步骤描述修改
  onStepChange(e) {
    const { index } = e.currentTarget.dataset;
    let { steps } = this.data;
    steps[index].desc = e.detail.value;
    this.setData({ steps });
  },

  // 步骤图片上传
  chooseStepImage(e) {
    const { index } = e.currentTarget.dataset;
    wx.chooseImage({
      count: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        let { steps } = this.data;
        steps[index].img = res.tempFilePaths[0];
        this.setData({ steps });
      }
    });
  },

  // 更新菜谱到数据库
  updateMenu() {
    const { name, ingredients, coverUrl, selectedTags, steps, recipeId } = this.data;

    // 校验
    if (!name) {
      wx.showToast({ title: '请输入菜名', icon: 'none' });
      return;
    }
    if (!ingredients) {
      wx.showToast({ title: '请输入原料', icon: 'none' });
      return;
    }
    const hasValidStep = steps.some(step => step.desc.trim() !== '');
    if (!hasValidStep) {
      wx.showToast({ title: '请填写至少1个有效步骤', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '更新中...' });
    // 调用更新云函数（需创建updateRecipe云函数）
    wx.cloud.callFunction({
      name: 'updateRecipe',
      data: {
        recipeId,
        name,
        ingredients,
        coverUrl: coverUrl || '/images/default-cover.png',
        tags: selectedTags,
        steps
      }
    }).then(res => {
      wx.hideLoading();
      const result = res.result;
      if (result.code === 200) {
        wx.showToast({ title: '更新成功', icon: 'success' });
        setTimeout(() => {
          wx.navigateBack(); // 返回菜单页
        }, 1500);
      } else {
        wx.showToast({ title: result.message || '更新失败', icon: 'none' });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('更新失败：', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  }
});