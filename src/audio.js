'use strict';
/* Copyright-free synthesized effects. Audio starts only after a user gesture. */
window.SFAudio = (() => {
 let ctx=null, master=null, ambient=null, enabled=true, started=false, muted=localStorage.getItem('sf_muted')==='1';let musicBass=null,musicPulse=null;
 function init(){
  if(!enabled) return false;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC) return false;
  if(!ctx){ctx=new AC();master=ctx.createGain();master.gain.value=muted?0:.22;master.connect(ctx.destination);}
  if(ctx.state==='suspended') ctx.resume();
  if(!started){started=true; startAmbient();}
  return true;
 }
 function tone(freq,dur,type='square',gain=.18,endFreq=null){
  if(!init())return;
  const now=ctx.currentTime,osc=ctx.createOscillator(),g=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,now);
  if(endFreq!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),now+dur);
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(gain,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+dur);
  osc.connect(g);g.connect(master);osc.start(now);osc.stop(now+dur+.02);
 }
 function noise(dur=.12,gain=.12,filter=900){
  if(!init())return;
  const length=Math.max(1,Math.floor(ctx.sampleRate*dur)),buf=ctx.createBuffer(1,length,ctx.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<length;i++)d[i]=(Math.random()*2-1)*(1-i/length);
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),now=ctx.currentTime;
  src.buffer=buf;f.type='lowpass';f.frequency.value=filter;g.gain.setValueAtTime(gain,now);g.gain.exponentialRampToValueAtTime(.0001,now+dur);
  src.connect(f);f.connect(g);g.connect(master);src.start(now);
 }
 function startAmbient(){
  if(!ctx||ambient)return;
  const osc=ctx.createOscillator(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();
  osc.type='sawtooth';osc.frequency.value=48;g.gain.value=.012;lfo.frequency.value=.17;lg.gain.value=5;
  lfo.connect(lg);lg.connect(osc.frequency);osc.connect(g);g.connect(master);osc.start();lfo.start();
  const bass=ctx.createOscillator(),bg=ctx.createGain(),pulse=ctx.createOscillator(),pg=ctx.createGain();bass.type='triangle';bass.frequency.value=55;bg.gain.value=.012;pulse.type='sine';pulse.frequency.value=27.5;pg.gain.value=.006;bass.connect(bg);bg.connect(master);pulse.connect(pg);pg.connect(master);bass.start();pulse.start();musicBass=bass;musicPulse=pulse;ambient={osc,lfo};
 }
 const api={
  unlock(){init();},
  setMuted(value){muted=!!value;localStorage.setItem('sf_muted',muted?'1':'0');if(master)master.gain.value=muted?0:.22;},
  isMuted(){return muted;},
  fire(){tone(170,.09,'sawtooth',.12,65);noise(.045,.045,1800);},
  track(){noise(.075,.025,240);tone(58,.07,'triangle',.018,42);},
  hit(){tone(420,.07,'triangle',.11,160);noise(.06,.08,1300);},
  explosion(){noise(.34,.22,480);tone(95,.32,'sawtooth',.15,32);},
  pickup(){tone(520,.08,'sine',.12,760);tone(760,.12,'sine',.1,1040);},
  click(){tone(340,.045,'square',.07,440);},
  win(){tone(440,.15,'sine',.13,660);setTimeout(()=>tone(660,.2,'sine',.13,880),150);},
  lose(){tone(240,.25,'triangle',.14,100);setTimeout(()=>tone(120,.32,'sawtooth',.12,55),180);}
 };
 return api;
})();
