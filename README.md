# 离线游戏合集

面向离线游戏合集的第一阶段实现。目前有 **游戏大厅首页、2048、扫雷、数独、数字华容道与合成大西瓜 H5，以及已签名的 Capacitor 9 Android release 壳**。尚未添加 iOS 工程。

源码仓库不存放截图、APK、构建产物或签名密钥；已发布的 APK 可从 [GitHub Releases](https://github.com/2426852837/offline-games-in-one/releases) 查看。GitHub 最新发布仍为 `v0.4.0`，不包含新增的合成大西瓜；当前源码已更新到 `0.5.2`，并在本机完成签名 release 构建，尚未上传新的 GitHub Release。

## 已实现

- 游戏大厅首页：2048、扫雷、数独、数字华容道与合成大西瓜均可点击进入，游戏页可返回大厅。
- 扫雷：初级（9×9 / 10 雷）、中级（16×16 / 40 雷）、高级（30×16 / 99 雷），以及自定义行、列、雷数的模式。
- 扫雷首次点击必定安全；支持翻开、标记模式/右键插旗、双击数字展开、计时、剩余雷数、胜负判断、暂停和本机续局。各难度保留自己的进度；高级放大后仅纵向滚动。
- 数独：简单 / 中等 / 困难三档（40 / 32 / 26 个已知数），每局都生成并校验唯一解；支持选格填数、笔记、擦除、撤销、冲突提示、计时、完成判定和各难度独立本机续局。
- 数字华容道：3×3、5×5、7×7 三种预设，自定义模式通过输入框填写 2–10 的正方形棋盘边长；支持点击相邻数字、方向键、步数、计时、撤销、新局和完成判定。
- 合成大西瓜：11 级水果合成链，支持鼠标或触摸选位投放和键盘操作；同种水果碰撞升级、分数与最高分、危险线提示、合成大西瓜提示，以及本地续局。
- 返回大厅后，2048 卡片显示最佳成绩，并可从「继续上局」回到当前棋盘。
- 完整 2048 规则：单次合并、90% 生成 2 / 10% 生成 4、胜利与结束判断、胜利后继续挑战。
- 触屏滑动、方向键、`W A S D` 均可移动方块。
- 最多 50 步撤销、新游戏、当前棋盘与最佳成绩自动保存。
- 胜利/结束弹层、焦点管理、键盘操作说明、屏幕阅读器播报和减弱动效适配。
- 游戏页移动端单屏：外壳锁定 `100dvh`，没有页面纵向滚动；2048 棋盘根据剩余宽高自动取正方形，短横屏切换为左控制、右棋盘。
- Android release 壳：独立应用 ID、图标和启动页，无网络权限，支持系统返回键。

## 技术栈与工具链

- Node.js 26.15.1（[`.node-version`](.node-version)，`engines.node` 为 `^26.0.0`）
- TypeScript 7.1.2（严格模式）
- React 19
- React Router DOM 7（`HashRouter`）
- Vite 8.4.6
- Vitest 5.1.2
- Oxlint 1.99.0
- Capacitor 9.2.1（Android 平台和 `@capacitor/app` 9.0.3）
- Matter.js 0.20.0（合成大西瓜轮廓碰撞物理）

界面使用手写 CSS，没有 UI 组件库、远程字体或在线资源；合成大西瓜的物理引擎 Matter.js 随 H5 一起本地打包。H5 静态产物使用相对资源路径，可放在任意静态目录。

原生壳配置在 [`capacitor.config.json`](capacitor.config.json)。Capacitor 9 的 System Bars 使用 `insetsHandling: 'native'`，配合已有的 `viewport-fit=cover` 处理系统栏安全区。

## 路由

使用 React Router 的 `HashRouter`、`Routes`、`Route`、`Outlet` 和 `Link`，没有手写路由解析：

| 地址 | 页面 |
| --- | --- |
| `/` | 游戏大厅 |
| `/2048` | 2048 |
| `/minesweeper` | 扫雷 |
| `/sudoku` | 数独 |
| `/sliding-puzzle` | 数字华容道 |
| `/watermelon` | 合成大西瓜 |
| 其他路径 | 重定向到游戏大厅 |

Hash 路由实际地址为首页 `#/`、2048 页 `#/2048`、扫雷页 `#/minesweeper`、数独页 `#/sudoku`、数字华容道页 `#/sliding-puzzle`、合成大西瓜页 `#/watermelon`。H5 静态部署不需要服务器 rewrite，刷新或直接访问游戏地址都能进入对应页面。

### 扫雷规则与配置

- 自定义范围：行、列各 5–30，雷数 1 到「格子数 − 9」；超过范围时输入提示会说明原因。
- 第一次翻开格子后才埋雷，并保证点击格及其周围 8 格没有雷。
- 点击翻开格子；开启「标记」后点击插旗，或在棋盘上使用右键插旗。
- 双击已翻开的数字格，当周围插旗数等于该数字时，翻开其余未标记的邻格；旗标错误时可能踩雷。
- 翻开全部安全格获胜，踩到雷失败；失败时会揭示所有未标记的雷。
- 每个难度（含自定义）独立保存棋盘、已用时间和暂停状态；切换难度时旧局自动暂停，切回后从原局面继续计时。
- 点击自定义标签会立即切换并高亮；游戏中的旧难度自动暂停。手动暂停会打开全屏暂停蒙层，遮住整个页面与棋盘、冻结计时，并提供「继续游戏」和「返回游戏大厅」；刷新后仍保持暂停。
- 高级难度为 30 行 × 16 列；点击「放大」后按可用宽度放大，只允许上下滚动，不出现横向滚动。
- 旧版单局存档会自动迁移；旧版 16×30 的高级对局会转入自定义槽保留，避免丢局。

### 数独规则与配置

- 标准 9×9 数独；简单 / 中等 / 困难分别给出 40 / 32 / 26 个已知数，每局生成后校验唯一解。
- 不额外描边；第 4、7 列前和第 4、7 行前的原有网格线直接加粗、加深，作为九宫分区的轻提示。
- 点选空格后可用下方数字键或键盘 `1–9` 填数；同行、同列或同宫出现重复时实时高亮冲突。
- 笔记模式在空格中记录 1–9 候选数；填入数字时会清除该格笔记和相邻格的同数字笔记。
- 支持擦除、最多 50 步撤销、计时、完成判定；各难度独立保存进度和用时，切换难度或刷新页面后继续。
- 键盘还支持方向键移动、`N` 切换笔记、`Backspace` 擦除、`Ctrl/Cmd+Z` 撤销。

### 数字华容道规则与配置

- 预设 3×3、5×5、7×7；自定义模式通过输入框填写边长，支持 2–10（最大 10×10），并实时校验。
- 每局随机打乱后校验可解性；点击空位上下左右相邻的数字，或按方向键让数字滑入空位。
- 显示步数与用时；完整还原后停表并禁用操作。支持最多 100 步撤销、`Ctrl/Cmd+Z` 撤销和同尺寸新局。
- 各模式独立保存棋盘、步数和用时；切换模式或刷新后继续，自定义模式的当前尺寸会随存档恢复。
- 切到 10×10 或任意自定义尺寸时，棋盘自动保持正方形并适配单屏；短横屏下 HUD 使用图标按钮以保持不溢出。

### 合成大西瓜规则与配置

- 11 级水果链：樱桃 → 草莓 → 葡萄 → 柠檬 → 橘子 → 猕猴桃 → 番茄 → 水蜜桃 → 菠萝 → 椰子 → 大西瓜。
- 初始水果从最小的 5 种中随机给出，同时显示下一个。鼠标或触摸按住并左右拖动选择落点，松手投放；键盘用左右方向键移动落点，空格或回车投放。
- 两个相同水果碰撞后合成为下一级并增加分数；两个大西瓜碰撞会一起消失并获得 120 分。合成时新水果会有弹入动画，约 0.28 秒内不会再次参与合成；期间碰到同种水果会在动画后继续连锁合成。
- 棋盘上方有危险线；停住的果实顶部越过危险线并持续约 1.8 秒即本局结束，显示本局得分、最高分和「再来一局」。
- 使用 Matter.js 与固定 60Hz 步进；每个水果从 FruitArt 的可见像素轮廓提取约 13–20 个顶点的凸多边形碰撞体，并按质心对齐，不同大小的水果接触时不再被过大的圆形碰撞范围隔开。弹性略高、空气阻力和摩擦略低，让撞击后的惯性更明显；每次合成后会唤醒全部存活水果，避免底部水果合成后上方水果因睡眠而悬空。分数、最高分、当前和下一个水果以及棋盘姿态自动保存在本机，刷新后继续。

## Android Release 包

当前源码版本为 **0.5.2**（versionCode `7`）。0.5.2 已在本机完成签名 release 构建，尚未上传 GitHub Release；本地产物为 `artifacts/offline-games-0.5.2-release.apk`。

| 项目 | 值 |
| --- | --- |
| 应用名 | 离线游戏合集 |
| 应用 ID | `com.diesu.offlinegames` |
| 版本 | `0.5.2`（versionCode `7`） |
| 最低系统 | Android 8.0（API 26） |
| 编译 / 目标 SDK | API 37 |
| 签名证书 | `CN=Offline Games, O=Diesu, C=CN` |
| 证书 SHA-256 | `11393392eb34ee5f463b23f1040c789095667e472576086a12ab5643aed3c2d7` |
| APK 大小 | `1,600,427` 字节 |
| APK SHA-256 | `b164fc443fb0418646703b7ab95d7c9b1e1d25a3dd469d3879ce24c24380ac52` |

0.5.2 使用 v2 签名，非 debuggable，未申请 `INTERNET` 权限，包含 Capacitor 9.2.1、2048、扫雷、数独、数字华容道和合成大西瓜。校验和安装：

```bash
shasum -a 256 offline-games-0.5.2-release.apk
adb install -r offline-games-0.5.2-release.apk
```

GitHub 上目前最新已发布的是 [`v0.4.0`](https://github.com/2426852837/offline-games-in-one/releases/tag/v0.4.0)：Capacitor 9.2.1，versionCode 4，包含 2048、扫雷、数独和数字华容道，尚未包含合成大西瓜。`v0.5.2` 的 APK 已在本机生成，尚未上传 Release。

如需开发调试，可运行 `npm run android:debug` 在本地生成调试包，不随仓库分发。debug 与 release 使用不同证书，同一设备需要先卸载 debug 包再安装 release 包。

### 签名密钥

此项目使用独立的新 release 密钥：

- `android/keystore/offline-games-release.jks`
- `android/keystore.properties`（别名和密码）

这两个文件都已被 gitignore，**不会也不应提交到版本库**。请立即把它们备份到安全位置；后续更新 release 包必须使用同一把密钥，丢失后将无法覆盖升级已安装的应用。模板见 [`android/keystore.properties.example`](android/keystore.properties.example)。

### Android 原生配置

- 图标与启动页由 `@capacitor/assets` 从 [`assets/logo.svg`](assets/logo.svg) 生成。
- `AndroidManifest.xml` 不申请 `INTERNET` 权限，并禁用明文 HTTP。
- 主题使用暖纸色背景、浅色系统栏；`MainActivity` 启用 edge-to-edge，System Bars 的 native inset 处理避免内容压住游戏页脚。
- `@capacitor/app` 处理返回键：在任意游戏页返回游戏大厅，在游戏大厅退出应用。
- 原生工程位于 [`android/`](android/)，业务代码仍在 `src/`。

### 构建 Android

环境要求：Node.js 26、JDK 21、Android SDK Platform 37、Build Tools 37.0.0。Capacitor 9 官方要求 Android Studio 2026.1.4+；本次命令行构建已在 JDK 21 + Android CLI tools 下验证通过。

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

Android 16（API 36）模拟器已验证 0.5.2 APK 从 0.5.1 覆盖安装升级和飞行模式冷启动；上一版已验证首页 5 款可玩、进入合成大西瓜后长按拖动并在松手时投放水果。此前版本也验证了 2048、扫雷、数独、数字华容道的完成、暂停、续局和滑块移动流程。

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
npm test          # 91 个规则、存档与游戏测试
npm run lint      # Oxlint
npm run check     # Oxlint + test + build
```

当前 Oxlint 结果为 48 个文件、162 条规则、0 warnings / 0 errors。测试位于 [`test/`](test/)，测试不放在源码目录。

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
├── games/minesweeper/
│   ├── engine.ts                 预设、自定义校验、首点安全与扫雷规则
│   ├── storage.ts                按难度分槽的续局存档与旧版迁移
│   ├── use-game.ts               状态、计时、各难度暂停/续局
│   ├── Minesweeper.tsx           页面布局、难度、暂停界面和 HUD
│   ├── MineBoard.tsx             扫雷棋盘
│   ├── MineCustomForm.tsx        自定义行/列/雷数表单
│   └── minesweeper.css
├── games/sudoku/
│   ├── engine.ts                 题目生成、唯一解计数、冲突与完成判定
│   ├── storage.ts                按难度分槽的数独存档
│   ├── use-game.ts               输入、笔记、撤销、计时与续局
│   ├── Sudoku.tsx                页面布局、难度选择和输入工具
│   ├── SudokuBoard.tsx           数独棋盘
│   └── sudoku.css
├── games/sliding/
│   ├── engine.ts                 可解打乱、移动规则与完成判定
│   ├── storage.ts                按模式分槽的数字华容道存档
│   ├── use-game.ts               移动、撤销、计时与新局
│   ├── SlidingPuzzle.tsx         页面布局、模式切换和键盘操作
│   ├── SlidingBoard.tsx          数字滑块棋盘
│   ├── SlidingCustomForm.tsx     自定义边长输入
│   └── sliding.css
├── games/watermelon/
│   ├── engine.ts                 水果层级、半径、分数与落点边界
│   ├── storage.ts                分数、最高分与棋盘姿态存档
│   ├── collision-shapes.ts       从水果可见轮廓提取的凸多边形碰撞体
│   ├── use-game.ts               Matter.js 物理循环、合成与判负
│   ├── Watermelon.tsx            页面布局、投放交互与结算层
│   ├── FruitArt.tsx              11 级水果 SVG
│   └── watermelon.css
└── styles/
    ├── base.css                  外壳、分数区、响应式布局
    └── home.css                  游戏大厅首页

android/                          Capacitor 9 Android 原生工程
assets/logo.svg                   Android 图标 / 启动页源图
scripts/android-build.mjs         Android 构建脚本
capacitor.config.json             Android 壳配置
test/2048/                        engine.test.ts、storage.test.ts
test/minesweeper/                 engine.test.ts、storage.test.ts
test/sudoku/                      engine.test.ts、storage.test.ts
test/sliding/                     engine.test.ts、storage.test.ts
test/watermelon/                  engine.test.ts、collision-shapes.test.ts、storage.test.ts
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
- Capacitor 从 7 升级到 9.2.1：Android AGP 9.4.1、Gradle 9.8.2、compile/target SDK 37、minSdk 26；release 开启 R8，移除遗留 Cordova 工程引用，`MainActivity` 启用 edge-to-edge。

## 移动端布局

- `html`、`body`、`#root` 和页面外壳都限制在视口内，`body` 使用 `overflow: hidden` 和 `overscroll-behavior: none`。
- 2048 的 `.board-stage` 和扫雷的 `.mine-stage` 都是可用剩余高度的查询容器；棋盘使用 `cqw` / `cqh` 适配剩余空间，既不会超过屏宽，也不会挤出底部。
- 左右和底部使用 `env(safe-area-inset-*)`；窄屏隐藏非必要副标题，短屏进一步压缩标题和间距。
- 2048 棋盘设置 `touch-action: none`，滑动不会触发页面滚动。
- 合成大西瓜的场地按可用宽高取最大的 4:5 矩形；棋盘设置 `touch-action: none`，触摸投放不会带动页面滚动。
- 扫雷 14 行或列以上的棋盘可以开启「放大」；30×16 的高级棋盘放大后只纵向滚动，宽棋盘仍为普通放大。放大后只有 `.mine-stage` 内部滚动，页面和底部导航仍然不动。
- 扫雷棋盘显式设置等分的行列轨道，插旗、翻开和数字内容不会改变任何行或格子的高度。
- 扫雷棋盘外框与格子共用 `--mine-radius`，外框圆角为 `内边距 + 格子圆角` 的同心圆角；标记按钮切到「标记中」后立即高亮，不再被 hover 样式覆盖。

Chrome 验证了 2048 在 320×568、360×640、375×667、390×844、412×915、844×390 横屏、667×375 横屏、1280×800 桌面和安全区场景；扫雷在 320×568、360×640、390×844、412×915、844×390 横屏、568×320 横屏、1280×800 桌面下验证了三种预设、自定义面板和放大模式；数独在 320×568、360×640、390×844、412×915、568×320、667×375、844×390 横屏、1280×800 桌面下验证了三种难度和输入控件；数字华容道在同样的九档尺寸下验证了三档预设、自定义面板、2×2 和 10×10 棋盘；合成大西瓜在竖屏 320×568、360×640、375×667、390×844、412×915 和 1280×800 桌面下验证了单屏布局。游戏页没有页面级滚动、内容越界或重叠；首页在内容超过一屏时仅 `.home` 内部滚动。还验证了：

- 首页点击 2048 进入游戏、返回大厅、浏览器后退/前进，以及刷新后继续上局。
- 触屏滑动、撤销、刷新后恢复、新游戏和键盘操作。
- 胜利/结束弹层在最小屏幕内完整显示。
- 开始游戏后返回大厅，最佳成绩和「继续上局」状态会更新。
- 扫雷首次点击安全、计时、标记模式、右键插旗、胜负状态、自动插旗、自定义校验，以及返回大厅再进入后的续局。
- 扫雷插旗前后所有格子行高一致；数字格鼠标双击与触屏双击展开、提示文案和放大模式正常。
- 扫雷游戏中选择自定义会立即高亮并打开设置，旧局自动暂停；各难度切换、切回计时恢复和跨刷新续局正常。
- 扫雷手动暂停使用覆盖整个视口的蒙层，冻结计时并禁用操作；蒙层内可继续游戏或返回游戏大厅。高级 30×16 放大后只有纵向滚动。
- 扫雷棋盘外框与格子的同心圆角、标记按钮点击后的即时高亮，以及暂停蒙层返回大厅后的交互恢复均已验证。
- 数独三档难度生成与唯一解校验、冲突高亮、笔记、擦除、撤销、新题、计时、完成判定、键盘输入，以及各难度独立续局和刷新后恢复均正常。
- 数字华容道的预设与自定义尺寸、输入校验、点击与方向键移动、四向动画、撤销、步数计时、完成停表、新局、分模式续局和刷新恢复均正常。
- 合成大西瓜的同种碰撞合成、分数和最高分、大西瓜合成提示、触屏与键盘投放、危险线提示、约 1.8 秒判负、结算蒙层、再来一局、刷新续局和 160 次加速投放后的自然堆满判负均验证正常。

## 当前范围

Android release 安装包通过 GitHub Releases 发布，调试包由本地构建产生；源码仓库不包含截图、APK、构建输出和签名文件。尚未添加 iOS 工程，没有发布到 Google Play 或其他应用商店。
