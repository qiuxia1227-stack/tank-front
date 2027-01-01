'use strict';
const LEVEL={obstacles:[[260,180,150,58,'bunker'],[610,130,62,170,'rock'],[1030,180,180,55,'bunker'],[390,500,72,180,'rock'],[880,620,150,60,'bunker'],[1240,760,70,130,'rock'],[150,780,150,55,'bunker'],[720,390,95,55,'crate']],enemies:[['scout',2],['assault',3],['heavy',1],['tactical',1]],items:[['heal',750,250],['shield',1120,520]]};
const CFG={scout:{hp:3,speed:104,damage:8,fire:1.15},assault:{hp:4,speed:92,damage:12,fire:1},heavy:{hp:9,speed:48,damage:20,fire:1.55},tactical:{hp:5,speed:78,damage:11,fire:1.2},boss:{hp:34,speed:58,damage:18,fire:1.05}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
function circleRect(x,y,r,o){const cx=clamp(x,o.x,o.x+o.w),cy=clamp(y,o.y,o.y+o.h);return (x-cx)**2+(y-cy)**2<r*r;}
class GameRoom{
 constructor(code,maxPlayers=4){this.code=code;this.maxPlayers=maxPlayers;this.players=new Map();this.phase='lobby';this.enemies=[];this.projectiles=[];this.items=[];this.obstacles=LEVEL.obstacles.map(([x,y,w,h,type])=>({x,y,w,h,type,hp:type==='crate'?2:999}));this.tick=0;this.timer=null;this.lastBroadcast=0;this.nextId=1;}
 addPlayer(ws,name,host){const spots=[[750,500],[690,500],[810,500],[750,560]];const i=this.players.size;const p={id:'p'+this.nextId++,name:name.trim(),roomId:this.code,x:spots[i][0],y:spots[i][1],angle:-Math.PI/2,turret:-Math.PI/2,hp:100,maxHp:100,shield:0,alive:true,connected:true,host,fireCd:0,lastSeq:-1,input:{moveX:0,moveY:0,aimX:0,aimY:0,fire:false},lastMessage:Date.now(),ws};this.players.set(p.id,p);this.broadcast({type:'lobby',room:this.lobbyState()});return p;}
 lobbyState(){return {code:this.code,phase:this.phase,maxPlayers:this.maxPlayers,players:[...this.players.values()].map(({id,name,host,connected,alive})=>({id,name,host,connected,alive}))};}
 send(p,msg){if(p.ws&&p.ws.readyState===1)p.ws.send(JSON.stringify(msg));}
 broadcast(msg){const data=JSON.stringify(msg);for(const p of this.players.values())if(p.connected&&p.ws?.readyState===1)p.ws.send(data);}
 start(by){const p=this.players.get(by);if(!p||!p.host)throw Error('只有房主可以开始');if(this.phase!=='lobby')throw Error('战斗已经开始');if(this.players.size<1)throw Error('房间没有玩家');this.phase='battle';const spawns=[[90,100],[1410,100],[1400,900],[100,900],[750,90],[750,910],[90,500],[1410,500]];let n=0;for(const [role,count] of LEVEL.enemies)for(let j=0;j<count;j++){const [x,y]=spawns[n++];const c=CFG[role];this.enemies.push({id:'e'+n,role,x,y,angle:0,turret:0,hp:c.hp,maxHp:c.hp,speed:c.speed,damage:c.damage,fireRate:c.fire,fireCd:.8+n*.13,boss:role==='boss'});}this.items=LEVEL.items.map(([type,x,y],i)=>({id:'i'+i,type,x,y,active:true}));this.broadcast({type:'started',state:this.snapshot()});}
 acceptInput(p,v){p.input={moveX:v.moveX,moveY:v.moveY,aimX:v.aimX,aimY:v.aimY,fire:v.fire};p.lastSeq=v.sequence;p.lastMessage=Date.now();}
 move(entity,dx,dy,r){const nx=entity.x+dx,ny=entity.y+dy;if(!this.blocked(nx,entity.y,r)&&!this.playerBlocked(entity,nx,entity.y,r))entity.x=nx;if(!this.blocked(entity.x,ny,r)&&!this.playerBlocked(entity,entity.x,ny,r))entity.y=ny;}
 playerBlocked(entity,x,y,r){for(const p of this.players.values()){if(p===entity||!p.connected||!p.alive)continue;if(Math.hypot(x-p.x,y-p.y)<r+19)return true;}return false;}
 blocked(x,y,r){return x<r||y<r||x>1500-r||y>1000-r||this.obstacles.some(o=>circleRect(x,y,r,o));}
 shoot(t,owner,damage){const a=t.turret,x=t.x+Math.cos(a)*37,y=t.y+Math.sin(a)*37;this.projectiles.push({id:'b'+this.nextId++,x,y,px:x,py:y,vx:Math.cos(a)*610,vy:Math.sin(a)*610,life:1.6,owner,damage});}
 step(dt=1/25){if(this.phase!=='battle')return;this.tick++;
  const alive=[...this.players.values()].filter(p=>p.connected&&p.alive);
  for(const p of alive){if(Date.now()-p.lastMessage>500)p.input={moveX:0,moveY:0,aimX:0,aimY:0,fire:false};const v=p.input,mag=Math.hypot(v.moveX,v.moveY);if(mag>.08){const dx=v.moveX/Math.max(1,mag),dy=v.moveY/Math.max(1,mag);p.angle=Math.atan2(dy,dx);this.move(p,dx*235*dt,dy*235*dt,19);}if(Math.hypot(v.aimX,v.aimY)>.12)p.turret=Math.atan2(v.aimY,v.aimX);p.fireCd=Math.max(0,p.fireCd-dt);if(v.fire&&p.fireCd<=0){this.shoot(p,p.id,1);p.fireCd=.24;}}
  for(const e of this.enemies){const targets=alive.filter(p=>p.alive);if(!targets.length)break;targets.sort((a,b)=>dist(e,a)-dist(e,b));const t=targets[0],a=angle(e,t),d=dist(e,t);e.turret=a;const desired=d>190?a: a+Math.PI/2;e.angle=desired;if(d>125)this.move(e,Math.cos(a)*e.speed*dt,Math.sin(a)*e.speed*dt,18);e.fireCd-=dt;if(d<620&&e.fireCd<=0){this.shoot(e,'enemy:'+e.id,e.damage);e.fireCd=e.fireRate;}}
  for(let i=this.projectiles.length-1;i>=0;i--){const b=this.projectiles[i];b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;let hit=false;if(b.x<0||b.y<0||b.x>1500||b.y>1000||this.obstacles.some(o=>circleRect(b.x,b.y,4,o)))hit=true;
   if(!hit&&String(b.owner).startsWith('enemy:')){for(const p of alive){if(p.alive&&dist(p,b)<23){const absorbed=Math.min(p.shield||0,b.damage);p.shield=(p.shield||0)-absorbed;p.hp=Math.max(0,p.hp-(b.damage-absorbed));if(p.hp<=0)p.alive=false;hit=true;break;}}}
   else if(!hit){for(const e of this.enemies){if(dist(e,b)<(e.boss?38:22)){e.hp-=b.damage;hit=true;if(e.hp<=0)e.dead=true;break;}}}
   if(hit||b.life<=0)this.projectiles.splice(i,1);
  }
  this.enemies=this.enemies.filter(e=>!e.dead);
  for(const item of this.items){if(!item.active)continue;const p=alive.find(p=>p.alive&&dist(p,item)<27);if(p){item.active=false;if(item.type==='heal')p.hp=Math.min(100,p.hp+35);else if(item.type==='shield')p.shield=Math.min(60,(p.shield||0)+35);}}
  if(this.enemies.length===0)this.phase='victory';else if(![...this.players.values()].some(p=>p.alive&&p.connected))this.phase='defeat';
 }
 snapshot(){return {code:this.code,phase:this.phase,tick:this.tick,players:[...this.players.values()].map(({id,name,x,y,angle,turret,hp,maxHp,shield,alive,connected,host})=>({id,name,x,y,angle,turret,hp,maxHp,shield,alive,connected,host})),enemies:this.enemies.map(e=>({...e})),projectiles:this.projectiles.map(b=>({...b})),items:this.items.map(i=>({...i})),obstacles:this.obstacles.map(o=>({...o})),remainingEnemies:this.enemies.length};}
 removePlayer(id){const p=this.players.get(id);if(!p)return;this.players.delete(id);if(p.host&&this.players.size){const next=this.players.values().next().value;next.host=true;}this.broadcast({type:'lobby',room:this.lobbyState()});}
 stop(){if(this.timer)clearInterval(this.timer);this.timer=null;}
}
module.exports={GameRoom,LEVEL,CFG};
