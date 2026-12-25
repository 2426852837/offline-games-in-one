# 离线游戏合集

面向离线游戏合集的第一阶段实现。目前有 **游戏大厅首页、2048 H5 和已签名的 Capacitor 7 Android release 壳**。尚未添加 iOS 工程。

源码仓库不存放截图、APK、构建产物或签名密钥；release APK 发布在 [GitHub Releases](https://github.com/2426852837/offline-games-in-one/releases/tag/v0.1.0)。

## 已实现

- 游戏大厅首页：点击 2048 进入游戏，游戏页可返回大厅；「扫雷、数独、数字华容道」以筹备中卡片占位。
- 返回大厅后，2048 卡片显示最佳成绩，并可从「继续上局」回到当前棋盘。
- 完整 2048 规则：单次合并、90% 生成 2 / 10% 生成 4、胜利与结束判断、胜利后继续挑战。
- 触屏滑动、方向键、`W A S D` 均可移动方块。
- 最多 50 步撤销、新游戏、当前棋盘与最佳成绩自动保存。
- 胜利/结束弹层、焦点管理、键盘操作说明、屏幕阅读器播报和减弱动效适配。
- 移动端单屏：外壳锁定 `100dvh`，没有页面纵向滚动；棋盘根据剩余宽高自动取正方形，短横屏切换为左控制、右棋盘。
- Android release 壳：独立应用 ID、图标和启动页，无网络权限，支持系统返回键。

## 技术栈与工具链

- Node.js 26.15.1（[`.node-version`](.node-version)，`engines.node` 为 `^26.0.0`）
- TypeScript 7.1.2（严格模式）
- React 19
- React Router DOM 7（`HashRouter`）
- Vite 8.4.6
- Vitest 5.1.2
- Oxlint 1.99.0
- Capacitor 7.6.11（Android 平台和 `@capacitor/app`）

界面使用手写 CSS，没有 UI 组件库、游戏引擎、远程字体或在线资源。H5 静态产物使用相对资源路径，可放在任意静态目录。

Capacitor 7 CLI 的 TypeScript 配置加载器不兼容 TypeScript 7，因此原生壳使用等价的 [`capacitor.config.json`](capacitor.config.json)。Capacitor 暂未升级到 9：当前本机的 Android Studio 2024.3 / Android SDK 35 不满足 Capacitor 9 的构建要求。

## 路由

使用 React Router 的 `HashRouter`、`Routes`、`Route`、`Outlet` 和 `Link`，没有手写路由解析：

| 地址 | 页面 |
| --- | --- |
| `/` | 游戏大厅 |
| `/2048` | 2048 |
| 其他路径 | 重定向到游戏大厅 |

Hash 路由实际地址为首页 `#/`、游戏页 `#/2048`。H5 静态部署不需要服务器 rewrite，刷新或直接访问 `#/2048` 都能进入对应页面。

## Android Release 包

[下载 `offline-games-0.1.0-release.apk`](https://github.com/2426852837/offline-games-in-one/releases/tag/v0.1.0)（约 3.4 MB）

| 项目 | 值 |
| --- | --- |
| 应用名 | 离线游戏合集 |
| 应用 ID | `com.diesu.offlinegames` |
| 版本 | `0.1.0`（versionCode `1`） |
| 最低系统 | Android 6.0（API 23） |
| 编译 / 目标 SDK | API 35 |
| 签名证书 | `CN=Offline Games, O=Diesu, C=CN` |
| 证书 SHA-256 | `11:39:33:92:EB:34:EE:5F:46:3B:23:F1:04:0C:78:90:95:66:7E:47:25:76:08:6A:12:AB:56:43:AE:D3:C2:D7` |
| APK SHA-256 | `2b1cb3a0e491e76f8813d2f3e1cc21a6ac12cace850a8ecddfbadb934d9d956b` |

release APK 使用 v1 + v2 签名，非 debuggable，未申请 `INTERNET` 权限。GitHub Release 同时提供 `offline-games-0.1.0-release.apk.sha256` 校验文件：

```bash
shasum -a 256 -c offline-games-0.1.0-release.apk.sha256
adb install -r offline-games-0.1.0-release.apk
```

如需开发调试，可运行 `npm run android:debug` 在本地生成调试包，不随仓库分发。debug 与 release 使用不同证书，同一设备需要先卸载 debug 包再安装 release 包。

### 签名密钥

此项目使用独立的新 release 密钥：

- `android/keystore/offline-games-release.jks`
- `android/keystore.properties`（别名和密码）

这两个文件都已被 gitignore，**不会也不应提交到版本库**。请立即把它们备份到安全位置；后续更新 release 包必须使用同一把密钥，丢失后将无法覆盖升级已安装的应用。模板见 [`android/keystore.properties.example`](android/keystore.properties.example)。

### Android 原生配置

- 图标与启动页由 `@capacitor/assets` 从 [`assets/logo.svg`](assets/logo.svg) 生成。
- `AndroidManifest.xml` 不申请 `INTERNET` 权限，并禁用明文 HTTP。
- 主题使用暖纸色背景、浅色系统栏；`adjustMarginsForEdgeToEdge: 'auto'` 避免 Android 15+ 的边到边布局压住游戏页脚。
- `@capacitor/app` 处理返回键：在 2048 游戏页返回游戏大厅，在游戏大厅退出应用。
- 原生工程位于 [`android/`](android/)，业务代码仍在 `src/`。

### 构建 Android

环境要求：Node.js 26、Android Studio（JDK 21）、Android SDK Platform 35、Build Tools 35.0.1。

```bash
fnm use                  # 如使用 fnm，读取 .node-version
npm run android:sync     # 构建 H5 并同步到 Android 工程
npm run android:debug    # 生成调试 APK
npm run android:release  # 生成并签名 release APK
npm run android:open     # 用 Android Studio 打开工程
```

构建产物：

- debug：`android/app/build/outputs/apk/debug/app-debug.apk`
- release：`android/app/build/outputs/apk/release/app-release.apk`

首次构建需要联网下载 Gradle 和 Maven 依赖。构建脚本会自动寻找 Android SDK 与 Android Studio 自带的 JDK，也可以在环境中覆盖 `ANDROID_HOME` / `JAVA_HOME`。

Android 16（API 36）模拟器已验证 release APK：安装、飞行模式冷启动、触屏滑动、分数与「新纪录」更新、从首页进入 2048、返回键回大厅、再按返回回到桌面，以及非 debuggable 属性。状态栏和底部手势条没有遮住页面内容。

## 本地运行

先切换到 Node 26：

```bash
fnm use
npm install
npm run dev       # 本地开发
npm run build     # TypeScript 7 类型检查 + Vite 构建到 dist/
npm run preview   # 预览 dist/ 中的 H5 构建
```

## 检查命令

```bash
npm test          # 24 个 2048 规则与存档测试
npm run lint      # Oxlint
npm run check     # Oxlint + test + build
```

当前 Oxlint 结果为 16 个文件、162 条规则、0 warnings / 0 errors。测试位于 [`test/2048/`](test/2048/)，测试不放在源码目录。

## 目录与约定

```text
src/
├── App.tsx                      应用外壳、React Router 路由表、Android 返回键
├── main.tsx
├── components/icons.tsx
├── pages/HomePage.tsx            游戏大厅首页
├── games/2048/
│   ├── engine.ts                 纯 TypeScript 规则
│   ├── storage.ts                带校验的存档
│   ├── use-game.ts               状态与键盘交互
│   ├── Game2048.tsx              页面布局
│   ├── Board.tsx                 棋盘与滑动手势
│   ├── ResultOverlay.tsx
│   ├── Scoreboard.tsx
│   └── 2048.css
└── styles/
    ├── base.css                  外壳、分数区、响应式布局
    └── home.css                  游戏大厅首页

android/                          Capacitor 7 Android 原生工程
assets/logo.svg                   Android 图标 / 启动页源图
scripts/android-build.mjs         Android 构建脚本
capacitor.config.json             Android 壳配置
test/2048/                        engine.test.ts、storage.test.ts
.oxlintrc.json                    Oxlint 配置
.node-version                     Node 26.15.1
vite.config.ts                    Vite、Vitest、路径别名
```

### 路径别名

`@/` 指向 `src/`，`@test/` 指向 `test/`。别名同时在 `tsconfig.app.json` 和 `vite.config.ts` 中声明；源码和测试都通过别名引入模块。

### Oxlint

[`.oxlintrc.json`](.oxlintrc.json) 启用 ESLint、TypeScript、Unicorn、Oxc、React、JSX A11y 和 Import 插件，只开启 `correctness` 分类并额外打开 React Hooks 与未使用变量规则。由于棋盘与结果弹层不是原生 HTML 控件，关闭了 3 条会强制改写标准 ARIA 角色的 jsx-a11y 规则；`denyWarnings` 已开启，警告也会作为失败处理。

### 本轮工具链调整

- Node.js 从 20 升级到 26.15.1，并加入 `.node-version` 和 `engines.node`。
- TypeScript 从 5.9 升级到 7.1.2，移除了原来只为 RSLint 准备的 TS 路径；Vite 仍负责转译。
- 删除 RSLint 配置和依赖，改用 `.oxlintrc.json` 与 `oxlint` 脚本。
- Vitest 升级到 5.1.2，`@types/node` 升级到 26.6.12。
- 修复 Oxlint 发现的 `set-state-in-effect`：最佳成绩改为在产生新分数的操作中同步更新，不再通过 effect 级联刷新。
- Capacitor 配置从 TS 改为 JSON，兼容 Node 26 + TypeScript 7。

## 移动端单屏实现

- `html`、`body`、`#root` 和页面外壳都限制在视口内，`body` 使用 `overflow: hidden` 和 `overscroll-behavior: none`。
- `.board-stage` 是可用剩余高度的查询容器；`.board-frame` 使用 `min(100cqw, 100cqh)` 保持正方形，既不会超过屏宽，也不会挤出底部。
- 左右和底部使用 `env(safe-area-inset-*)`；窄屏隐藏非必要副标题，短屏进一步压缩标题和间距。
- 棋盘设置 `touch-action: none`，滑动不会触发页面滚动。

Chrome 验证了首页和 2048 在 320×568、360×640、375×667、390×844、412×915、844×390 横屏、667×375 横屏、1280×800 桌面，以及模拟 393×852 和 375×667 安全区的场景；都没有滚动、内容越界或重叠。还验证了：

- 首页点击 2048 进入游戏、返回大厅、浏览器后退/前进，以及刷新后继续上局。
- 触屏滑动、撤销、刷新后恢复、新游戏和键盘操作。
- 胜利/结束弹层在最小屏幕内完整显示。
- 开始游戏后返回大厅，最佳成绩和「继续上局」状态会更新。

## 当前范围

Android release 安装包通过 GitHub Releases 发布，调试包由本地构建产生；源码仓库不包含截图、APK、构建输出和签名文件。尚未添加 iOS 工程，没有发布到 Google Play 或其他应用商店。
