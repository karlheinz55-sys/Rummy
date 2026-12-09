// bsfx.js – realistic, loud Battleships sounds, synthesised with WebAudio (no sound files).
// Each sound is a function (ac, t) that builds its nodes on AudioContext `ac` starting at time t.
// Works on a live AudioContext (via FX.raw) and on an OfflineAudioContext (to render previews).
// Everything goes through one bus per context: dry + room reverb → limiter-style compressor → make-up gain.

const cache=new WeakMap();
function kit(ac){
  let k=cache.get(ac); if(k) return k;
  const sr=ac.sampleRate, mk=(sec,fill,ch=1)=>{ const b=ac.createBuffer(ch,Math.floor(sr*sec),sr); for(let c=0;c<ch;c++) fill(b.getChannelData(c),c); return b; };
  const white=mk(3,d=>{ for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; });
  const brown=mk(4,d=>{ let l=0; for(let i=0;i<d.length;i++){ l=(l+.02*(Math.random()*2-1))/1.02; d[i]=l*3.5; } });
  const pink=mk(3,d=>{ let b0=0,b1=0,b2=0; for(let i=0;i<d.length;i++){ const w=Math.random()*2-1; b0=.99765*b0+w*.099046; b1=.963*b1+w*.2965164; b2=.57*b2+w*1.0526913; d[i]=(b0+b1+b2+w*.1848)*.16; } });
  // big open-air reverb: 2.8 s of decaying noise, darker at the end
  const ir=mk(2.8,(d,c)=>{ let lp=0; for(let i=0;i<d.length;i++){ const t=i/d.length, w=Math.random()*2-1; lp+= (w-lp)*(.9-.75*t); d[i]=lp*Math.pow(1-t,2.6)*(c?1:.92); } },2);
  // output chain
  const comp=ac.createDynamicsCompressor(); comp.threshold.value=-16; comp.knee.value=4; comp.ratio.value=10; comp.attack.value=.002; comp.release.value=.35;
  const make=ac.createGain(); make.gain.value=1.9; comp.connect(make);
  // soft clipper as a last-stage limiter: loud but never harsh digital clipping
  const lim=ac.createWaveShaper(), lc=new Float32Array(2048); for(let i=0;i<2048;i++){ const x=i/1023.5-1; lc[i]=Math.tanh(x*1.6)/Math.tanh(1.6)*.94; } lim.curve=lc; lim.oversample='2x';
  const pre=ac.createGain(); pre.gain.value=1/1.6*1.2; make.connect(pre); pre.connect(lim); lim.connect(ac.destination);
  const dry=ac.createGain(); dry.gain.value=1; dry.connect(comp);
  const verb=ac.createConvolver(); verb.buffer=ir; const wet=ac.createGain(); wet.gain.value=.9; verb.connect(wet); wet.connect(comp);
  const curve=new Float32Array(1024); for(let i=0;i<1024;i++){ const x=i/511.5-1; curve[i]=Math.tanh(x*2.6)/Math.tanh(2.6); }
  k={white,brown,pink,dry,verb,curve}; cache.set(ac,k); return k;
}
// ---- building blocks
function out(ac,node,send=.3){ const k=kit(ac); node.connect(k.dry); if(send){ const s=ac.createGain(); s.gain.value=send; node.connect(s); s.connect(k.verb); } }
function env(ac,t,peak,a,dcy,curve=4){ const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a); g.gain.setTargetAtTime(0.0001,t+a,dcy/curve); return g; }
function noise(ac,buf,t,dur,{rate=1}={}){ const s=ac.createBufferSource(); s.buffer=buf; s.playbackRate.value=rate; s.loop=true; s.start(t,Math.random()*(buf.duration-.1)); s.stop(t+dur); return s; }
function filt(ac,type,f,q=.7){ const b=ac.createBiquadFilter(); b.type=type; b.frequency.value=f; b.Q.value=q; return b; }
function osc(ac,type,f,t,dur){ const o=ac.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); o.start(t); o.stop(t+dur); return o; }
function chain(...n){ for(let i=0;i<n.length-1;i++) n[i].connect(n[i+1]); return n[n.length-1]; }
const R=(a,b)=>a+Math.random()*(b-a);

// one rising bubble "blip" (a real bubble's pitch goes up as it rises)
function bubble(ac,t,f,vol,send=.25){ const o=osc(ac,'sine',f,t,.12); o.frequency.exponentialRampToValueAtTime(f*R(2,3),t+R(.04,.09)); out(ac,chain(o,env(ac,t,vol,.004,.07)),send); }

// ---- the explosion everything else is built on
function explosion(ac,t,size=1){ const k=kit(ac);
  // crack of the detonation
  out(ac,chain(noise(ac,k.white,t,.12),filt(ac,'highpass',1800,.5),env(ac,t,.9*size,.001,.05)),.4);
  // fireball: brown noise through a closing low-pass and soft clipping for grit
  const lp=filt(ac,'lowpass',4200,.9); lp.frequency.setValueAtTime(4200,t); lp.frequency.exponentialRampToValueAtTime(900,t+.25); lp.frequency.exponentialRampToValueAtTime(110,t+1.6*size);
  const sh=ac.createWaveShaper(); sh.curve=kit(ac).curve;
  out(ac,chain(noise(ac,k.brown,t,2.6*size),lp,env(ac,t,1.2*size,.006,1.1*size,3),sh,filt(ac,'lowpass',2600,.5)),.55);
  // pressure-wave thump in the chest
  const sub=osc(ac,'sine',78,t,1.6); sub.frequency.exponentialRampToValueAtTime(26,t+.9);
  out(ac,chain(sub,env(ac,t,1.3*size,.004,.7*size,3)),.15);
  const sub2=osc(ac,'triangle',52,t,1); sub2.frequency.exponentialRampToValueAtTime(30,t+.6); out(ac,chain(sub2,env(ac,t,.6*size,.01,.5,3)),.1);
  // long rumble rolling away
  out(ac,chain(noise(ac,k.brown,t+.15,4*size,{rate:.5}),filt(ac,'lowpass',170,.8),env(ac,t+.15,.8*size,.25,1.9*size,3)),.7);
  // debris and crackle
  const n=Math.round(18*size); for(let i=0;i<n;i++){ const at=t+R(.12,1.9*size), f=R(900,4500);
    out(ac,chain(noise(ac,k.white,at,.05),filt(ac,'bandpass',f,R(2,6)),env(ac,at,R(.08,.3)*size*(1-(at-t)/(2.2*size)+.15),.001,R(.01,.04))),.3); }
}
// water thrown up by an explosion falling back
function rainback(ac,t,len=1.6,vol=.5){ const k=kit(ac);
  const bp=filt(ac,'bandpass',2600,.6); bp.frequency.setValueAtTime(1500,t); bp.frequency.linearRampToValueAtTime(3800,t+len);
  out(ac,chain(noise(ac,k.pink,t,len+.6),bp,env(ac,t,vol,.25,len*.55,3)),.4);
  for(let i=0;i<Math.round(30*len);i++) bubble(ac,t+R(0,len),R(700,2600),R(.03,.12),.2); }

export const SOUNDS={
  // falling bomb: whistle that drops in pitch and swells as it comes closer, with rushing air
  bomb(ac,t){ const k=kit(ac), D=.74;
    const lfo=osc(ac,'sine',7,t,D+.1), lg=ac.createGain(); lg.gain.value=14; lfo.connect(lg);
    [[1,'sine',.22],[1.007,'sine',.1],[2.01,'sine',.03]].forEach(([m,type,v])=>{ const o=osc(ac,type,1900*m,t,D+.05); o.frequency.setValueAtTime(1900*m,t); o.frequency.exponentialRampToValueAtTime(420*m,t+D); lg.connect(o.frequency);
      const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v*.25,t+.12); g.gain.exponentialRampToValueAtTime(v,t+D-.06); g.gain.exponentialRampToValueAtTime(0.0001,t+D+.02); out(ac,chain(o,g),.35); });
    const bp=filt(ac,'bandpass',3200,1.4); bp.frequency.setValueAtTime(3200,t); bp.frequency.exponentialRampToValueAtTime(800,t+D);
    const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(.35,t+D-.04); g.gain.exponentialRampToValueAtTime(0.0001,t+D+.02);
    out(ac,chain(noise(ac,k.pink,t,D+.05),bp,g),.3);
    // distant "thoom" of the release
    out(ac,chain(noise(ac,k.brown,t,.6),filt(ac,'lowpass',220),env(ac,t,.35,.01,.3)),.8); },
  // bomb hits the water and misses
  splash(ac,t){ const k=kit(ac);
    const s=osc(ac,'sine',150,t,.5); s.frequency.exponentialRampToValueAtTime(45,t+.3); out(ac,chain(s,env(ac,t,1,.003,.22,3)),.2);
    out(ac,chain(noise(ac,k.brown,t,.6),filt(ac,'lowpass',500),env(ac,t,.9,.004,.25)),.3);
    const bp=filt(ac,'bandpass',900,.55); bp.frequency.setValueAtTime(700,t); bp.frequency.exponentialRampToValueAtTime(3200,t+.18); bp.frequency.exponentialRampToValueAtTime(1200,t+1.2);
    out(ac,chain(noise(ac,k.white,t,1.6),bp,env(ac,t,1.1,.015,.6,3)),.45);
    out(ac,chain(noise(ac,k.white,t+.05,1.6),filt(ac,'highpass',4500),env(ac,t+.05,.35,.05,.6,3)),.3);
    rainback(ac,t+.35,1.3,.55); },
  // bomb hits a ship: explosion plus steel being torn
  blast(ac,t){ explosion(ac,t,1.05);
    [197,511,839,1290,1760].forEach((f,i)=>{ const o=osc(ac,'sine',f*R(.98,1.02),t,1.6); out(ac,chain(o,env(ac,t+.01,.16/(i*.6+1),.003,.9-i*.1,3)),.5); });
    rainback(ac,t+.5,1.1,.3); },
  // the ship's magazine goes up: three explosions and burning
  kaboom(ac,t){ explosion(ac,t,1.25); explosion(ac,t+.45,.85); explosion(ac,t+.9,1.1);
    const k=kit(ac); for(let i=0;i<40;i++){ const at=t+R(.3,2.6); out(ac,chain(noise(ac,k.white,at,.03),filt(ac,'bandpass',R(1500,5000),3),env(ac,at,R(.05,.18),.001,.012)),.2); }
    out(ac,chain(noise(ac,k.pink,t+.2,2.8),filt(ac,'bandpass',600,.5),env(ac,t+.2,.25,.3,1.4,3)),.4); },
  // going under: groaning steel, water rushing in, a last boiler boom, bubbles
  sink(ac,t){ const k=kit(ac);
    [[62,.3],[87,.22]].forEach(([f,v],j)=>{ const o=osc(ac,'sawtooth',f,t+j*.3,2.8); const steps=12; for(let i=1;i<=steps;i++) o.frequency.linearRampToValueAtTime(f*R(.82,1.25),t+j*.3+i*.22);
      const bp=filt(ac,'bandpass',420,9); for(let i=1;i<=steps;i++) bp.frequency.linearRampToValueAtTime(R(260,700),t+j*.3+i*.22);
      const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t+j*.3); g.gain.exponentialRampToValueAtTime(v,t+j*.3+.4); g.gain.setValueAtTime(v,t+j*.3+1.8); g.gain.exponentialRampToValueAtTime(0.0001,t+j*.3+2.6);
      out(ac,chain(o,bp,g),.6); });
    out(ac,chain(noise(ac,k.brown,t+.2,3.5),filt(ac,'lowpass',700,.6),env(ac,t+.2,.9,.9,1.4,3)),.5);
    out(ac,chain(noise(ac,k.pink,t+.4,3),filt(ac,'bandpass',1100,.6),env(ac,t+.4,.35,.7,1.2,3)),.4);
    const b=osc(ac,'sine',55,t+1.5,1.4); b.frequency.exponentialRampToValueAtTime(24,t+2.4); out(ac,chain(b,env(ac,t+1.5,1.1,.01,.7,3)),.3);
    for(let i=0;i<34;i++) bubble(ac,t+R(.4,3.6),R(140,650),R(.12,.35),.35); },
  // fleet ready
  sonar(ac,t){ [0,.9].forEach((d,j)=>{ const o=osc(ac,'sine',1046,t+d,1.4); out(ac,chain(o,env(ac,t+d,j?.12:.3,.005,.6,3)),.9); }); },
};
export const LEN={bomb:.8,splash:2.4,blast:3.5,kaboom:4.5,sink:4.2,sonar:2.4};
