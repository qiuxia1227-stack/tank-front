/* Steel Frontier v0.10 sprite registry.
 * 4x4 isometric atlas: four equal cells per row, 1536x1024 source.
 * Coordinates are stored in source pixels and scaled from the image's natural dimensions.
 */
(function(){
 const base=Object.freeze({width:1536,height:1024,cols:4,rows:4});
 const cell=(id,name,type,col,row,anchor={x:.5,y:.78},scale=1,rotatable=false)=>Object.freeze({
  id,name,type,sx:col*384,sy:row*256,sw:384,sh:256,anchor:Object.freeze(anchor),scale,rotatable,inset:1
 });
 const sprites={
  player:cell('player','玩家坦克','tank',0,0,{x:.5,y:.78},1,false),
  scout:cell('scout','敌方侦察坦克','tank',1,0,{x:.5,y:.78},.92,false),
  assault:cell('assault','敌方突击坦克','tank',2,0,{x:.5,y:.78},1,false),
  heavy:cell('heavy','敌方重型坦克','tank',3,0,{x:.5,y:.78},1.08,false),
  boss:cell('boss','敌方 Boss 坦克','tank',0,1,{x:.5,y:.78},1.15,false),
  sandbag:cell('sandbag','沙袋阵地','prop',1,1),
  bunker:cell('bunker','掩体','prop',2,1),
  ruins:cell('ruins','废墟','prop',3,1),
  crate:cell('crate','木箱','prop',0,2),
  barrel:cell('barrel','油桶','prop',1,2),
  hedgehog:cell('hedgehog','反坦克拒马','prop',2,2),
  crater:cell('crater','弹坑','prop',3,2),
  heal:cell('heal','维修补给','pickup',0,3,{x:.5,y:.5},1,false),
  shield:cell('shield','护盾补给','pickup',1,3,{x:.5,y:.5},1,false),
  damage:cell('damage','火力补给','pickup',2,3,{x:.5,y:.5},1,false),
  speed:cell('speed','速度补给','pickup',3,3,{x:.5,y:.5},1,false)
 };
 window.SFAssets=Object.freeze({atlasUrl:'assets/war-assets-atlas.png',base,sprites:Object.freeze(sprites),get(id){return sprites[id]||null;}});
})();