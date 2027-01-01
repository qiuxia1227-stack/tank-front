'use strict';
/* Data and effect helpers for the four real pickup types. */
window.ITEM_DEFS = {
 heal:   {label:'医疗包',icon:'✚',duration:0,heal:35,color:'#8ee58b'},
 shield: {label:'护盾',icon:'◇',duration:8,color:'#70cfff'},
 damage: {label:'火力强化',icon:'✦',duration:10,multiplier:2,color:'#ffc46d'},
 speed:  {label:'速度强化',icon:'»',duration:10,multiplier:1.45,color:'#c5ed75'}
};
window.applyPickup = function(player,type) {
 const def=window.ITEM_DEFS[type]; if(!def) return false;
 if(type==='heal'){player.hp=Math.min(player.maxHp,player.hp+def.heal);return true;}
 player.buffs=player.buffs||{};
 player.buffs[type]=Math.max(player.buffs[type]||0,def.duration);
 return true;
};
window.updateBuffs = function(player,dt) {
 player.buffs=player.buffs||{};
 for(const k of Object.keys(player.buffs)) player.buffs[k]=Math.max(0,player.buffs[k]-dt);
};
