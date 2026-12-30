# Miki-学生服3D展示

**release-preview-01** · [打开画廊](gallery.html) · [编辑工程](Miki.blend) · [动作与绑定](motion/README.md)

![Miki 学生服 3D 展台](motion/Cover.jpg)

## 从哪里开始

完整解压 ZIP 后，双击 **[gallery.html](gallery.html)**。浏览器需要支持 WebGL 2，无需联网或安装插件。也可以直接打开下面的任意一份展台 HTML。三份展台各自内嵌对应的模型，可以单独复制使用。

| 版本 | 离线展台 | 引擎文件 | 顶点 | 三角面 |
| --- | --- | --- | ---: | ---: |
| 高清，适合近景 | [index.html](index.html) | [Miki.glb](Miki.glb) | 865,493 | 1,692,627 |
| 标准，建议先试 | [index-lite.html](index-lite.html) | [Miki-LOD1.glb](Miki-LOD1.glb) | 241,110 | 469,496 |
| 轻量，适合资源较少的设备 | [index-game.html](index-game.html) | [Miki-LOD2.glb](Miki-LOD2.glb) | 115,357 | 222,037 |

拖动旋转，滚轮缩放。按空格暂停，按 **J** 调随动，按 **K** 切换骨架。选择「模型检视」后可在「对照」里打开自己的 PNG、JPG 或 WebP 图片。图片只在当前页面中显示。

## 继续建模与制作动作

1. 用 Blender 5.3 打开 [Miki.blend](Miki.blend)，先另存工作副本。工程保留可编辑网格、蒙皮、形态键、材质、相机和动态节点。7 张贴图已经打包到工程内。
2. 改网格前先确认对应物体有无形态键。改动顶点顺序、骨名或绑定姿态可能影响表情、校正形态和现有动作。建议改动后检查眨眼、握拳、抬臂、屈膝和裙摆。
3. 使用动作侧栏时，在 Blender 文本编辑器选择 **MIKI • Motion Studio.py**，确认脚本内容后按 **Alt P**。回到 3D 视图按 **N**，打开 **MIKI** 页签。无需开启自动运行。姿势编辑、烘焙、命令行导入和两份示例见[动作工作台说明](motion/README.md)。

三档 GLB 共享 105 个关节和 6 段动画。可从 [rig.json](motion/rig.json) 读取父级、绑定位置和 53 个输入别名。导入游戏引擎时请保留蒙皮、顶点色、形态键及动画。展台使用自定义光照与材质，通用 glTF 查看器中的成色可能不同。若需把新动作的发丝和服装随动带到其他软件，请先在 Blender 中烘焙副本，再从工程导出。

## 替换贴图与修改展台

[textures/](textures/) 包含独立 PNG 原件和头发图集分区。Amethyst 是面部，Iris 是虹膜，Silk 是头发底色，Twill、Calfskin 和 Knit 用于织物、皮革及针织材质。Silk-light 是发丝光照控制图，编辑时按非颜色数据处理。Blender 默认使用工程内打包的副本，外部图片变化后需在图像编辑器中替换相应图像并重新打包。

使用 Node.js 在解压后的根目录运行以下命令。脚本只用 Node.js 内置模块，无需安装依赖。

| 操作 | 命令 | 输出 |
| --- | --- | --- |
| 改动网页、镜头或着色器后重打包 | `node source/pack.cjs` | 用根目录三份 GLB 重新生成三个同名 HTML，会覆盖原展台 |
| 试用修改后的贴图 | `node source/pack.cjs --textures` | 读取同名、同尺寸 PNG，生成 `build/` 下的三份 GLB 和三个独立展台，可重复覆盖该目录中的同名输出 |

网页入口模板是 [view.html](source/view.html)，展台控件在 [stage.html](source/stage.html) 和 [stage.js](source/stage.js)。模板由打包脚本组装，直接打开模板无法加载模型。修改表情预设见 [face_presets.json](source/face_presets.json)。

打包脚本面向本包附带的 GLB，依赖专用动作数据、材质名称和关节顺序。直接从 Blender 重新导出标准 GLB 时，这些扩展数据可能丢失。新拓扑或自定义骨架可以在 Blender 或目标引擎中继续制作，接回本展台时需要适配数据。

## 版本范围

- 这是可编辑模型与展示工具的预览包。未附历史快照、测试帧、原始参考图库或从初始扫描重建各历史阶段的脚本。
- 局部 UV 有复用。大幅转身时部分包链环可能互相挤入，手套和指间也可能有局部重叠。新动作请检查碰撞和脚底接触。
- 两份动作输入是编排舞步的示例。实时摄像头和穿戴传感器接入需要另做采集、求解及标定。
- 手部建模使用 VRoidプロジェクト 的 Base_Female，随附其[原始署名与授权信息](credits/vroid-attribution.json)。这些信息只对应该项素材。本包未附整套角色的统一许可，公开再分发或商业使用前请向提供者确认授权范围。
- [SHA256SUMS.txt](SHA256SUMS.txt) 记录原始发布文件的校验值。修改工作副本后对应文件的校验值会变化。
