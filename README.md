# 弧线竞速 · APEX LINE

**[在线游玩 · Play now](https://zpbxmq6931agn5.github.io/ApexLine/)**　·　**[下载单文件 · game.html](https://github.com/ZPBXMQ6931AGN5/ApexLine/releases/download/v1.8.2/game.html)**　·　[版本记录](https://github.com/ZPBXMQ6931AGN5/ApexLine/releases)

在跨海大桥上寻找超车机会，在山路连续发卡弯前降挡，或用同一辆车跑一场五圈耐力赛。本体包含 16 条赛道和 30 条支路，另有 10 条可选的官方模组赛道，支持中文和英文，可用键盘、触屏或手柄驾驶。

A browser racing game with vehicle tuning, mountain time trials, endurance and drag racing. Choose **English** in the top bar. The online game and the standalone HTML use the same build. No installation or external assets are required to play.

## v1.8.2 · 世界知名赛道合集

在 **设置 → 外部模组 → 世界知名赛道合集** 勾选 **挂载地图**，点 **选择赛事**。在线和离线版都已内置，挂载占用一个地图位。没有其他地图时，第 1 页的 **10** 是纽北，**11** 是派克峰。取消勾选即可回到原版赛事。

- 九条环道和一条爬山赛道，单圈或单程总计 86.133 km。可在铃鹿穿越上下交叉点，或在派克峰从海拔 2,862 m 爬升到 4,302 m。查看[完整路线、驾驶提示和数据来源](mods/WorldCircuits.md)。
- 悬索桥提供跨海双箱梁、河口单箱梁和钢桁架三种外观。斜拉桥支持双柱门式、A 形和倒 Y 形索塔，拉索和锚固位置随塔型变化。梁桥、拱桥和刚架桥也更新了支承结构。洞口和洞内的双面信号灯按车道方向显示。
- 点到点赛道可用 `extensions` 设置起点前、终点后的道路长度，不增加计时里程。开发样例仍在 `examples/`，玩家下载包只附正式地图和文档。

**Settings → Mods → World Circuits → Mount pack → Select event**. Enjoy nine circuits and the Pikes Peak hill climb. The bundled pack works offline. Adapted road data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Pikes Peak elevations include USGS 3DEP data. Scenery, banking and elevation profiles are approximations.

## v1.8.1 · 桥隧、标线与车载电台

- 双向公路按弯道、坡顶和道路宽度选用单黄虚线、单黄实线、双黄实线或黄色虚实线。虚实线会随两侧视距改变虚线所在的一边。
- 重新布置自带赛道的 50 段桥梁与高架、38 段隧道。索塔落到基础，斜拉索连接固定锚点，主跨下方不再重复排桥墩。山岭隧道补上岩体，城市与水下隧道增加下穿引道和覆盖层。
- 试车场增设看台支撑和维修区细节。沿途可见城市楼群、玻璃反光、水面波光、路肩草丛和积雪岩壁。
- 「设置 → 声音」可切换四首配乐。保留原曲，新增《跨海晨光》《隧道脉冲》《雪线之后》，支持单曲和顺序循环。单文件内置全部音色。
- 在「设置 → 外部模组」打开包含 [Crossings.map](examples/Crossings.map) 的目录，勾选「山海通途」，在赛事页切换到对应页。四段可以单独选，也可以从本地编号 0 出发连续行驶 10.77 km。桥型、隧道和中心线的写法见[模组手册](MODDING.md)。

Try the four linked stages in **Crossings.map** to see five bridge designs, three tunnel environments and both orientations of the passing line. Change tracks or loop one song under **Settings → Sound**.

## v1.8.0 · 触控、车辆与长路线

- 左下角摇杆前推加速、后拉制动、左右转向，斜推可同时控制油门和方向。右手单独操作手刹。设置里也保留了分体按键。警告靠左上显示，模组驾驶同时显示行驶里程和海拔。
- 新存档默认惯性保持，已有存档沿用原选择。在底盘调校里可设胎压、前束、外倾角和差速器。遥测显示逐轮热态胎压、温度和磨耗。
- 燃油有重量，耗尽会失去驱动力。耐力赛可预约进站加油或充电。横风、尾流、水膜和车辆飞溅会改变驾驶表现。严重侧碰可能导致翻滚，长按复位可重新上路。
- 试驾 [风脊联络线](examples/RidgeLink.map) 时选本地编号 0，可从海拔 3120 m 经 1 号路连续爬升至 3560 m。选 A 可练飞驰圈。另有可直接挂载的 [Summit.gpx](examples/Summit.gpx)。两条山路样例均属虚构。

Push the left stick forward to accelerate or pull back to brake. Steer on either axis of the throttle range and use the separate handbrake on the right. Try Ridge Link for a linked climb and a flying lap, or open a local folder with a GPX track.

## 安装模组

[模组开发手册](MODDING.md)　·　[世界知名赛道合集](mods/WorldCircuits.map)　·　[开发样例](examples/)　·　[游戏与官方地图整包](https://zpbxmq6931agn5.github.io/ApexLine/ApexLine-v1.8.2.zip)

安装第三方模组时，在「设置 → 外部模组 → 选择并打开模组目录」选择游戏目录或独立的模组文件夹，勾选顶层的 `.map`、`.gpx` 和 `.car`。在线版也能直接打开本地模组目录。网页只在本地处理文件。浏览器重开后需再选择目录，勾选状态会恢复。单文件可脱离模组直接玩。地图有 9 个挂载位，赛事页底部切换 0–9 页。车辆有 1 个挂载位，带 MOD 标记的项目位于商店各分类末尾。

从源码的 `examples/` 单独挂载 SkyRoads.map 后，在「单场比赛」或「自由练习」打开地图第 1 页，选 10 白岭天路，可在海拔 3180 米起步。11 河谷快线有同向交通和支路，1A 赤岩风场需要 180 积分解锁。购买雪隼 SH-1 车架、SH 1.8T 和 SH 6MT 共需 260 积分。可先导出存档再试车。

- **车损**按车头、车尾、左侧和右侧记录变形。破损会影响风阻、散热、尾翼效率或方向稳定性。维修车体修复外形，其余部件分开结算。
- **高海拔**降低空气密度。自然吸气发动机动力下降，增压可部分补偿。电机没有进气损失，轮上表现仍受散热和风阻影响。
- **路面提示**随路况出现限速数字、慢行标线、车距确认线和过街预告。隧道内采用白实线和反光道钉。封闭试车场保留赛车标记。
- **转向模式**在「设置 → 驾驶辅助」选择。默认惯性保持。中心保持瞄准整幅道路中心，双向道路上要留意对向车流。惯性保持沿道路方向抑制横摆，不指定横向位置。

To load local mods, unpack the bundle, choose **Settings → Mods → Open mod folder** and select the folder containing your packages. Tick a map or car pack. Re-select the folder after reopening the game. The game also runs standalone.

## 驾驶技巧

- **车道保持**按地面标线保持当前车道。手动转向时你有优先权，变道后松开方向就会保持新车道。左下角显示车道编号和接管状态。驶入对向车道时需要自己控制方向。
- **刹车辅助**在入弯和接近同车道慢车时减速。即使全部辅助开启，仍由你给油、变道、超车、选择支路和避障。车辆不会自行绕过路障或躲避迎面来车。
- **手刹漂移**时暂停车道保持。入弯打方向并短拉手刹，松手刹后轻补油，短按反方向收住车尾。关闭车身稳定系统后需要自己控制反打量。可以在驾驶学校第七课练习。

Steer to override lane keeping and release to hold the new lane. Brake assist slows for bends and slower traffic in your lane. You control the throttle, passing and hazard avoidance. Tap the handbrake to initiate a slide, then use throttle and countersteer to manage the exit.

## 开始驾驶

打开在线版，或者从 Releases 下载 `game.html` 后用支持 WebGL 2 的浏览器打开。建议启用硬件加速，平板请横屏使用。首次游玩可以从「驾驶学校」开始，或在「自由练习」中试车，练习结束后车损不会保留。

| 默认键位 | 操作 |
| --- | --- |
| W / S / A / D 或方向键 | 油门、刹车、左右转向 |
| 空格 + 油门或刹车 | 踏板全行程 |
| H | 手刹漂移 |
| E / Q | 升挡 / 降挡 |
| 左 Shift、1–6、0 | 离合、手动选挡、空挡 |
| N | 氮气加速。燃油车安装装置后，前进挡超过 30 km/h 时给油并按住 |
| I | 耐力赛预约或取消下一次过线整备 |
| C / V / Z | 切换视角、查看遥测、切换地图 |
| Esc | 暂停 |

在「设置 → 触控与手柄」中可以调整摇杆死区、配置按键或手动显示触控。自动模式会在使用键鼠后收起触控。

存档保存在当前浏览器。切换浏览器、设备或在线与离线版本前，先在「设置 → 存档与关于」导出 JSON，再在目标版本导入。

## 赛事与改装

- 在单场比赛、锦标赛和跑山计时中赚取积分，用于购置零件、维修车辆和永久解锁 0A 至 0F 赛道。
- 耐力赛可选 3 圈或 5 圈。过线整备耗时 10 秒，补充电量和氮气，并恢复本场新增的轮胎及制动磨损。
- 直线竞速可选 ¼ 英里、½ 英里或 1 公里。按绿灯起步，留在左侧车道，每个距离独立计时。
- 车库提供 7 款燃油发动机、5 款电机和 10 款变速箱。调整尾翼攻角时可在遥测中查看下压力，也可观察离合器温度、制动衰减和发动机制动功率。

## 物理与地图的适用范围

物理以道路里程、横向位移和车头角为水平坐标。车身有独立垂向速度、侧倾和俯仰，四个接触点按载荷、行程和阻尼提供支撑。腾空时失去轮胎力，着地冲击和翻滚会增加损伤。轮胎使用带松弛的组合滑移近似，气压和抓地参数用于游戏平衡。引擎没有任意地形上的六自由度刚体碰撞、完整悬挂连杆或实测轮胎标定。近距离车流使用车辆物理，远处车流采用简化跟车。长地图以赛段为单位加载，段间会切换场景并重新生成道路交通。

## 从源码构建 · Build from source

使用近期版本的 Node.js 和 npm。在项目根目录执行以下命令，无需安装依赖。

```sh
npm run build
npm test
```

打开 `dist/game.html` 即可游玩。`src/index.html` 是构建模板。`npm test` 会重新构建并运行物理、赛事、存档、输入设备、语言和道路标志测试。

```sh
npm run terrain
npm run grid -- 2 8 12
```

前者检查地形与路面间距。后者在指定赛道模拟对手比赛，基础赛道编号为 0–9，进阶赛道 0A–0F 对应 10–15。

| 位置 | 内容 |
| --- | --- |
| `src/core.js`、`src/dynamics.js`、`src/physics.js`、`src/handling.js` | 零件、传动、轮胎、损耗和车辆动力学 |
| `src/tracks.js`、`src/traffic.js`、`src/pass.js`、`src/trial.js` | 路线、交通、对手、赛事和计时 |
| `src/render.js`、`src/world.js`、`src/cars.js` | WebGL 2 着色器、场景和车辆建模 |
| `src/ui.js`、`src/hud.js`、`src/input.js`、`src/controller.js` | 界面、仪表和输入 |
| `src/mods.js`、`src/routes.js`、`mods/`、`examples/`、[开发手册](MODDING.md) | 模组校验、挂载、存档隔离与实例 |
| `src/engineering.js` | 标线规划、桥跨与索塔、隧道内外结构及引道 |
| `src/audio/loop.mp3`、`src/radio.js`、`src/audio.js` | Sound 原曲、三首原创合成配乐和混音 |
| `build.cjs`、`tests/` | 单文件打包和测试 |

`main` 存放源码。`gh-pages` 的 `index.html` 与 [v1.8.2](https://github.com/ZPBXMQ6931AGN5/ApexLine/releases/tag/v1.8.2) 的 `game.html` 内容一致。

## 使用许可

沿用游戏内的[许可说明](LICENSE)，允许个人离线游玩和修改。
