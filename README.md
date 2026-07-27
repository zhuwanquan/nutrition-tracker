# 🥗 营养记录 (Nutrition Tracker)

一个纯前端饮食营养记录应用，套皮 Android WebView，利用 Android 原生 SQLite 做数据持久化。

## 项目结构

```
D:\ccc\
├── app/                          # Android 壳工程
│   ├── build.gradle.kts          # 含自动复制前端到 assets 的任务
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── java/com/example/nutrition/
│       │   ├── MainActivity.kt       # WebView 容器
│       │   ├── DatabaseHelper.kt     # SQLite 数据库管理
│       │   └── JsBridge.kt           # JS ↔ Android 桥接层
│       └── res/values/strings.xml
├── frontend/                     # 前端 SPA
│   ├── index.html                # 主页面（5 个 Section）
│   ├── css/style.css             # 移动端优先样式
│   ├── js/
│   │   ├── app.js                # SPA 路由 & 初始化
│   │   ├── bridge.js             # 桥接封装（浏览器端自动用 localStorage）
│   │   ├── foods.js              # 食物库管理
│   │   ├── meals.js              # 餐食记录
│   │   ├── stats.js              # 仪表盘统计
│   │   └── goals.js              # 营养目标
│   └── assets/
│       └── foods-default.json    # 内置 ~75 种常见中餐营养数据
└── README.md
```

## 功能

- 📊 **仪表盘**：环形进度展示今日热量/蛋白质/脂肪/碳水摄入
- ➕ **记录饮食**：选择餐次 → 搜索食物 → 输入克数 → 一键记录
- 📦 **食物库**：内置 ~75 种常见中餐食物，支持搜索、分类浏览、自定义添加
- 🎯 **营养目标**：自定义每日热量和三大宏量营养素目标
- 📅 **历史记录**：按日期查看过往饮食记录和营养统计

## 技术架构

```
┌─────────────────────────────────┐
│       Android App (壳)          │
│  ┌───────────────────────────┐  │
│  │  WebView                  │  │
│  │  ┌─────────────────────┐  │  │
│  │  │ HTML/CSS/JS (SPA)   │  │  │
│  │  └─────────┬───────────┘  │  │
│  │            │ @JavascriptInterface
│  │  ┌─────────▼───────────┐  │  │
│  │  │ JsBridge.kt         │  │  │
│  │  └─────────┬───────────┘  │  │
│  │            │               │  │
│  │  ┌─────────▼───────────┐  │  │
│  │  │ SQLite (3 张表)     │  │  │
│  │  └─────────────────────┘  │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

## 数据库表

| 表 | 说明 |
|---|---|
| `foods` | 食物库（内置 + 用户自定义） |
| `meal_records` | 餐食记录（日期、餐次、食物、克数、营养素） |
| `daily_goals` | 每日营养目标 |

## 运行方式

### PC 端开发（浏览器）

直接在浏览器打开 `frontend/index.html` 即可。
此时 `bridge.js` 会自动降级使用 `localStorage` 模拟数据库。

### Android 构建

1. 用 Android Studio 打开 `D:\ccc` 目录
2. Gradle Sync
3. 构建 → 安装到模拟器或真机

构建时 Gradle 任务 `copyFrontend` 会自动将 `frontend/` 复制到 `app/src/main/assets/frontend/`。

## 内置食物数据

包含约 75 种常见中国食物的营养成分（每 100g）：

- 主食：米饭、馒头、面条、饺子、包子、油条等 11 种
- 肉类：猪肉、牛肉、羊肉、鸡肉、鸭肉等 9 种
- 水产：鲫鱼、虾仁、三文鱼等 6 种
- 蛋奶：鸡蛋、牛奶、酸奶等 6 种
- 蔬菜：白菜、菠菜、番茄、西兰花等 14 种
- 水果：苹果、香蕉、猕猴桃等 10 种
- 豆制品：豆腐、豆浆等 4 种
- 零食：饼干、巧克力、薯片等 7 种
- 饮品：可乐、果汁、啤酒等 6 种
- 其他：食用油、白糖等 5 种

数据来源参考中国食物成分表。
