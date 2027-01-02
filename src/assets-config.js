/* Steel Frontier v0.10 sprite registry.
 * Coordinates are explicit in the 1536x1024 source atlas. Runtime scales
 * them from naturalWidth/naturalHeight and applies a 2px inset.
 */
(function(){
 const base={width:1536,height:1024,cols:4,rows:4};
 const cell=(id,name,type,col,row,anchor={x:.5,y:.78},scale=1,rotatable=false)=>Object.freeze({
  id,name,type,sx:col*384,sy:row*256,sw:384,sh:256,anchor:Object.freeze(anchor),scale,rotatable,inset:2
 });
 const sprites={
  player:cell('player','玩家坦克','tank',0,0,{x:.5,y:.76},1.0,false),
  scout:cell('scout','敌方侦察坦克','tank',0,1,{x:.5,y:.76},.92,false),
  assault:cell('assault','敌方突击坦克','tank',1,1,{x:.5,y:.76},1,false),
  heavy:cell('heavy','敌方重型坦克','tank',2,1,{x:.5,y:.76},1.08,false),
  boss:cell('boss','敌方 Boss 坦克','tank',3,1,{x:.5,y:.76},1.15,false),
  sandbag:cell('sandbag','沙袋阵地','prop',0,2),
  bunker:cell('bunker','掩体','prop',1,2),
  crate:cell('crate','木箱','prop',2,2),
  barrel:cell('barrel','油桶','prop',3,2),
  radar:cell('radar','雷达天线','prop',0,3),
  ruins:cell('ruins','废墟','prop',1,3),
  hedgehog:cell('hedgehog','反坦克拒马','prop',2,3),
  wreck:cell('wreck','坦克殘骸','prop',3,3)
 };
 window.SFAssets=Object.freeze({
  atlasUrl:'assets/war-assets-atlas.png',base:Object.freeze(base),sprites:Object.freeze(sprites),
  get(id){return sprites[id]||null;}
 });
})();