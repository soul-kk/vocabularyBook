# 词间 · Lexicon Atlas

一个以单词关系图谱为首页的个人词库。无需账号或后端。

## 运行

需要 Node.js 22.12+。

```sh
npm ci
npm run dev
```

打开 Vite 输出的本地地址（通常是 `http://localhost:5173`）。

- `npm test`：验证词条、掌握度、关系、备份、词条链接和图谱布局。
- `npm run build`：类型检查并构建到 `dist/`。
- `npm run preview`：在本地预览生产构建。

### 代码格式化

在 VS Code 中打开项目根目录，安装工作区推荐的 **Prettier - Code formatter** 扩展。工作区已配置保存时自动格式化。需要一次性格式化整个项目时，运行 `npm run format`。

## 使用

- **总览**：全屏二维图谱。拖动空白处平移，滚轮或双指缩放；悬停高亮直接邻居，点击打开详情。节点不按掌握度区分颜色。
- **单词**：详情地址形如 `/latitude`，可直接打开或刷新。主卡显示释义及可选发音，`−` / `+` 直接保存掌握度；例句和备注可在卡片中展开。播放发音依赖浏览器和系统可用的英文语音。
- **联系**：一对词最多一条无向关系，名字可空。关系图只展示直接关联词，点击副卡可切换中心单词；关联较多时可翻页。通过主卡右上角的「更多 → 管理联系」维护关系。
- **搜索**：点击顶部的搜索按钮，按英文或中文释义搜索，支持方向键、Enter、⌘K / Ctrl+K。
- **示例词**：首次打开预置示例。可以通过「更多 → 删除示例词」从自己的词库开始，不影响自己添加的词及它们之间的联系。
- **备份**：数据存在当前浏览器当前站点的 IndexedDB，不跨设备同步。「更多 → 导出 JSON」可备份；导入需确认，会替换当前词库。清理浏览器站点数据前请先导出。开发和预览端口不同，也会使用各自的词库。

## 部署

生产构建部署在站点根目录；静态服务器需要将没有对应文件的页面路径（例如 `/latitude`）回退到 `index.html`，以支持直接打开和刷新词条页。

## 实现

React + TypeScript + Vite；二维总览使用 SVG 和 D3（力导向布局、平移和缩放），焦点图使用 SVG；Dexie 管理本地单词表与关系表。关系端点按 ID 规范排序后写入复合主键，从存储层保证同一对词只有一条边。删除词条与清理关系在同一事务完成。

首版不包含单词测试。

## 目录结构

```text
.
├── index.html                        # HTML 入口，提供 React 挂载点
├── package.json                      # 项目依赖和运行、测试、构建脚本
├── package-lock.json                 # 锁定依赖版本，供 npm ci 使用
├── tsconfig.json                     # TypeScript 编译和类型检查配置
├── vite.config.ts                    # Vite 的 React 插件和部署基础路径
├── .gitignore                        # 忽略依赖、构建产物和本地工具文件
├── README.md                         # 项目说明、使用方式和代码导航
├── src/
│   ├── main.tsx                      # 加载字体和全局样式，挂载 React 应用
│   ├── App.tsx                       # 串联词库订阅、页面切换、弹窗和应用操作
│   ├── routes.ts                     # 词条 URL 编解码及浏览器历史导航
│   ├── model.ts                      # 词库类型与规则：规范化、搜索、校验备份等
│   ├── db.ts                         # Dexie 表结构、读写事务和示例数据初始化
│   ├── seed.ts                       # 示例词、关系及总览中的固定坐标
│   ├── errorText.ts                  # 将未知错误转换为界面提示文字
│   ├── Overview.tsx                  # 总览图谱渲染、缩放平移和节点交互
│   ├── graphLayout.ts                # 总览力导向布局和初始视角计算
│   ├── focusLayout.ts                # 详情副卡位置、连线端点和标签坐标计算
│   ├── Toolbar.tsx                   # 顶部搜索、添加入口和更多菜单
│   ├── styles.css                    # 全局主题、组件样式和响应式规则
│   ├── features/
│   │   ├── word-detail/
│   │   │   ├── FocusGraph.tsx        # 测量卡片并绘制当前词和直接关联词，支持分页
│   │   │   └── WordCard.tsx          # 当前词主卡、关联词副卡及主卡操作入口
│   │   ├── word-editor/
│   │   │   └── WordEditor.tsx        # 新增和编辑词条的表单
│   │   └── relations/
│   │       ├── RelationsManager.tsx  # 关联词列表及新增、编辑、移除入口
│   │       ├── RelationEditor.tsx    # 选择关联词并新建关系，或修改关系名称
│   │       └── types.ts              # 关联词与对应关系组成的 Neighbor 类型
│   └── ui/
│       ├── Dialog.tsx                # 原生模态弹窗外壳及初始焦点、关闭行为
│       └── Confirm.tsx               # 异步确认弹窗，处理提交状态和错误
└── tests/
    ├── book.test.ts                  # 词条、掌握度、关系、备份和示例词清理
    ├── focus.test.ts                 # 词条 URL 和详情图连线几何
    └── graph.test.ts                 # 总览节点布局和初始视角
```

阅读顺序：从 `src/main.tsx` 和 `src/App.tsx` 看启动和页面如何串起来；想改词库规则看 `src/model.ts`，想改数据存储看 `src/db.ts`，想改界面则从对应组件和布局文件入手。`node_modules/`、`dist/` 和 `.playwright-cli/` 是本地依赖或生成目录，不列入源码树。
