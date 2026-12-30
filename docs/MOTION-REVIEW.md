# MikiHome 动作复查

## 0.2.5  手机握持与离房留言

- 用 `npm run review:motion -- message phone` 检查站立和窗边榻上的手机姿势。拇指滑动一次，聊天内容跟着上移约 33 毫米。拍窗景时还要看右手拇指是否落在快门上。
- 用 `npm test -- contacts` 复查六种日常手机姿势和拍窗景。手机局部坐标以米为单位，玻璃位于 `z = -0.008`，机背位于 `z = 0.007`。测试将蒙皮后的手指转到机身坐标，检查触屏、握持、侧键和镜头的间隙。
- 用 `npm test -- quiet-days companion` 复查跨房间的路线、同一房间内的移动和两组机位的转向范围。用 `npm run test:visual` 检查真实拖动、微调、复位、专注二次确认和留言淡出。要手动看完整过程，可以在她醒着、在游戏房休息时，从右上角开始一次专注。

## 0.2.4  饭后起身、端盘和客厅电视

用 `npm run review:motion -- setSpoon leaveMeal liftDishes rimGrip carryPlate drainDishes` 复查饭后到水槽的动作。每个镜头从日程或调试动作进入，包含动作衔接。设置 `REVIEW_FRAMES=1` 可保留逐帧画面。下表中的起点对应本地 36.4 秒的对照录像，镜头三和四从不同方向拍摄同一次收餐。

| 起点 | 机位 | 查看细节 |
| --- | --- | --- |
| 00:00.00 | `setSpoon` | 松开勺柄时，手掌沿柄退出，袖口抬过桌边后再落向膝盖 |
| 00:02.93 | `leaveMeal` | 双手回到腿上后转身起立，注意靠近桌沿的一侧 |
| 00:08.63 | `liftDishes` | 右手移杯，左手在盘子外侧等候，杯底落稳后才松指 |
| 00:13.87 | `rimGrip` | 14.27 秒看左前臂和杯壁，随后看两侧拇指和盘沿下的四指 |
| 00:16.53 | `carryPlate` | 从桌边到水槽，转弯时双手、勺子、杯子和盘子维持相对位置 |
| 00:26.47 | `drainDishes` | 左手托盘，右手放下杯子和勺子。擦洗后翻掌托住盘沿，把盘子放到沥水架上 |

- `npm test -- contacts housework motion` 复查模型蒙皮、手腕目标、抓握和走位。`contacts` 覆盖九套餐食、三种离桌方向和收餐。用手、袖口的顶点和桌面、餐垫、盘沿、杯壁的几何近似来测量接触。餐具允许指腹有毫米级的接触容差。走动时另查双手拇指、食指、中指和无名指是否一直挨着盘沿，杯底与勺子是否落在盘面上，以及最后一次转向水槽时盘底是否高于沥水架。
- `housework` 在每秒 30 帧下检查两侧前臂和手指的单帧转角。这一版的收餐测试中，前臂最大为 12.36°，手指最大为 17.83°。手腕转得平顺时，仍要留意翻掌过程中指节是否突变。
- `npm run review:motion -- homeTheatre` 可从沙发后面看电视。`npm run review:tv` 会在本地浏览器里按顺序绘制十个节目，检查空白画面、有效帧数、帧复用和画面变化。可加节目名，例如 `npm run review:tv -- quintet pond azure rink crossing wool rewind`。
- 如需导出无声视频，运行上一条命令前，将环境变量 `REVIEW_TV` 设为一个尚不存在的 MP4 文件路径，可用 `FFMPEG` 指定本机的 FFmpeg 可执行文件。游戏本身不依赖 FFmpeg。完整片单和调试入口见[三餐和晚间放映](../COMPANION.md#三餐和晚间放映)。

## 0.2.3  耳机、挎包与衣物接缝

用 `npm run review:motion -- message takeCan cans listen tune tuck evening profileSill rollGrip` 生成实机分镜。设置 `REVIEW_FRAMES=1` 可逐帧检查。表中时间对应与 0.2.2 同剪辑点的两段录像，机位以项目中 [review.cjs](../tools/review.cjs) 的名称为准。

| 录像 | 时间 | 机位 | 复查方法 |
| --- | --- | --- | --- |
| 人物动作 | 5.13、7.87 秒 | `message takeCan` | 观察右手抬起、从冰箱把手撤回两段，包应跟着身体，袖口从包外绕过。 |
| 人物动作 | 9.57、10.77、15.13 秒 | `cans listen tune` | 看包扣到肩带的链条是否连贯。头梁在手中收拢，戴上时短暂张开。耳罩本身保持形状。 |
| 人物动作 | 17.87、24.30 秒 | `tuck evening` | 两条腿有先后地抬起时看原有内层的中央接缝和上缘。检查是否有肤色窄缝闪过。 |
| 人物动作 | 19.00 秒 | `tuck` | 右手从坐垫回到膝上时，检查包身和链子与大腿、袖口的前后关系。 |
| 人物动作 | 31.77 秒 | `profileSill` | 侧躺时转动头部，观察唇线末端。 |
| 聊天与换画 | 14.80 秒 | `rollGrip` | 观察看向画轴时的嘴角。再用 `bite nibble` 复查进食的开合与咀嚼。 |

### 实现与检查

- [挎包和链子](../src/character/interaction/satchel.js) 在上肢解算后运行。站立时先计算右袖到挎包边缘的距离，只有发生接触才沿腰部做有限避让。坐下时给腿和支撑手让出空间。链条按相邻金属环的几何位置重新排布，两端固定在原扣环处。颜色和阴影共用同一份姿势。
- [耳机](../src/activities/home-comfort.js) 的两只耳罩与头梁分开建模。手腕目标、指尖接触和实际绘制均读取相同的耳罩间距。
- [角色着色](../src/character/miki.js) 对原有内层与大腿采用同一段平滑权重，腰口随骨盆转动。没有新增遮盖面，也没有改变裙长。角色已自带嘴角线条。展示用的额外延长线取决于身体朝向，侧躺和回头时会误触发，实机和拍立得都已关闭这段描线。
- 运行 `npm test -- chain contacts motion companion housework`。其中 [chain.cjs](../checks/chain.cjs) 检查 196 个姿势中四处连接与相邻金属环的搭接。[contacts.cjs](../checks/contacts.cjs) 覆盖 12 段挎包接触和 190 个握持、调节耳罩的单手样本。站立回消息与取饮料还会比较避让前后的骨骼矩阵，防止再次出现无接触滑动。
- 接触测试用包边的有向包围盒、袖口和四肢的蒙皮顶点做几何检查。它无法替代不同机位下对裙褶、发丝和细链遮挡的复查。

## 0.2.2  翻身、手指与日常小动作

在 MikiHome 按 `S` 打开设置，开启调试模式。想看电脑屏幕时选「特写 → 使用 ChatGPT」。想看卷轴和双手时在「动作 → 海报」选画，点「换画」。[操作和预览存档说明](../COMPANION.md#电脑和客厅海报)

开发复查可把下表的机位名传给 `npm run review:motion --`，例如 `npm run review:motion -- profile profileUp bite`。同一动作建议同时看整体重心和局部接触。

| 复查位置 | 机位名 | 看哪里 |
| --- | --- | --- |
| 沙发和窗边榻 | `tuck curl evening side` | 从坐到躺和收腿时，两层裙摆的分界，小挎包是否让开手和前臂 |
| 挎包 | `message takeCan` | 0.2.2 里包随动作进度滑动，0.2.3 起参见本页「耳机、挎包与衣物接缝」 |
| 翻身 | `profile profileUp profileTV profileGame profileSill profileNap` | 手机、看电视、手柄、午睡时，嘴角和下唇应跟随头部，翻回仰卧不跳位 |
| 进食 | `bite nibble crisp` | 餐勺、饼干和薯片送到嘴边才轻轻张口，咀嚼时合唇，下颌小幅移动 |
| 听歌 | `listen cans earpad lapMusic lapTune tune unwear` | 戴上、扶耳罩、手落回腿上和取下耳机时的指尖、掌根和手腕 |
| 肩前发辫 | `braid braidSide` | 设置环境变量 `REVIEW_HAIR=loose` 后比对经典发型的发卡、辫节、发结和发梢 |
| 电脑 | `chat usingChat chatRead` | 两次打字、停手阅读、视线和屏幕文字的节奏 |
| 电视旁 | `poster rollRight rollGrip rollFollow` | 左手扶框、右手分两次下拉，画面随拉绳移动，完成后抬头看画 |

- `node tools/review.cjs --portraits classic peace cheers` 可以看单手和双手 V。观察拇指从掌根斜搭在弯曲的指节上，留意指腹接触和虎口轮廓。手势参考了 [Wikimedia Commons 的实拍手势](https://commons.wikimedia.org/wiki/Category%3AV-sign_%28hand_only%29)。
- `node tools/review.cjs --prints` 输出[原创海报图册](images/mikihome-posters.jpg)和单张原图。`node tools/review.cjs --gallery` 逐张实机换画，检查 12 张海报和风景画在墙上显示的差异。设环境变量 `REVIEW_MINUTE=1290` 可复查夜景。海报构图和标题排版参考了[剧场版《吹响！上低音号》宣传图](https://movie3.anime-eupho.com/special/gallery/)和[《莉兹与青鸟》宣传资料](https://www.scifijapan.com/anime-animation/liz-and-the-blue-bird-info-and-pics-from-shochiku)。
- [接触检查](../checks/contacts.cjs) 覆盖 5 种侧躺、8 段挎包避让、95 个耳罩接触样本、3 种进食动作和 118 帧双手换画接触。[换画检查](../checks/gallery.cjs) 覆盖日程、走近、换画中断、完成后重启和调试预览隔离。
- `node tools/review.cjs --scan` 按每秒 30 帧复查了 58 个活动、370 个阶段的 51,462 帧可见动作。听歌期间和摘耳机阶段，所测骨骼中最大的单帧转角分别由 19.33°、19.14° 降至 10.74°、10.81°。这些数值用来寻找突变，手指的松紧和布料的接触仍需结合录像判断。

## 0.2.1  接触、收腿与离席

这轮先看身体与家具、手与物品的接触，再检查运动中的变化。机位名可传给 `npm run review:motion --`，例如 `npm run review:motion -- tuck lower curl uncurl`。

| 复查位置 | 机位名 | 看哪里 |
| --- | --- | --- |
| 窗边榻和沙发 | `tuck lower curl uncurl` | 两腿离开地面、经过坐垫边缘、重新落下时的小腿截面、骨盆和裙边 |
| 扶膝与侧躺 | `knees hugLegs ear restPhone pillowTV` | 手掌落在腿上，下侧手绕开脸颊，另一只手搭在衣袖上或握住手机 |
| 餐桌 | `bowl sipSpoon silver diningExit diningSofa` | 拇指和食指夹住勺柄，举勺时食物留在勺斗内。起身分别往游戏房和沙发走 |
| 遥控器 | `remote zap` | 抬手、按电源、松开、收手时机身跟着握持的手掌 |
| 收拾物品 | `pickBook railBook fileBook crumbs tin wipe recycle` | 拿书时先抬离搁板再扣住边缘，拂碎屑、擦水印和放物品时先抬手再撤回 |
| 厨房和餐厅 | `washDishes washCup unpack laundry` | 从侧面看水槽内壁、水柱落点和视线。物品被举高时头也会跟着抬起 |
| 肩前麻花辫 | `braid braidSide` | 先设置环境变量 `REVIEW_HAIR=loose`，检查耳后、肩头、辫身与发结 |

离线检查以本地角色网格、骨架和场景三角形为准。[接触检查](../checks/contacts.cjs) 量到水槽内底比台面低 190 毫米，四种坐姿下每只手与腿部网格的最近距离最大约 2 毫米。还检查了五种侧躺姿势、四次遥控器按键，以及进餐中 200 帧的勺柄接触。距离取自采样顶点或物品的近似体积，不能代替连续画面复查。

[家务检查](../checks/housework.cjs) 在伸手操作阶段比较头部朝向和实际目标，保留眼球的转动余量，收手起身时放开视线。[路线检查](../checks/motion.cjs) 另跑日常早餐结束后接着洗碗的情况，检查起身落脚点能直接取到餐具。

浏览器复查覆盖 56 个活动和 358 个阶段，共 50,237 帧可见动作。复查中发现沙发侧躺看电视时右腕会翻转。调整后重跑该动作，按每秒 30 帧记录，侧躺和起身两个阶段的最大单帧骨骼转角分别从 38.57° 和 27.06° 降到 15.03° 和 15.83°。

相册的单手和双手 V 都会将掌心转向镜头。[拍照检查](../checks/travel-poses.cjs) 验证掌心方向、两指张角、两侧取景，以及举手时前臂和辫身的间距。旧记录保留 `loose` 发型编号，再次查看会使用新的肩前麻花辫。

![0.2.1 默认穿搭的十二种入镜姿势](images/mikihome-portraits.jpg)

## 0.2.0  动作衔接

这轮先检查她在公寓里的连续动作，再看相册里的姿势。回放时重点看三个细节。

1. 手碰到或松开物品时，手指有没有突然换形？
2. 起身时，膝盖、肩和头有没有弹一下？
3. 坐着换活动时，身体有没有重新落到坐垫上？

### 室内

- **餐桌和冰箱**　取餐具时让小指先弯，再让食指和拇指扣住匙柄。放下饮料时给拇指留出松开的时间。
- **沙发**　拿点心和放回纸盒用同一套捏取姿势。合上书时先看扶手上的空位，再转肩伸手。接着抱膝时直接在坐垫上收腿。
- **游戏房**　打字结束时直接从键盘上收手。窗边榻上放茶杯前保留当下的视线，再看向搁板。落座和起身时按两只脚能达到的位置确定骨盆高度，让支撑手的肘部缓慢伸直。
- **家务与行走**　收书和端杯起身时让目光自然抬起。调整书桌旁与沙发到餐桌之间的路径，双手拿东西时逐渐转动身体。漫游模式保留原有方向键响应。拆包时纸袋和盒子共用放置位置的偏移。

### 几个可复现的变化

[动作测试](../checks/motion.cjs) 使用本地角色骨架，把待机动作固定在同一帧，按 30 帧每秒采样。对照版本为调整动作前的 `9f41d08`。表中角度为相邻帧骨骼朝向的变化，位移在公寓坐标中计算。前四行取指定阶段的最高值，后两行只比交接前后两帧。

| 场景 | 观察点 | 调整前 | 调整后 |
| --- | --- | ---: | ---: |
| 放回点心 | 右手中指末节转角 | 93.21° | 4.70° |
| 离开键盘 | 右腕位移 | 63.34 mm | 29.03 mm |
| 放书到扶手 | 头部转角 | 15.47° | 3.39° |
| 端杯起身 | 头部转角 | 20.25° | 0.69° |
| 读书后抱膝 | 头部位移 | 64.87 mm | 0.07 mm |
| 看着杯子开始放下，随后侧躺 | 头部转角 | 49.06° | < 0.01° |

独立于上表，浏览器实机复查覆盖 56 个活动、358 个活动阶段，共采样 50,633 帧可见动作。另看了 34 段动作的八帧连图，其中手柄和掌机采用了俯视近景。

这些数值用来定位突然跳动的帧。判断动作是否自然，还要看发力顺序、接触点和连贯的动作节奏。场景检查使用真实模型和布料，但没有穷举所有服装、动作起点和观察角度。

### 仍能看出的简化

手柄、掌机和手机在双手靠拢时快速显现，松手时反向收起。近看会发现它们缺少从桌面、身侧或包里拿出的那一段。用 `npm run review:motion -- controller handheld phone` 可以从上方或侧面看见这个过程。后续处理时，需要同时检查物品原位、双手接触以及从坐姿转为侧躺后的手部支撑。

### 外出相册

全身站姿让一侧承担更多重量，另一只脚微微向前。双手比手势时放松一侧肩，回眸、指路和望远时给裙摆留出空间。相册沿用出门时保存的服装、发型与姿势编号，出行日程没有变化。

[拍照检查](../checks/travel-poses.cjs) 覆盖左右两侧、手掌和手指形变、膝盖与鞋底。回眸、指路和望远另做指尖和两层裙边的距离估计。照片分别用默认服装和四套外出服生成，便于检查袖口、脸侧与手势。

## 如何重看

在项目根目录运行。第一组使用 Node.js，第二组需要先运行 `npm ci` 并装有 Chrome。所有工具使用隔离的测试记录。

```powershell
node checks/motion.cjs
node checks/contacts.cjs
node checks/travel-poses.cjs
```

```powershell
npm run review:motion -- eat tidy study seat rest tea snack evening
npm run review:motion -- --scan
npm run review:motion -- --portraits classic
```

- [回放脚本](../tools/review.cjs) 为每个片段输出一张八帧连图。不传参数会运行全部预设机位。将环境变量 `REVIEW_FRAMES` 设为 `1` 时另存每秒 30 张 1280 × 720 的 JPEG。建议只选需要逐帧检查的片段。
- [浏览器采样](../tools/motion-scan.cjs) 跟随 56 个活动的实际路径和姿势，记录每个阶段的峰值到 `reports/review/motion.json`，采样帧数见同目录的 `coverage.json`。停留到 18 秒时请求结束，单段最多模拟 60 秒，隐藏时跳过采样。可在 `--scan` 后传活动 ID 缩小范围，例如 `--scan sofaBook sillTea`。
- 每条记录依次是数值、骨骼或道具名、阶段内秒数、动作权重、片段内秒数。`angle` 是骨骼旋转角度，`speed` 是每帧位移的毫米数，`shock` 是相邻两个位移向量之差的长度，单位为毫米。步子快或变向也会形成峰值，需要结合画面判断。
- 拍照参数可选 `classic`、`trench`、`marine`、`petal` 和 `duffle`。默认输出到 `reports/review/`。指定不同的 `REVIEW_NAME` 可把各套截图分别保存到 `reports/` 的子目录。
