// fx.js – shared animation + sound helpers for the tablet (board.html, index.html card games). Classic script: sets window.FX.
// No audio files: every sound is synthesised with WebAudio. Sounds only play where FX.on is true (the tablet),
// and only after the first tap on the page (browsers block audio until then). Mute is remembered per device.
//
// Quick use from a game module (always guard with `const FX=globalThis.FX` – modules also run in node tests):
//   FX.play('dice')                      play a sound now          (names: see SOUNDS below)
//   FX.later('buy')                      play once tokens/dice have finished moving
//   FX.dice(id, rollKey, [3,5], size)    HTML for 3D dice; tumbles (with sound) once per new rollKey
//   FX.pos(id, target|[waypoints], {n:40,key}) square to DRAW a token on; walks one square at a time
//   FX.moved(id)                         {at,from,to} of the token's last step (for a slide/hop animation)
//   FX.lines(id, logArray)               log lines that are new since the last call ([] the first time)
//   FX.recent(id, value, ms)             {prev,value,age} if value changed less than ms ago, else null
//   FX.busy()                            true while dice tumble / tokens walk / queued sounds wait (bots wait for it)
//   FX.addBusy(fn)                       also count as busy while fn() is true (a game's own animations)
// board.html calls FX.setRender(render) once and FX.setup(on) each render (on = tablet showing an FX game).
(function(){
  if(typeof window==='undefined') return;
  const FX=window.FX={on:false};
  let ctx=null, master=null, muted=false, renderFn=null;
  try{ muted=localStorage.getItem('fxMuted')==='1'; }catch{}
  const now=()=>performance.now();

  /* ---------------- audio ---------------- */
  // iPhone/iPad: WebAudio is silenced by the side/silent switch unless the page says it plays media ("playback"),
  // and a tiny silent <audio> started on a tap does the same on older iOS. Also 'interrupted' (another app,
  // the keep-awake video, a call) must be resumed, not only 'suspended'.
  let iosKick=null;
  function kickIOS(){ try{ if(navigator.audioSession&&navigator.audioSession.type!=='playback') navigator.audioSession.type='playback'; }catch{}
    try{ if(!iosKick){ iosKick=new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='); iosKick.setAttribute('playsinline',''); iosKick.loop=false; }
      const p=iosKick.play(); if(p&&p.catch) p.catch(()=>{}); }catch{} }
  const wake=()=>{ if(ctx&&ctx.state!=='running'&&ctx.state!=='closed'){ try{ const p=ctx.resume(); if(p&&p.catch) p.catch(()=>{}); }catch{} } };
  const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  // Called on every tap. Android Chrome / Samsung Internet only let audio start on a "real" gesture
  // (touchend/pointerup/click, not touchstart), so we try on all of them, resume, and play a silent buffer.
  function unlock(){ try{
    if(isIOS&&!muted) kickIOS();
    if(!ctx){ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
      ctx=new AC(); master=ctx.createGain(); master.gain.value=.55;
      // a short compressor keeps stacked sounds from clipping
      const comp=ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      ctx.onstatechange=()=>paintTap(); }
    wake();
    if(ctx.state!=='running'||!primed){ const b=ctx.createBuffer(1,1,ctx.sampleRate), src=ctx.createBufferSource(); src.buffer=b; src.connect(ctx.destination); src.start(0); primed=true; }
  }catch(e){ console.warn('fx unlock',e); } paintTap(); }
  let primed=false;
  ['pointerdown','pointerup','touchstart','touchend','mousedown','keydown','click'].forEach(e=>document.addEventListener(e,unlock,{capture:true,passive:true}));
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') wake(); });
  let noiseBuf=null;
  function noiseBuffer(){ if(noiseBuf) return noiseBuf; const n=ctx.sampleRate; noiseBuf=ctx.createBuffer(1,n,n); const d=noiseBuf.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; return noiseBuf; }
  function env(g,t,a,d,v){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+d); }
  function tone(f,dur,{type='sine',vol=.2,at=0,to=null,attack=.005}={}){ const t=ctx.currentTime+at, o=ctx.createOscillator(), g=ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(f,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+dur);
    env(g,t,attack,dur,vol); o.connect(g); g.connect(master); o.start(t); o.stop(t+attack+dur+.05); }
  function noise(dur,{vol=.2,at=0,freq=2000,q=1,type='bandpass',to=null}={}){ const t=ctx.currentTime+at, s=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain();
    s.buffer=noiseBuffer(); f.type=type; f.frequency.setValueAtTime(freq,t); if(to) f.frequency.exponentialRampToValueAtTime(to,t+dur); f.Q.value=q;
    env(g,t,.003,dur,vol); s.connect(f); f.connect(g); g.connect(master); s.start(t,Math.random()*.5); s.stop(t+dur+.05); }
  const knock=(at,vol=.35,f=180)=>{ tone(f,.09,{type:'triangle',vol,at,to:f*.6}); noise(.05,{vol:vol*.7,at,freq:1800,q:2}); };
  const SOUNDS={
    dice(){ for(let i=0;i<9;i++){ const at=i*.055+Math.random()*.03; noise(.03,{vol:.25,at,freq:2500+Math.random()*2500,q:3}); }
      knock(.62,.4,220); knock(.78,.25,260); knock(.9,.12,300); },
    step(){ tone(820,.06,{type:'triangle',vol:.16,to:520}); noise(.025,{vol:.08,freq:3500,q:4}); },
    hop(){ tone(500,.12,{type:'sine',vol:.15,to:900}); },
    buy(){ noise(.05,{vol:.2,freq:5000,q:2}); tone(1319,.25,{type:'square',vol:.08,at:.05}); tone(1976,.4,{type:'square',vol:.07,at:.12}); tone(2637,.3,{type:'sine',vol:.05,at:.12}); },
    cash(){ [0,.07,.14].forEach((at,k)=>{ tone(1568+k*200,.12,{type:'triangle',vol:.12,at}); noise(.03,{vol:.1,at,freq:6000,q:3}); }); },
    coins(){ [523,659,784,1047,1319].forEach((f,k)=>tone(f,.16,{type:'triangle',vol:.14,at:k*.07})); for(let k=0;k<6;k++) noise(.03,{vol:.07,at:.05+k*.06,freq:7000,q:4}); },
    pay(){ [784,622,494].forEach((f,k)=>tone(f,.16,{type:'triangle',vol:.14,at:k*.1})); },
    jail(){ for(let k=0;k<3;k++){ tone(660,.22,{type:'sawtooth',vol:.05,at:k*.46,to:880}); tone(880,.22,{type:'sawtooth',vol:.05,at:k*.46+.23,to:660}); } },
    card(){ noise(.28,{vol:.18,freq:800,to:5000,q:.8}); tone(1200,.08,{type:'sine',vol:.05,at:.22}); },
    build(){ [0,.16,.32].forEach(at=>knock(at,.35,320)); tone(1047,.2,{type:'triangle',vol:.08,at:.5}); },
    win(){ [[523,0],[659,.15],[784,.3],[1047,.45],[784,.65],[1047,.8]].forEach(([f,at])=>{ tone(f,.25,{type:'square',vol:.07,at}); tone(f/2,.25,{type:'triangle',vol:.1,at}); }); },
    lose(){ [392,370,349,330].forEach((f,k)=>tone(f,k===3?.7:.28,{type:'sawtooth',vol:.06,at:k*.3,to:k===3?260:null})); },
    turn(){ tone(880,.35,{type:'sine',vol:.12}); tone(1320,.45,{type:'sine',vol:.06,at:.08}); },
    click(){ tone(1500,.03,{type:'square',vol:.05}); },
    error(){ tone(220,.18,{type:'square',vol:.06}); tone(196,.25,{type:'square',vol:.06,at:.16}); },
    trade(){ tone(660,.12,{type:'triangle',vol:.12}); tone(990,.2,{type:'triangle',vol:.12,at:.12}); },
    place(){ tone(300,.08,{type:'sine',vol:.25,to:600}); noise(.03,{vol:.08,freq:2500}); },
    road(){ knock(0,.3,260); knock(.1,.2,300); },
    battle(){ for(let k=0;k<3;k++){ const at=k*.16+Math.random()*.04; noise(.08,{vol:.22,at,freq:4500,q:6}); tone(2200+Math.random()*900,.18,{type:'square',vol:.03,at}); } },
    boom(){ noise(.6,{vol:.5,freq:400,to:60,type:'lowpass',q:.7}); tone(90,.5,{type:'sine',vol:.35,to:40}); },
    march(){ [0,.18,.36,.54].forEach((at,k)=>knock(at,k%2?.18:.28,140)); },
    robber(){ tone(146,.6,{type:'sawtooth',vol:.06,to:110}); tone(155,.6,{type:'sawtooth',vol:.05,to:116}); },
    tile(){ noise(.04,{vol:.12,freq:3000,q:3}); tone(900,.05,{type:'triangle',vol:.08,to:1300}); },
    tiledrop(){ knock(0,.3,420); noise(.03,{vol:.12,at:.01,freq:4500,q:5}); },
    shuffle(){ for(let k=0;k<14;k++) knock(k*.04+Math.random()*.02,.1,380+Math.random()*200); },
    // battleships
    cannon(){ tone(75,.35,{type:'sine',vol:.45,to:38}); noise(.3,{vol:.35,freq:700,type:'lowpass',to:150}); tone(1900,.42,{type:'sine',vol:.05,at:.06,to:420}); },
    splash(){ noise(.7,{vol:.38,freq:1400,to:350,q:.6}); noise(.22,{vol:.22,freq:4200,q:1}); for(let k=0;k<6;k++) tone(500+Math.random()*900,.07,{type:'sine',vol:.05,at:.18+k*.07,to:260}); },
    // falling bomb: long descending whistle (two detuned voices with a wobble) and rushing air
    bomb(){ tone(2600,.74,{type:'sine',vol:.09,to:620,attack:.08}); tone(2640,.74,{type:'triangle',vol:.04,to:600,attack:.08}); tone(2560,.74,{type:'sine',vol:.035,to:660,attack:.1});
      noise(.72,{vol:.13,freq:900,to:3200,q:.9,at:.02}); tone(70,.2,{type:'sine',vol:.25,to:40}); },
    // big explosion: sharp crack, deep boom, rumbling tail and falling debris
    blast(){ noise(.09,{vol:.5,freq:3500,type:'highpass',q:.7}); tone(62,1.3,{type:'sine',vol:.55,to:26}); tone(110,.5,{type:'triangle',vol:.25,to:40});
      noise(1.6,{vol:.6,freq:900,to:50,type:'lowpass',q:.8}); noise(2.2,{vol:.22,freq:180,to:60,type:'lowpass',q:1,at:.25});
      for(let k=0;k<9;k++) noise(.04,{vol:.12,at:.3+k*.11+Math.random()*.06,freq:2000+Math.random()*2500,q:3});
      for(let k=0;k<4;k++) knock(.5+k*.18+Math.random()*.05,.12,140+Math.random()*120); },
    // ship's magazine going up: three explosions in a row
    kaboom(){ [0,.45,.9].forEach((at,k)=>{ noise(.08,{vol:.4,at,freq:3000,type:'highpass'}); tone(70-k*8,1,{type:'sine',vol:.45,at,to:28}); noise(1.2,{vol:.5-k*.08,at,freq:800,to:60,type:'lowpass',q:.8}); });
      for(let k=0;k<14;k++) noise(.03,{vol:.1,at:.2+k*.09+Math.random()*.05,freq:2500+Math.random()*3000,q:3}); },
    sink(){ tone(180,1.6,{type:'sawtooth',vol:.05,to:70}); tone(186,1.4,{type:'sawtooth',vol:.03,to:62,at:.15}); tone(140,1.3,{type:'sawtooth',vol:.06,to:55}); tone(95,1.4,{type:'sine',vol:.2,to:45}); noise(1.3,{vol:.16,freq:320,type:'lowpass'}); for(let k=0;k<12;k++) tone(260+Math.random()*450,.06,{type:'sine',vol:.07,at:.35+k*.1+Math.random()*.05,to:800+Math.random()*500}); },
    sonar(){ tone(1046,.9,{type:'sine',vol:.13}); tone(1046,.7,{type:'sine',vol:.04,at:.5}); },
    // draughts
    dclack(){ tone(1250,.045,{type:'triangle',vol:.2,to:800}); noise(.035,{vol:.28,freq:2800,q:3}); tone(230,.09,{type:'sine',vol:.22,to:150}); },
    dcap(){ knock(0,.4,330); knock(.06,.3,460); noise(.18,{vol:.16,at:.05,freq:1500,to:300,q:1}); tone(620,.18,{type:'square',vol:.04,at:.08,to:240}); },
    dcrown(){ [784,988,1175,1568,1976].forEach((f,k)=>tone(f,.28,{type:'triangle',vol:.11,at:k*.07})); noise(.5,{vol:.05,at:.2,freq:9000,q:4}); tone(1568,.6,{type:'sine',vol:.06,at:.4}); },
    // snakes & ladders
    boing(){ tone(180,.35,{type:'sine',vol:.25,to:520}); tone(260,.3,{type:'triangle',vol:.08,at:.05,to:700}); },
    ladder(){ [523,587,659,784,880,1047,1175].forEach((f,k)=>{ tone(f,.1,{type:'triangle',vol:.13,at:k*.09}); knock(k*.09,.12,300+k*30); }); },
    hiss(){ noise(.7,{vol:.22,freq:6500,q:.8,type:'highpass'}); },
    slide(){ tone(1400,.9,{type:'sine',vol:.12,to:180}); tone(1420,.9,{type:'triangle',vol:.05,to:190}); },
    yay(){ [784,988,1319].forEach((f,k)=>tone(f,.22,{type:'triangle',vol:.12,at:k*.08})); noise(.3,{vol:.04,at:.15,freq:9000,q:4}); },
    aww(){ tone(440,.35,{type:'sawtooth',vol:.05,to:400}); tone(392,.6,{type:'sawtooth',vol:.05,at:.3,to:300}); },
    // ludo
    lout(){ tone(260,.22,{type:'sine',vol:.22,to:880}); noise(.18,{vol:.08,freq:1200,to:5000,q:1}); [1319,1760].forEach((f,k)=>tone(f,.12,{type:'triangle',vol:.07,at:.16+k*.07})); },
    lcap(){ knock(0,.5,240); tone(150,.18,{type:'sine',vol:.3,to:70}); tone(1900,.75,{type:'sine',vol:.09,at:.12,to:260}); knock(.88,.3,160); knock(.98,.15,200); },
    lhome(){ [659,784,988,1319,1568,1976].forEach((f,k)=>tone(f,.3,{type:'triangle',vol:.11,at:k*.07})); for(let k=0;k<8;k++) noise(.04,{vol:.06,at:.25+k*.07,freq:8000,q:4}); tone(2637,.8,{type:'sine',vol:.05,at:.45}); },
    // chess battles
    swing(){ noise(.22,{vol:.22,freq:600,to:3500,q:1.5}); },
    clang(){ [523,1187,1739,2631].forEach((f,k)=>tone(f,.5-k*.08,{type:'sine',vol:.12-k*.02})); noise(.05,{vol:.25,freq:5000,q:2}); },
    zap(){ tone(1400,.35,{type:'sawtooth',vol:.07,to:120}); noise(.3,{vol:.12,freq:3000,q:8,to:800}); },
    magic(){ [1047,1319,1568,2093,2637].forEach((f,k)=>tone(f,.25,{type:'sine',vol:.08,at:k*.05})); noise(.4,{vol:.05,freq:8000,q:3}); },
    thud(){ tone(110,.25,{type:'sine',vol:.4,to:50}); noise(.12,{vol:.25,freq:500,type:'lowpass'}); },
    check(){ for(let k=0;k<2;k++){ tone(988,.14,{type:'square',vol:.07,at:k*.3}); tone(740,.14,{type:'square',vol:.07,at:k*.3+.15}); } },
    mate(){ [[196,0],[233,.25],[294,.5]].forEach(([f,at])=>tone(f,.6,{type:'sawtooth',vol:.06,at})); tone(98,1.4,{type:'sine',vol:.3,at:.75,to:70}); noise(1,{vol:.2,at:.75,freq:300,type:'lowpass'}); },
    // battle chess
    sword(){ [1800,2650,3720,5100].forEach((f,k)=>tone(f*(.97+Math.random()*.06),.35-k*.05,{type:'sine',vol:.09-k*.015})); noise(.06,{vol:.3,freq:6500,q:1.5}); },
    grunt(){ const f=110+Math.random()*60; tone(f,.17,{type:'sawtooth',vol:.11,to:f*.7}); noise(.12,{vol:.1,freq:650+Math.random()*300,q:4}); },
    groan(){ tone(190,.7,{type:'sawtooth',vol:.07,to:85}); noise(.55,{vol:.06,freq:520,q:5,to:240}); },
    roar(){ noise(.9,{vol:.35,freq:280,to:900,q:1.4}); tone(78,.9,{type:'sawtooth',vol:.15,to:52}); tone(118,.8,{type:'sawtooth',vol:.08,to:66,at:.05}); },
    fire(){ noise(.8,{vol:.3,freq:1400,to:350,q:.7,type:'lowpass'}); for(let k=0;k<8;k++) noise(.03,{vol:.14,at:k*.09+Math.random()*.04,freq:3200,q:2}); },
    stone(){ noise(.45,{vol:.28,freq:220,to:110,q:3}); },
    crumble(){ for(let k=0;k<10;k++) knock(k*.05+Math.random()*.03,.2,110+Math.random()*220); noise(.5,{vol:.2,freq:800,type:'lowpass'}); },
    gust(){ noise(.5,{vol:.3,freq:380,to:1600,q:1}); },
    glass(){ [2093,2637,3136,3951].forEach((f,k)=>tone(f,.4,{vol:.06,at:k*.03})); noise(.15,{vol:.2,freq:6000,q:2}); },
    neigh(){ tone(720,.5,{type:'sawtooth',vol:.06,to:430}); tone(940,.16,{type:'square',vol:.03,at:.05,to:1250}); },
    gallop(){ [0,.09,.25,.34].forEach(at=>knock(at,.25,200)); },
    horn(){ [[293,0,.9],[440,.5,.5],[587,.9,1.4]].forEach(([f,at,d])=>{ tone(f,d,{type:'sawtooth',vol:.07,at,attack:.06}); tone(f*1.003,d,{type:'square',vol:.03,at,attack:.06}); }); },
    // card games (index.html)
    riffle(){ for(let k=0;k<26;k++){ const at=k*.018+(k>13?.06:0); noise(.025,{vol:.12,at,freq:3000+Math.random()*2500,q:2.5}); } noise(.28,{vol:.14,at:.55,freq:900,to:3500,q:.7}); },
    flick(){ noise(.05,{vol:.2,freq:4200,q:1.4,to:1800}); tone(2400,.02,{type:'triangle',vol:.03}); },
    slap(){ noise(.07,{vol:.32,freq:1400,q:.7,to:500}); tone(170,.07,{type:'sine',vol:.18,to:110}); },
    meld(){ [0,.07,.14].forEach((at,k)=>{ noise(.05,{vol:.22,at,freq:1600+k*300,q:.8,to:600}); tone(150+k*20,.06,{type:'sine',vol:.12,at,to:100}); }); tone(1319,.25,{type:'triangle',vol:.06,at:.24}); tone(1760,.35,{type:'triangle',vol:.05,at:.31}); },
    knuckle(){ knock(0,.45,150); knock(.2,.45,150); },
    fanfare(){ [[392,0,.18],[523,.18,.18],[659,.36,.18],[784,.54,.5],[659,.98,.16],[784,1.14,.9]].forEach(([f,at,d])=>{ tone(f,d,{type:'sawtooth',vol:.06,at,attack:.03}); tone(f*2,d,{type:'square',vol:.025,at,attack:.03}); tone(f/2,d,{type:'triangle',vol:.1,at}); });
      for(let k=0;k<10;k++) noise(.05,{vol:.06,at:1.14+k*.08,freq:8000,q:4}); },
    bell(){ tone(1760,.8,{type:'sine',vol:.12}); tone(2640,.6,{type:'sine',vol:.05}); },
  };
  FX.SOUNDS=Object.keys(SOUNDS);
  // extra sound packs (e.g. cardsound.js) add their own: fn(ctx, master) is called when the sound plays
  FX.ctx=()=>ctx;
  FX.register=function(name,fn){ SOUNDS[name]=()=>fn(ctx,master); FX.SOUNDS=Object.keys(SOUNDS); };
  FX.play=function(name){ if(!FX.on||muted||!ctx||!SOUNDS[name]) return; wake(); try{ SOUNDS[name](); }catch(e){ console.warn('fx',e); } };
  FX.isMuted=()=>muted;
  // FX.raw((ac,t)=>{...}): build your own WebAudio nodes on the live context (tablet only, respects mute)
  FX.raw=function(fn){ if(!FX.on||muted||!ctx) return; wake(); try{ fn(ctx,ctx.currentTime+.01); }catch(e){ console.warn('fx raw',e); } };

  /* ---------------- battle music (synthesised loop: war drums, bass ostinato, brass stabs) ---------------- */
  let mus=null;
  const NOTE=n=>440*Math.pow(2,(n-69)/12);
  function mVoice(t,f,dur,type,vol,cut,g){ const o=ctx.createOscillator(), a=ctx.createGain(), fl=ctx.createBiquadFilter(); o.type=type; o.frequency.setValueAtTime(f,t); fl.type='lowpass'; fl.frequency.value=cut;
    a.gain.setValueAtTime(0.0001,t); a.gain.exponentialRampToValueAtTime(vol,t+.02); a.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(fl); fl.connect(a); a.connect(g); o.start(t); o.stop(t+dur+.05); }
  function mDrum(t,vol,g){ const o=ctx.createOscillator(), a=ctx.createGain(); o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(42,t+.25); a.gain.setValueAtTime(vol,t); a.gain.exponentialRampToValueAtTime(0.0001,t+.38); o.connect(a); a.connect(g); o.start(t); o.stop(t+.42); }
  const BARS=[[50,[62,65,69]],[46,[58,62,65]],[48,[60,64,67]],[45,[61,64,69]]];   // Dm  Bb  C  A
  function musTick(){ if(!mus) return; const g=mus.g, e8=60/100/2;
    while(mus.next<ctx.currentTime+.3){ const t=mus.next, s=mus.step, bar=BARS[Math.floor(s/8)%4], k=s%8;
      if([0,3,4,6].includes(k)) mDrum(t,k===0?.5:.3,g);
      if(s%32===31) for(let r=0;r<3;r++) mDrum(t+r*e8/3,.22,g);
      mVoice(t,NOTE(bar[0]-12+[0,0,12,0,0,0,10,7][k]),e8*.9,'sawtooth',.08,480,g);
      if(k===0||k===5) bar[1].forEach(n=>{ const d=k===0?e8*3:e8*1.5; mVoice(t,NOTE(n),d,'sawtooth',.03,1400,g); mVoice(t,NOTE(n)*1.005,d,'square',.012,1100,g); });
      mus.step++; mus.next+=e8; } }
  // FX.music(true/false): call as often as you like (every render); plays only on the tablet with sound on
  FX.music=function(want){ const on=!!want&&FX.on&&!muted&&!!ctx&&ctx.state==='running';
    if(on&&!mus){ const g=ctx.createGain(); g.gain.setValueAtTime(.0001,ctx.currentTime); g.gain.exponentialRampToValueAtTime(.45,ctx.currentTime+1.5); g.connect(master); mus={g,next:ctx.currentTime+.1,step:0,timer:setInterval(musTick,90)}; }
    else if(!on&&mus){ const m=mus; mus=null; clearInterval(m.timer); m.g.gain.setTargetAtTime(0.0001,ctx.currentTime,.25); setTimeout(()=>{ try{ m.g.disconnect(); }catch{} },1500); } };
  FX.toggleMute=function(){ muted=!muted; if(muted) FX.music(false); try{ localStorage.setItem('fxMuted',muted?'1':'0'); }catch{} unlock(); paintMute(); if(!muted) FX.test(); };
  // test chime: plays even if the page isn't in a game yet (used when sound is switched on and by the "tap for sound" pill)
  FX.test=function(){ unlock(); const o=FX.on; FX.on=true; const go=()=>{ FX.play('turn'); FX.on=o; };
    if(ctx&&ctx.state!=='running'){ const p=ctx.resume(); if(p&&p.then) p.then(()=>{ FX.on=true; go(); },()=>{ FX.on=o; }); else go(); } else go(); };
  FX.state=()=>ctx?ctx.state:'none';

  /* ---------------- mute button (fixed, outside #app so renders don't wipe it) ---------------- */
  let btn=null;
  let tap=null;
  // "Tap for sound" pill: shows while a game wants sound but the browser hasn't let it start yet
  function paintTap(){ if(!tap) return; const blocked=FX.on&&!muted&&(!ctx||ctx.state!=='running'); tap.style.display=blocked?'':'none'; }
  function paintMute(){ paintTap(); if(btn){ btn.textContent=muted?'🔇':'🔊'; btn.title=muted?'Sound off – tap to turn on':'Sound on – tap to mute'; } }
  FX.setup=function(on){ FX.on=!!on; if(!on&&FX.music) FX.music(false);
    if(on&&!btn){ btn=document.createElement('button'); btn.className='fxmute'; btn.type='button'; btn.addEventListener('click',e=>{ e.stopPropagation(); FX.toggleMute(); }); document.body.appendChild(btn);
      tap=document.createElement('button'); tap.className='fxtap'; tap.type='button'; tap.textContent='🔊 Tap here for sound'; tap.addEventListener('click',e=>{ e.stopPropagation(); FX.test(); setTimeout(paintTap,300); }); document.body.appendChild(tap); paintMute(); }
    if(tap&&!on) tap.style.display='none'; else paintTap();
    if(btn) btn.style.display=on?'':'none'; };
  FX.setRender=fn=>{ renderFn=fn; };
  let rTimer=null; function rerender(ms=0){ if(rTimer) return; rTimer=setTimeout(()=>{ rTimer=null; if(renderFn) renderFn(); },ms); }
  FX.rerender=rerender;

  /* ---------------- change tracking ---------------- */
  const seen=new Map();
  FX.lines=function(id,arr){ arr=arr||[]; const prev=seen.get('L:'+id); seen.set('L:'+id,[...arr]); if(!prev) return [];
    for(let m=0;m<=prev.length;m++){ const tail=prev.slice(m); if(tail.every((x,k)=>arr[k]===x)) return arr.slice(tail.length); } return [...arr]; };
  FX.recent=function(id,value,ms=1500){ const k='R:'+id, o=seen.get(k), t=now();
    if(!o){ seen.set(k,{value,prev:value,t:-1e9}); return null; }
    if(o.value!==value){ o.prev=o.value; o.value=value; o.t=t; }
    const age=t-o.t; if(age<ms){ rerender(ms-age+20); return {prev:o.prev,value:o.value,age}; } return null; };
  FX.forget=id=>{ for(const k of [...seen.keys()]) if(k.endsWith(':'+id)||k.includes(':'+id+':')) seen.delete(k); };

  /* ---------------- sound queue (wait for animations) ---------------- */
  const queue=[]; let qTimer=null;
  function pump(){ qTimer=null; if(!queue.length) return; if(animBusy()){ qTimer=setTimeout(pump,80); return; }
    const n=queue.shift(); FX.play(n); if(queue.length) qTimer=setTimeout(pump,260); }
  FX.later=function(name){ if(!FX.on) return; queue.push(name); if(!qTimer) qTimer=setTimeout(pump,30); };

  /* ---------------- dice ---------------- */
  const DICE_MS=1100, dice=new Map(); let diceUntil=0;
  const PIPS={1:[5],2:[3,7],3:[3,5,7],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
  const ROT={1:[0,0],2:[-90,0],3:[0,-90],4:[0,90],5:[90,0],6:[0,180]};
  const face=(v,cls)=>`<div class="fxf ${cls}">${[1,2,3,4,5,6,7,8,9].map(k=>`<i${PIPS[v].includes(k)?' class="on"':''}></i>`).join('')}</div>`;
  const FACES=face(1,'f1')+face(6,'f6')+face(3,'f3')+face(4,'f4')+face(2,'f2')+face(5,'f5');
  FX.dice=function(id,key,vals,size=64,opts={}){ if(!vals||!vals.length) return '';
    let d=dice.get(id), t=now();
    if(!d){ d={key,t:-1e9}; dice.set(id,d); }
    else if(d.key!==key){ d.key=key; d.t=t; d.spin=vals.map(()=>[(Math.random()<.5?-1:1),(Math.random()<.5?-1:1)]); diceUntil=Math.max(diceUntil,t+DICE_MS); FX.play('dice'); rerender(DICE_MS+30); }
    const age=t-d.t, rolling=age<DICE_MS;
    return `<div class="fxdice ${opts.cls||''}" style="--d:${size}px">${vals.map((v,k)=>{ const [rx,ry]=ROT[v]||ROT[1], tilt=opts.flat?0:(k%2?-14:14);
      const sp=d.spin&&d.spin[k]||[1,1];
      return `<div class="fxdw ${rolling?'roll':''}" style="animation-delay:${-age}ms;--k:${k}"><div class="fxcube ${rolling?'roll':''}" style="--rx:${rx-16}deg;--ry:${ry+tilt}deg;--sx:${sp[0]*(720+k*180)}deg;--sy:${sp[1]*(540+k*90)}deg;animation-delay:${-age}ms${opts.color?`;--dc:${opts.color}`:''}">${FACES}</div></div>`; }).join('')}</div>`; };
  FX.rolling=()=>now()<diceUntil;

  /* ---------------- walking tokens ---------------- */
  const walk=new Map(); let walkTimer=null;
  // ring board of n squares: walks forward up to `max` steps (or back up to `back`), otherwise jumps straight there.
  // target may be a list of waypoints, e.g. [square the dice reached, square a card/Busted! sent you to].
  // opts.key: change it to restart the walk even if the list looks the same.
  function leg(w,first){ const t=w.target, n=w.n, fwd=((t-w.shown)%n+n)%n, bwd=((w.shown-t)%n+n)%n;
    w.dir=fwd<=w.max?1:bwd<=w.back?-1:0; w.at=first?Math.max(now(),diceUntil)+(w.dir?w.ms*.6:450):now()+(w.dir?w.ms*2:650); }
  FX.pos=function(id,target,{n=40,max=12,ms=230,sound='step',back=4,key=null}={}){
    const list=Array.isArray(target)?target:[target], k=key!=null?String(key):JSON.stringify(list), fin=list[list.length-1];
    let w=walk.get(id); if(!w){ walk.set(id,{shown:fin,target:fin,queue:[],k,at:0,jump:0}); return fin; }
    Object.assign(w,{ms,sound,n,max,back});
    if(w.k!==k){ w.k=k; w.queue=list.slice(); while(w.queue.length>1&&w.queue[0]===w.shown) w.queue.shift(); w.target=w.queue.shift(); leg(w,true); tick(); }
    return w.shown; };
  FX.hopping=id=>{ const w=walk.get(id); return !!w&&now()-(w.jump||0)<260; };
  FX.walking=id=>{ const w=walk.get(id); return !!w&&(w.shown!==w.target||w.queue.length>0); };
  FX.moved=id=>{ const w=walk.get(id); return w?{at:w.jump,from:w.from,to:w.shown}:null; };
  function tick(){ if(walkTimer) return; let next=Infinity, changed=false; const t=now();
    for(const w of walk.values()){ if(w.shown===w.target&&w.queue.length){ w.target=w.queue.shift(); leg(w,false); }
      if(w.shown===w.target) continue;
      if(t>=w.at){ w.from=w.shown; if(w.dir) w.shown=((w.shown+w.dir)%w.n+w.n)%w.n; else w.shown=w.target; w.jump=t; w.at=t+w.ms; changed=true; FX.play(w.dir?w.sound:'hop'); }
      if(w.shown!==w.target||w.queue.length) next=Math.min(next,w.shown!==w.target?w.at:t+w.ms); }
    if(changed&&renderFn) renderFn();
    if(next<Infinity) walkTimer=setTimeout(()=>{ walkTimer=null; tick(); },Math.max(16,next-now())); }
  const animBusy=()=>FX.rolling()||[...walk.values()].some(w=>w.shown!==w.target||w.queue.length);
  // games with their own animations register a check here so bots wait for them too
  const busyFns=[]; FX.addBusy=fn=>{ if(!busyFns.includes(fn)) busyFns.push(fn); };
  FX.busy=()=>animBusy()||queue.length>0||busyFns.some(f=>{ try{ return f(); }catch{ return false; } });

  /* ---------------- styles ---------------- */
  const st=document.createElement('style'); st.textContent=`
.fxtap{position:fixed;left:70px;bottom:16px;z-index:60;padding:10px 16px;border-radius:999px;font-size:16px;font-weight:800;background:#f5c542;color:#2a2000;border:none;box-shadow:0 4px 14px rgba(0,0,0,.4);cursor:pointer;animation:fxtapb 1.4s ease-in-out infinite}
@keyframes fxtapb{50%{transform:scale(1.06)}}
.fxmute{position:fixed;left:12px;bottom:12px;z-index:60;width:48px;height:48px;border-radius:50%;font-size:22px;padding:0;background:rgba(0,0,0,.45);color:#fff;border:2px solid rgba(255,255,255,.35);box-shadow:0 4px 12px rgba(0,0,0,.35);cursor:pointer}
.fxdice{display:flex;gap:calc(var(--d)*.45);perspective:calc(var(--d)*8);padding:calc(var(--d)*.15)}
.fxdw{width:var(--d);height:var(--d);animation-fill-mode:both}
.fxdw.roll{animation:fxhopd 1100ms cubic-bezier(.3,.6,.4,1) both}
.fxcube{width:100%;height:100%;position:relative;transform-style:preserve-3d;transform:rotateX(var(--rx)) rotateY(var(--ry))}
.fxcube.roll{animation:fxtumble 1100ms cubic-bezier(.15,.6,.3,1) both}
.fxf{position:absolute;inset:0;background:radial-gradient(circle at 30% 25%,#fff,var(--dc,#f3efe4) 70%);border-radius:18%;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:12%;box-sizing:border-box;box-shadow:inset 0 0 calc(var(--d)*.08) rgba(0,0,0,.25);backface-visibility:hidden;border:1px solid rgba(0,0,0,.15)}
.fxf i{display:block;margin:14%;border-radius:50%}.fxf i.on{background:radial-gradient(circle at 35% 35%,#555,#000)}
.fxf.f1 i.on{background:radial-gradient(circle at 35% 35%,#ff6060,#b00010);margin:6%}
.fxf.f1{transform:translateZ(calc(var(--d)/2))}.fxf.f6{transform:rotateY(180deg) translateZ(calc(var(--d)/2))}
.fxf.f3{transform:rotateY(90deg) translateZ(calc(var(--d)/2))}.fxf.f4{transform:rotateY(-90deg) translateZ(calc(var(--d)/2))}
.fxf.f2{transform:rotateX(90deg) translateZ(calc(var(--d)/2))}.fxf.f5{transform:rotateX(-90deg) translateZ(calc(var(--d)/2))}
@keyframes fxtumble{0%{transform:rotateX(calc(var(--rx) + var(--sx))) rotateY(calc(var(--ry) + var(--sy))) rotateZ(90deg)}100%{transform:rotateX(var(--rx)) rotateY(var(--ry)) rotateZ(0)}}
@keyframes fxhopd{0%{transform:translate(calc(var(--d)*-2.5),calc(var(--d)*-1.6)) scale(1.25);opacity:0}10%{opacity:1}35%{transform:translate(calc(var(--d)*-.9),0) scale(1)}50%{transform:translate(calc(var(--d)*-.45),calc(var(--d)*-.45))}65%{transform:translate(calc(var(--d)*-.15),0)}78%{transform:translate(calc(var(--d)*-.05),calc(var(--d)*-.12))}88%,100%{transform:none}}
.fxhop{animation:fxhop 260ms ease-out}
@keyframes fxhop{0%{transform:translateY(-55%) scale(1.15)}60%{transform:translateY(5%) scale(.95,1.05)}100%{transform:none}}
.fxpop{animation:fxpop 1500ms ease-out both;pointer-events:none}
@keyframes fxpop{0%{opacity:0;transform:translateY(6px) scale(.8)}12%{opacity:1;transform:translateY(0) scale(1.15)}75%{opacity:1}100%{opacity:0;transform:translateY(-22px)}}
.fxflash{animation:fxflash 1200ms ease-out both}
@keyframes fxflash{0%{box-shadow:0 0 0 0 var(--fc,#f5c542)}30%{box-shadow:0 0 0 6px var(--fc,#f5c542)}100%{box-shadow:0 0 0 0 transparent}}
@media (prefers-reduced-motion:reduce){.fxdw.roll,.fxcube.roll,.fxhop,.fxpop{animation-duration:1ms}}
`; document.head.appendChild(st);
})();
