// pages/add/add.js
Page({
  data: {
    name: '', // 菜谱名称
    coverUrl: '', // 封面图URL
    ingredients: [{ name: '', amount: '' }], // 原料清单
    steps: [{ description: '', image: '' }], // 制作步骤
    tags: {
      mealTime: '', // 用餐时段
      taste: '', // 口味
      meat: '', // 荤素属性
      difficulty: '', // 制作难度
      type: '' // 菜品类型
    },
    tagOptions: {
      mealTime: ['早餐', '午餐', '晚餐', '夜宵'],
      taste: ['辣', '甜', '酸', '咸', '清淡'],
      meat: ['荤', '素', '混合'],
      difficulty: ['简单', '中等', '困难'],
      type: ['家常菜', '汤羹', '主食', '小吃', '烘焙']
    }
  },

  // 输入菜谱名称
  onNameInput: function(e) {
    this.setData({ name: e.detail.value });
  },

  // 选择封面图
  chooseCoverImage: function() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        // 上传图片到云存储
        this.uploadImage(res.tempFilePaths[0], 'cover').then(coverUrl => {
          this.setData({ coverUrl });
        }).catch(err => {
          console.error('上传封面图失败：', err);
          wx.showToast({ title: '上传失败', icon: 'none' });
        });
      }
    });
  },

  // 添加原料
  addIngredient: function() {
    const ingredients = this.data.ingredients;
    ingredients.push({ name: '', amount: '' });
    this.setData({ ingredients });
  },

  // 删除原料
  removeIngredient: function(e) {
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
  onIngredientNameInput: function(e) {
    const index = e.currentTarget.dataset.index;
    const ingredients = this.data.ingredients;
    ingredients[index].name = e.detail.value;
    this.setData({ ingredients });
  },

  // 输入原料用量
  onIngredientAmountInput: function(e) {
    const index = e.currentTarget.dataset.index;
    const ingredients = this.data.ingredients;
    ingredients[index].amount = e.detail.value;
    this.setData({ ingredients });
  },

  // 添加步骤
  addStep: function() {
    const steps = this.data.steps;
    steps.push({ description: '', image: '' });
    this.setData({ steps });
  },

  // 删除步骤
  removeStep: function(e) {
    const index = e.currentTarget.dataset.index;
    const steps = this.data.steps;
    if (steps.length <= 1) {
      wx.showToast({ title: '至少保留一个步骤', icon: 'none' });
      return;
    }
    steps.splice(index, 1);
    this.setData({ steps });
  },

  // 输入步骤描述
  onStepDescriptionInput: function(e) {
    const index = e.currentTarget.dataset.index;
    const steps = this.data.steps;
    steps[index].description = e.detail.value;
    this.setData({ steps });
  },

  // 选择步骤图片
  chooseStepImage: function(e) {
    const index = e.currentTarget.dataset.index;
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        // 上传图片到云存储
        this.uploadImage(res.tempFilePaths[0], 'step').then(imageUrl => {
          const steps = this.data.steps;
          steps[index].image = imageUrl;
          this.setData({ steps });
        }).catch(err => {
          console.error('上传步骤图失败：', err);
          wx.showToast({ title: '上传失败', icon: 'none' });
        });
      }
    });
  },

  // 选择标签
  onTagChange: function(e) {
    const tagType = e.currentTarget.dataset.tagType;
    const selectedIndex = e.detail.value;
    const tags = this.data.tags;
    // 根据选中的索引获取对应的文本值
    tags[tagType] = this.data.tagOptions[tagType][selectedIndex];
    this.setData({ tags });
  },

  // 上传图片到云存储
  uploadImage: function(tempFilePath, type) {
    return new Promise((resolve, reject) => {
      // 生成云存储路径
      const cloudPath = `${type}/${Date.now()}-${Math.floor(Math.random() * 1000000)}.png`;
      
      // 上传到云存储
      wx.cloud.uploadFile({
        cloudPath,
        filePath: tempFilePath,
        success: res => {
          resolve(res.fileID);
        },
        fail: err => {
          reject(err);
        }
      });
    });
  },

  // 保存菜谱
  saveRecipe: function() {
    // 验证必填字段
    if (!this.data.name) {
      wx.showToast({ title: '请输入菜谱名称', icon: 'none' });
      return;
    }
    
    if (!this.data.coverUrl) {
      wx.showToast({ title: '请上传封面图', icon: 'none' });
      return;
    }
    
    // 验证原料
    const hasEmptyIngredient = this.data.ingredients.some(ing => !ing.name);
    if (hasEmptyIngredient) {
      wx.showToast({ title: '请填写完整原料信息', icon: 'none' });
      return;
    }
    
    // 验证步骤
    const hasEmptyStep = this.data.steps.some(step => !step.description);
    if (hasEmptyStep) {
      wx.showToast({ title: '请填写完整步骤信息', icon: 'none' });
      return;
    }
    
    // 验证标签
    if (!this.data.tags.taste || !this.data.tags.meat || !this.data.tags.difficulty) {
      wx.showToast({ title: '请选择必要标签', icon: 'none' });
      return;
    }
    
    // 构造菜谱数据
    const recipeData = {
      name: this.data.name,
      coverUrl: this.data.coverUrl,
      ingredients: this.data.ingredients,
      steps: this.data.steps,
      tags: this.data.tags,
      createTime: new Date().getTime()
    };
    
    // 调用云函数保存菜谱
    wx.cloud.callFunction({
      name: 'recipeService',
      data: {
        action: 'addRecipe',
        ...recipeData
      },
      success: res => {
        if (res.result && res.result.code === 200) {
          wx.showToast({
            title: '保存成功',
            icon: 'success',
            success: () => {
              // 返回上一页
              wx.navigateBack();
            }
          });
        } else {
          wx.showToast({ title: '保存失败', icon: 'none' });
        }
      },
      fail: err => {
        console.error('保存菜谱失败：', err);
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    });
  }
});