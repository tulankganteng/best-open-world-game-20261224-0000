// Procedural WebAudio: birds, rain, river, gamelan plucks, UI. No assets.
window.KAudio=(()=>{let ctx=null,master,muted=false,rainGain,riverGain;
function init(){if(ctx)return;try{ctx=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return}
master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination);
const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=buf.getChannelData(0);
for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
function noise(freq,q,g0){const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;
const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
const g=ctx.createGain();g.gain.value=g0;s.connect(f);f.connect(g);g.connect(master);s.start();return g}
rainGain=noise(1800,.4,0);riverGain=noise(500,.8,0);}
function tone(f,t0,dur,type,vol,slide){if(!ctx||muted)return;const o=ctx.createOscillator(),g=ctx.createGain();
o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+dur);
g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.015);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
o.connect(g);g.connect(master);o.start(t0);o.stop(t0+dur+.05)}
function bird(){if(!ctx||muted)return;const t=ctx.currentTime,f=2200+Math.random()*1400;
tone(f,t,.16,'sine',.05,f*1.35);tone(f*1.2,t+.18,.12,'sine',.04,f*.9)}
function pluck(n){if(!ctx||muted)return;const scale=[262,294,330,392,440,524,587,659];
tone(scale[n%scale.length],ctx.currentTime,1.4,'triangle',.09);tone(scale[n%scale.length]*2,ctx.currentTime,.5,'sine',.025)}
let birdT=0,gamT=0;
function update(dt,state){if(!ctx)return;const t=ctx.currentTime;
rainGain.gain.setTargetAtTime(muted?0:state.rain*.14,t,.4);
riverGain.gain.setTargetAtTime(muted?0:state.river*.10,t,.4);
birdT-=dt;if(birdT<0){birdT=1.5+Math.random()*4;if(state.day>0.25&&state.rain<.3)bird()}
gamT-=dt;if(gamT<0){gamT=1.1+Math.random()*1.6;if(state.day<0.3)pluck((Math.random()*8)|0)}}
return{init,update,
toggleMute(){muted=!muted;if(master)master.gain.value=muted?0:.5;return muted},
blip(){if(ctx)tone(660,ctx.currentTime,.12,'triangle',.08,880)},
coin(){if(!ctx)return;const t=ctx.currentTime;tone(988,t,.1,'square',.04);tone(1319,t+.09,.22,'square',.04)},
splash(){if(ctx)tone(300,ctx.currentTime,.35,'sine',.10,90)},
pop(){if(ctx)tone(520,ctx.currentTime,.14,'sine',.09,940)},
quest(){if(!ctx)return;const t=ctx.currentTime;[392,523,659,784].forEach((f,i)=>tone(f,t+i*.13,.5,'triangle',.09))},
lantern(){if(!ctx)return;const t=ctx.currentTime;[659,880,1175].forEach((f,i)=>tone(f,t+i*.1,.7,'sine',.07))},
festival(){if(!ctx)return;const t=ctx.currentTime;for(let i=0;i<16;i++)setTimeout(()=>pluck(i*2+((Math.random()*3)|0)),i*180)}}})();
