Page({
  data: {
    name: '',
    ingredients: [{ name: '', amount: '' }],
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
    steps: [{ description: '', image: '' }],
    recipeId: '', // 当前编辑的菜谱ID
    isEdit: false // 是否为编辑模式
  },

  onLoad(options) {
    const recipeId = options.id;
    if (recipeId) {
      // 编辑模式
      this.setData({ 
        recipeId, 
        isEdit: true 
      });
      this.loadRecipeData(recipeId);
    }
  },

  // 加载菜谱原有数据
  loadRecipeData(recipeId) {
    wx.showLoading({ title: '加载中...' });
    wx.cloud.callFunction({
      name: 'recipeService',
      data: {
        action: 'getRecipeDetail',
        recipeId
      }
    }).then(res => {
      wx.hideLoading();
      const result = res.result;
      if (result.code === 200 && result.data) {
        const recipe = result.data;
        // 填充表单数据
        this.setData({
          name: recipe.name,
          ingredients: recipe.ingredients || [{ name: '', amount: '' }],
          coverUrl: recipe.coverUrl,
          selectedTags: recipe.tags || {},
          steps: recipe.steps || [{ description: '', image: '' }]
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

  // 添加原料
  addIngredient() {
    const ingredients = this.data.ingredients;
    ingredients.push({ name: '', amount: '' });
    this.setData({ ingredients });
  },

  // 删除原料
  removeIngredient(e) {
    const index = e.currentTarget.dataset.index;
    const ingredients = this.data.ingredients;
    if (ingredients.length <= 1) {
      wx.showToast({ title: '至少保留一个原料', icon: 'none' });
      return;
    }
    ingredients.splice(index, 1);
    this.setData({ ingredients });
  },

  // 输入原料名称
  onIngredientNameInput(e) {
    const index = e.currentTarget.dataset.index;
    const ingredients = this.data.ingredients;
    ingredients[index].name = e.detail.value;
    this.setData({ ingredients });
  },

  // 输入原料用量
  onIngredientAmountInput(e) {
    const index = e.currentTarget.dataset.index;
    const ingredients = this.data.ingredients;
    ingredients[index].amount = e.detail.value;
    this.setData({ ingredients });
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
      steps.push({ description: '', image: '' });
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
    steps[index].description = e.detail.value;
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
        steps[index].image = res.tempFilePaths[0];
        this.setData({ steps });
      }
    });
  },

  // 保存菜谱
  saveRecipe() {
    const { name, ingredients, coverUrl, selectedTags, steps, recipeId, isEdit } = this.data;

    // 校验
    if (!name) {
      wx.showToast({ title: '请输入菜名', icon: 'none' });
      return;
    }
    
    // 验证原料
    const hasEmptyIngredient = ingredients.some(ing => !ing.name);
    if (hasEmptyIngredient) {
      wx.showToast({ title: '请填写完整原料信息', icon: 'none' });
      return;
    }
    
    // 验证步骤
    const hasValidStep = steps.some(step => step.description.trim() !== '');
    if (!hasValidStep) {
      wx.showToast({ title: '请填写至少1个有效步骤', icon: 'none' });
      return;
    }

    wx.showLoading({ title: isEdit ? '更新中...' : '保存中...' });
    
    // 调用云函数保存或更新菜谱
    wx.cloud.callFunction({
      name: 'recipeService',
      data: {
        action: isEdit ? 'updateRecipe' : 'addRecipe',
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
        wx.showToast({ 
          title: isEdit ? '更新成功' : '保存成功', 
          icon: 'success'
        });
        setTimeout(() => {
          wx.navigateBack(); // 返回上一页
        }, 1500);
      } else {
        wx.showToast({ title: result.message || '操作失败', icon: 'none' });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('操作失败：', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  }
});