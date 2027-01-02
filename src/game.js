// Runtime diagnostics for mobile-only troubleshooting. Keep this above the game IIFE.
(function installRuntimeDiagnostics(){
 function getErrorPanel(){
  let el=document.getElementById('debugError');
  if(!el){
   el=document.createElement('div');el.id='debugError';
   el.style.cssText='position:fixed;top:0;left:0;right:0;z-index:999999;background:#300;color:#fff;font:12px/1.35 monospace;padding:6px;white-space:pre-wrap;max-height:38vh;overflow:auto;pointer-events:none';
   (document.body||document.documentElement).appendChild(el);
  }
  return el;
 }
 window.addEventListener('error',e=>{
  const d=getErrorPanel();
  d.textContent+=(e.message||e.error||'Unknown error')+' @ '+(e.filename||'')+':'+(e.lineno||0)+'\n';
 });
 window.addEventListener('unhandledrejection',e=>{
  const d=getErrorPanel();
  d.textContent+='Promise: '+(e.reason?.message||e.reason||'Unknown rejection')+'\n';
 });
 window.SFRuntimeDiagnostics={
  update(text){
   let el=document.getElementById('debugStatus');
   if(!el){
    el=document.createElement('div');el.id='debugStatus';
    el.style.cssText='position:fixed;top:8px;right:8px;z-index:999998;max-width:72vw;background:rgba(0,0,0,.88);color:#b9ff9d;border:1px solid #70a85c;border-radius:5px;padding:7px 9px;font:12px/1.45 monospace;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none;text-align:left';
    (document.body||document.documentElement).appendChild(el);
   }
   el.textContent=text;
  }
 };
})(); 

(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const ui={banner:document.getElementById('banner'),start:document.getElementById('startBtn'),pause:document.getElementById('pauseBtn'),mute:document.getElementById('muteBtn'),upgradePick:document.getElementById('upgradePick'),achList:document.getElementById('achList'),pauseOverlay:document.getElementById('pauseOverlay'),resume:document.getElementById('resumeBtn'),end:document.getElementById('endOverlay'),endTitle:document.getElementById('endTitle'),endText:document.getElementById('endText'),retry:document.getElementById('retryBtn'),levelSelect:document.getElementById('levelSelect'),levelList:document.getElementById('levelList'),levelBack:document.getElementById('levelBack'),buffHud:document.getElementById('buffHud'),kills:document.getElementById('kills'),hp:document.getElementById('hpText'),hpBar:document.getElementById('hpBar'),cross:document.getElementById('crosshair')};
const stageHud=document.createElement('div');stageHud.id='stageHud';stageHud.textContent='战役 01 / 10';document.body.appendChild(stageHud);
const tankAtlas=new Image();tankAtlas.src=(window.SFAssets?.atlasUrl||'assets/war-assets-atlas.png');
tankAtlas.onload=()=>{tankAtlasReady=true;terrainCache=null;};
let tankAtlasReady=false;
function spriteRect(id){
 const s=window.SFAssets?.get(id);if(!s||!tankAtlas.complete||!tankAtlas.naturalWidth||!tankAtlas.naturalHeight)return null;
 const base=window.SFAssets?.base||{width:1536,height:1024};
 const sx=s.sx/base.width*tankAtlas.naturalWidth,sy=s.sy/base.height*tankAtlas.naturalHeight;
 const sw=s.sw/base.width*tankAtlas.naturalWidth,sh=s.sh/base.height*tankAtlas.naturalHeight,ins=s.inset??1;
 return {s,sx:sx+ins,sy:sy+ins,sw:Math.max(1,sw-ins*2),sh:Math.max(1,sh-ins*2)};
}
function drawSprite(id,x,y,w,h,opts={}){
 const c=opts.ctx||ctx,r=spriteRect(id);if(!r)return false;
 c.save();c.globalAlpha=opts.alpha??1;
 if(opts.shadow!==false){c.fillStyle='rgba(0,0,0,.40)';c.beginPath();c.ellipse(x+(opts.shadowX||0),y+(opts.shadowY||8),w*.43,h*.20,0,0,TAU);c.fill();}
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(tankAtlas,r.sx,r.sy,r.sw,r.sh,x-w*r.s.anchor.x,y-h*r.s.anchor.y,w,h);
 c.restore();return true;
}

const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
let W=0,H=0,dpr=1,last=0,running=false,paused=false,gameOver=false,elapsed=0,kills=0,stage=1,currentLevel=1,shake=0,trackClock=0,player,bullets=[],enemies=[],particles=[],obstacles=[],pickups=[],keys={},pointer={x:0,y:0,down:false,active:false},moveInput={x:0,y:0},aimInput={x:0,y:0},touches=new Map(),fireHeld=false;
const world={w:1500,h:1000};
function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}window.addEventListener('resize',resize);resize();
function makeObstacles(){
 obstacles=[];
 const level=window.LEVELS.find(l=>l.id===currentLevel)||window.LEVELS[0];
 for(const [x,y,w,h,type] of level.obstacles) obstacles.push({x,y,w,h,type,hp:type==='crate'?2:999});
}
function unlockedLevel(){return Math.max(1,Math.min(window.LEVELS.length,Number(localStorage.getItem('sf_campaign_unlocked')||1)||1))}
function saveUnlocked(n){localStorage.setItem('sf_campaign_unlocked',String(Math.max(unlockedLevel(),Math.min(window.LEVELS.length,n))))}
function readUpgrades(){try{const u=JSON.parse(localStorage.getItem('sf_upgrades')||'{}');return {damage:Math.floor(clamp(Number(u.damage)||0,0,5)),hp:Math.floor(clamp(Number(u.hp)||0,0,5)),speed:Math.floor(clamp(Number(u.speed)||0,0,5))}}catch{return {damage:0,hp:0,speed:0}}}
function saveAchievement(key){localStorage.setItem('sf_ach_'+key,'1')}
function renderAchievements(){if(!ui.achList)return;const achievements=[['first_win','首次胜利'],['boss_kill','击败指挥坦克']];ui.achList.innerHTML=achievements.map(([key,label])=>'<span class="'+(localStorage.getItem('sf_ach_'+key)==='1'?'unlocked':'locked')+'">'+label+'</span>').join('')}
let upgradePending=false;
function renderUpgradePick(){if(!ui.upgradePick)return;const choices=[['damage','火力强化 +1'],['hp','装甲强化 +1'],['speed','速度强化 +1']];ui.upgradePick.innerHTML='';for(const [key,label] of choices){const b=document.createElement('button');b.className='secondary';b.type='button';b.textContent=label;b.addEventListener('click',()=>{const u=readUpgrades();u[key]=Math.min(5,u[key]+1);localStorage.setItem('sf_upgrades',JSON.stringify(u));ui.upgradePick.classList.add('hidden');ui.endText.textContent+='\n已选择：'+label;upgradePending=false;});ui.upgradePick.appendChild(b)}ui.upgradePick.classList.remove('hidden')}
function renderLevelSelect(){
 const unlocked=unlockedLevel();ui.levelList.innerHTML='';
 for(const level of window.LEVELS){
  const b=document.createElement('button');b.className='level-card'+(level.id<=unlocked?'':' locked');
  b.disabled=level.id>unlocked;
  b.innerHTML='<b>0'+level.id+' · '+(level.id<=unlocked?level.name:'未解锁')+'</b><span>'+(level.id<=unlocked?level.brief:'完成上一关后解锁')+'</span><em>'+(level.boss?'BOSS OPERATION':'CAMPAIGN MISSION')+'</em>';
  b.addEventListener('click',()=>{if(level.id<=unlocked){window.SFAudio.click();currentLevel=level.id;start();}});
  ui.levelList.appendChild(b);
 }
}
function spawnWave(){
 enemies=[];
 const level=window.LEVELS.find(l=>l.id===currentLevel)||window.LEVELS[0];
 const spawnPoints=[[90,100],[1410,100],[1400,900],[100,900],[750,90],[750,910],[90,500],[1410,500],[380,850],[1120,850],[390,90],[1110,90]];
 let idx=0;
 for(const [role,count] of level.enemies){
  for(let j=0;j<count;j++){
   const p=spawnPoints[idx++%spawnPoints.length],x=p[0],y=p[1];
   const cfg={
    scout:{hp:3,speed:104,damage:8,fire:1.15},
    assault:{hp:4,speed:92,damage:12,fire:1.0},
    heavy:{hp:9,speed:48,damage:20,fire:1.55},
    tactical:{hp:5,speed:78,damage:11,fire:1.2},
    boss:{hp:34,speed:58,damage:18,fire:1.05}
   }[role];
   enemies.push({x,y,angle:angle({x,y},player),turret:angle({x,y},player),hp:cfg.hp,maxHp:cfg.hp,speed:cfg.speed,damage:cfg.damage,fireRate:cfg.fire,fireCd:.8+idx*.13,think:0,side:idx%2?1:-1,role,path:[],pathTimer:0,flash:0,boss:role==='boss',coverGoal:null,orbitDir:idx%2?1:-1});
  }
 }
 pickups=(level.items||[]).map(([type,x,y],i)=>({type,x,y,r:14,id:level.id+'-'+i,active:true}));
 stageHud.textContent='战役 '+String(currentLevel).padStart(2,'0')+' / '+String(window.LEVELS.length).padStart(2,'0')+(level.boss?' · BOSS':'');
}
function reset(){
 elapsed=0;kills=0;gameOver=false;
 const upgrades=readUpgrades();player={x:750,y:500,angle:-Math.PI/2,turret:-Math.PI/2,hp:100+Math.min(5,upgrades.hp)*10,maxHp:100+Math.min(5,upgrades.hp)*10,speed:235+Math.min(5,upgrades.speed)*8,fireCd:0,inv:0,buffs:{},upgrades};
 bullets=[];particles=[];enemies=[];pickups=[];makeObstacles();spawnWave();
 ui.kills.textContent='00';const hpPercent=Math.max(0,Math.min(100,player.hp/player.maxHp*100));ui.hp.textContent=Math.round(hpPercent)+'%';ui.hpBar.style.width=hpPercent+'%';renderBuffHud();
}
function updateRuntimeStatus(source){
 if(!window.SFRuntimeDiagnostics)return;
 window.SFRuntimeDiagnostics.update(
  'SF RUNTIME DIAGNOSTICS ('+source+')\n'+
  'running: '+running+'\n'+
  'player: '+(player?'YES ('+Math.round(player.x)+','+Math.round(player.y)+')':'NO')+'\n'+
  'enemies.length: '+enemies.length+'\n'+
  'Canvas W×H: '+W+'×'+H+'\n'+
  'tankAtlasReady: '+tankAtlasReady+'\n'+
  'canvas: '+canvas.width+'×'+canvas.height
 );
}
function start(){
 if(ui.upgradePick)ui.upgradePick.classList.add('hidden');upgradePending=false;reset();ui.banner.classList.add('hidden');ui.levelSelect.classList.add('hidden');ui.end.classList.add('hidden');
 running=true;paused=false;ui.pauseOverlay.classList.add('hidden');last=performance.now();updateRuntimeStatus('start');requestAnimationFrame(loop);
}
function finish(win){
 running=false;gameOver=true;upgradePending=!!win;
 if(win){saveUnlocked(Math.min(window.LEVELS.length,currentLevel+1));saveAchievement('first_win');renderAchievements();renderUpgradePick();}
 else if(ui.upgradePick)ui.upgradePick.classList.add('hidden');
 ui.endTitle.textContent=win?'区域肃清':'载具失能';
 ui.endText.textContent=win?'敌方装甲单位已全部清除。任务完成。':'你的坦克已失去作战能力。重新部署，再试一次。';
 ui.end.classList.remove('hidden');if(win)window.SFAudio.win();else window.SFAudio.lose();
}
function renderBuffHud(){
 if(!ui.buffHud||!player)return;
 const labels={shield:'◇ 护盾',damage:'✦ 火力',speed:'» 速度'};
 ui.buffHud.innerHTML=Object.keys(labels).filter(k=>(player.buffs?.[k]||0)>0)
  .map(k=>'<span class="buff '+k+'">'+labels[k]+' '+player.buffs[k].toFixed(1)+'s</span>').join('');
}
function circleRect(x,y,r,o){const cx=clamp(x,o.x,o.x+o.w),cy=clamp(y,o.y,o.y+o.h);return (x-cx)**2+(y-cy)**2<r*r}
function blocked(x,y,r){if(x<r||y<r||x>world.w-r||y>world.h-r)return true;return obstacles.some(o=>circleRect(x,y,r,o))}
function moveTank(t,dx,dy,r){
 const ox=t.x,oy=t.y,nx=t.x+dx,ny=t.y+dy;
 if(!blocked(nx,t.y,r))t.x=nx;
 if(!blocked(t.x,ny,r))t.y=ny;
 t.moving=Math.hypot(t.x-ox,t.y-oy)>.05;
}
function burst(x,y,color,n=9){const count=Math.max(0,Math.min(n,400-particles.length));for(let i=0;i<count;i++){const a=Math.random()*TAU,s=30+Math.random()*190,smoke=color==='#e97843'||color==='#ff7954';particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(smoke?35:0),life:(smoke?.55:.25)+Math.random()*(smoke?1.0:.5),max:smoke?1.55:.75,size:(smoke?5:2)+Math.random()*(smoke?11:4),color:smoke?'#5b6259':color,smoke})}}
function shockwave(x,y,r,color){if(particles.length<400)particles.push({x,y,vx:0,vy:0,life:.32,max:.32,size:r,color,ring:true})}
function shoot(t,hostile=false){if(!hostile)window.SFAudio.fire();const a=t.turret??t.angle;const muzzle=37;t.muzzle=.09;const x=t.x+Math.cos(a)*muzzle,y=t.y+Math.sin(a)*muzzle;bullets.push({x,y,px:x,py:y,vx:Math.cos(a)*610,vy:Math.sin(a)*610,life:1.6,owner:hostile?'enemy':'player',damage:hostile?(t.damage||12):((player?.buffs?.damage>0?2:1)+(player?.upgrades?.damage||0)*.2)});burst(x,y,'#ffd58a',5);}

const GRID=40;
function cellOf(x,y){return {x:clamp(Math.floor(x/GRID),0,Math.ceil(world.w/GRID)-1),y:clamp(Math.floor(y/GRID),0,Math.ceil(world.h/GRID)-1)}}
function lineBlocked(ax,ay,bx,by){const steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/12));for(let i=1;i<steps;i++){const x=ax+(bx-ax)*i/steps,y=ay+(by-ay)*i/steps;if(obstacles.some(o=>x>o.x-4&&x<o.x+o.w+4&&y>o.y-4&&y<o.y+o.h+4))return true;}return false;}
function findPath(startX,startY,goalX,goalY){
 const cols=Math.ceil(world.w/GRID),rows=Math.ceil(world.h/GRID),s=cellOf(startX,startY),g=cellOf(goalX,goalY);
 const key=(x,y)=>y*cols+x,open=[{x:s.x,y:s.y,g:0,f:Math.abs(g.x-s.x)+Math.abs(g.y-s.y)}],came=new Map(),cost=new Map([[key(s.x,s.y),0]]),closed=new Set();
 let found=false,iterations=0;
 while(open.length&&iterations++<1800){open.sort((a,b)=>a.f-b.f);const cur=open.shift(),ck=key(cur.x,cur.y);if(closed.has(ck))continue;closed.add(ck);if(cur.x===g.x&&cur.y===g.y){found=true;break}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=cur.x+dx,y=cur.y+dy;if(x<0||y<0||x>=cols||y>=rows)continue;const wx=x*GRID+GRID/2,wy=y*GRID+GRID/2;if(blocked(wx,wy,20))continue;const nk=key(x,y),ng=cur.g+(dx&&dy?1.414:1);if(closed.has(nk)||ng>=(cost.get(nk)??Infinity))continue;cost.set(nk,ng);came.set(nk,ck);open.push({x,y,g:ng,f:ng+Math.hypot(g.x-x,g.y-y)})}
 }
 if(!found)return [];let k=key(g.x,g.y),path=[];while(k!==key(s.x,s.y)){const x=k%cols,y=Math.floor(k/cols);path.push({x:x*GRID+GRID/2,y:y*GRID+GRID/2});const prev=came.get(k);if(prev===undefined)break;k=prev}return path.reverse();
}
function findCover(e){let best=null,bestScore=Infinity;for(const o of obstacles){const cx=o.x+o.w/2,cy=o.y+o.h/2,away=angle(player,{x:cx,y:cy});for(const side of [-1,1]){const x=cx+Math.cos(away+side*Math.PI/2)*(Math.max(o.w,o.h)/2+38),y=cy+Math.sin(away+side*Math.PI/2)*(Math.max(o.w,o.h)/2+38);if(blocked(x,y,20))continue;const d=Math.hypot(x-e.x,y-e.y),pd=Math.hypot(x-player.x,y-player.y);if(pd<145||pd>330)continue;if(clearShot({x,y},player)&&!clearShot({x:e.x,y:e.y},player))continue;const score=d+Math.abs(pd-225)*.35;if(score<bestScore){bestScore=score;best={x,y}}}}return best}
function clearShot(a,b){return !lineBlocked(a.x,a.y,b.x,b.y)}
let cam={x:0,y:0,scale:1};function screenToWorld(x,y){return{x:x/cam.scale+cam.x,y:y/cam.scale+cam.y}}
function drawTank(t,enemy=false,targetCtx=ctx){
 const c=targetCtx;
 const rr=(x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)};
 const moving=!!t.moving,animTime=t.__anim??elapsed,trackShift=(moving&&Number.isFinite(animTime))?(animTime*18)%8:0;
 c.save();c.translate(t.x,t.y);if(t.boss)c.scale(1.65,1.65);c.rotate(t.angle);c.shadowColor='#0009';c.shadowBlur=12;c.shadowOffsetY=5;
 // Deep cast shadow and articulated track housings.
 c.fillStyle='#080c0a';rr(-25,-19,50,38,8);c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
 const track=c.createLinearGradient(0,-20,0,20);track.addColorStop(0,'#68736a');track.addColorStop(.28,'#202a24');track.addColorStop(.72,'#111814');track.addColorStop(1,'#5b665d');c.fillStyle=track;rr(-24,-19,48,9,3);c.fill();rr(-24,10,48,9,3);c.fill();
 for(let i=0;i<8;i++){const x=-20+i*5.4-trackShift*.25;c.fillStyle=i%2?'#889187':'#39443d';rr(x,-17,3.3,5,1);c.fill();rr(x,12,3.3,5,1);c.fill();}
 // Hull with layered armor plates and metallic highlights.
 const hull=c.createLinearGradient(-18,-15,18,16);hull.addColorStop(0,enemy?'#a45b48':'#a2ad75');hull.addColorStop(.35,enemy?'#633b32':'#596d46');hull.addColorStop(.72,enemy?'#392b28':'#334535');hull.addColorStop(1,enemy?'#8a4c3c':'#83905d');c.fillStyle=hull;rr(-18,-14,36,28,6);c.fill();
 c.strokeStyle=enemy?'#d58c70':'#c2d18c';c.lineWidth=1;c.stroke();c.fillStyle='#18231c';c.fillRect(-12,-11,24,22);
 c.fillStyle=enemy?'#8c4d3e':'#718650';c.beginPath();c.moveTo(-13,-12);c.lineTo(10,-12);c.lineTo(16,-6);c.lineTo(16,7);c.lineTo(10,12);c.lineTo(-13,12);c.lineTo(-16,6);c.lineTo(-16,-7);c.closePath();c.fill();
 c.strokeStyle='#c5d09a66';c.lineWidth=1;c.stroke();
 for(const x of [-11,11])for(const y of [-8,8]){c.fillStyle='#d1d8ad';c.beginPath();c.arc(x,y,1.25,0,TAU);c.fill();}
 c.fillStyle='#29362b';rr(-5,-10,10,20,3);c.fill();c.fillStyle='#a6b77a';c.fillRect(-4,-9,8,18);
 c.fillStyle='#d6e4a0';c.globalAlpha=.7;c.fillRect(-12,-13,5,2);c.fillRect(7,11,5,2);c.globalAlpha=1;
 c.restore();
 // Independent, smoothly rendered turret and barrel.
 c.save();c.translate(t.x,t.y);c.rotate(t.turret);c.shadowColor='#0009';c.shadowBlur=7;
 const barrel=c.createLinearGradient(0,-5,0,5);barrel.addColorStop(0,'#c5c9a3');barrel.addColorStop(.35,'#3b4638');barrel.addColorStop(.7,'#172119');barrel.addColorStop(1,'#879176');c.fillStyle=barrel;rr(1,-4,34,8,2);c.fill();c.fillStyle='#151c17';c.fillRect(29,-5,7,10);c.fillStyle='#aab58a';c.fillRect(30,-3,5,2);
 c.shadowBlur=0;const turret=c.createRadialGradient(-3,-4,2,0,0,15);turret.addColorStop(0,enemy?'#c17a61':'#c0cb8e');turret.addColorStop(.5,enemy?'#77483d':'#687d4e');turret.addColorStop(1,enemy?'#302925':'#263329');c.fillStyle=turret;c.beginPath();c.ellipse(0,0,13,12,0,0,TAU);c.fill();c.strokeStyle=enemy?'#d18c72':'#cbd89c';c.lineWidth=1.2;c.stroke();c.fillStyle='#202a21';c.beginPath();c.arc(-1,0,6.5,0,TAU);c.fill();c.strokeStyle='#84956b';c.stroke();c.fillStyle=enemy?'#d47a5b':'#b6ca7d';c.fillRect(-3,-2,5,4);
 if(t.muzzle>0){c.globalAlpha=t.muzzle/.09;const g=c.createRadialGradient(38,0,1,38,0,15);g.addColorStop(0,'#fff8c9');g.addColorStop(.3,'#ffbd58');g.addColorStop(1,'#ff6b25');c.fillStyle=g;c.beginPath();c.arc(38,0,15,0,TAU);c.fill();}
 c.restore();
 if(enemy){const bw=t.boss?76:40,by=t.boss? -48:-31;c.fillStyle='#10140f';c.fillRect(t.x-bw/2,t.y+by,bw,6);c.fillStyle=t.boss?'#f1bd59':'#e77a5c';c.fillRect(t.x-bw/2+1,t.y+by+1,(bw-2)*t.hp/t.maxHp,4);if(t.boss){c.fillStyle='#ffe3a1';c.font='bold 12px sans-serif';c.textAlign='center';c.fillText('指挥坦克',t.x,t.y-55)}}else{c.strokeStyle='#b9e66c99';c.lineWidth=2;c.beginPath();c.arc(t.x,t.y,29,0,TAU);c.stroke()}
 if(t.inv>0||(t.buffs?.shield||0)>0){c.strokeStyle=(t.buffs?.shield||0)>0?'#70cffff0':'#d7ee9a99';c.lineWidth=2;c.beginPath();c.arc(t.x,t.y,27,0,TAU);c.stroke()}
 if(t.flash>0){const a=Math.min(1,t.flash/.12)*.55;c.save();c.globalCompositeOperation='lighter';c.fillStyle=`rgba(255,255,255,${a})`;c.beginPath();c.arc(t.x,t.y,t.boss?30:20,0,TAU);c.fill();c.restore()}

}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
let terrainCache=null;
function buildTerrainCache(){
 const c=document.createElement('canvas');c.width=world.w;c.height=world.h;
 const x=c.getContext('2d',{alpha:false});
 x.fillStyle='#536b4c';x.fillRect(0,0,world.w,world.h);
 for(let i=0;i<260;i++){const px=(i*197.3)%world.w,py=(i*113.7)%world.h;x.fillStyle=i%3?'#273b2c':'#82906a';x.globalAlpha=.12;x.beginPath();x.ellipse(px,py,5+(i%7),2+(i%4),i*.7,0,TAU);x.fill();}
 x.globalAlpha=1;
 for(let px=0;px<world.w;px+=48)for(let py=0;py<world.h;py+=48){const n=Math.sin(px*12.989+py*78.233)*43758.5453,v=n-Math.floor(n);x.fillStyle=v>.5?'#5a704f':'#4e6548';x.globalAlpha=.22;x.fillRect(px+v*20,py+v*20,2+v*5,2+v*5);}
 x.globalAlpha=1;x.fillStyle='#4a5548';x.fillRect(0,480,world.w,54);x.fillStyle='#68715c';x.fillRect(0,480,world.w,2);x.fillRect(0,532,world.w,2);
 for(let px=0;px<world.w;px+=60){x.fillStyle='#8c9275';x.globalAlpha=.3;x.fillRect(px,505,27,2);}x.globalAlpha=1;return c;
}
function drawBattleProps(targetCtx=ctx,propList=obstacles){
 const c=targetCtx;
 // Multiplayer supplies its own synchronized obstacle renderer after this hook.
 if(window.SFMultiplayer?.inMatch)return c;
 for(const o of (Array.isArray(propList)?propList:[])){
  const type=String(o.type||'').toLowerCase();
  const id=({
   sandbag:'sandbag',sandbags:'sandbag',
   bunker:'bunker',fortification:'bunker',
   ruins:'ruins',ruin:'ruins',rock:'ruins',
   crate:'crate',barrel:'barrel',oilbarrel:'barrel',
   hedgehog:'hedgehog',antitank:'hedgehog',
   crater:'crater',shellhole:'crater'
  })[type]||'ruins';
  let w,h;
  if(id==='bunker'){w=Math.max(100,o.w||0);h=w*2/3;}
  else if(id==='sandbag'){w=Math.max(92,o.w||0);h=w*2/3;}
  else if(id==='barrel'){w=62;h=42;}
  else if(id==='hedgehog'){w=78;h=52;}
  else if(id==='crate'){w=Math.max(64,Math.min(94,Math.max(o.w||0,o.h||0)*.72));h=w*2/3;}
  else if(id==='crater'){w=Math.max(86,Math.min(118,Math.max(o.w||0,o.h||0)*.62));h=w*2/3;}
  else {w=Math.max(88,Math.min(132,Math.max(o.w||0,o.h||0)*.68));h=w*2/3;}
  const x=(o.x||0)+(o.w||w)/2,y=(o.y||0)+(o.h||h)*.78;
  drawSprite(id,x,y,w,h,{ctx:c,shadow:id!=='crater'});
 }
 return c;
}
function drawPickup(item,time=0,targetCtx=ctx){
 const c=targetCtx,color=({heal:'#79d88a',shield:'#70cfff',damage:'#ffb65b',speed:'#b6e66b'})[item.type]||'#b9e978';
 c.save();c.translate(item.x,item.y);const pulse=1+Math.sin(time*4)*.08;
 c.globalCompositeOperation='lighter';c.fillStyle=color+'33';c.beginPath();c.arc(0,0,25*pulse,0,TAU);c.fill();
 c.strokeStyle=color;c.lineWidth=1.5;c.beginPath();c.arc(0,0,19*pulse,0,TAU);c.stroke();c.restore();
 const id=({heal:'heal',shield:'shield',damage:'damage',speed:'speed'})[item.type];
 if(!drawSprite(id,item.x,item.y,38*pulse,34*pulse,{shadow:false,ctx:c})){
  c.save();c.translate(item.x,item.y);c.fillStyle=color;c.font='bold 20px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(({heal:'+',shield:'◇',damage:'✦',speed:'»'})[item.type]||'•',0,0);c.restore();
 }
}
function update(dt){elapsed+=dt;const ix=moveInput.x+(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),iy=moveInput.y+(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);const ml=Math.hypot(ix,iy);if(ml>.08){const dx=ix/ml,dy=iy/ml;const desiredHull=Math.atan2(dy,dx);player.angle+=norm(desiredHull-player.angle)*Math.min(1,dt*11);moveTank(player,dx*player.speed*(player.buffs?.speed>0?1.45:1)*dt,dy*player.speed*(player.buffs?.speed>0?1.45:1)*dt,19)}
 if(aimInput.x||aimInput.y){player.turret=Math.atan2(aimInput.y,aimInput.x)}else if(pointer.active){const p=screenToWorld(pointer.x,pointer.y);player.turret=angle(player,p)}else if(!player.turret)player.turret=player.angle;
 player.fireCd-=dt;player.inv=Math.max(0,player.inv-dt);window.updateBuffs(player,dt);player.muzzle=Math.max(0,(player.muzzle||0)-dt);if((fireHeld||pointer.down||keys.Space)&&player.fireCd<=0){shoot(player);player.fireCd=.24}
 for(const e of enemies){
  e.fireCd-=dt;e.flash=Math.max(0,e.flash-dt);e.muzzle=Math.max(0,(e.muzzle||0)-dt);e.pathTimer=(e.pathTimer||0)-dt;
  const d=dist(e,player),a=angle(e,player),visible=clearShot(e,player);
  const thinkScout=(e,dt)=>{
   const desired=265,radial=d<desired-35?1:d>desired+45?-1:0;
   const tangent=e.orbitDir||1;
   const goal={x:player.x+Math.cos(a+Math.PI)*radial*150+Math.cos(a+tangent*Math.PI/2)*190,
               y:player.y+Math.sin(a+Math.PI)*radial*150+Math.sin(a+tangent*Math.PI/2)*190};
   if(e.think<=0){e.think=1.1;if(Math.random()<.22)e.orbitDir*=-1;}
   if(d>205&&d<430&&visible&&e.fireCd<=0){shoot(e,true);e.fireCd=e.fireRate;}
   return goal;
  };
  const thinkAssault=(e,dt)=>({x:player.x,y:player.y});
  const thinkHeavy=(e,dt)=>{
   const band=310,radial=d>band+35?1:d<band-35?0:-.12;
   return {x:player.x+Math.cos(a+Math.PI)*radial*160,y:player.y+Math.sin(a+Math.PI)*radial*160};
  };
  const thinkTactical=(e,dt)=>{
   if(!visible){
    if(!e.coverGoal||e.coverRefresh<=0||Math.hypot(e.x-e.coverGoal.x,e.y-e.coverGoal.y)<30){
     e.coverGoal=findCover(e)||{x:player.x+Math.cos(a+Math.PI)*250,y:player.y+Math.sin(a+Math.PI)*250};
     e.coverRefresh=1.8;
    }
    return e.coverGoal;
   }
   e.coverGoal=null;
   const flank=a+(e.orbitDir||1)*1.15;
   return {x:player.x+Math.cos(flank)*205,y:player.y+Math.sin(flank)*205};
  };
  if(e.role==='tactical')e.coverRefresh=(e.coverRefresh||0)-dt;
  let goal;
  if(e.role==='scout')goal=thinkScout(e,dt);
  else if(e.role==='assault')goal=thinkAssault(e,dt);
  else if(e.role==='heavy')goal=thinkHeavy(e,dt);
  else goal=thinkTactical(e,dt);
  if(e.boss){goal={x:player.x+Math.cos(a+Math.PI)*125,y:player.y+Math.sin(a+Math.PI)*125};}
  if(e.pathTimer<=0||!e.path||!e.path.length){
   e.path=findPath(e.x,e.y,goal.x,goal.y);e.pathTimer=e.role==='tactical'?.42:.55;
  }
  let target=e.path&&e.path[0];
  if(target&&Math.hypot(target.x-e.x,target.y-e.y)<20){e.path.shift();target=e.path[0]}
  const moveAngle=target?angle(e,target):a+(e.role==='scout'?e.orbitDir*Math.PI/2:0);
  if(target){moveTank(e,Math.cos(moveAngle)*e.speed*dt,Math.sin(moveAngle)*e.speed*dt,18);e.angle+=norm(moveAngle-e.angle)*Math.min(1,dt*8)}
  e.turret=a;
  const canFire=e.role==='scout'?d>205&&d<430:e.role==='heavy'?d<520:e.role==='tactical'?visible&&d<590:d<650;
  if(canFire&&visible&&e.fireCd<=0){shoot(e,true);e.fireCd=e.fireRate;}
 }
 for(let i=bullets.length-1;i>=0;i--){
  const b=bullets[i];b.px=b.x;b.py=b.y;
  const travel=Math.hypot(b.vx*dt,b.vy*dt),steps=Math.max(1,Math.ceil(travel/5));
  let removed=false;
  for(let step=0;step<steps&&!removed;step++){
   b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;
   if(b.x<0||b.y<0||b.x>world.w||b.y>world.h){removed=true;break;}
   const obstacle=obstacles.find(o=>circleRect(b.x,b.y,4,o));
   if(obstacle){
    if(obstacle.type==='crate'){
     obstacle.hp--;
     if(obstacle.hp<=0){burst(obstacle.x+obstacle.w/2,obstacle.y+obstacle.h/2,'#c99b61',18);obstacles.splice(obstacles.indexOf(obstacle),1);}
     else burst(b.x,b.y,'#c99b61',5);
    }else burst(b.x,b.y,'#b9a98b',4);
    removed=true;break;
   }
   if(b.owner==='player'){
    const hitIndex=enemies.findIndex(e=>Math.hypot(e.x-b.x,e.y-b.y)<(e.boss?38:22));
    if(hitIndex>=0){
     const e=enemies[hitIndex];e.hp-=b.damage;e.flash=.12;window.SFAudio.hit();burst(b.x,b.y,'#ffb16b',8);removed=true;
     if(e.hp<=0){
      window.SFAudio.explosion();burst(e.x,e.y,e.boss?'#f5c46a':'#e97843',e.boss?65:28);enemies.splice(hitIndex,1);kills++;
      ui.kills.textContent=String(kills).padStart(2,'0');
      if(enemies.length===0){finish(true);}
     }
    }
   }else if(Math.hypot(player.x-b.x,player.y-b.y)<23){
    if(player.inv<=0){const guarded=(player.buffs?.shield||0)>0;player.hp=Math.max(0,player.hp-(guarded?0:(b.damage||12)));player.inv=.5;shake=8;burst(b.x,b.y,'#ff7954',10);ui.hp.textContent=player.hp+'%';ui.hpBar.style.width=player.hp+'%';if(player.hp<=0)finish(false);}
    removed=true;
   }
  }
  b.life-=dt;if(b.life<=0)removed=true;
  if(removed)bullets.splice(i,1);
 }
 for(const item of pickups){
  if(item.active&&dist(player,item)<27){
   item.active=false;window.applyPickup(player,item.type);window.SFAudio.pickup();
   burst(item.x,item.y,'#bde978',12);
   ui.hp.textContent=Math.round(player.hp)+'%';ui.hpBar.style.width=player.hp+'%';renderBuffHud();
  }
 }
 renderBuffHud();
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.life-=dt;if(p.life<=0)particles.splice(i,1)}shake=Math.max(0,shake-dt*22);
}
function draw(){ctx.clearRect(0,0,W,H);const scale=Math.min(W/900,H/600);cam.scale=scale;const viewW=W/scale,viewH=H/scale;cam.x=clamp(player?player.x-viewW/2:world.w/2-viewW/2,0,world.w-viewW);cam.y=clamp(player?player.y-viewH/2:world.h/2-viewH/2,0,world.h-viewH);ctx.save();ctx.scale(scale,scale);if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);ctx.translate(-cam.x,-cam.y);if(!terrainCache)terrainCache=buildTerrainCache();ctx.drawImage(terrainCache,0,0);
for(const o of obstacles){
 const type=String(o.type||'').toLowerCase();
 const id=({
  bunker:'bunker',fortification:'bunker',
  rock:'ruins',ruin:'ruins',ruins:'ruins',
  crate:'crate',
  sandbag:'sandbag',sandbags:'sandbag',
  barrel:'barrel',oilbarrel:'barrel',
  hedgehog:'hedgehog',antitank:'hedgehog',
  crater:'crater',shellhole:'crater'
 })[type]||'sandbag';
 let w,h;
 if(id==='bunker'){w=Math.max(100,o.w||0);h=w*2/3;}
 else if(id==='sandbag'){w=Math.max(92,o.w||0);h=w*2/3;}
 else if(id==='barrel'){w=62;h=42;}
 else if(id==='hedgehog'){w=78;h=52;}
 else if(id==='crate'){w=Math.max(64,Math.min(94,Math.max(o.w||0,o.h||0)*.72));h=w*2/3;}
 else if(id==='crater'){w=Math.max(86,Math.min(118,Math.max(o.w||0,o.h||0)*.62));h=w*2/3;}
 else {w=Math.max(88,Math.min(132,Math.max(o.w||0,o.h||0)*.68));h=w*2/3;}
 const x=(o.x||0)+(o.w||w)/2,y=(o.y||0)+(o.h||h)*.78;
 const drawn=drawSprite(id,x,y,w,h,{ctx,shadow:id!=='crater'});
 if(!drawn){
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,.42)';
  ctx.fillRect((o.x||0)+6,(o.y||0)+8,o.w||w,o.h||h);
  ctx.fillStyle=id==='rock'||id==='ruins'?'#596056':id==='crate'?'#806447':id==='barrel'?'#62584a':id==='crater'?'#292d29':id==='hedgehog'?'#4b514b':id==='bunker'?'#39463b':'#68715c';
  ctx.fillRect(o.x||0,o.y||0,o.w||w,o.h||h);
  ctx.fillStyle='rgba(190,200,175,.24)';
  ctx.fillRect((o.x||0)+5,(o.y||0)+5,Math.max(0,(o.w||w)-10),5);
  ctx.strokeStyle='rgba(154,165,138,.34)';
  ctx.strokeRect(o.x||0,o.y||0,o.w||w,o.h||h);
  if(id==='bunker'){
   ctx.fillStyle='#242e27';
   for(let bx=(o.x||0)+12;bx<(o.x||0)+(o.w||w)-5;bx+=22)ctx.fillRect(bx,(o.y||0)+(o.h||h)/2-4,12,8);
  }
  ctx.restore();
 }
}
for(const item of pickups)if(item.active)drawPickup(item,elapsed);if(player){for(const e of enemies)drawTank(e,true);drawTank(player,false)}for(const b of bullets){ctx.strokeStyle=b.owner==='enemy'?'#ff956a99':'#f5e7a199';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.px??b.x,b.py??b.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.fillStyle=b.owner==='enemy'?'#ff956a':'#f5e7a1';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(b.x,b.y,4,0,TAU);ctx.fill();ctx.shadowBlur=0}for(const p of particles){if(p.ring){const t=1-p.life/p.max;ctx.globalAlpha=(1-t)*.6;ctx.strokeStyle=p.color;ctx.lineWidth=3*(1-t)+1;ctx.beginPath();ctx.arc(p.x,p.y,p.size*t,0,TAU);ctx.stroke()}else{ctx.globalAlpha=clamp(p.life/(p.max||.75),0,1)*(p.smoke?.55:1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(p.smoke?1.25:1),0,TAU);ctx.fill()}}ctx.globalAlpha=1;ctx.restore();if(player&&player.hp/player.maxHp<.35){const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.2,W/2,H/2,Math.max(W,H)*.72);g.addColorStop(0,'rgba(30,0,0,0)');g.addColorStop(1,`rgba(65,8,5,${.48*(1-player.hp/player.maxHp/.35)})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}}
let debugStatusLastUpdate=0;
function loop(now){
 if(!running||paused){updateRuntimeStatus('loop stopped');return;}
 const dt=Math.min(Math.max((now-last)/1000,0),.025);last=now;
 if(!gameOver)update(dt);
 draw();
 if(now-debugStatusLastUpdate>=250){updateRuntimeStatus('loop');debugStatusLastUpdate=now;}
 if(running&&!paused)requestAnimationFrame(loop);
}
function screenPos(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
window.addEventListener('pointerdown',()=>window.SFAudio.unlock(),{once:true});window.addEventListener('keydown',()=>window.SFAudio.unlock(),{once:true});
canvas.addEventListener('pointermove',e=>{const p=screenPos(e);pointer.x=p.x;pointer.y=p.y;if(e.pointerType==='mouse')pointer.active=true;if(player){const w=screenToWorld(p.x,p.y);const c=document.querySelector('.crosshair');c.style.left=p.x+'px';c.style.top=p.y+'px'}});canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){pointer.down=true;pointer.active=true;canvas.setPointerCapture(e.pointerId)}});window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')pointer.down=false});window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault()});window.addEventListener('keyup',e=>keys[e.code]=false);
function bindStick(id,target){const el=document.getElementById(id),base=el.querySelector('.stick-base'),knob=el.querySelector('.stick-knob');let pid=null;function set(e){const r=base.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.32,l=Math.hypot(dx,dy),k=Math.min(1,max/(l||1));target.x=dx*k/max;target.y=dy*k/max;knob.style.left=`calc(50% + ${dx*k}px)`;knob.style.top=`calc(50% + ${dy*k}px)`}el.addEventListener('pointerdown',e=>{pid=e.pointerId;el.setPointerCapture(pid);set(e)});el.addEventListener('pointermove',e=>{if(e.pointerId===pid)set(e)});const end=e=>{if(e.pointerId===pid){pid=null;target.x=0;target.y=0;knob.style.left='50%';knob.style.top='50%'}};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)}bindStick('moveStick',moveInput);bindStick('aimStick',aimInput);const fb=document.getElementById('fireBtn');fb.addEventListener('pointerdown',e=>{fireHeld=true;fb.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>fb.addEventListener(ev,()=>fireHeld=false));
if(ui.mute){ui.mute.textContent=window.SFAudio.isMuted()?'✕':'♪';ui.mute.addEventListener('click',()=>{window.SFAudio.click();const muted=!window.SFAudio.isMuted();window.SFAudio.setMuted(muted);ui.mute.textContent=muted?'✕':'♪';});}
ui.start.addEventListener('click',()=>{window.SFAudio.unlock();window.SFAudio.click();renderLevelSelect();ui.levelSelect.classList.remove('hidden');ui.banner.classList.add('hidden')});
ui.levelBack.addEventListener('click',()=>{window.SFAudio.click();ui.levelSelect.classList.add('hidden');ui.banner.classList.remove('hidden')});
ui.retry.addEventListener('click',()=>{if(upgradePending){const u=readUpgrades();u.damage=Math.min(5,u.damage+1);localStorage.setItem('sf_upgrades',JSON.stringify(u));upgradePending=false;}if(ui.upgradePick)ui.upgradePick.classList.add('hidden');window.SFAudio.unlock();start()});ui.pause.addEventListener('click',()=>{if(window.SFMultiplayer?.inMatch){window.SFAudio.click();window.SFMultiplayer.pause();return;}if(!running)return;window.SFAudio.click();paused=true;ui.pauseOverlay.classList.remove('hidden')});ui.resume.addEventListener('click',()=>{window.SFAudio.click();if(window.SFMultiplayer?.inMatch){window.SFMultiplayer.resume();return;}paused=false;ui.pauseOverlay.classList.add('hidden');last=performance.now();requestAnimationFrame(loop)});document.getElementById('pauseLobbyBtn').addEventListener('click',()=>{window.SFAudio.click();if(window.SFMultiplayer?.inMatch){window.SFMultiplayer.leaveToLobby();return;}running=false;paused=false;gameOver=false;upgradePending=false;ui.pauseOverlay.classList.add('hidden');ui.end.classList.add('hidden');ui.levelSelect.classList.add('hidden');if(ui.upgradePick)ui.upgradePick.classList.add('hidden');ui.banner.classList.remove('hidden')});window.SFRender={drawTank,drawBattleProps,drawSprite,drawPickup,roundRect,TAU,get elapsed(){return elapsed}};
 renderLevelSelect();renderAchievements();if(ui.upgradePick)ui.upgradePick.classList.add('hidden');draw();
})();
