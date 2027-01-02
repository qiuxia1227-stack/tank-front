'use strict';
/* Six authored single-player missions. Coordinates are world-space (1500x1000). */
window.LEVELS = [
 {id:1,name:'钢铁黎明',brief:'清除外围侦察部队',boss:false,
  obstacles:[[260,180,150,58,'bunker'],[610,130,62,170,'rock'],[1030,180,180,55,'bunker'],[390,500,72,180,'rock'],[880,620,150,60,'bunker'],[1240,760,70,130,'rock'],[150,780,150,55,'bunker'],[720,390,95,55,'crate']],
  enemies:[['scout',2],['assault',3],['heavy',1],['tactical',1]],
  items:[['heal',750,250],['shield',1120,520]]},
 {id:2,name:'碎石走廊',brief:'突破交叉火力封锁',boss:false,
  obstacles:[[180,210,240,48,'bunker'],[520,120,60,210,'rock'],[800,190,210,50,'bunker'],[1160,120,60,200,'rock'],[250,560,70,210,'rock'],[570,530,240,48,'bunker'],[1040,560,220,55,'bunker'],[760,800,65,130,'rock'],[1320,780,90,50,'crate']],
  enemies:[['scout',2],['assault',4],['heavy',2],['tactical',2]],
  items:[['heal',360,390],['damage',940,390],['speed',1240,690]]},
 {id:3,name:'断桥防线',brief:'穿过废弃防线并摧毁重装单位',boss:false,
  obstacles:[[130,160,100,230,'rock'],[330,250,250,55,'bunker'],[680,100,70,260,'rock'],[930,260,250,55,'bunker'],[1260,130,100,210,'rock'],[180,650,240,55,'bunker'],[520,570,70,250,'rock'],[820,690,250,55,'bunker'],[1200,600,180,60,'crate']],
  enemies:[['scout',3],['assault',3],['heavy',3],['tactical',3]],
  items:[['heal',300,470],['shield',760,470],['damage',1150,460],['speed',750,850]]},
 {id:4,name:'钢铁核心',brief:'击败敌方指挥坦克',boss:true,
  obstacles:[[220,180,180,60,'bunker'],[520,100,65,190,'rock'],[790,180,180,60,'bunker'],[1120,100,65,190,'rock'],[170,700,180,60,'bunker'],[490,690,65,190,'rock'],[820,700,180,60,'bunker'],[1190,690,65,190,'rock'],[670,430,160,55,'crate']],
  enemies:[['scout',2],['assault',2],['heavy',2],['tactical',2],['boss',1]],
  items:[['heal',360,500],['shield',1120,500],['damage',750,320],['speed',750,800]]},
 {id:5,name:'灰烬公路',brief:'突破燃烧的工业运输线',boss:false,
  obstacles:[[120,160,190,58,'bunker'],[390,110,65,190,'rock'],[610,210,220,55,'crate'],[930,110,70,210,'rock'],[1180,180,190,58,'bunker'],[170,620,230,55,'crate'],[520,610,70,210,'rock'],[790,700,220,55,'bunker'],[1160,650,70,190,'rock']],
  enemies:[['scout',3],['assault',4],['heavy',2],['tactical',3]],
  items:[['heal',330,440],['shield',760,500],['damage',1110,430],['speed',750,860]]},
 {id:6,name:'黑曜指挥所',brief:'摧毁敌方前线指挥核心',boss:true,
  obstacles:[[160,130,210,60,'bunker'],[460,100,70,190,'rock'],[760,120,210,60,'bunker'],[1080,100,70,190,'rock'],[1280,160,120,210,'rock'],[150,690,210,60,'bunker'],[470,690,70,190,'rock'],[760,700,210,60,'bunker'],[1080,690,70,190,'rock'],[650,410,200,65,'crate']],
  enemies:[['scout',3],['assault',3],['heavy',3],['tactical',3],['boss',1]],
  items:[['heal',370,500],['shield',1130,500],['damage',750,300],['speed',750,850]]}

 ,{id:7,name:'焦土前线',brief:'穿越焦土夺取前沿阵地',boss:false,
  obstacles:[[250,230,150,54,'bunker'],[520,150,58,145,'rock'],[1010,220,160,54,'bunker'],[1260,650,62,145,'rock'],[300,650,160,54,'crate'],[650,760,60,120,'rock'],[900,790,160,54,'bunker'],[1330,300,55,115,'rock'],[500,430,120,48,'crate']],
  enemies:[['scout',5],['assault',4],['heavy',3],['tactical',2]],items:[['heal',300,400],['shield',900,420],['damage',720,250],['speed',1180,560]]}
 ,{id:8,name:'铁幕走廊',brief:'突破铁幕走廊摧毁指挥核心',boss:true,
  obstacles:[[230,250,170,55,'bunker'],[520,300,58,150,'rock'],[950,190,170,55,'bunker'],[1240,300,58,145,'rock'],[250,690,170,55,'crate'],[590,720,58,130,'rock'],[940,700,170,55,'bunker'],[1300,720,55,120,'rock'],[420,470,115,48,'crate'],[1080,480,115,48,'crate']],
  enemies:[['scout',5],['assault',5],['heavy',3],['tactical',2],['boss',1]],items:[['heal',470,570],['shield',850,570],['damage',700,230],['speed',1150,600]]}
 ,{id:9,name:'赤色要塞',brief:'肃清赤色要塞外围装甲群',boss:false,
  obstacles:[[230,210,155,54,'bunker'],[500,160,58,150,'rock'],[850,230,160,54,'crate'],[1190,170,58,150,'rock'],[180,680,160,54,'bunker'],[470,740,58,130,'rock'],[790,700,160,54,'bunker'],[1010,760,58,120,'rock'],[1250,480,100,50,'crate'],[560,350,110,48,'crate']],
  enemies:[['scout',6],['assault',5],['heavy',4],['tactical',3]],items:[['heal',390,430],['shield',930,430],['damage',720,300],['speed',1120,590]]}
 ,{id:10,name:'最终防线',brief:'击溃最终防线夺回战区控制权',boss:true,
  obstacles:[[230,230,160,55,'bunker'],[500,180,58,145,'rock'],[850,210,170,55,'bunker'],[1190,190,58,145,'rock'],[190,690,170,55,'crate'],[490,740,58,125,'rock'],[820,700,170,55,'bunker'],[1010,760,58,125,'rock'],[1250,470,90,50,'crate'],[560,350,120,50,'crate'],[1000,500,115,48,'crate']],
  enemies:[['scout',6],['assault',6],['heavy',4],['tactical',3],['boss',1]],items:[['heal',390,440],['shield',930,430],['damage',720,300],['speed',1120,590]]}

];
