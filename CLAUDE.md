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
| 首页 | pages/index/index | 菜谱列表展示、分类筛选、随机选菜 |
| 点餐 | pages/menu/menu | 点餐功能、订单管理 |
| 采购 | pages/purchase/purchase | 购物清单管理 |
| 我的 | pages/my/my | 个人中心、菜谱管理 |
| 详情 | pages/detail/detail | 菜谱详情页 |
| 表单 | pages/recipeForm/recipeForm | 添加/编辑菜谱 |
| 编辑 | pages/edit/edit | 编辑页面 (备用) |
| 添加 | pages/add/add | 添加页面 (备用) |

## 主要功能详情

### 1. 首页 (pages/index/index)
**功能概述**: 菜谱展示和发现中心

**主要功能**:
- 顶部搜索栏（搜索功能）
- 分类切换：最常吃、最近添加、快速简单、推荐
- 轮播图展示（今日推荐、热门菜谱等）
- 菜谱卡片列表展示（包含封面、名称、口味、难度）
- 随机选菜功能（带筛选条件：用餐时段、口味、荤素、难度、类型）
- 下拉刷新和上拉加载更多
- 加入购物车功能
- 菜谱滑动交互（右滑显示操作）

**技术特点**:
- 使用云函数获取菜谱数据
- 支持分类筛选和分页加载
- 模拟数据容错机制

### 2. 点餐 (pages/menu/menu)
**功能概述**: 点餐和订单管理

**主要功能**:
- 搜索框（搜索菜谱名称）
- 菜品列表展示
- 左右滑动交互（滑动显示/隐藏菜品信息和水印）
- 点菜数量控制（+/-按钮）
- 订单管理（增减菜品数量）
- 滑动时显示菜品水印
- 实时更新订单状态

**交互设计**:
- 滑动距离计算
- 水印渐显效果
- 数量实时更新

### 3. 采购 (pages/purchase/purchase)
**功能概述**: 购物清单管理

**主要功能**:
- 采购清单展示
- 批量添加采购物品
- 单个添加采购物品
- 标记采购状态（已采购/未采购）
- 长按删除功能
- 清空所有物品
- 滑动删除交互
- 采购历史记录

**交互设计**:
- 滑动删除动画
- 长按触发删除
- 状态切换动画

### 4. 我的 (pages/my/my)
**功能概述**: 个人中心和管理功能

**主要功能**:
- 微信登录/用户信息展示
- 管理员身份验证
- 管理员功能：操作日志查看
- 普通用户功能：
  - 修改首页轮播图
  - 查看店铺记录
  - 冰箱食材管理
  - 采购历史查看
  - 菜谱管理（添加、编辑、删除）

**权限设计**:
- 管理员/普通用户角色区分
- 功能模块化展示

### 5. 菜谱详情 (pages/detail/detail)
**功能概述**: 展示菜谱的详细信息

**主要功能**:
- 菜谱封面展示
- 菜名和标签（口味、荤素、难度）
- 点赞功能
- 原料清单展示
- 制作步骤图文展示
- 编辑功能（跳转到编辑页面）

**数据结构**:
```javascript
{
  _id: '菜谱ID',
  name: '菜名',
  coverUrl: '封面图片URL',
  tags: {
    taste: '口味',
    meat: '荤素',
    difficulty: '难度'
  },
  ingredients: [
    { name: '原料名称', amount: '用量' }
  ],
  steps: [
    { description: '步骤描述', image: '步骤图片URL' }
  ],
  likeCount: 点赞数
}
```

### 6. 菜谱表单 (pages/recipeForm/recipeForm)
**功能概述**: 添加/编辑菜谱的表单

**主要功能**:
- 封面图片上传
- 菜名输入
- 原料清单管理（添加、删除、编辑）
- 制作步骤编辑
- 标签设置（口味、荤素、难度）
- 提交保存功能

**表单验证**:
- 必填项检查
- 图片格式验证
- 数据格式校验

## 云函数功能

### 菜谱管理服务 (recipeService)
- **addRecipe** - 添加新菜谱
- **updateRecipe** - 更新菜谱信息
- **deleteRecipe** - 删除菜谱
- **getRecipes** - 获取菜谱列表（支持分页和筛选）
- **getRecipeDetail** - 获取菜谱详情
- **getRandomRecipes** - 随机获取菜谱
- **likeRecipe** - 点赞/取消点赞功能

### 购物清单服务
- **getShoppingList** - 获取购物清单
- **updateShoppingItem** - 更新购物项状态

## TabBar 配置

4个标签页: 首页、点餐、采购、我的

图标路径: `/images/tab-*.png`

## 开发说明

- 使用 TypeScript 编译插件
- 云函数需要部署后才能使用
- 基础库版本: 3.14.1
- 支持微信云开发能力

## 数据库结构

### recipes 集合
- _id: 菜谱ID
- name: 菜名
- coverUrl: 封面图片
- ingredients: 原料数组
  - name: 原料名称
  - amount: 用量
- tags: 标签对象
  - taste: 口味
  - meat: 荤素
  - difficulty: 难度
- steps: 制作步骤数组
  - description: 步骤描述
  - image: 步骤图片
- likeCount: 点赞数
- createdAt: 创建时间
- updatedAt: 更新时间
- isDeleted: 是否删除

### shoppingList 集合
- _id: 项ID
- name: 物品名称
- isPurchased: 是否已采购
- createdAt: 创建时间