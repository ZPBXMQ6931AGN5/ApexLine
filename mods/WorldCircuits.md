# 世界知名赛道合集 · World Circuits

弧线竞速官方地图包，适用于 **APEX LINE v1.8.2** 及以上版本。十条路线各跑一次合计 **86.133 km**。赛道主办方、场地和赛事组织与本包无隶属或授权关系。

## 快速上路

1. 打开[在线版](https://zpbxmq6931agn5.github.io/ApexLine/)或离线 `game.html`，进入「设置 → 外部模组」。
2. 在「世界知名赛道合集」勾选「挂载地图」，再点「选择赛事」。独立的 `WorldCircuits.map` 用于备份、二次创作或手动挂载，无需为内置版重复下载。
3. 没有其他模组时本包使用第 1 页，编号为 10 至 19。若挂载到第 3 页，纽北对应 30，派克峰对应 31。取消勾选可以释放该页，纪录保留。

In **Settings → Mods**, enable **World Circuits** and choose **Select event**. The offline catalogue contains the same ten routes as the standalone map. Race numbers below assume slot 1. The package takes one of nine map slots.

| 编号 | 赛道 | 每圈或单程 | 赛制与驾驶提示 |
| --- | --- | ---: | --- |
| 10 | 纽博格林北环 Nordschleife | 20.832 km | 从 T13 出发，留意狐狸洞的压缩、卡鲁塞尔倾角和多廷格长直道末端的制动 |
| 11 | 派克峰 Pikes Peak | 19.990 km | 点到点，海拔 2,862 → 4,302 m，上段发卡弯密集，自然吸气发动机的动力会随海拔下降 |
| 12 | 斯帕 Spa-Francorchamps | 7.004 km | 穿过红水弯谷底，沿陡坡驶入凯末尔直道 |
| 13 | 铃鹿 Suzuka | 5.807 km | 八字线路，先走下层，经过勺子弯后从上层返回 130R |
| 14 | 蒙扎 Monza | 5.793 km | 关注第一组减速弯和阿斯卡里弯出口 |
| 15 | 上海 Shanghai | 5.451 km | 收紧的一号弯和后直道末端的重刹 |
| 16 | 英特拉格斯 Interlagos | 4.309 km | 逆时针，塞纳 S 弯下坡，尾段连续上坡 |
| 17 | 银石 Silverstone | 5.891 km | 高速连续变向，留意横风 |
| 18 | 美洲赛道 Austin | 5.513 km | 一号弯前急上坡，随后快速变向 |
| 19 | 雪邦 Sepang | 5.543 km | 两段平行长直道，降雨强度随比赛时间变化 |

环道均可进入耐力赛，派克峰只按单程计时。起点前 120 m 和终点后 170 m 是游戏生成的延伸段，均不计入 19.990 km。分段和起跑位置为本游戏设置。比赛前先在自由练习中熟悉刹车点和盲坡。不同路段的路肩宽度、缓冲区和护栏会影响走线空间。

## 数据、改编及授权

- 中心线来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。独立文本文件及游戏内嵌的同一份地图数据库按 ODbL 1.0 分享。游戏代码和程序化场景另见仓库 LICENSE。
- 纽北采用 [OSM relation 38566](https://www.openstreetmap.org/relation/38566) 的[公开道路坐标快照](https://github.com/YannDurandet/2026-MOTORSPORTS-CALENDAR/blob/c2bb668edca001f9ea07ef257c0c51115273a255/drive/tracks/eifel.geojson)。线路旋转至 T13 附近发车，参考[纽博格林官方圈长](https://nuerburgring.de/info/nuerburgring/records?locale=en)和[高程资料](https://www.nordschleife1927.de/nuerburgring/streckenplan)重建关键高程。
- 派克峰采用 [OSM 公路与 USGS 3DEP 公开高程观测数据](https://github.com/Bdev65/Pikes-Peak-Racer/blob/bae04255df228654f119e8549227279c18b5a35b/data/pikes-peak-course.gpx)。高程按约 60 m 间隔加权重采样，按[赛事方资料](https://ppihc.org/about/)校准起终点，起跑区接线已平顺化。USGS 3DEP 高程为公有领域数据。
- 其余八站使用 [TUMFTM 整理的 OSM 地理记录](https://github.com/TUMFTM/laptime-simulation/tree/afa0aa710adb9fdd23fa3d6fbdd6a13664253616/opt_raceline/input/centerlines)。仅使用公开的地理坐标，将道路段按端点拼接、转为局部米制坐标、简化并按游戏圈长重采样。
- 路宽、弯道倾角、部分高程、植被、建筑、时段和分段点为游戏化近似。模型按游戏物理和渲染尺度生成，不提供测绘级精度。地图只用于游戏。

World Circuits contains adapted OpenStreetMap data © OpenStreetMap contributors under ODbL 1.0. Pikes Peak also uses public-domain USGS 3DEP elevation data. Centre lines are stitched, simplified and rescaled. Banking, widths, timing lines, elevations and surroundings are approximations. No affiliation with the venues or event organizers is implied.
