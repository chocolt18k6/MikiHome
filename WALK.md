# MikiHome · 公寓漫游

[返回项目主页](README.md) · [日常陪伴手册](COMPANION.md) · [操作表](#操作) · [家具互动](#家具互动) · [户型图](docs/images/floor-plan.png)

Windows 版解压后双击 **`Walk.cmd`**，即可开始漫游。浏览器版的启动方法见[打开](#打开)。

这是一个 HTML / WebGL 2 室内漫游原型。客厅、主卧和游戏房沿外窗布置。游戏房的窗边长榻可以靠坐、看东京塔，也可以躺下休息。玄关连接内走廊、独立厕所和带洗衣机的洗面更衣室。浴室从洗面室进入。转角落地窗可看到东京塔、日落和逐渐亮起的城市灯光。

![客厅视角](docs/images/preview.jpg)

[查看户型图](docs/images/floor-plan.png) · [游戏房全景](docs/images/game-room.png) · [雨夜窗景与性能监测](docs/PERFORMANCE.md)

## 打开

Windows 下双击 [start.cmd](start.cmd)。有 Node.js 时，启动器在 127.0.0.1 开一个临时端口并打开浏览器。关闭对应终端即可停止预览。也可以在项目根目录运行以下命令，再访问终端打印的网址。

```powershell
node serve.cjs
```

默认地址为 [http://127.0.0.1:4174/demo-apartment/](http://127.0.0.1:4174/demo-apartment/)。端口被占用时会分配空闲端口。无需安装 npm 包。

也可以直接用桌面 Chrome 或 Edge 打开 [index.html](index.html)，在提示时选择项目内的 `assets/miki` 文件夹。浏览器的本地文件访问限制要求手动选取目录，页面在本机读取需要的文件。

## 操作

| 操作 | 输入 |
| --- | --- |
| 沿镜头方向行走 | WASD 或方向键，按住 Shift 加快 |
| 行走中掉头 | 行走中直接换按反方向键，如从 S 换到 W |
| 坐下 | 靠近座位，出现家具名称后按 E、点击家具或点「坐下」 |
| 躺下 | 在主卧床沿或窗边榻上坐稳后，按 Q 或点「躺下」 |
| 开始游戏 | 在游戏椅上坐稳后，按 Q 或点「开始游戏」 |
| 跳跃 | 游戏中按空格、Q 或点「跳跃」 |
| 结束游戏 | 按 E 回到游戏椅上的坐姿，再按 E 起身 |
| 从床上坐起 | 躺下后按 E、Q、点击床或点「坐起」 |
| 取消坐下 | 对齐座位时再次按 E、点「取消坐下」或手动移动 |
| 起身 | 坐稳后按 E、点击当前家具或点「起身」。坐着或躺着时用移动键或摇杆也会起身 |
| 环视与缩放 | 鼠标拖动、滚轮 |
| 触屏操作 | 左下摇杆移动，在其余区域拖动环视 |
| 暂停或恢复时间 | P 或点击左上角时间旁的暂停、播放图标 |
| 设置时刻 | 点击左上角的时间，拖动滑块或选择清晨、正午、黄昏、夜晚 |
| 一天时长 | 在时间面板下方选择 12、30 或 60 分钟 |
| 户型图与快速前往 | M 或右上地图按钮，点房间名跳转 |
| 第一、第三人称切换 | V 或相机按钮 |
| 选择镜头遇到遮挡时的处理方式 | C 快速切换，或点击相机旁的小箭头选择 |
| 回到客厅并重置镜头 | R |
| 全屏、隐藏界面 | F、H |

公寓从 17:50 开始，默认现实中 12 分钟走完一天。选择 12、30 或 60 分钟时，公寓里每过一小时分别需要现实中的 30 秒、75 秒或 150 秒。切换时保留当前时刻和暂停状态。浏览器允许本地存储时会记住选择。暂停只会固定公寓时间，走动、环视、坐卧和小游戏都能继续。调节时刻、切换房间和按 R 复位都会保留当前的暂停状态。点击画面或按 Esc 收起时间面板。

太阳沿模拟的夏季轨迹移动，白天的窗框和人物投影随日照方向变化。傍晚全屋的灯逐渐亮起，天黑后全部开启，清晨再逐渐熄灭。电脑和设备指示灯独立工作。窗外的楼群、东京塔和天空跟随同一时钟。时间与月相是演示效果，不读取系统时间或实时天文数据。

夜间，正面和侧面落地窗分别映出灯具、家具和角色。反射有意调弱，透过玻璃仍能清楚看到夜景。东京塔参照[官网夏冬点灯实拍](https://en.tokyotower.co.jp/lightup/img/img_002.jpg)中的夏季效果绘制。塔脚内侧的暖光透过钢架，主展望台保留暗色窗带，两座展望台之间的银白色灯光较亮，天线上的光向塔尖逐渐减弱。模拟日落后点亮，午夜关闭塔身泛光，保留航空障碍灯。未模拟节假日或特定日期的灯光秀。参考[东京塔官方照明介绍](https://www.tokyotower.co.jp/lightup/)与[塔身涂装及熄灯说明](https://www.tokyotower.co.jp/plan/towerpedia/)。

相机旁的下拉菜单提供两种遮挡模式。按 C 可直接切换，浏览器允许本地存储时会记住选择。按 V 或点击相机图标仍可手动切换视角。

- **墙壁半透明**为默认模式。镜头保留原有距离和俯仰角，遮挡角色的墙面、门框和家具会局部变淡。接近地板或天花板时才缩短距离。
- **自动切换第一人称**保留墙壁和家具的实体外观。镜头遇到障碍会先拉近，空间不足时切入第一人称，视线重新开阔后回到第三人称。

场景按米建模，角色依靠圆形碰撞体避开墙体和主要家具。靠近家具时右下方会出现操作按钮。坐稳或躺好后可拖动环视，R 可随时复位。

## 家具互动

![餐椅、游戏椅、马桶盖、主卧床沿和窗边榻](docs/images/seating.jpg)

按 M 选择房间可以快速体验。

- **餐厅**的圆桌旁放了两把相对的椅子。可以从过道靠近，按 E 或点选椅子。角色从侧面落座，再把双腿转向桌下。
- **游戏房**门边的矮柜宽约 59 厘米，有三层抽屉，柜面摆着三盆迷你绿植。电脑右上方的木框展示板宽约 62 厘米，白边色块拍立得和便利贴错落贴在板上。桌下左右两组格子分别收纳家用游戏机、手柄、掌机和游戏盒。坐下后角色会把双手放到键鼠上。按 Q 进入自制的像素小游戏《Night Relay》，控制小狐狸跳过晶体。按 V 可以在屏幕近景和角色视角间切换。碰到障碍后按 Q 再来一局，最佳分数保留至页面刷新。
- **窗边榻**和电脑在同一间房。按 E 后，角色先坐在榻沿，用手撑住坐垫，转身把双腿收上榻。她会侧靠左边的抱枕，双手搭在膝上看向窗外。按 Q 可以从侧坐直接躺下，按 E 恢复侧坐，再按 E 放下双腿起身。榻下的抽屉与电脑桌的抽屉同为深靛色。靠枕沿左侧墙摆放，毯子从另一端垂落到浅米色小地毯上。窗下的靠背连书格高 69 厘米，约高出坐垫 25 厘米。右端的泰迪熊垂着一只脚，长耳朵、大尾巴的紫色玩偶斜靠在它旁边。
- **主卧**的双人床两侧均可坐卧。坐在床沿后按 Q，角色会用手撑住床面，收腿转向床头，逐渐躺平并闭眼。当前保留已有服装和鞋子。按 E 坐起，再按 E 站起来。
- **厕所**可坐在合上的马桶盖上，进入交互后镜头自动调整到正前方。
- **客厅**从默认位置按住 D 走向沙发，靠近餐厅一侧的坐垫时松开并按 E。

[apartment.js](src/apartment/apartment.js) 中的每个座位都记录了坐面高度、进出方向、站立点和推荐视角。[walk.js](src/activities/walk.js) 检查距离和路径，椅背挡路时会尝试从旁边绕行。落座、转腿和起身时，[gait.js](src/character/animation/gait.js) 按当前坐面计算髋部、双脚和手腕的位置。主卧和窗边榻分别按各自的枕头位置对齐躺姿。[arcade.js](src/activities/arcade.js) 负责小游戏和显示器的像素画面，离线可用。

## 沙发交互

![沙发坐姿](docs/images/sofa.jpg)

[walk.js](src/activities/walk.js) 仅在角色位于沙发正面、距空位前缘中心不超过 0.95 米且横向偏差不超过 0.68 米时接受落座指令。角色走到坐垫前，先挪一步调整和坐垫的距离，接着迈开、收脚，屈膝落座。起身时重心前移，双脚依次迈回自然站姿。[gait.js](src/character/animation/gait.js) 用两段式逆运动学求解双臂和双腿，坐稳后保留眨眼、呼吸和轻微头部活动。

落座时一脚稍微后收。[miki.js](src/character/miki.js) 直接读取 GLB 中比心动作第 56 帧的左膝弯曲角度，以此作为约 73° 的参考。保留展台里的 Patella、KneeRoll 和 DeepFlex 修形。坐姿超过参考角度后，多出的弯曲量分别分布在髌骨前缘和膝窝周围，可见表面和阴影共用同一组顶点位置。膝窝保留一道浅斜褶。沿小腿骨的方向，用平滑曲线连接膝窝下缘和小腿肚，按曲线斜率修正光照，让弯腿时的轮廓和明暗一起过渡。

![比心第 56 帧与两版坐姿的左膝对照](docs/images/knee-comparison.jpg)

对照图使用公寓加载的同一套 LOD2 模型。上排是侧面，下排是斜后方。镜头根据左膝弯曲平面对齐，为看清轮廓单独展示这一条腿。

## 裙摆与飘带

漫游与日常陪伴的经典裙装使用同一套双层裙布料模拟。行走和转身时裙边与长飘带稍微滞后，停步后收住。腰带下沿和裙片顶边共用接缝。坐下和收腿时使用站立时的裁片长度，前摆在髋部堆褶，后摆顺着坐面折回。躺下时，靠垫一侧的褶子受压变浅，另一侧随重力下垂。人物、窗玻璃反射和阴影共用每帧的模拟结果。[裙摆与餐椅侧面对比](docs/images/companion-drape.jpg) · [重播方法](COMPANION.md#裙摆与飘带)

打包两个入口时保留 [cloth-pattern.js](src/character/cloth/cloth-pattern.js) 的裙片、褶纹与绑定、[cloth-form.js](src/character/cloth/cloth-form.js) 的姿态和接触面、[cloth.js](src/character/cloth/cloth.js) 的运动求解，以及 [cloth-textile.js](src/character/cloth/cloth-textile.js) 的织纹、卷边与着色。裙片替换和模型绑定只在内存中进行。运行时无需下载额外的纹理。根目录下执行 `node checks/cloth.cjs` 可单独检查。

## 户型和动线

空间关系参考三井的[小石川 Park Tower カ2 型 2LDK](https://www.mitsui-chintai.co.jp/resident/original/koishikawa-pt/roomplan_ka2.html)。参考户型的居室沿采光面排列，厕所、洗面室和浴室分开。示范公寓保留转角落地窗、开放式岛台和原来的外墙范围，房间尺寸、朝向和门位按角色通行与跟拍需要重新设计。

- 从玄关经过鞋柜进入走廊，可分别去主卧、游戏房或客餐厅。走廊旁的厕所有单独的门。
- 洗面更衣室内有洗手台、洗衣机与毛巾架。经过第二道移门进入防水湿区，可见浴缸、淋浴和地漏。
- 靠近房门时移门自动滑开。用 M 可前往 12 个地点。浴室和厕所也默认使用第三人称。

## 步态与转身

保留原 B 版步态，骨盆左右移动范围约 7 厘米，肩、肘、腕依次跟随。行走时按住 S，再直接换按 W，可以看到连续掉头。方向改变时，步行周期继续推进，人物根据承重脚选择转向，在弧线中段缩短步幅，迈向新方向后恢复原步幅。脚掌落地后保持支点，摆动脚从另一只鞋外侧绕过。转向节奏参考 [华盛顿州立大学的走台转身图解](https://wpcdn.web.wsu.edu/wp-extension/uploads/sites/2051/2021/07/em4339.Fashion-Modeling.pdf#page=4)和[步行中的转向策略研究](https://journals.physiology.org/doi/10.1152/jn.1999.81.6.2914)。

在初始客厅视角轻点 W，等站稳后轻点 S，可以来回测试原地掉头。头部先看向新方向，肩膀带动上身，重心移到支撑脚。转向侧的脚向外迈开，另一脚跟着收回。大角度转身时支撑脚微微提跟，前脚掌保持接触点。180° 转身约需 0.78 秒。头、躯干与脚的先后顺序参考[站立转身时的全身协调研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC10719272/)。

行走中掉头会预先检查墙壁和家具，必要时尝试另一侧或收紧弧线。空间不足时改用原地转身。

[gait.js](src/character/animation/gait.js) 在内存中复制原版的待机和行走骨骼矩阵，再为这套骨架和鞋子重算动作。每步约 47.5 厘米，普通步速约为每秒 0.86 米。双脚沿中线两侧落地，摆动腿经过支撑腿时稍向外绕开。每一步分为脚跟接触、屈膝缓冲、身体经过支撑脚和前掌蹬离几个阶段。鞋底支点随鞋型向前移动，双腿用两段式逆运动学解算。脚部处理参考 [LearnMMD 的步行教程](https://learnmmd.com/EasyWalk/index.html)。

重心移向承重侧时，髋部轻微倾斜，胸廓和肩膀反向转动。上臂带动前臂，肘和腕稍后跟上，右臂给挎包留出空间。动作节奏参考 [Maya 女性步行循环拆解](https://iwanttobeananimator.wordpress.com/2017/01/29/tutorial-2/)、[Allure 的走台访谈](https://www.allure.com/story/naomi-campbell-runway-walk)及[步行时胸廓和骨盆协调的研究](https://pubmed.ncbi.nlm.nih.gov/17669652/)。以角色自身为参照，连续行走的 120 帧样本中，头部前后位移范围从原动画的 30.4 毫米降到 3.5 毫米，上下起伏从 33.9 毫米降到 13.4 毫米。

参考 [Unreal Engine 的 Lyra 移动动画示例](https://dev.epicgames.com/documentation/unreal-engine/animation-in-lyra-sample-game-in-unreal-engine)中按移动距离匹配动画的做法，[miki.js](src/character/miki.js) 用角色实际走过的距离推进步行周期。起步时先稳住右脚，左脚迈出。转向时放慢脚步，头部稍早转向。停下时先落下摆动脚，再收回另一只脚。收步途中再次移动会接续上一个步态。行走中的小幅转弯采用连续转向。

## 景观

取景点设在汐留一带，位于东京塔以东 1,260 米、以北 245 米，海拔约 142 米。正面窗朝向方位角 256°。东京塔距视点约 1.28 公里。楼群保留主要建筑的相对位置和大致高度，楼体轮廓、街道、树木和远山经过简化。施工变化及个别楼顶的遮挡可能与现场不同。

[buildings.js](src/environment/buildings.js) 和 [district.js](src/environment/district.js) 存放简化后的建筑、道路与土地利用数据。以东京塔为原点，将地心坐标换算成局部东西、南北和高程坐标。4,940 处建筑中，近景的 68 处保留了 LOD2 模型的屋顶退台和立面转折。其余主要使用带朝向的轮廓和高度，另对部分地标、车站和跨线建筑做了造型调整。街景中的窗户、店面、空调机、树木、站棚和车流由程序补绘，并按时段和天气改变照明。

[city-detail.js](src/environment/city-detail.js) 将街区边界绘到本地地图上。[transit.js](src/environment/transit.js) 简化了东海道新干线、新桥至滨松町之间的铁路和汐留一带的百合鸥线，并对部分曲线和桥面做了调整。可见的银绿色通勤列车在两条轨道上错开行驶，模拟时间 00:48 至 05:00 停运。车次、车型、轨道高差和站台细节均为近似表现，没有接入实时运行数据。

[skyline.js](src/rendering/skyline.js) 会根据太阳方向和能见度调整云层、楼影和空气透视。晴朗时，东京塔左侧的远山间偶尔能辨认出富士山。山峰方位与视高度由[国土地理院的山岳坐标](https://web1.gsi.go.jp/common/000258644.pdf#page=3)和[东京塔位置](https://geonames.nga.mil/geon-ags/rest/services/RESEARCH/GIS_OUTPUT/MapServer/0/11423073/htmlPopup?f=html)估算，山脊轮廓经过简化。

两种入口共用这些本地资源，窗景无需联网。独立打包时请保留数据文件和以下来源说明。

- 3D都市モデル（Project PLATEAU）東京都 港区・千代田区・中央区（2025年度、国土交通省配信）を加工して作成。[数据服务](https://docs.plateauview.mlit.go.jp/datasets/3d-tiles/) · [数据目录](https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets) · [使用说明](https://www.mlit.go.jp/plateau/faq/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- 国土数値情報（鉄道データ、2024年、国土交通省）を加工して作成。[铁路资料 N02](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- 地标参照 [东京塔](https://www.tokyotower.co.jp/access/)、[麻布台之丘](https://www.mori.co.jp/en/press/release/construction_of_azabudai_hills/)、[虎之门之丘站塔](https://www.mori.co.jp/en/projects/toranomonhills/station-tower/)和[六本木之丘](https://www.mori.co.jp/en/projects/roppongihills/)。

## 独立项目与资源

程序从 [assets/miki](assets/miki/) 读取模型、角色脚本和着色器。编辑用的 [Blender 工程](art/miki/Miki.blend)、高清与标准 GLB、绑定、动作和原始贴图在 [art/miki](art/miki/)。开发与打包均无需访问上级目录。详见 [资源与构建](docs/DEVELOPMENT.md) 和 [素材与来源](NOTICE.md#素材与来源)。

[apartment.js](src/apartment/apartment.js) 定义房间和家具，[game-room.js](src/apartment/game-room.js) 生成游戏房收纳、摆件和织物，[minato.js](src/environment/minato.js) 构建窗外三维景观。[daylight.js](src/environment/daylight.js) 提供独立时钟、太阳方向和室内灯光预计算。[geometry.js](src/core/geometry.js)、[light.js](src/rendering/light.js)、[renderer.js](src/rendering/renderer.js) 负责几何、材质和绘制。[walk.js](src/activities/walk.js) 提供相机、移动和碰撞逻辑，[app.js](app.js) 绑定输入与界面。

在项目根目录执行 `node checks/verify.cjs`，可验证预设地点、连续行走路线、相机避墙、关节衔接、肩胯协调、摆臂与鞋底接触、起步转向及收步中断、原地转身的换脚及前掌支点、行进中掉头、家具交互范围、所有座位的落座与起身、倚窗和躺下的姿态、小游戏的跳跃与退出、地标顺序、建筑和道路几何、窗景可见范围和双向列车轨迹，并按本地 SHA-256 清单检查 11 项运行资源。
