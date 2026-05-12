# 新东方烹饪宝典 - 微信小程序

## 项目概览

- **名称**: 新东方烹饪宝典
- **类型**: 微信小程序 (云开发)
- **技术栈**: 原生小程序 + TypeScript + 云开发
- **AppID**: wx647516083835a022
- **云环境ID**: cloud1-0gqm2u3adb1d5679

## 目录结构

```
cnMenu_js/
├── miniprogram/          # 小程序前端代码
│   ├── app.js           # 应用入口
│   ├── app.json         # 全局配置
│   ├── app.wxss         # 全局样式
│   ├── pages/           # 页面
│   ├── components/      # 组件
│   ├── images/          # 静态图片
│   └── utils/           # 工具函数
├── cloudfunctions/       # 云函数
└── project.config.json   # 项目配置
```

## 页面列表

| 页面 | 路径 | 功能 |
|-----|------|------|
| 首页 | pages/index/index | 菜谱列表展示 |
| 点餐 | pages/menu/menu | 点餐功能 |
| 采购 | pages/purchase/purchase | 购物清单管理 |
| 我的 | pages/my/my | 个人中心 |
| 详情 | pages/detail/detail | 菜谱详情页 |
| 表单 | pages/recipeForm/recipeForm | 添加/编辑菜谱 |
| 编辑 | pages/edit/edit | 编辑页面 (备用) |
| 添加 | pages/add/add | 添加页面 (备用) |

## 云函数

### 菜谱管理
- `addRecipe` - 添加菜谱
- `updateRecipe` - 更新菜谱
- `deleteRecipe` - 删除菜谱
- `getRecipes` - 获取菜谱列表
- `getRecipeDetail` - 获取菜谱详情
- `getRandomRecipes` - 随机获取菜谱
- `likeRecipe` - 点赞菜谱

### 购物清单
- `getShoppingList` - 获取购物清单
- `updateShoppingItem` - 更新购物项

### 综合服务
- `recipeService` - 菜谱综合服务

## TabBar 配置

4个标签页: 首页、点餐、采购、我的

图标路径: `/images/tab-*.png`

## 开发说明

- 使用 TypeScript 编译插件
- 云函数需要部署后才能使用
- 基础库版本: 3.14.1
