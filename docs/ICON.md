# MikiHome 像素头像

![MikiHome](../assets/MikiHome.png)

头像以项目内的 [Miki 角色封面](../art/miki/motion/Cover.jpg) 为唯一人物参考，由内置 ImageGen 生成[像素画原稿](../desktop/portrait.png)。保留右侧双发夹、紫色眼睛、侧辫与红色蝴蝶结。

运行 `npm run icon` 生成[多尺寸 ICO](../desktop/mark.ico)和[加载页头像](../assets/MikiHome.png)。默认需要本机 Chrome。构建脚本也会生成 reports/icon-sizes.png，以浅色和深色背景展示任务栏常用尺寸。更换原图后请重建 Windows 程序。

## 生成原稿的提示词

```text
Use case: logo-brand.
Asset type: the actual SQUARE pixel-art application icon for MikiHome. A single icon, fills the entire square from edge to edge. No mockup. No text.
Reference image: use the Miki character in the project cover only as identity reference; replace the landscape and framing. Create an original, very readable Japanese pixel art portrait avatar of this same character, head centered, warm calm tiny closed smile, looking right at the viewer. Crisp, charming, cozy. Slightly chibi proportions. Very close crop: top of her hair just inside top, hair silhouette almost touches left and right edges, her eyes are below center, bottom edge clips just through the ribbon at her neck. Face must be large. No hands.
Recognizable details: very dark cool ink-brown hair with indigo reflection, asymmetrical swept fringe and a neat short bob framing her face, two lavender hair clips at the viewer's RIGHT temple (one small angular lozenge and a thin bar), one thick short side braid on the viewer's RIGHT with a tiny burgundy bow. Beautiful deep violet eyes with chunky dark upper lashes and a single white pixel glint in each, peach blush on cream cheeks, a sliver of white collar, burgundy ribbon below chin. No other ornaments.
Deliberately low-resolution sprite enlarged by integer nearest-neighbor scaling. Think 48 x 48 pixel grid. Visible LARGE evenly-sized square pixels everywhere. Masterful pixel clustering, stair-step contours, very limited hand-picked flat palette, bold dark outline, simple large regions, clear at taskbar size. Solid warm pale apricot backdrop all the way to the corners with one miniature cream four-point pixel sparkle to the left. The whole output is the artwork, with no margins, no border, no rounded frame, no lettering, no gradient, no fine line illustration, no antialiasing, no scene or furniture, no watermark.
```
