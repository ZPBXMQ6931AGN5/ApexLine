# 弧线竞速 · APEX LINE

**[在线游玩 · Play now](https://zpbxmq6931agn5.github.io/ApexLine/)**　·　**[下载单文件 · game.html](https://github.com/ZPBXMQ6931AGN5/ApexLine/releases/download/v1.6.1/game.html)**　·　[版本记录](https://github.com/ZPBXMQ6931AGN5/ApexLine/releases)

在跨海大桥上寻找超车机会，在山路连续发卡弯前降挡，或用同一辆车跑一场五圈耐力赛。游戏包含 16 条赛道和 30 条支路，支持中文和英文，可用键盘、触屏或手柄驾驶。

A browser racing game with vehicle tuning, mountain time trials, endurance and drag racing. Choose **English** in the top bar. The online game and the standalone HTML use the same build. No installation or external assets are required to play.

## v1.6.1 驾驶变化

- **转向辅助**按地面标线保持当前车道。手动转向时你有优先权，变道后松开方向就会保持新车道。左下角显示车道编号和接管状态。驶入对向车道时需要自己控制方向。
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
| `src/core.js`、`src/physics.js`、`src/handling.js` | 零件、传动、轮胎、损耗和车辆动力学 |
| `src/tracks.js`、`src/traffic.js`、`src/pass.js`、`src/trial.js` | 路线、交通、对手、赛事和计时 |
| `src/render.js`、`src/world.js`、`src/cars.js` | WebGL 2 着色器、场景和车辆建模 |
| `src/ui.js`、`src/hud.js`、`src/input.js`、`src/controller.js` | 界面、仪表和输入 |
| `src/audio/loop.mp3` | 游戏配乐，由 Sound 生成 |
| `build.cjs`、`tests/` | 单文件打包和测试 |

`main` 存放源码。`gh-pages` 的 `index.html` 与 [v1.6.1](https://github.com/ZPBXMQ6931AGN5/ApexLine/releases/tag/v1.6.1) 的 `game.html` 内容一致。

## 使用许可

沿用游戏内的[许可说明](LICENSE)，允许个人离线游玩和修改。
