<h1 align="center"><img src="assets/MikiHome.png" alt="" width="50" align="center"> MikiHome</h1>

<p align="center">在东京的公寓里，和弥希一起度过平常的一天。</p>

<p align="center">
  <a href="https://github.com/chocolt18k6/MikiHome/releases"><strong>下载 Windows 版 · 0.2.6</strong></a>　·　
  <a href="COMPANION.md">陪伴手册</a>　·　
  <a href="WALK.md">公寓漫游</a>　·　
  <a href="docs/DEVELOPMENT.md">开发指南</a>
</p>

![傍晚，弥希站在落地窗前，东京塔刚亮起灯](docs/images/tokyo-dusk.jpg)

MikiHome 是一款可以放在副屏上的 3D 桌面陪伴应用。你看书、工作或休息时，弥希会按自己的日程做饭、打游戏、出门，偶尔也会捧着茶，在窗边听雨。

她记得上次读到哪一页。出门回来，游戏房的照片板上也许会多一张拍立得。

## 第一次打开

1. 到 [Releases](https://github.com/chocolt18k6/MikiHome/releases) 下载 **`MikiHome-0.2.6-win32-x64.zip`**，将整个文件夹解压到本地。
2. 双击 **`MikiHome.exe`** 进入日常陪伴。想自己走走，双击同目录的 **`Walk.cmd`**。
3. 按 **S** 打开陪伴设置。放在副屏时，可以先把帧率设为 **30 FPS**。按 **M** 静音，**F11** 切换全屏。

Windows x64 测试版尚未签名，需要支持 WebGL 2 的图形环境。可离线运行，无需安装 Node.js。联网时应用查询东京的天气，生活记录保存在本机。

## 留一段时间给彼此

<p align="center">
  <img src="docs/images/table-work.jpg" width="49%" alt="弥希坐在餐桌前用笔记本电脑">
  <img src="docs/images/rainy-afternoon.jpg" width="49%" alt="下雨的午后，弥希在游戏房窗边喝茶">
</p>

**一起专注**　点右上角的「专注」，选 25、45 或 60 分钟。倒计时按现实时间立即开始。她如果在睡觉或外出，会等醒来或回家后再坐到餐桌前。[专注如何计时](COMPANION.md#一起专注)

**换个位置看窗外**　用左右方向键切换六个机位，拖动画面环视，按 **R** 回正。公寓里的一天可以是现实中的 60 分钟、2 小时或 4 小时。雨停后偶尔会有彩虹，夏夜也可能看见烟花。[天气与月相](COMPANION.md#天气和月相)

**看看她带回了什么**　有些日子她只是出去买菜，有些日子会去东京和周边的景点。点击照片板或冰箱贴，可以放大查看她带回的风景、自拍和纪念品。[50 个目的地](COMPANION.md#出门带回的拍立得)

**自己逛一圈**　在漫游模式中用 **WASD** 行走，靠近座位按 **E** 坐下，在床边或窗边榻上按 **Q** 躺下。坐到游戏椅上试试 **Q**，电脑里还藏着一个像素小游戏。[漫游操作表](WALK.md#操作)

<details>
<summary><strong>从网页版迁移，或在更新前备份存档</strong></summary>

在原来的入口按 **S**，进入「穿搭与日常 → 生活记录」导出 JSON。打开新版，在同一处选择「导入存档」，预览无误后确认。浏览器和桌面版分别保存，画质与窗口设置不会随存档迁移。[生活记录说明](COMPANION.md#生活记录)

</details>

<details>
<summary><strong>从源码运行</strong></summary>

使用 Node.js 22.14 或更高版本。通过 Git 克隆前先安装 Git LFS。也可以从 Releases 下载带有可编辑模型的 `MikiHome-0.2.6-source.zip`，解压后直接在项目根目录执行 `npm start`。

```sh
git lfs install
git clone https://github.com/chocolt18k6/MikiHome.git
cd MikiHome
git lfs pull
npm start
```

浏览器版无需安装 npm 依赖。用 `npm run walk` 启动漫游，`npm test` 运行离线检查。构建桌面版前请先阅读[开发指南](docs/DEVELOPMENT.md)。

</details>

[画质与帧率](docs/PERFORMANCE.md) · [0.2.6 性能实测](docs/PERFORMANCE-0.2.6.md) · [户型图](docs/images/floor-plan.png) · [像素头像](docs/ICON.md) · [动作复查](docs/MOTION-REVIEW.md) · [内容展望](docs/CONTENT-OUTLOOK.md)

## 版权与许可

本项目是以 *VirtuaReal* 旗下角色「弥希Miki」为原型创作的非官方同人作品。原创代码及其编译形式仅限非商业使用、修改和再分发，具体条件见 [MikiHome 非商业代码许可证](LICENSE-MikiHome.md)。角色、模型、贴图等素材不属于代码许可范围。请一并阅读[版权声明与素材来源](NOTICE.md)。
