# 在公寓工程里协作

当前版本锁定为 `0.2.6`。项目测试、Windows 构建和分发都会通过 [tools/release.cjs](../tools/release.cjs) 核对 `package.json` 和 `package-lock.json` 中的版本号。日常精修使用 `npm start` 或 `npm run desktop` 试玩。需要分发时再打包。

源码包和 Windows 运行包的根目录均保留[非商业代码许可证](../LICENSE-MikiHome.md)和[版权声明与素材来源](../NOTICE.md)。代码许可及免责声明均有中英文版本。运行包中的 `LICENSE` 和 `LICENSES.chromium.html` 由 Electron 提供，请保留原文。

项目根目录包含 package.json、companion.html 和 index.html。以下命令都从这里运行。浏览器版本和模拟测试只使用 Node.js 内置模块，桌面构建和截图另需安装开发依赖。本机开发使用 Node.js 24，Windows PowerShell 限制脚本时可用 npm.cmd。

## 从一份干净的源码开始

1. 通过 Git 取得工程时安装 Git LFS，在本地执行 `git lfs pull` 取得编辑版模型。源码压缩包已经包含实物。运行版 GLB 直接保存在 Git 中。
2. 执行 `npm run test:assets` 校验运行模型和编辑素材。三档 GLB 应有内嵌贴图与缓冲区、相同的动画名称，以及与 art/miki/motion/rig.json 一致的关节层级。高清版与两档简化版的节点顺序不同，请按名称匹配。使用 `npm start` 从 4175 端口进入 MikiHome，或 `npm run walk` 从 4174 端口进入漫游。关闭启动器可停止服务。
3. 使用 `npm test` 跑全部离线检查。开发中可用 `node tools/test.cjs project home-state` 等命令只跑相关组。测试使用隔离的内存存档。
4. 需要桌面构建或截图时执行 `npm ci`。项目没有运行时 npm 依赖。手册插图在 docs/images/。原工作区根目录的历史录像、截图和本地索引不放进版本库。
5. 代码合并前检查 `git status` 和 `git diff --check`。在自己的分支上分开提交内容、模拟逻辑和画面变动，便于定位回归。提交前请确认模型由 Git LFS 管理，打包产物、个人存档与本机日志没有进入提交。

## 入口和边界

保留原有 WebGL 2 管线和经典脚本，以便浏览器直接打开 HTML。Apt 是各模块之间的公共接口。脚本只注册构造方法、表和纯函数，角色加载、网络请求与界面事件放在入口初始化时进行。专用角色脚本依赖少量共享 WebGL 绑定，集中在 [miki.js](../src/character/miki.js)。

| 想改什么 | 从哪里开始 | 验证 |
| --- | --- | --- |
| 动作定义与名称 | [activities.js](../content/activities.js)，用 registerActivity 注册唯一 ID | project、companion |
| 活动时间与天气 | [routine.js](../src/life/routine.js) 生成日程，[calendar.js](../src/life/calendar.js) 负责跨日、天气切换和回家后的活动 | continuity、quiet-days |
| 从走近到离开 | [routes.js](../src/apartment/routes.js) 提供落脚点和寻路，[home-life.js](../src/life/home-life.js) 推进活动阶段 | companion、housework |
| 骨骼和接触 | [rig-space.js](../src/character/animation/rig-space.js) 建立绑定坐标，[home-rig.js](../src/character/animation/home-rig.js) 组合姿势，interaction/ 处理手腕、指尖和软接触 | companion、cloth、travel-poses |
| 服装和发型 | [外套参数](../content/coats.js)、[穿搭时机](../src/life/home-dressing.js)、character/wardrobe/ 与 character/cloth/ | wardrobe、cloth、home-state |
| 餐食与家务 | [菜谱](../content/meals.js)、[家务](../content/chores.js)，activities/ 负责道具和动作，life/ 负责何时做 | contacts、housework、quiet-days |
| 旅行与照片 | [目的地](../content/destinations.js)、memories/locations/、home-outings.js | outings、travel-poses |
| 两个入口共用的陈设 | [曲面和管线](../src/apartment/form.js)、[灯具和卫浴](../src/apartment/fittings.js)、[花果与盆栽](../src/apartment/garden.js)、[电脑桌与座椅](../src/apartment/workstation.js) | verify、contacts、festivals |
| 画框、海报与换画 | [片名](../content/posters.js)、[绘制入口](../src/artwork/print.js)、[卷轴和双手](../src/apartment/wall-gallery.js) | gallery、housework、project |
| 电脑聊天 | [屏幕内容与按键节奏](../src/activities/home-study.js)、[日程](../src/life/routine.js) | companion、home-state |
| 城市、节日和天气 | environment/、apartment/ 和 [节日日历](../content/home-festivals.js) | verify、festivals |
| 声音和机位 | audio/、ui/、两个 HTML 的设置面板 | companion、截图对照 |
| 保存与还原 | [home-state.js](../src/platform/home-state.js) | home-state、memories |

新增脚本时只在 [tools/project.cjs](../tools/project.cjs) 声明路径、顺序及使用者，运行 `npm run sync` 更新两个 HTML 和旅行 Worker 的静态引用。提交清单和生成的入口。服务器与桌面包沿用同一白名单。音效与旅行 Worker 按需加载，移动它们时要同步检查调用处。

### 维护客厅画框

`content/posters.js` 中的短 ID 会写入生活记录。添加作品时保留原有 ID 和顺序。构图按 700 × 990 的画布坐标编写，由 `src/artwork/` 下的文件在本地渲染，运行时只分配前后两张纹理。调试预览在临时记录上操作。正式换画在动作完成时才保存，记录到期只代表下次可以换画。

`node tools/review.cjs --prints` 输出平面原图和缩略图合集，`node tools/review.cjs --gallery` 在同一个场景内逐张换画，最后恢复风景画。`node tools/review.cjs --objects` 生成房间陈设特写。设置 `REVIEW_MINUTE=1290` 可检查晚间光照。

## 活动协作示例

给沙发增加一种读书变体时，先在 content/activities.js 注册新 ID，沿用 sofa 落脚点和 read 姿态。若需要新姿势，分别实现躯干、手部接触、道具的持有与释放。调试选择器中确认走近、坐下、拿书、停留、放回、起身和同座切换。最后在 routine.js 考虑它能进入哪些时间段。若沿用原有姿势和书签，通常不必改骨架或存档。

- 时间表使用模拟分钟。动作和交接使用秒。专注倒计时跟随真实时钟。渲染降频不得改变这三者的含义。
- 活动的 id、旅行地点 id、合照姿态编码及旧存档键是持久约定。新增时保留旧值，新格式应带版本和迁移测试。
- 预览和特写不能覆盖日常穿搭、旅行相册或最高分。优先使用现有按种子分开的随机序列，避免新增一个动作改变整天安排。
- 涉及模型拓扑时检查关节名、顺序、形态键、布料绑定与 GLB 专用扩展。原始模型说明保存在 [assets/miki/README.md](../assets/miki/README.md)，其中的展台路径属于原素材。原版目录不需要参与开发。修改副本后，复核差异并同步各自 SHA256SUMS.txt 清单。

## 固定画面回归

本机需安装 Chrome。运行 `npm run test:visual -- --output reports/before` 保存修改前的六机位、四组动作、两个特殊窗景和漫游入口。改动后执行 `npm run test:visual -- --compare reports/before`。脚本使用临时浏览器、固定时间和种子、离线天气、固定帧步。参考目录与当前输出目录请分开。可传入 `--channel msedge` 选择 Edge。

同一设备上比较解码后的 RGB 像素。任一通道差值超过 8 的像素占比大于 0.2%，或全帧每像素最大通道差的均值大于 0.3 时，检查会报告异常。不同显卡、驱动和浏览器可能产生差异。涉及美术改动时应同时人工检查整段动作，确认预期后更新参考。

修改角色、道具或路径时可运行 `npm run review:motion -- seat rest tea`，查看窗边榻落座、侧躺与端杯起身。更多片段和关节采样方法见[动作复查](MOTION-REVIEW.md)。

## Windows 原型

1. 在 Windows x64 执行 `npm ci`。用 `npm run desktop` 运行开发版。首次启动需要取得锁文件指定的 Electron 运行时。
2. 先关闭之前的测试版，再执行 `npm run build:win`。构建会验证模型，只复制白名单中的两个入口、运行资源、声音库和 Worker。编辑用模型、测试、历史视频及个人存档不会被复制。需要离线重建时，依赖安装后，可在 .build/ 放入对应的官方 electron-v版本-win32-x64.zip。构建会先核对已安装 electron 包提供的校验值。
3. 产物在 dist/MikiHome-win32-x64/，每次重建会替换上次的生成目录。保留完整目录，双击 MikiHome.exe 进入 MikiHome，或运行 Walk.cmd 打开漫游。F11 切换全屏。`--offline` 可跳过启动时的天气查询。
4. `npm run test:win` 对已打包的真实可执行程序做静音启动、保存、最小化、全屏、重启与漫游验证。`npm run test:transfer` 在全新 Chrome 与独立的桌面测试档之间往返迁移模拟数据。报告写到 reports/，不会读取日常浏览器配置。像素头像原图在 desktop/portrait.png，修改后运行 `npm run icon` 更新 Windows 多尺寸图标与加载页头像。
5. 在源码目录下可直接执行 `npm run test:win -- --source`、`npm run bench:win -- --source` 和 `npm run soak:win -- --source`，报告写入 reports/source/。省略 `--source` 时检查已打包的版本，口径见[性能监测](PERFORMANCE.md)。只在专门采样的测试窗口中解除合成器后台限速，日常使用保持系统默认设置。桌面端通过 preload 的单向布尔通知补足系统最小化、隐藏和还原事件。浏览器仍使用页面可见性。失去焦点时如果仍然可见，允许继续演出。
6. 关闭测试程序，确认代码已提交且工作区干净，执行 `npm run bundle`。先逐项检查 app.asar 与当前源码是否一致，再使用 Windows 内置 tar.exe 归档源码和运行目录。脚本会解压到独立的临时目录核对每个文件并跑快速检查。源码包来自 Git 跟踪清单，读取工作树里的真实大文件。输出 ZIP 及 SHA256SUMS.txt 存放在 dist/。不要把个人存档或其他文件放入生成目录。从源码 ZIP 开始时可以直接构建桌面版，若要重新分发源码，请先在解压目录建立 Git 仓库并提交。

桌面版通过 [Electron 自定义协议](https://www.electronjs.org/docs/latest/api/protocol) 在 miki://home 下提供白名单中的内容，遵循 [Electron 安全指南](https://www.electronjs.org/docs/latest/tutorial/security)。页面使用沙箱，禁用 Node 集成和外部窗口。两个入口共用该应用自己的本地存储。网页版由原来的端口区分，同一台电脑上的浏览器档与桌面档不会自动互相覆盖。

## 名称与存档兼容

应用显示名、程序名和发行目录统一使用 MikiHome。头像根据角色封面制作，详见[图标来源和构建](ICON.md)。原有开发目录、浏览器入口及本机服务地址保持不变，以免丢失旧书签或切换浏览器存档。

从 0.1.0 桌面版升级时，若 MikiHome 尚无本地记录且存在旧的 Miki Apartment 存储区，主进程会继续使用该目录。没有旧存档的设备直接使用新目录。两者均存在时以新目录为准。开发版与隔离测试档独立处理。保持 miki://home 来源、存储键和 JSON 内部的格式标记 miki-apartment 不变，导出文件名改用 MikiHome 前缀。

## 存档格式

保留 miki.home.life.v1 和 miki.home.v1。生活记录只包括种子、房间物品与记忆。相片保存生成参数，避免把图像写入记录。导出的 JSON 包含 format、version、exportedAt、life 和 preferences，导入也接受原始 v1 生活记录。不会导入任意存储项。导入前先验证，确认后保留上一次记录供撤回。写入失败会回滚。revision 避免其他标签页用相同种子覆盖刚恢复的存档。清除生活记录时一并删除撤回副本。画质和帧率属于设备设置。
