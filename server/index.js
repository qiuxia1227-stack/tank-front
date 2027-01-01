'use strict';
const http=require('node:http');const crypto=require('node:crypto');const {WebSocketServer}=require('ws');const {RoomManager}=require('./room-manager');const {validInput,validName}=require('./validation');
const PORT=Number(process.env.PORT)||3000,HOST=process.env.HOST||'0.0.0.0';const manager=new RoomManager();const server=http.createServer((req,res)=>{if(req.url==='/health'){res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({ok:true,rooms:manager.rooms.size}));return;}res.writeHead(200,{'content-type':'text/plain; charset=utf-8'});res.end('Steel Frontier multiplayer server is running.');});
const wss=new WebSocketServer({server,maxPayload:8192,perMessageDeflate:false});const send=(ws,obj)=>{if(ws.readyState===1)ws.send(JSON.stringify(obj));};
function fail(ws,message){send(ws,{type:'error',message});}
wss.on('connection',ws=>{let room=null,player=null,rateWindow=Date.now(),messages=0;ws.on('error',()=>{});ws.on('message',raw=>{if(raw.length>8192){ws.close(1009,'message too large');return;}const now=Date.now();if(now-rateWindow>1000){rateWindow=now;messages=0;}if(++messages>45){fail(ws,'操作过于频繁，请稍后再试');return;}let m;try{m=JSON.parse(raw.toString());}catch{return fail(ws,'消息格式无效');}try{
 if(m.type==='create'){if(room)throw Error('你已经在房间中');const result=manager.create(ws,m.name);room=result.room;player=result.player;player.token=crypto.randomBytes(18).toString('hex');send(ws,{type:'created',playerId:player.id,token:player.token,room:room.lobbyState()});return;}
 if(m.type==='join'){if(room)throw Error('你已经在房间中');const result=manager.join(m.code,ws,m.name);room=result.room;player=result.player;player.token=crypto.randomBytes(18).toString('hex');send(ws,{type:'joined',playerId:player.id,token:player.token,room:room.lobbyState()});return;}
 if(m.type==='reconnect'){if(room)throw Error('当前连接已加入房间');const result=manager.reconnect(m.code,m.token,ws);room=result.room;player=result.player;send(ws,{type:'reconnected',playerId:player.id,token:player.token,room:room.lobbyState(),state:room.phase==='battle'||room.phase==='victory'||room.phase==='defeat'?room.snapshot():null});if(room.phase==='lobby')room.broadcast({type:'lobby',room:room.lobbyState()});return;}
 if(m.type==='start'){if(!room||!player)throw Error('尚未加入房间');room.start(player.id);return;}
 if(m.type==='input'){if(!room||!player||room.phase!=='battle')return;if(!validInput(m))throw Error('操作数据无效');if(m.sequence<=player.lastSeq)return;room.acceptInput(player,m);return;}
 if(m.type==='leave'){if(room&&player){if(player.reconnectTimer)clearTimeout(player.reconnectTimer);room.removePlayer(player.id);manager.removeIfEmpty(room);room=null;player=null;}send(ws,{type:'left'});return;}
 }catch(e){fail(ws,e.message||'请求失败');}});
 ws.on('close',()=>{if(room&&player){player.connected=false;player.input={moveX:0,moveY:0,aimX:0,aimY:0,fire:false};if(room.phase==='lobby')room.broadcast({type:'lobby',room:room.lobbyState()});const r=room,p=player;p.reconnectTimer=setTimeout(()=>{r.removePlayer(p.id);manager.removeIfEmpty(r);},15000);p.reconnectTimer.unref?.();}});
});
setInterval(()=>{for(const room of manager.rooms.values()){room.step(1/25);if(room.phase==='battle'||room.phase==='victory'||room.phase==='defeat')room.broadcast({type:'state',state:room.snapshot()});}},40).unref();
server.listen(PORT,HOST,()=>console.log(`Steel Frontier multiplayer listening on ${HOST}:${PORT}`));
process.on('SIGTERM',()=>{for(const r of manager.rooms.values())r.stop();server.close(()=>process.exit(0));});
