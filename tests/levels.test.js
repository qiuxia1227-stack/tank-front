'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={window:{}};
vm.runInNewContext(fs.readFileSync(require.resolve('../src/levels.js'),'utf8'),context);
const levels=context.window.LEVELS;
const spawnPoints=[[750,500],[90,100],[1410,100],[1400,900],[100,900],[750,90],[750,910],[90,500],[1410,500],[380,850],[1120,850],[390,90],[1110,90]];
function pointRectDistance(px,py,[x,y,w,h]){const dx=Math.max(x-px,0,px-(x+w));const dy=Math.max(y-py,0,py-(y+h));return Math.hypot(dx,dy);}
test('campaign contains ten ordered missions and preserves original first six IDs',()=>{
 assert.equal(levels.length,10);assert.deepEqual(Array.from(levels.slice(0,6),l=>l.id),[1,2,3,4,5,6]);assert.deepEqual(Array.from(levels.slice(6),l=>l.id),[7,8,9,10]);
});
test('missions 7-10 have valid obstacle, enemy and item layouts',()=>{
 const expected=[14,16,18,20];
 for(let i=6;i<10;i++){
  const level=levels[i];assert.ok(Array.from(level.brief).length>=8&&Array.from(level.brief).length<=14);
  assert.ok(level.obstacles.length>=8&&level.obstacles.length<=11);
  for(const [x,y,w,h,type] of level.obstacles){assert.ok(x>=80&&x<=1400&&y>=80&&y<=920);assert.ok(w>0&&h>0);assert.ok(['bunker','rock','crate'].includes(type));for(const [px,py] of spawnPoints)assert.ok(pointRectDistance(px,py,[x,y,w,h])>=40,`level ${level.id} obstacle near spawn ${px},${py}`);}
  assert.equal(level.enemies.reduce((sum,entry)=>sum+entry[1],0),expected[i-6]);
  assert.ok(level.items.length>=3&&level.items.length<=4);
  for(const [type,x,y] of level.items){assert.ok(['heal','shield','damage','speed'].includes(type));for(const [ox,oy,ow,oh] of level.obstacles)assert.ok(pointRectDistance(x,y,[ox,oy,ow,oh])>0);for(const [px,py] of spawnPoints)assert.ok(Math.hypot(x-px,y-py)>0);}
 }
 assert.equal(levels[7].boss,true);assert.equal(levels[9].boss,true);
});
