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
 const sx=s.sx/1536*tankAtlas.naturalWidth,sy=s.sy/1024*tankAtlas.naturalHeight;
 const sw=s.sw/1536*tankAtlas.naturalWidth,sh=s.sh/1024*tankAtlas.naturalHeight,ins=s.inset||2;
 return {s,sx:sx+ins,sy:sy+ins,sw:Math.max(1,sw-ins*2),sh:Math.max(1,sh-ins*2)};
}
function drawSprite(id,x,y,w,h,opts={}){
 const r=spriteRect(id);if(!r)return false;
 ctx.save();ctx.globalAlpha=opts.alpha??1;
 if(opts.shadow!==false){ctx.fillStyle='rgba(0,0,0,.40)';ctx.beginPath();ctx.ellipse(x+(opts.shadowX||0),y+(opts.shadowY||8),w*.43,h*.20,0,0,TAU);ctx.fill();}
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(tankAtlas,r.sx,r.sy,r.sw,r.sh,x-w*r.s.anchor.x,y-h*r.s.anchor.y,w,h);
 ctx.restore();return true;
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
function start(){
 if(ui.upgradePick)ui.upgradePick.classList.add('hidden');upgradePending=false;reset();ui.banner.classList.add('hidden');ui.levelSelect.classList.add('hidden');ui.end.classList.add('hidden');
 running=true;paused=false;ui.pauseOverlay.classList.add('hidden');last=performance.now();requestAnimationFrame(loop);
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
function lineBlocked(x1,y1,x2,y2){const n=Math.ceil(Math.hypot(x2-x1,y2-y1)/12);for(let i=1;i<n;i++){const x=x1+(x2-x1)*i/n,y=y1+(y2-y1)*i/n;if(obstacles.some(o=>x>o.x-4&&x<o.x+o.w+4&&y>o.y-4&&y<o.y+o.h+4))return true}return false}

const aiTrace=window.__SF_AI_TRACE={scout:[],assault:[],heavy:[],tactical:[]};let traceClock=0;
function syncHpUi(){const pct=Math.max(0,Math.min(100,player.hp/player.maxHp*100));ui.hp.textContent=Math.round(pct)+'%';ui.hpBar.style.width=pct+'%';}
function update(dt){elapsed+=dt;traceClock+=dt;if(traceClock>=1){traceClock=0;for(const e of enemies){if(aiTrace[e.role])aiTrace[e.role].push({t:Math.round(elapsed),x:Math.round(e.x),y:Math.round(e.y)});}}const ix=moveInput.x+(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),iy=moveInput.y+(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);const ml=Math.hypot(ix,iy);if(ml>.08){trackClock-=dt;if(trackClock<=0){window.SFAudio.track();trackClock=.32;}const dx=ix/ml,dy=iy/ml;const desiredHull=Math.atan2(dy,dx);player.angle+=norm(desiredHull-player.angle)*Math.min(1,dt*11);moveTank(player,dx*player.speed*(player.buffs?.speed>0?1.45:1)*dt,dy*player.speed*(player.buffs?.speed>0?1.45:1)*dt,19)}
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
      if(e.boss){saveAchievement('boss_kill');renderAchievements();}
      window.SFAudio.explosion();burst(e.x,e.y,e.boss?'#f5c46a':'#e97843',e.boss?65:28);shockwave(e.x,e.y,e.boss?70:40,e.boss?'#f5c46a':'#ff9d52');enemies.splice(hitIndex,1);kills++;
      ui.kills.textContent=String(kills).padStart(2,'0');
      if(enemies.length===0){finish(true);}
     }
    }
   }else if(Math.hypot(player.x-b.x,player.y-b.y)<23){
    if(player.inv<=0){player.flash=.12;const guarded=(player.buffs?.shield||0)>0;player.hp=Math.max(0,player.hp-(guarded?0:(b.damage||12)));player.inv=.5;shake=8;burst(b.x,b.y,'#ff7954',10);syncHpUi();if(player.hp<=0)finish(false);}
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
   syncHpUi();renderBuffHud();
  }
 }
 renderBuffHud();
 if(player)player.flash=Math.max(0,(player.flash||0)-dt);for(const e of enemies)e.flash=Math.max(0,(e.flash||0)-dt);
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.life-=dt;if(p.life<=0)particles.splice(i,1)}shake=Math.max(0,shake-dt*22);
}
function clearShot(a,b){return !lineBlocked(a.x,a.y,b.x,b.y)}
let cam={x:0,y:0,scale:1};function screenToWorld(x,y){return{x:x/cam.scale+cam.x,y:y/cam.scale+cam.y}}
function drawTank(t,enemy=false){
 const role=t.boss?'boss':(t.role==='heavy'?'heavy':t.role==='assault'?'assault':'scout');
 const spriteId=enemy?role:'player';
 const size=t.boss?180:Math.max(112,Math.min(140,124*(t.sizeScale||1)));
 const h=size*.68;
 const r=spriteRect(spriteId);
 if(r){
  ctx.save();ctx.translate(t.x,t.y);
  // The atlas artwork is a fixed 3/4 view: never rotate the complete hull.
  const lean=Math.sin((t.angle||0)*.5)*.035;
  ctx.transform(1,lean,-lean*.35,1,0,0);
  ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(4,10,size*.43,h*.19,0,0,TAU);ctx.fill();
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(tankAtlas,r.sx,r.sy,r.sw,r.sh,-size*r.s.anchor.x,-h*r.s.anchor.y,size,h);
  ctx.restore();
 }else{
  // Explicit fallback keeps play possible if the atlas fails to load.
  ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.angle||0);ctx.fillStyle=enemy?'#70483d':'#536d43';
  ctx.fillRect(-size*.34,-h*.27,size*.68,h*.54);ctx.fillStyle='#1c261d';ctx.fillRect(-size*.4,-h*.34,size*.8,h*.12);ctx.fillRect(-size*.4,h*.22,size*.8,h*.12);ctx.restore();
 }
 // Turret remains a separate element and can follow the aim angle.
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.turret??t.angle??0);
 const k=t.boss?1.35:1;ctx.fillStyle='#1b241c';ctx.fillRect(3*k,-4*k,43*k,8*k);
 const tg=ctx.createLinearGradient(0,-12*k,0,12*k);tg.addColorStop(0,enemy?'#b9785d':'#c0cc8d');tg.addColorStop(.5,enemy?'#75483c':'#687d4e');tg.addColorStop(1,enemy?'#302823':'#29362a');
 ctx.fillStyle=tg;ctx.beginPath();ctx.ellipse(0,0,15*k,12*k,0,0,TAU);ctx.fill();ctx.strokeStyle=enemy?'#d18c72':'#d0dda2';ctx.lineWidth=1.2;ctx.stroke();
 if(t.muzzle>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,t.muzzle/.09);const f=ctx.createRadialGradient(47*k,0,1,47*k,0,18*k);f.addColorStop(0,'#fffbd8');f.addColorStop(.35,'#ffc15b');f.addColorStop(1,'rgba(255,91,30,0)');ctx.fillStyle=f;ctx.beginPath();ctx.arc(47*k,0,18*k,0,TAU);ctx.fill();}
 ctx.restore();
 if(enemy){const bw=t.boss?82:48,by=t.boss?-76:-52;ctx.fillStyle='#10140f';ctx.fillRect(t.x-bw/2,t.y+by,bw,7);ctx.fillStyle=t.boss?'#f1bd59':'#e77a5c';ctx.fillRect(t.x-bw/2+1,t.y+by+1,(bw-2)*clamp((t.hp||0)/(t.maxHp||1),0,1),5);}
 else{ctx.strokeStyle='#b9e66c99';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.x,t.y,Math.max(42,size*.36),0,TAU);ctx.stroke();}
 if(t.flash>0){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,t.flash/.12)*.38;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(t.x,t.y,t.boss?52:36,0,TAU);ctx.fill();ctx.restore();}
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
let terrainCache=null;
function buildTerrainCache(){
 const c=document.createElement('canvas');c.width=world.w;c.height=world.h;
 const x=c.getContext('2d',{alpha:false});x.fillStyle='#4b5940';x.fillRect(0,0,world.w,world.h);
 // Soil/grass base mottling: deterministic so each level is stable.
 for(let i=0;i<520;i++){const px=(i*197.31)%world.w,py=(i*113.73)%world.h,seed=(Math.sin(i*91.7)*43758.5453)%1,v=Math.abs(seed);
  x.globalAlpha=.08+v*.14;x.fillStyle=i%3?'#263b2b':'#a0a174';x.beginPath();x.ellipse(px,py,16+v*42,7+v*22,(i%17)*.19,0,TAU);x.fill();}
 x.globalAlpha=1;
 for(let i=0;i<1100;i++){const px=(i*83.17)%world.w,py=(i*47.91)%world.h,v=Math.abs(Math.sin(i*12.989)*43758.5453)%1;x.globalAlpha=.12;x.fillStyle=i%2?'#b3aa82':'#1e2a20';x.fillRect(px,py,1+v*4,1+v*3);}
 x.globalAlpha=1;
 // Main worn road and shoulders.
 x.fillStyle='#4a4b40';x.fillRect(0,474,world.w,70);x.fillStyle='#626050';x.fillRect(0,480,world.w,58);x.fillStyle='#77715a';x.fillRect(0,480,world.w,3);x.fillRect(0,535,world.w,3);
 for(let px=0;px<world.w;px+=92){x.fillStyle='rgba(25,27,22,.35)';x.fillRect(px+5,488,40,2);x.fillRect(px+35,522,33,2);x.fillStyle='rgba(180,163,119,.20)';x.fillRect(px+20,505,18,2);}
 // Ruts and broken asphalt.
 x.strokeStyle='rgba(25,29,24,.32)';x.lineWidth=5;for(let py of [492,526]){x.beginPath();x.moveTo(0,py);x.bezierCurveTo(430,py-8,970,py+9,1500,py-2);x.stroke();}
 for(let i=0;i<65;i++){const px=(i*137.9)%world.w,py=476+((i*53.7)%68),v=i%3;x.fillStyle=v?'rgba(28,31,26,.38)':'rgba(176,161,120,.32)';x.beginPath();x.ellipse(px,py,4+(i%7)*2,2+(i%4),i*.4,0,TAU);x.fill();}
 // Craters, scorch marks and scattered rubble away from center spawn.
 for(let i=0;i<22;i++){const px=90+(i*211)%1320,py=90+(i*137)%820;if(Math.abs(py-505)<95)continue;
  x.fillStyle='rgba(22,24,20,.28)';x.beginPath();x.ellipse(px,py,18+(i%4)*5,10+(i%3)*4,.3,0,TAU);x.fill();
  x.strokeStyle='rgba(145,132,100,.24)';x.lineWidth=3;x.beginPath();x.ellipse(px,py,13+(i%4)*5,7+(i%3)*3,.3,0,TAU);x.stroke();}
 // Soft edge vignette to hide the hard map boundary.
 const g=x.createRadialGradient(world.w/2,world.h/2,world.h*.24,world.w/2,world.h/2,world.w*.67);
 g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(12,17,13,.48)');x.fillStyle=g;x.fillRect(0,0,world.w,world.h);
 x.globalAlpha=1;return c;
}
function drawBattleProps(){
 const props=[
  ['sandbag',300,340,150,92],['bunker',1060,330,164,110],['crate',560,760,92,70],
  ['barrel',1250,700,74,66],['radar',1180,190,118,100],['ruins',190,760,176,126],
  ['hedgehog',760,260,112,76],['wreck',900,820,150,100]
 ];
 for(const [id,x,y,w,h] of props)drawSprite(id,x,y,w,h,{shadowY:10});
}
function drawPickup(item,time=0){
 const color=({heal:'#79d88a',shield:'#70cfff',damage:'#ffb65b',speed:'#b6e66b'})[item.type]||'#b9e978';
 ctx.save();ctx.translate(item.x,item.y);const pulse=1+Math.sin(time*4)*.08;ctx.globalCompositeOperation='lighter';
 ctx.fillStyle=color+'33';ctx.beginPath();ctx.arc(0,0,23*pulse,0,TAU);ctx.fill();
 ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,16*pulse,0,TAU);ctx.stroke();
 ctx.globalCompositeOperation='source-over';ctx.fillStyle=color;ctx.strokeStyle='#172018';ctx.lineWidth=2;
 if(item.type==='heal'){ctx.fillRect(-3,-10,6,20);ctx.fillRect(-10,-3,20,6);}
 else if(item.type==='shield'){ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(9,-7);ctx.lineTo(7,5);ctx.lineTo(0,11);ctx.lineTo(-7,5);ctx.lineTo(-9,-7);ctx.closePath();ctx.fill();}
 else if(item.type==='damage'){ctx.beginPath();ctx.moveTo(-9,7);ctx.lineTo(-2,-10);ctx.lineTo(1,-2);ctx.lineTo(9,-8);ctx.lineTo(2,10);ctx.lineTo(-1,2);ctx.closePath();ctx.fill();}
 else{ctx.beginPath();ctx.moveTo(-9,-8);ctx.lineTo(1,-8);ctx.lineTo(-4,0);ctx.lineTo(9,0);ctx.lineTo(-4,11);ctx.lineTo(0,3);ctx.lineTo(-9,3);ctx.closePath();ctx.fill();}
 ctx.restore();
}
function draw(){ctx.clearRect(0,0,W,H);const scale=Math.min(W/900,H/600);cam.scale=scale;const viewW=W/scale,viewH=H/scale;cam.x=clamp(player?player.x-viewW/2:world.w/2-viewW/2,0,world.w-viewW);cam.y=clamp(player?player.y-viewH/2:world.h/2-viewH/2,0,world.h-viewH);ctx.save();ctx.scale(scale,scale);if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);ctx.translate(-cam.x,-cam.y);if(!terrainCache)terrainCache=buildTerrainCache();ctx.drawImage(terrainCache,0,0);drawBattleProps();
 ctx.fillStyle='#4a5548';ctx.fillRect(0,480,world.w,54);ctx.fillStyle='#68715c';ctx.fillRect(0,480,world.w,2);ctx.fillRect(0,532,world.w,2);for(let x=0;x<world.w;x+=60){ctx.fillStyle='#8c9275';ctx.globalAlpha=.3;ctx.fillRect(x,505,27,2)}ctx.globalAlpha=1;
 for(const o of obstacles){const id=({rock:'ruins',crate:'crate',bunker:'bunker',sandbag:'sandbag',barricade:'hedgehog',barrel:'barrel'})[o.type]||'ruins';drawSprite(id,o.x+o.w/2,o.y+o.h*.72,Math.max(70,o.w*1.35),Math.max(48,o.h*1.55),{shadowY:8});}
 for(const item of pickups){if(item.active){const color=({heal:'#79d88a',shield:'#70cfff',damage:'#ffb65b',speed:'#b6e66b'})[item.type]||'#b9e978';ctx.save();ctx.translate(item.x,item.y);const pulse=1+Math.sin(elapsed*4)*.08;ctx.globalCompositeOperation='lighter';ctx.fillStyle=color+'33';ctx.beginPath();ctx.arc(0,0,23*pulse,0,TAU);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,16*pulse,0,TAU);ctx.stroke();ctx.globalCompositeOperation='source-over';ctx.fillStyle=color;ctx.strokeStyle='#172018';ctx.lineWidth=2;ctx.beginPath();if(item.type==='heal'){ctx.fillRect(-3,-10,6,20);ctx.fillRect(-10,-3,20,6);}else if(item.type==='shield'){ctx.moveTo(0,-11);ctx.lineTo(9,-7);ctx.lineTo(7,5);ctx.lineTo(0,11);ctx.lineTo(-7,5);ctx.lineTo(-9,-7);ctx.closePath();ctx.fill();}else if(item.type==='damage'){ctx.moveTo(-9,7);ctx.lineTo(-2,-10);ctx.lineTo(1,-2);ctx.lineTo(9,-8);ctx.lineTo(2,10);ctx.lineTo(-1,2);ctx.closePath();ctx.fill();}else{ctx.moveTo(-9,-8);ctx.lineTo(1,-8);ctx.lineTo(-4,0);ctx.lineTo(9,0);ctx.lineTo(-4,11);ctx.lineTo(0,3);ctx.lineTo(-9,3);ctx.closePath();ctx.fill();}ctx.restore();}}
 if(player){for(const e of enemies)drawTank(e,true);drawTank(player,false)}for(const b of bullets){ctx.strokeStyle=b.owner==='enemy'?'#ff956a99':'#f5e7a199';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.px??b.x,b.py??b.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.fillStyle=b.owner==='enemy'?'#ff956a':'#f5e7a1';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(b.x,b.y,4,0,TAU);ctx.fill();ctx.shadowBlur=0}for(const p of particles){if(p.ring){const t=1-p.life/p.max;ctx.globalAlpha=(1-t)*.6;ctx.strokeStyle=p.color;ctx.lineWidth=3*(1-t)+1;ctx.beginPath();ctx.arc(p.x,p.y,p.size*t,0,TAU);ctx.stroke()}else{ctx.globalAlpha=clamp(p.life/(p.max||.75),0,1)*(p.smoke?.55:1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(p.smoke?1.25:1),0,TAU);ctx.fill()}}ctx.globalAlpha=1;ctx.restore();if(player&&player.hp/player.maxHp<.35){const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.2,W/2,H/2,Math.max(W,H)*.72);g.addColorStop(0,'rgba(30,0,0,0)');g.addColorStop(1,`rgba(65,8,5,${.48*(1-player.hp/player.maxHp/.35)})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}}
function loop(now){if(!running||paused)return;const dt=Math.min(Math.max((now-last)/1000,0),.025);last=now;if(!gameOver)update(dt);draw();if(running&&!paused)requestAnimationFrame(loop)}
function screenPos(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
window.addEventListener('pointerdown',()=>window.SFAudio.unlock(),{once:true});window.addEventListener('keydown',()=>window.SFAudio.unlock(),{once:true});
canvas.addEventListener('pointermove',e=>{const p=screenPos(e);pointer.x=p.x;pointer.y=p.y;if(e.pointerType==='mouse')pointer.active=true;if(player){const w=screenToWorld(p.x,p.y);const c=document.querySelector('.crosshair');c.style.left=p.x+'px';c.style.top=p.y+'px'}});canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){pointer.down=true;pointer.active=true;canvas.setPointerCapture(e.pointerId)}});window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')pointer.down=false});window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault()});window.addEventListener('keyup',e=>keys[e.code]=false);
function bindStick(id,target){const el=document.getElementById(id),base=el.querySelector('.stick-base'),knob=el.querySelector('.stick-knob');let pid=null;function set(e){const r=base.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.32,l=Math.hypot(dx,dy),k=Math.min(1,max/(l||1));target.x=dx*k/max;target.y=dy*k/max;knob.style.left=`calc(50% + ${dx*k}px)`;knob.style.top=`calc(50% + ${dy*k}px)`}el.addEventListener('pointerdown',e=>{pid=e.pointerId;el.setPointerCapture(pid);set(e)});el.addEventListener('pointermove',e=>{if(e.pointerId===pid)set(e)});const end=e=>{if(e.pointerId===pid){pid=null;target.x=0;target.y=0;knob.style.left='50%';knob.style.top='50%'}};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)}bindStick('moveStick',moveInput);bindStick('aimStick',aimInput);const fb=document.getElementById('fireBtn');fb.addEventListener('pointerdown',e=>{fireHeld=true;fb.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>fb.addEventListener(ev,()=>fireHeld=false));
if(ui.mute){ui.mute.textContent=window.SFAudio.isMuted()?'✕':'♪';ui.mute.addEventListener('click',()=>{window.SFAudio.click();const muted=!window.SFAudio.isMuted();window.SFAudio.setMuted(muted);ui.mute.textContent=muted?'✕':'♪';});}
ui.start.addEventListener('click',()=>{window.SFAudio.unlock();window.SFAudio.click();renderLevelSelect();ui.levelSelect.classList.remove('hidden');ui.banner.classList.add('hidden')});
ui.levelBack.addEventListener('click',()=>{window.SFAudio.click();ui.levelSelect.classList.add('hidden');ui.banner.classList.remove('hidden')});
ui.retry.addEventListener('click',()=>{if(upgradePending){const u=readUpgrades();u.damage=Math.min(5,u.damage+1);localStorage.setItem('sf_upgrades',JSON.stringify(u));upgradePending=false;}if(ui.upgradePick)ui.upgradePick.classList.add('hidden');window.SFAudio.unlock();start()});ui.pause.addEventListener('click',()=>{if(!running)return;window.SFAudio.click();paused=true;ui.pauseOverlay.classList.remove('hidden')});ui.resume.addEventListener('click',()=>{window.SFAudio.click();paused=false;ui.pauseOverlay.classList.add('hidden');last=performance.now();requestAnimationFrame(loop)});window.SFRender={drawTank,drawBattleProps,drawSprite,drawPickup,roundRect,TAU,get elapsed(){return elapsed}};
 renderLevelSelect();renderAchievements();if(ui.upgradePick)ui.upgradePick.classList.add('hidden');draw();
})();
