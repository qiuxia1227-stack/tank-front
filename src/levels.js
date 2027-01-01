'use strict';
/* Four authored single-player missions. Coordinates are world-space (1500x1000). */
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
  items:[['heal',360,500],['shield',1120,500],['damage',750,320],['speed',750,800]]}
];
