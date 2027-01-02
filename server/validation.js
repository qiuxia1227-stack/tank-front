'use strict';
const ROOM_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function validName(value){return typeof value==='string'&&value.trim().length>0&&Array.from(value.trim()).length<=16&&!/[<>\u0000-\u001f]/.test(value);}
function validInput(v){return !!v&&typeof v==='object'&&['moveX','moveY','aimX','aimY'].every(k=>Number.isFinite(v[k])&&Math.abs(v[k])<=1)&&typeof v.fire==='boolean'&&Number.isSafeInteger(v.sequence)&&v.sequence>=0;}
function makeCode(random=Math.random){let s='';for(let i=0;i<6;i++)s+=ROOM_ALPHABET[Math.floor(random()*ROOM_ALPHABET.length)];return s;}
module.exports={validName,validInput,makeCode};
