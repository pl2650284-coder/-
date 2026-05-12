Component({
  properties: {
    recipe: {
      type: Object,
      value: {}
    }
  },
  methods: {
    goToDetail(e) {
      const recipeId = e.currentTarget.dataset.id;
      wx.navigateTo({
        url: `/pages/detail/detail?id=${recipeId}`
      });
    }
  }
});