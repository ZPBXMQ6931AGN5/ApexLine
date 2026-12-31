// Local place names. Distances are main-road chainage in metres. The same names
// are used on approach signs, at the district boundary and at the structures.
const gazetteer=[
 ['AL',0,[],[],[
  [0,'围场','Paddock','pit'],[1520,'海风弯','Sea Breeze','lawn'],[3600,'北看台','North Stand','stand'],[5670,'训练区','Academy','hangar'],[8030,'松林弯','Pine Curve','woods'],[9900,'西看台','West Stand','stand'],[12180,'计时塔','Timing Tower','pit']]],
 ['R1',80,[['会展路','Expo Rd'],['运河北路','Canal Rd']],['新港 New Port','南湖 South Lake','玉浦 Jade River','环城 Ring Rd','文星 Wenxing','北站 North Station','月江 Moon River'],[
  [0,'新港','New Port','metro'],[1790,'会展中心','Expo Center','expo'],[4280,'南湖公园','Lake Park','park'],[6910,'金融城','Financial Dist.','glass'],[8880,'东客站','East Station','metro'],[10950,'文星里','Wenxing','homes'],[13110,'科技园','Tech Park','expo'],[15740,'运河湾','Canal Bay','park'],[18100,'北站','North Station','metro'],[20480,'体育中心','Sports Center','arena'],[22230,'江北','Jiangbei','homes'],[24460,'月江新城','Moon River','glass'],[26420,'南码头','South Quay','park']]],
 ['S207',70,[['望海路','Sea View Rd'],['灯塔路','Beacon Rd']],['白帆 White Sail','南岬 South Cape','海星 Starfish','金门 Golden Strait','西崖 West Cliff','海鸥 Gull Bay'],[
  [0,'白帆湾','Sail Bay','beacon'],[920,'南港','South Port','marina'],[2220,'南岬村','South Cape','village'],[3340,'金沙滩','Gold Beach','beach'],[5210,'海星礁','Star Reef','beacon'],[6760,'东湾','East Bay','marina'],[8830,'渔人埠','Fisher Quay','village'],[10210,'西崖','West Cliff','woods'],[11270,'灯塔角','Beacon Point','beacon'],[13170,'月牙海滩','Moon Beach','beach'],[14450,'帆船港','Sailboat Pier','marina']]],
 ['S318',60,[['松林线','Pine Rd'],['峡谷线','Gorge Rd']],['松岭 Pine Ridge','白石 White Rock','龙潭 Dragon Pool','云川 Cloud River','鹰嘴 Eagle Peak','石门 Stone Gate'],[
  [0,'松林镇','Pine Town','village'],[1760,'松岭','Pine Ridge','bamboo'],[2690,'云梯坡','Sky Ladder','tea'],[4550,'半山亭','Hill Pavilion','pavilion'],[6150,'白石峡','White Gorge','woods'],[7730,'天台岭','Sky Terrace','radar'],[9180,'茶坪','Tea Fields','tea'],[11130,'龙潭','Dragon Pool','bamboo'],[12600,'云顶','Cloud Peak','pavilion'],[14400,'云川村','Cloud River','village'],[16650,'长松林','Pine Forest','woods'],[18550,'鹰嘴峰','Eagle Peak','radar'],[20810,'石门关','Stone Gate','pavilion'],[22760,'南坡','South Slope','tea'],[24210,'青瓦里','Tile Village','village']]],
 ['G574',100,[['西井支线','West Well'],['北滩支线','Salt Flats']],['干河 Dry River','红岩 Red Rock','盐湖 Salt Lake','风口 Wind Gap'],[
  [0,'西井','West Well','pump'],[2020,'流沙丘','Dune Sea','mesa'],[4200,'向阳滩','Sun Flats','solar'],[6430,'黑石原','Black Mesa','mesa'],[8640,'长风岭','Wind Ridge','wind'],[10710,'红岩镇','Red Rock','stop'],[12840,'胡杨滩','Poplar Grove','oasis'],[15040,'盐湖','Salt Lake','solar'],[17100,'北滩','North Flats','pump'],[19300,'石城','Stone City','mesa'],[21600,'风口','Wind Gap','wind'],[24130,'月泉','Moon Spring','oasis'],[26200,'沙洲驿','Oasis Post','stop'],[28000,'远日坡','Sun Hill','solar']]],
 ['P7',60,[['北堆场','North Yard'],['保税区','Bonded Zone']],['七号港 Port Seven','东码头 East Wharf','仓北 North Yard','远洋 Ocean','海关 Customs','外港 Outer Port'],[
  [0,'七号泊位','Berth 7','dock'],[755,'北堆场','North Yard','yard'],[2040,'东仓','East Depot','depot'],[3250,'粮油码头','Grain Pier','tank'],[4560,'海运中心','Shipping HQ','glass'],[5970,'散货港','Bulk Quay','dock'],[7440,'远洋港','Ocean Port','beacon'],[8780,'冷链区','Cold Storage','depot'],[10030,'保税区','Bonded Zone','yard'],[11890,'外港','Outer Port','tank'],[13150,'集装箱港','Box Terminal','dock'],[14600,'南仓','South Depot','depot']]],
 ['X016',50,[['旧矿道','Old Mine'],['西采场','West Pit']],['龙口 Longkou','开山 Kaishan','双井 Twin Shafts','矿山 Quarry','玄铁 Ironstone','红溪 Red Creek'],[
  [0,'一号井','Shaft One','belt'],[1500,'龙口','Longkou','bench'],[2420,'北采坑','North Pit','bench'],[4010,'洗选厂','Washery','tank'],[5530,'双井','Twin Shafts','belt'],[7330,'高岭','High Ridge','mesa'],[8970,'转运站','Transfer Yard','depot'],[10500,'西采场','West Pit','bench'],[12360,'玄铁岭','Iron Hill','belt'],[14160,'排岩场','Rock Yard','mesa'],[15950,'红溪镇','Red Creek','village'],[17700,'南货场','South Yard','tank']]],
 ['S226',60,[['溪畔路','Creek Rd'],['竹海线','Bamboo Rd']],['青溪 Clear Creek','翠谷 Jade Valley','白瀑 White Falls','竹海 Bamboo','木棉 Kapok','青藤 Ivy Ridge','双河 Twin Rivers'],[
  [0,'青溪村','Clear Creek','stilt'],[1030,'竹园','Bamboo Grove','bamboo'],[2390,'翠谷','Jade Valley','woods'],[3550,'山涧','Mountain Rill','cascade'],[5080,'新寨','New Hamlet','stilt'],[6960,'竹海','Bamboo Sea','bamboo'],[8890,'白瀑湾','Falls Bend','cascade'],[10460,'木棉坡','Kapok Hill','tea'],[12410,'雨亭','Rain Pavilion','pavilion'],[13930,'水田村','Rice Village','stilt'],[16130,'青藤岭','Ivy Ridge','woods'],[18260,'藤溪','Ivy Creek','cascade'],[19880,'双河口','Two Rivers','bamboo'],[21570,'下寨','Low Hamlet','stilt'],[23180,'东坡','East Hill','tea']]],
 ['G216',60,[['雪松线','Cedar Rd'],['湖北线','Lake Rd']],['雪峰 Snow Peak','冰湖 Ice Lake','北坡 North Face','镜水 Mirror Lake','冰川 Glacier'],[
  [0,'雪松镇','Cedar Town','lodge'],[1840,'雪峰','Snow Peak','woods'],[2850,'东坡雪场','East Slopes','lift'],[4050,'冰湖','Ice Lake','snow'],[5970,'白桦村','Birch Village','lodge'],[7570,'北坡','North Face','lift'],[9580,'天文台','Observatory','radar'],[11140,'镜湖','Mirror Lake','snow'],[12600,'林场','Forest Camp','depot'],[14220,'冷杉岭','Fir Ridge','woods'],[16130,'冰川驿','Glacier Post','lodge']]],
 ['S109',70,[['地热支线','Steam Rd'],['黑岩线','Basalt Rd']],['灰岭 Ash Ridge','熔谷 Lava Gorge','火山口 Crater','黑河 Black River','双峰 Twin Peaks','赤峡 Red Gorge','火石 Flint'],[
  [0,'灰岭','Ash Ridge','basalt'],[1760,'地热站','Steam Works','steam'],[3270,'火石坡','Flint Slope','mesa'],[5200,'熔谷','Lava Gorge','lava'],[7230,'火山口','Crater','radar'],[9040,'北坡','North Face','basalt'],[11070,'硫磺泉','Sulfur Spring','steam'],[13280,'黑河','Black River','lava'],[15120,'黑岩镇','Basalt Town','village'],[17240,'双峰','Twin Peaks','basalt'],[19420,'断层谷','Fault Valley','lava'],[21270,'观测站','Lookout','radar'],[23140,'赤峡','Red Gorge','mesa'],[25220,'火石岭','Flint Hill','steam'],[27110,'灰岩滩','Ash Flats','basalt']]]
];
// Each landmark carries its own sign title and land-use type.
gazetteer.push(
 ['S221',70,[['帆港路','Sailport'],['海堤路','Seawall']],['临湾 Linton','南埠 South Pier','银沙 Silver Sand','长礁 Long Reef'],[
 [0,'帆港','Sailport','marina'],[1400,'临湾','Linton','village'],[2840,'风笛角','Horn Point','beacon'],[4400,'星沙滩','Star Beach','beach'],[5500,'银沙岛','Silver Isle','woods'],[7010,'船坞','Shipyard','dock'],[9340,'长礁','Long Reef','beacon'],[10900,'海堤村','Seawall','village']]],
 ['R6',90,[['剧院路','Opera Rd'],['星桥路','Star Bridge']],['环城西 West Loop','松江 Pine River','艺术路 Arts Ave','临江 Riverside','星桥 Star Bridge','东环 East Ring'],[
 [0,'环西','West Loop','glass'],[2390,'湾区体育场','Bay Arena','arena'],[4310,'歌剧院','Opera Hall','expo'],[7230,'天际城','Sky City','glass'],[9400,'临江公园','Riverside','park'],[10820,'西客站','West Station','metro'],[13500,'星桥','Star Bridge','homes'],[16340,'东环新城','East City','glass']]],
 ['X088',50,[['云栈路','Sky Trail'],['山腰线','Mid Pass']],['云栈 Skywalk','玉屏 Jade Wall','悬空 Sky Arch','飞雪 Snowfall','朝云 Morning Cloud','北麓 North Foot'],[
 [0,'竹山','Bamboo Hill','bamboo'],[1590,'云栈','Skywalk','pavilion'],[3160,'茶岭','Tea Hills','tea'],[5310,'玉屏顶','Jade Summit','radar'],[6960,'镜林','Mirror Wood','woods'],[9560,'古桥镇','Old Bridge','village'],[11800,'飞雪岭','Snowfall','pavilion'],[14100,'青山垭','Green Pass','tea'],[17600,'林场','Forest Camp','depot'],[19410,'朝云台','Cloud Terrace','radar'],[21200,'北麓村','North Foot','village']]],
 ['S309',60,[['白溪线','White Creek'],['杉木路','Cedar Rd']],['百瀑 Falls','白溪 White Creek','山涧 Ravine','翠竹 Bamboo','下溪 Low Creek'],[
 [0,'吊脚楼','River Lodge','stilt'],[1620,'百瀑沟','Falls Gorge','cascade'],[3020,'芭蕉岭','Banana Hill','woods'],[4980,'白溪寨','White Creek','stilt'],[6820,'山涧','Ravine','bamboo'],[8390,'飞泉','Spring Falls','cascade'],[10610,'杉木关','Cedar Gate','pavilion'],[12800,'茶林','Tea Wood','tea'],[15000,'浅滩','Shoals','cascade'],[17100,'下溪','Low Creek','stilt']]],
 ['G301',60,[['雪场路','Ski Run'],['镜湖线','Mirror Lake']],['镜湖 Mirror Lake','雪峰 Snow Peak','东湾 East Inlet','观星 Star Watch','北境 Northland'],[
 [0,'北境镇','Northland','lodge'],[1960,'镜湖','Mirror Lake','snow'],[4450,'雪场','Ski Area','lift'],[6150,'松林','Pine Wood','woods'],[8120,'东湾','East Inlet','beacon'],[10400,'渔村','Fisher Bay','lodge'],[12400,'观星台','Observatory','radar'],[15100,'冰壁','Ice Wall','lift'],[18200,'北林','North Forest','woods']]],
 ['S609',70,[['地热路','Geothermal'],['观星线','Sky Road']],['地热 Steam','九曲 Bends','赤峰 Red Peak','黑水 Black Water','峡口 Gorge','南坡 South Slope','白河 White River','火口 Caldera'],[
 [0,'地热城','Steam City','steam'],[1900,'黑沙坡','Black Sand','basalt'],[3850,'熔岩台','Lava Shelf','lava'],[6430,'赤峰','Red Peak','radar'],[8670,'岭上','Hilltop','mesa'],[10900,'黑水','Black Water','basalt'],[13200,'温泉谷','Hot Springs','steam'],[15900,'峡口','Gorge','lava'],[18100,'南坡','South Slope','mesa'],[20500,'星台','Sky Dome','radar'],[22850,'白河','White River','basalt'],[25600,'火口','Caldera','lava'],[27510,'落日镇','Sunset','village']]]
);
function districtAt(id,s){
 let v=gazetteer[id][4],i=0;
 while(i+1<v.length&&s>=v[i+1][0])i++;
 return v[i]
}
const townKinds=new Set(['village','lodge','stilt','stop']);
const denseKinds=new Set(['woods','bamboo','park','oasis','snow','lawn']);
