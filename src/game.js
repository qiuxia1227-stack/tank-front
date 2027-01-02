(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const ui={banner:document.getElementById('banner'),start:document.getElementById('startBtn'),pause:document.getElementById('pauseBtn'),mute:document.getElementById('muteBtn'),upgradePick:document.getElementById('upgradePick'),achList:document.getElementById('achList'),pauseOverlay:document.getElementById('pauseOverlay'),resume:document.getElementById('resumeBtn'),end:document.getElementById('endOverlay'),endTitle:document.getElementById('endTitle'),endText:document.getElementById('endText'),retry:document.getElementById('retryBtn'),levelSelect:document.getElementById('levelSelect'),levelList:document.getElementById('levelList'),levelBack:document.getElementById('levelBack'),buffHud:document.getElementById('buffHud'),kills:document.getElementById('kills'),hp:document.getElementById('hpText'),hpBar:document.getElementById('hpBar'),cross:document.getElementById('crosshair')};
const stageHud=document.createElement('div');stageHud.id='stageHud';stageHud.textContent='战役 01 / 10';document.body.appendChild(stageHud);
const tankAtlas=new Image();tankAtlas.src='assets/war-assets-atlas.png';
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
 if(tankAtlas.complete&&tankAtlas.naturalWidth){const idx=enemy?(t.boss?7:(t.role==='heavy'?6:t.role==='assault'?5:4)):0;const cols=4,rows=4,cellW=tankAtlas.naturalWidth/cols,cellH=tankAtlas.naturalHeight/rows;const sx=(idx%cols)*cellW,sy=Math.floor(idx/cols)*cellH,sw=cellW,sh=cellH;const size=t.boss?112:82;ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.angle??0);ctx.drawImage(tankAtlas,sx,sy,sw,sh,-size/2,-size*.34,size,size*.68);ctx.restore();ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.turret??t.angle??0);ctx.fillStyle='#111913';ctx.fillRect(-2,-5,40,10);const tg=ctx.createLinearGradient(0,-9,0,9);tg.addColorStop(0,enemy?'#bd7961':'#c4cf91');tg.addColorStop(.5,enemy?'#70463b':'#718652');tg.addColorStop(1,enemy?'#352a27':'#29372b');ctx.fillStyle=tg;ctx.beginPath();ctx.arc(0,0,15,0,TAU);ctx.fill();ctx.strokeStyle=enemy?'#d18c72':'#d0dda2';ctx.lineWidth=1.2;ctx.stroke();if(t.muzzle>0){ctx.globalAlpha=Math.min(1,t.muzzle/.09);const flash=ctx.createRadialGradient(42,0,1,42,0,17);flash.addColorStop(0,'#fffbd8');flash.addColorStop(.35,'#ffc15b');flash.addColorStop(1,'rgba(255,91,30,0)');ctx.fillStyle=flash;ctx.beginPath();ctx.arc(42,0,17,0,TAU);ctx.fill();ctx.globalAlpha=1;}ctx.restore();if(enemy){const bw=t.boss?76:40,by=t.boss?-48:-31;ctx.fillStyle='#10140f';ctx.fillRect(t.x-bw/2,t.y+by,bw,6);ctx.fillStyle=t.boss?'#f1bd59':'#e77a5c';ctx.fillRect(t.x-bw/2+1,t.y+by+1,(bw-2)*t.hp/t.maxHp,4);}else{ctx.strokeStyle='#b9e66c99';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.x,t.y,29,0,TAU);ctx.stroke();}if(t.flash>0){ctx.save();ctx.globalAlpha=Math.min(1,t.flash/.12)*.4;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(t.x,t.y,t.boss?35:25,0,TAU);ctx.fill();ctx.restore();}return;}
 const moving=!!t.moving,animTime=t.__anim??elapsed,trackShift=(moving&&Number.isFinite(animTime))?(animTime*18)%8:0;
 ctx.save();ctx.translate(t.x,t.y);if(t.boss)ctx.scale(1.65,1.65);ctx.rotate(t.angle);ctx.shadowColor='#0009';ctx.shadowBlur=12;ctx.shadowOffsetY=5;
 // Deep cast shadow and articulated track housings.
 ctx.fillStyle='#080c0a';roundRect(-25,-19,50,38,8);ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 const track=ctx.createLinearGradient(0,-20,0,20);track.addColorStop(0,'#68736a');track.addColorStop(.28,'#202a24');track.addColorStop(.72,'#111814');track.addColorStop(1,'#5b665d');ctx.fillStyle=track;roundRect(-24,-19,48,9,3);ctx.fill();roundRect(-24,10,48,9,3);ctx.fill();
 for(let i=0;i<8;i++){const x=-20+i*5.4-trackShift*.25;ctx.fillStyle=i%2?'#889187':'#39443d';roundRect(x,-17,3.3,5,1);ctx.fill();roundRect(x,12,3.3,5,1);ctx.fill();}
 // Hull with layered armor plates and metallic highlights.
 const hull=ctx.createLinearGradient(-18,-15,18,16);hull.addColorStop(0,enemy?'#a45b48':'#a2ad75');hull.addColorStop(.35,enemy?'#633b32':'#596d46');hull.addColorStop(.72,enemy?'#392b28':'#334535');hull.addColorStop(1,enemy?'#8a4c3c':'#83905d');ctx.fillStyle=hull;roundRect(-18,-14,36,28,6);ctx.fill();
 ctx.strokeStyle=enemy?'#d58c70':'#c2d18c';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#18231c';ctx.fillRect(-12,-11,24,22);
 ctx.fillStyle=enemy?'#8c4d3e':'#718650';ctx.beginPath();ctx.moveTo(-13,-12);ctx.lineTo(10,-12);ctx.lineTo(16,-6);ctx.lineTo(16,7);ctx.lineTo(10,12);ctx.lineTo(-13,12);ctx.lineTo(-16,6);ctx.lineTo(-16,-7);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#c5d09a66';ctx.lineWidth=1;ctx.stroke();
 for(const x of [-11,11])for(const y of [-8,8]){ctx.fillStyle='#d1d8ad';ctx.beginPath();ctx.arc(x,y,1.25,0,TAU);ctx.fill();}
 ctx.fillStyle='#29362b';roundRect(-5,-10,10,20,3);ctx.fill();ctx.fillStyle='#a6b77a';ctx.fillRect(-4,-9,8,18);
 ctx.fillStyle='#d6e4a0';ctx.globalAlpha=.7;ctx.fillRect(-12,-13,5,2);ctx.fillRect(7,11,5,2);ctx.globalAlpha=1;
 ctx.restore();
 // Independent, smoothly rendered turret and barrel.
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.turret);ctx.shadowColor='#0009';ctx.shadowBlur=7;
 const barrel=ctx.createLinearGradient(0,-5,0,5);barrel.addColorStop(0,'#c5c9a3');barrel.addColorStop(.35,'#3b4638');barrel.addColorStop(.7,'#172119');barrel.addColorStop(1,'#879176');ctx.fillStyle=barrel;roundRect(1,-4,34,8,2);ctx.fill();ctx.fillStyle='#151c17';ctx.fillRect(29,-5,7,10);ctx.fillStyle='#aab58a';ctx.fillRect(30,-3,5,2);
 ctx.shadowBlur=0;const turret=ctx.createRadialGradient(-3,-4,2,0,0,15);turret.addColorStop(0,enemy?'#c17a61':'#c0cb8e');turret.addColorStop(.5,enemy?'#77483d':'#687d4e');turret.addColorStop(1,enemy?'#302925':'#263329');ctx.fillStyle=turret;ctx.beginPath();ctx.ellipse(0,0,13,12,0,0,TAU);ctx.fill();ctx.strokeStyle=enemy?'#d18c72':'#cbd89c';ctx.lineWidth=1.2;ctx.stroke();ctx.fillStyle='#202a21';ctx.beginPath();ctx.arc(-1,0,6.5,0,TAU);ctx.fill();ctx.strokeStyle='#84956b';ctx.stroke();ctx.fillStyle=enemy?'#d47a5b':'#b6ca7d';ctx.fillRect(-3,-2,5,4);
 if(t.muzzle>0){ctx.globalAlpha=t.muzzle/.09;const g=ctx.createRadialGradient(38,0,1,38,0,15);g.addColorStop(0,'#fff8c9');g.addColorStop(.3,'#ffbd58');g.addColorStop(1,'#ff6b25');ctx.fillStyle=g;ctx.beginPath();ctx.arc(38,0,15,0,TAU);ctx.fill();}
 ctx.restore();
 if(enemy){const bw=t.boss?76:40,by=t.boss? -48:-31;ctx.fillStyle='#10140f';ctx.fillRect(t.x-bw/2,t.y+by,bw,6);ctx.fillStyle=t.boss?'#f1bd59':'#e77a5c';ctx.fillRect(t.x-bw/2+1,t.y+by+1,(bw-2)*t.hp/t.maxHp,4);if(t.boss){ctx.fillStyle='#ffe3a1';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText('指挥坦克',t.x,t.y-55)}}else{ctx.strokeStyle='#b9e66c99';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.x,t.y,29,0,TAU);ctx.stroke()}
 if(t.inv>0||(t.buffs?.shield||0)>0){ctx.strokeStyle=(t.buffs?.shield||0)>0?'#70cffff0':'#d7ee9a99';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.x,t.y,27,0,TAU);ctx.stroke()}
 if(t.flash>0){const a=Math.min(1,t.flash/.12)*.55;ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(255,255,255,${a})`;ctx.beginPath();ctx.arc(t.x,t.y,t.boss?30:20,0,TAU);ctx.fill();ctx.restore()}
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
let terrainCache=null;
function buildTerrainCache(){
 const c=document.createElement('canvas');c.width=world.w;c.height=world.h;const x=c.getContext('2d');
 const ground=x.createLinearGradient(0,0,world.w,world.h);ground.addColorStop(0,'#59674a');ground.addColorStop(.48,'#40543b');ground.addColorStop(1,'#283b2e');x.fillStyle=ground;x.fillRect(0,0,world.w,world.h);
 // Layered soil, worn grass and scattered battlefield debris.
 for(let i=0;i<520;i++){const px=(i*197.31+Math.sin(i*2.1)*37)%world.w,py=(i*113.73+Math.cos(i*1.7)*29)%world.h,rx=7+(i*17%39),ry=3+(i*11%15);x.globalAlpha=.045+(i%5)*.018;x.fillStyle=i%4===0?'#b2ad7a':i%3===0?'#17271e':'#8b9870';x.beginPath();x.ellipse(px,py,rx,ry,(i*.71)%Math.PI,0,TAU);x.fill();}
 x.globalAlpha=1;
 // Muddy road network with shoulders, worn wheel lanes and broken center markings.
 x.save();x.lineCap='round';x.lineJoin='round';
 const road=(pts,width)=>{x.beginPath();pts.forEach(([px,py],i)=>i?x.lineTo(px,py):x.moveTo(px,py));x.strokeStyle='#1d2925';x.lineWidth=width+22;x.stroke();x.strokeStyle='#55594d';x.lineWidth=width;x.stroke();x.strokeStyle='#777765';x.globalAlpha=.35;x.lineWidth=2;x.stroke();x.globalAlpha=1;x.strokeStyle='#a99e78';x.lineWidth=2;x.setLineDash([30,28]);x.stroke();x.setLineDash([]);};
 road([[-80,700],[300,650],[620,560],[930,465],[1570,330]],92);
 road([[180,-60],[330,220],[520,430],[760,610],[1060,1060]],56);
 x.restore();
 // Shell craters, scorched patches and tank-track impressions.
 for(let i=0;i<34;i++){const px=(i*317+145)%world.w,py=(i*191+83)%world.h,r=12+(i*7%25);const g=x.createRadialGradient(px-r*.2,py-r*.2,2,px,py,r);g.addColorStop(0,'#18251f');g.addColorStop(.62,'#30392d');g.addColorStop(1,'#8a8060');x.globalAlpha=.38;x.fillStyle=g;x.beginPath();x.ellipse(px,py,r,r*.62,(i*.53)%Math.PI,0,TAU);x.fill();x.globalAlpha=1;}
 for(let i=0;i<26;i++){const px=(i*173+40)%world.w,py=(i*239+70)%world.h;x.save();x.translate(px,py);x.rotate((i*.41)%Math.PI);x.globalAlpha=.16;x.fillStyle='#101a15';x.fillRect(-34,-11,68,5);x.fillRect(-34,7,68,5);x.restore();}
 // Clumps of scrub and small stones.
 for(let i=0;i<95;i++){const px=(i*151.7+23)%world.w,py=(i*227.9+91)%world.h;x.fillStyle='#202f23';x.globalAlpha=.45;x.beginPath();x.arc(px,py,4+i%7,0,TAU);x.fill();x.fillStyle='#87906a';x.globalAlpha=.32;x.beginPath();x.arc(px-3,py-2,2+i%3,0,TAU);x.fill();}
 x.globalAlpha=1;return c;
}

function drawBattleProps(){
 if(!tankAtlas.complete||!tankAtlas.naturalWidth)return;
 const cols=4,cellW=tankAtlas.naturalWidth/cols,cellH=tankAtlas.naturalHeight/4;
 // Decorative atlas props are placed as a readable battlefield composition, away from mission spawn lanes.
 const props=[
  [8,250,270,190,132,-.08],[9,1030,220,205,142,.04],[10,565,785,150,105,.12],
  [11,1260,430,118,98,-.18],[12,1150,735,128,116,.1],[13,80,765,210,150,-.05],
  [14,760,185,150,92,.16],[15,1320,820,150,116,-.12]
 ];
 for(const [i,x,y,w,h,rot] of props){
  const sx=(i%cols)*cellW,sy=Math.floor(i/cols)*cellH;
  ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate(rot);
  ctx.fillStyle='#0b120dbb';ctx.beginPath();ctx.ellipse(0,h*.27,w*.52,h*.22,0,0,TAU);ctx.fill();
  ctx.shadowColor='#080d09';ctx.shadowBlur=15;ctx.shadowOffsetY=9;
  ctx.drawImage(tankAtlas,sx,sy,cellW,cellH,-w/2,-h/2,w,h);
  ctx.restore();
 }
}
function draw(){ctx.clearRect(0,0,W,H);const scale=Math.min(W/900,H/600);cam.scale=scale;const viewW=W/scale,viewH=H/scale;cam.x=clamp(player?player.x-viewW/2:world.w/2-viewW/2,0,world.w-viewW);cam.y=clamp(player?player.y-viewH/2:world.h/2-viewH/2,0,world.h-viewH);ctx.save();ctx.scale(scale,scale);if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);ctx.translate(-cam.x,-cam.y);if(!terrainCache)terrainCache=buildTerrainCache();ctx.drawImage(terrainCache,0,0);drawBattleProps();
 ctx.fillStyle='#4a5548';ctx.fillRect(0,480,world.w,54);ctx.fillStyle='#68715c';ctx.fillRect(0,480,world.w,2);ctx.fillRect(0,532,world.w,2);for(let x=0;x<world.w;x+=60){ctx.fillStyle='#8c9275';ctx.globalAlpha=.3;ctx.fillRect(x,505,27,2)}ctx.globalAlpha=1;
 for(const o of obstacles){ctx.fillStyle='#11181188';ctx.fillRect(o.x+6,o.y+8,o.w,o.h);ctx.fillStyle=o.type==='rock'?'#596056':o.type==='crate'?'#806447':'#39463b';ctx.fillRect(o.x,o.y,o.w,o.h);ctx.fillStyle='#758071';ctx.globalAlpha=.35;ctx.fillRect(o.x+5,o.y+5,o.w-10,5);ctx.globalAlpha=1;ctx.strokeStyle='#9aa58a55';ctx.strokeRect(o.x,o.y,o.w,o.h);if(o.type==='bunker'){ctx.fillStyle='#242e27';for(let x=o.x+12;x<o.x+o.w-5;x+=22)ctx.fillRect(x,o.y+o.h/2-4,12,8)}}
 for(const item of pickups){if(item.active){const def=window.ITEM_DEFS[item.type];ctx.save();ctx.translate(item.x,item.y);ctx.fillStyle=def.color+'33';ctx.beginPath();ctx.arc(0,0,19+Math.sin(elapsed*4)*2,0,TAU);ctx.fill();ctx.strokeStyle=def.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,13,0,TAU);ctx.stroke();ctx.fillStyle=def.color;ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(def.icon,0,1);ctx.restore();}}
 if(player){for(const e of enemies)drawTank(e,true);drawTank(player,false)}for(const b of bullets){ctx.strokeStyle=b.owner==='enemy'?'#ff956a99':'#f5e7a199';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.px??b.x,b.py??b.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.fillStyle=b.owner==='enemy'?'#ff956a':'#f5e7a1';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(b.x,b.y,4,0,TAU);ctx.fill();ctx.shadowBlur=0}for(const p of particles){if(p.ring){const t=1-p.life/p.max;ctx.globalAlpha=(1-t)*.6;ctx.strokeStyle=p.color;ctx.lineWidth=3*(1-t)+1;ctx.beginPath();ctx.arc(p.x,p.y,p.size*t,0,TAU);ctx.stroke()}else{ctx.globalAlpha=clamp(p.life/(p.max||.75),0,1)*(p.smoke?.55:1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(p.smoke?1.25:1),0,TAU);ctx.fill()}}ctx.globalAlpha=1;ctx.restore();if(player&&player.hp/player.maxHp<.35){const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.2,W/2,H/2,Math.max(W,H)*.72);g.addColorStop(0,'rgba(30,0,0,0)');g.addColorStop(1,`rgba(65,8,5,${.48*(1-player.hp/player.maxHp/.35)})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}}
function loop(now){if(!running||paused)return;const dt=Math.min(Math.max((now-last)/1000,0),.025);last=now;if(!gameOver)update(dt);draw();if(running&&!paused)requestAnimationFrame(loop)}
function screenPos(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
window.addEventListener('pointerdown',()=>window.SFAudio.unlock(),{once:true});window.addEventListener('keydown',()=>window.SFAudio.unlock(),{once:true});
canvas.addEventListener('pointermove',e=>{const p=screenPos(e);pointer.x=p.x;pointer.y=p.y;if(e.pointerType==='mouse')pointer.active=true;if(player){const w=screenToWorld(p.x,p.y);const c=document.querySelector('.crosshair');c.style.left=p.x+'px';c.style.top=p.y+'px'}});canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){pointer.down=true;pointer.active=true;canvas.setPointerCapture(e.pointerId)}});window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')pointer.down=false});window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault()});window.addEventListener('keyup',e=>keys[e.code]=false);
function bindStick(id,target){const el=document.getElementById(id),base=el.querySelector('.stick-base'),knob=el.querySelector('.stick-knob');let pid=null;function set(e){const r=base.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.32,l=Math.hypot(dx,dy),k=Math.min(1,max/(l||1));target.x=dx*k/max;target.y=dy*k/max;knob.style.left=`calc(50% + ${dx*k}px)`;knob.style.top=`calc(50% + ${dy*k}px)`}el.addEventListener('pointerdown',e=>{pid=e.pointerId;el.setPointerCapture(pid);set(e)});el.addEventListener('pointermove',e=>{if(e.pointerId===pid)set(e)});const end=e=>{if(e.pointerId===pid){pid=null;target.x=0;target.y=0;knob.style.left='50%';knob.style.top='50%'}};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)}bindStick('moveStick',moveInput);bindStick('aimStick',aimInput);const fb=document.getElementById('fireBtn');fb.addEventListener('pointerdown',e=>{fireHeld=true;fb.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>fb.addEventListener(ev,()=>fireHeld=false));
if(ui.mute){ui.mute.textContent=window.SFAudio.isMuted()?'✕':'♪';ui.mute.addEventListener('click',()=>{window.SFAudio.click();const muted=!window.SFAudio.isMuted();window.SFAudio.setMuted(muted);ui.mute.textContent=muted?'✕':'♪';});}
ui.start.addEventListener('click',()=>{window.SFAudio.unlock();window.SFAudio.click();renderLevelSelect();ui.levelSelect.classList.remove('hidden');ui.banner.classList.add('hidden')});
ui.levelBack.addEventListener('click',()=>{window.SFAudio.click();ui.levelSelect.classList.add('hidden');ui.banner.classList.remove('hidden')});
ui.retry.addEventListener('click',()=>{if(upgradePending){const u=readUpgrades();u.damage=Math.min(5,u.damage+1);localStorage.setItem('sf_upgrades',JSON.stringify(u));upgradePending=false;}if(ui.upgradePick)ui.upgradePick.classList.add('hidden');window.SFAudio.unlock();start()});ui.pause.addEventListener('click',()=>{if(!running)return;window.SFAudio.click();paused=true;ui.pauseOverlay.classList.remove('hidden')});ui.resume.addEventListener('click',()=>{window.SFAudio.click();paused=false;ui.pauseOverlay.classList.add('hidden');last=performance.now();requestAnimationFrame(loop)});window.SFRender={drawTank,drawBattleProps,roundRect,TAU,get elapsed(){return elapsed}};
 renderLevelSelect();renderAchievements();if(ui.upgradePick)ui.upgradePick.classList.add('hidden');draw();
})();
