'use strict';
const {GameRoom}=require('./simulation');
const {makeCode,validName}=require('./validation');
class RoomManager{
 constructor({maxRooms=100,maxPlayers=4,random=Math.random}={}){this.rooms=new Map();this.maxRooms=maxRooms;this.maxPlayers=maxPlayers;this.random=random;}
 create(ws,name,mode='coop'){if(this.rooms.size>=this.maxRooms)throw Error('服务器房间数量已达上限');if(!validName(name))throw Error('昵称须为1–16个字符');if(mode!=='coop'&&mode!=='pvp')mode='coop';let code;do{code=makeCode(this.random)}while(this.rooms.has(code));const room=new GameRoom(code,this.maxPlayers,mode);this.rooms.set(code,room);const p=room.addPlayer(ws,name,true);return {room,player:p};}
 join(code,ws,name){code=String(code||'').trim().toUpperCase();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code))throw Error('房间码格式错误');const room=this.rooms.get(code);if(!room)throw Error('房间不存在');if(room.phase!=='lobby')throw Error('房间已经开始');if(room.players.size>=room.maxPlayers)throw Error('房间已满');if(!validName(name))throw Error('昵称须为1–16个字符');const player=room.addPlayer(ws,name,false);return {room,player};}
 quickJoin(ws,name){if(!validName(name))throw Error('昵称须为1–16个字符');for(const room of this.rooms.values()){if(room.mode==='pvp'&&room.phase==='lobby'&&room.players.size<room.maxPlayers){const player=room.addPlayer(ws,name,false);return {room,player,created:false};}}const result=this.create(ws,name,'pvp');result.created=true;return result;}
 reconnect(code,token,ws){code=String(code||'').trim().toUpperCase();const room=this.rooms.get(code);if(!room)throw Error('房间不存在');const player=[...room.players.values()].find(p=>p.token===token&&!p.connected);if(!player)throw Error('重连凭证无效或已过期');if(player.reconnectTimer)clearTimeout(player.reconnectTimer);player.reconnectTimer=null;player.ws=ws;player.connected=true;player.lastSeq=-1;player.input={moveX:0,moveY:0,aimX:0,aimY:0,fire:false};player.lastMessage=Date.now();return {room,player};}
 removeIfEmpty(room){if(room.players.size===0){room.stop();this.rooms.delete(room.code);}}
}
module.exports={RoomManager};
