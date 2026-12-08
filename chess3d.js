// chess3d.js – the 3D "battle" chess board for the tablet (board.html). Loaded on demand, only when chess is shown in 3D.
// The pieces are our own cartoon characters built from simple shapes (spear guards, tower golems, horses, staff wizards,
// wand queens, bearded kings). Moves walk / leap to their square, captures play a short fight, check and checkmate get
// effects. The chess rules stay in board.html – this file only draws, animates and turns taps into square numbers.
//
// API:  const v = create({onTap(i), onSlow()})   (throws if WebGL is unavailable)
//   v.el                 element to put in the page (keep re-using it, it holds the canvas)
//   v.size(w,h)          canvas size in CSS pixels
//   v.update(st)         st = {b, last:[from,to], pick, targets:[sq..], check:bool, turn:'w'|'b', over:null|{winner:'w'|'b'|null, mate}}
//   v.busy()             true while a move / fight / effect is still playing (bots wait for it, taps are ignored)
//   v.flip()             look from the other side
//   v.finish()           jump to the end of any animation (used when switching to 2D)
import * as THREE from './lib/three.min.js';

const FXp=n=>{ const F=globalThis.FX; if(F) F.play(n); };
const now=()=>performance.now();
const cSide=ch=>!ch||ch==='.'?null:ch===ch.toUpperCase()?'w':'b';
const SQ=i=>new THREE.Vector3((i&7)-3.5,0,(i>>3)-3.5);
const ease=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2, lin=p=>p, out=p=>1-(1-p)*(1-p), inn=p=>p*p;
const lerpAng=(a,b,p)=>{ let d=((b-a)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI; return a+d*p; };

/* ---------------- shared geometry / materials ---------------- */
const SPH=new THREE.SphereGeometry(1,18,12), BOX=new THREE.BoxGeometry(1,1,1), CYL=new THREE.CylinderGeometry(1,1,1,16);
const PSCALE=1.22;                                 // characters are drawn a bit bigger than a square's worth
const SHARED=new Set([SPH,BOX,CYL]);
const PAL={
  w:{body:0xf4ead2, trim:0xd9a13b, acc:0x2f7de1, dark:0x7a5a34, beard:0xffffff},
  b:{body:0x3a3546, trim:0xbcc6d2, acc:0xd8343f, dark:0x1d1a24, beard:0x9aa0ab}};
const MATS={};
function mats(side){
  if(MATS[side]) return MATS[side]; const c=PAL[side];
  return MATS[side]={
    body:new THREE.MeshStandardMaterial({color:c.body,roughness:.42,metalness:.05}),
    trim:new THREE.MeshStandardMaterial({color:c.trim,roughness:.3,metalness:.75}),
    acc:new THREE.MeshStandardMaterial({color:c.acc,roughness:.5,metalness:.1}),
    dark:new THREE.MeshStandardMaterial({color:c.dark,roughness:.6}),
    beard:new THREE.MeshStandardMaterial({color:c.beard,roughness:.8}),
    glow:new THREE.MeshStandardMaterial({color:c.acc,emissive:c.acc,emissiveIntensity:1.1}),
    eye:side==='w'?new THREE.MeshStandardMaterial({color:0xffffff,roughness:.2})
                  :new THREE.MeshStandardMaterial({color:0xffc93a,emissive:0xffa600,emissiveIntensity:1.2}),
    pupil:new THREE.MeshStandardMaterial({color:0x111111,roughness:.2})};
}
function mesh(geo,mat,[x,y,z]=[0,0,0],[sx,sy,sz]=[1,1,1],parent){ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; if(parent) parent.add(m); return m; }
const lathe=(pts,mat,parent)=>{ const m=new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),28),mat); m.castShadow=true; parent.add(m); return m; };
function eyes(g,m,y,z,spread,r){ for(const s of [-1,1]){ mesh(SPH,m.eye,[s*spread,y,z],[r,r,r*.8],g); mesh(SPH,m.pupil,[s*spread,y,z+r*.6],[r*.5,r*.55,r*.3],g); } }

/* ---------------- the characters ---------------- */
function makePiece(ch){
  const side=cSide(ch), t=ch.toLowerCase(), m=mats(side), g=new THREE.Group(), sc=new THREE.Group(), body=new THREE.Group(); sc.scale.setScalar(PSCALE); g.add(sc); sc.add(body);
  mesh(CYL,m.trim,[0,.05,0],[.37,.1,.37],body);                     // round plinth
  const arm=new THREE.Group(); let tip=null, kind='bonk';
  if(t==='p'){ kind='poke';
    lathe([[0,.1],[.25,.1],[.24,.2],[.19,.34],[.14,.45],[0,.47]],m.body,body);
    const belt=mesh(new THREE.TorusGeometry(.19,.028,8,24),m.trim,[0,.32,0],[1,1,1],body); belt.rotation.x=Math.PI/2;
    mesh(SPH,m.body,[0,.6,0],[.16,.16,.16],body);
    mesh(new THREE.SphereGeometry(.175,18,8,0,Math.PI*2,0,Math.PI/2),m.trim,[0,.62,0],[1,1,1],body);
    mesh(new THREE.ConeGeometry(.03,.12,8),m.acc,[0,.83,0],[1,1,1],body);
    eyes(body,m,.6,.13,.06,.036);
    arm.position.set(.23,.36,.04);
    mesh(SPH,m.body,[0,0,0],[.06,.06,.06],arm);
    mesh(CYL,m.dark,[0,.2,0],[.018,.8,.018],arm);
    tip=mesh(new THREE.ConeGeometry(.045,.14,8),m.trim,[0,.66,0],[1,1,1],arm);
  } else if(t==='r'){ kind='slam';
    mesh(new THREE.CylinderGeometry(.26,.31,.62,22),m.body,[0,.41,0],[1,1,1],body);
    mesh(new THREE.CylinderGeometry(.31,.29,.1,22),m.body,[0,.76,0],[1,1,1],body);
    for(let k=0;k<6;k++){ const a=k/6*Math.PI*2+Math.PI/6; const c=mesh(BOX,m.body,[Math.sin(a)*.25,.86,Math.cos(a)*.25],[.12,.13,.09],body); c.rotation.y=a; }
    const band=mesh(new THREE.TorusGeometry(.3,.03,8,26),m.trim,[0,.2,0],[1,1,1],body); band.rotation.x=Math.PI/2;
    mesh(BOX,m.dark,[0,.58,.25],[.3,.12,.06],body);
    eyes(body,m,.58,.27,.075,.04);
    mesh(SPH,m.trim,[-.34,.36,.05],[.09,.09,.09],body);
    arm.position.set(.34,.36,.05); mesh(SPH,m.trim,[0,0,0],[.09,.09,.09],arm);
  } else if(t==='n'){ kind='kick';
    lathe([[0,.1],[.27,.1],[.24,.22],[.2,.38],[.17,.48],[0,.5]],m.body,body);
    const neck=mesh(new THREE.CylinderGeometry(.13,.17,.42,14),m.body,[0,.64,.03],[1,1,1],body); neck.rotation.x=.35;
    const head=new THREE.Group(); head.position.set(0,.88,.1); body.add(head);
    const skull=mesh(BOX,m.body,[0,0,.04],[.25,.26,.36],head); skull.rotation.x=.45;
    mesh(BOX,m.body,[0,-.1,.22],[.2,.17,.2],head);
    mesh(SPH,m.dark,[-.05,-.12,.33],[.025,.025,.02],head); mesh(SPH,m.dark,[.05,-.12,.33],[.025,.025,.02],head);
    for(const s of [-1,1]){ const e=mesh(new THREE.ConeGeometry(.05,.15,8),m.body,[s*.08,.17,-.06],[1,1,1],head); e.rotation.z=-s*.2; }
    eyes(head,m,.05,.15,.095,.04);
    for(let k=0;k<5;k++) mesh(BOX,m.acc,[0,.95-k*.1,-.08-k*.035],[.06,.1,.08],body);
    arm.position.set(0,.3,.18);                                        // (kicks with the whole body)
  } else if(t==='b'){ kind='zap';
    lathe([[0,.1],[.28,.1],[.24,.25],[.17,.5],[.13,.62],[0,.64]],m.body,body);
    const sash=mesh(new THREE.TorusGeometry(.2,.03,8,24),m.acc,[0,.4,0],[1,1,1],body); sash.rotation.x=Math.PI/2-.35;
    mesh(SPH,m.body,[0,.76,0],[.15,.15,.15],body);
    mesh(new THREE.ConeGeometry(.15,.36,18),m.trim,[0,1,0],[1,1,1],body);
    mesh(SPH,m.acc,[0,1.19,0],[.04,.04,.04],body);
    const band=mesh(new THREE.TorusGeometry(.14,.025,8,22),m.acc,[0,.86,0],[1,1,1],body); band.rotation.x=Math.PI/2;
    eyes(body,m,.77,.13,.055,.032);
    arm.position.set(.24,.42,.03);
    mesh(SPH,m.body,[0,0,0],[.055,.055,.055],arm);
    mesh(CYL,m.dark,[0,.18,0],[.02,.95,.02],arm);
    tip=mesh(SPH,m.glow,[0,.7,0],[.075,.075,.075],arm);
  } else if(t==='q'){ kind='magic';
    lathe([[0,.1],[.32,.1],[.3,.2],[.2,.45],[.14,.64],[.17,.72],[0,.74]],m.body,body);
    const bod=mesh(new THREE.TorusGeometry(.15,.03,8,22),m.trim,[0,.56,0],[1,1,1],body); bod.rotation.x=Math.PI/2;
    mesh(SPH,m.body,[0,.87,0],[.15,.15,.15],body);
    mesh(SPH,m.acc,[0,.9,-.05],[.155,.14,.14],body);                  // hair
    const ring=mesh(new THREE.TorusGeometry(.11,.025,8,22),m.trim,[0,1.01,0],[1,1,1],body); ring.rotation.x=Math.PI/2;
    for(let k=0;k<7;k++){ const a=k/7*Math.PI*2; mesh(new THREE.ConeGeometry(.03,.12,6),m.trim,[Math.sin(a)*.11,1.08,Math.cos(a)*.11],[1,1,1],body); }
    mesh(SPH,m.glow,[0,1.03,.12],[.03,.03,.03],body);
    eyes(body,m,.88,.13,.055,.034);
    arm.position.set(.24,.58,.05);
    mesh(SPH,m.body,[0,0,0],[.05,.05,.05],arm);
    mesh(CYL,m.trim,[0,.17,0],[.015,.36,.015],arm);
    tip=mesh(new THREE.OctahedronGeometry(.07),m.glow,[0,.38,0],[1,1,1],arm);
  } else { kind='bonk';
    lathe([[0,.1],[.34,.1],[.31,.25],[.23,.55],[.18,.75],[0,.77]],m.body,body);
    const cape=mesh(new THREE.CylinderGeometry(.27,.37,.62,22,1,true,Math.PI/2,Math.PI),m.acc,[0,.42,-.01],[1,1,1],body); cape.material=m.acc.clone(); cape.material.side=THREE.DoubleSide;
    const belt=mesh(new THREE.TorusGeometry(.26,.03,8,24),m.trim,[0,.42,0],[1,1,1],body); belt.rotation.x=Math.PI/2;
    mesh(SPH,m.body,[0,.92,0],[.16,.16,.16],body);
    const beard=mesh(new THREE.ConeGeometry(.12,.22,12),m.beard,[0,.78,.1],[1,1,.7],body); beard.rotation.x=Math.PI+.25;
    mesh(new THREE.CylinderGeometry(.14,.12,.13,16,1,true),m.trim,[0,1.09,0],[1,1,1],body).material=Object.assign(m.trim.clone(),{side:THREE.DoubleSide});
    mesh(BOX,m.trim,[0,1.27,0],[.05,.2,.05],body); mesh(BOX,m.trim,[0,1.29,0],[.14,.05,.05],body);
    mesh(SPH,m.glow,[0,1.1,.13],[.03,.03,.03],body);
    eyes(body,m,.95,.14,.058,.036);
    arm.position.set(.29,.55,.05);
    mesh(SPH,m.body,[0,0,0],[.06,.06,.06],arm);
    mesh(CYL,m.trim,[0,.22,0],[.022,.55,.022],arm);
    tip=mesh(SPH,m.acc,[0,.52,0],[.065,.065,.065],arm);
  }
  body.add(arm);
  g.userData={ch,side,kind,arm,body,tip:tip||arm};
  return g;
}

/* ---------------- board ---------------- */
function boardTexture(){
  const S=1024, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'), u=S/9.2, o=.6*u;
  const fr=x.createLinearGradient(0,0,S,S); fr.addColorStop(0,'#6b4426'); fr.addColorStop(1,'#43281a'); x.fillStyle=fr; x.fillRect(0,0,S,S);
  for(let k=0;k<160;k++){ x.strokeStyle=`rgba(0,0,0,${Math.random()*.12})`; x.lineWidth=1+Math.random()*2; x.beginPath(); const y=Math.random()*S; x.moveTo(0,y); x.bezierCurveTo(S*.3,y+8,S*.6,y-8,S,y+Math.random()*10); x.stroke(); }
  for(let r=0;r<8;r++) for(let f=0;f<8;f++){ const dk=(r+f)%2; x.fillStyle=dk?'#a8754d':'#efd9b4'; x.fillRect(o+f*u,o+r*u,u+1,u+1);
    for(let k=0;k<6;k++){ x.strokeStyle=dk?'rgba(70,35,10,.13)':'rgba(150,100,50,.1)'; x.lineWidth=1.5; x.beginPath(); const yy=o+r*u+Math.random()*u; x.moveTo(o+f*u,yy); x.quadraticCurveTo(o+f*u+u/2,yy+(Math.random()-.5)*14,o+(f+1)*u,yy+(Math.random()-.5)*8); x.stroke(); } }
  x.strokeStyle='#f5c542'; x.lineWidth=5; x.strokeRect(o-4,o-4,8*u+8,8*u+8);
  x.fillStyle='#f3dcb0'; x.font=`bold ${u*.32}px Fredoka,system-ui,sans-serif`; x.textAlign='center'; x.textBaseline='middle';
  for(let k=0;k<8;k++){ const L='abcdefgh'[k], N=String(8-k), m=o+(k+.5)*u;
    x.fillText(L,m,S-o/2); x.save(); x.translate(m,o/2); x.rotate(Math.PI); x.fillText(L,0,0); x.restore();
    x.fillText(N,o/2,m); x.save(); x.translate(S-o/2,m); x.rotate(Math.PI); x.fillText(N,0,0); x.restore(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
function powTexture(word,col){
  const c=document.createElement('canvas'); c.width=256; c.height=128; const x=c.getContext('2d');
  x.translate(128,64); x.rotate(-.12);
  x.fillStyle='#fff'; x.beginPath(); for(let k=0;k<22;k++){ const a=k/22*Math.PI*2, r=k%2?44:62; x.lineTo(Math.cos(a)*r*1.9,Math.sin(a)*r); } x.closePath(); x.fill();
  x.font='900 54px Fredoka,Impact,system-ui,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
  x.lineWidth=10; x.strokeStyle='#2a1a00'; x.strokeText(word,0,3); x.fillStyle=col; x.fillText(word,0,3);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}

/* ---------------- create ---------------- */
export function create({onTap=()=>{},onSlow=()=>{}}={}){
  const el=document.createElement('div'); el.className='c3d';
  const canvas=document.createElement('canvas'); el.appendChild(canvas);
  const msg=document.createElement('div'); msg.className='c3dmsg'; el.appendChild(msg);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  if(!renderer.getContext()) throw new Error('no WebGL');
  let lowGfx=false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(36,1.2,.1,100);
  scene.add(new THREE.HemisphereLight(0xfff4e0,0x3a2f6b,1.3));
  const sun=new THREE.DirectionalLight(0xffffff,2.2); sun.position.set(-4,11,6); sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:30}); sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0015; scene.add(sun);
  const rim=new THREE.DirectionalLight(0x9ab8ff,.8); rim.position.set(5,6,-8); scene.add(rim);
  // board
  const side=new THREE.MeshStandardMaterial({color:0x4a2c19,roughness:.6});
  const top=new THREE.MeshStandardMaterial({map:boardTexture(),roughness:.55});
  const board=new THREE.Mesh(new THREE.BoxGeometry(9.2,.4,9.2),[side,side,top,side,side,side]); board.position.y=-.2; board.receiveShadow=true; scene.add(board);
  const plinth=new THREE.Mesh(new THREE.BoxGeometry(9.8,.25,9.8),new THREE.MeshStandardMaterial({color:0x2c1a10,roughness:.7})); plinth.position.y=-.52; plinth.receiveShadow=true; scene.add(plinth);
  // square markers
  const marks=new THREE.Group(); scene.add(marks);
  const PLANE=new THREE.PlaneGeometry(.98,.98), DOT=new THREE.CircleGeometry(.15,24), RING=new THREE.RingGeometry(.36,.47,32);
  const mm=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
  const MK={last:mm(0xf5c542,.42),pick:mm(0x4fd05a,.6),dot:mm(0x1a1a1a,.4),ring:mm(0xff3b3b,.75),check:mm(0xff1a1a,.55)};
  const pieces=new Array(64).fill(null), pieceGroup=new THREE.Group(); scene.add(pieceGroup);
  let homeAng=0;            // when standing still every character turns to face the viewer (models face +z)
  let flipped=false, camAng=0, camTarget=0, W=600, H=500, zoom=1; const focus=new THREE.Vector3();
  function focusTo(pt,z,ms=450){ const f0=focus.clone(), z0=zoom; return tween(ms,p=>{ focus.lerpVectors(f0,pt,p); zoom=z0+(z-z0)*p; }); }

  /* animation engine */
  let tweens=[], parts=[], shake=0, seqT0=0, running=false, queue=[], shownB=null, curB=null, lastSt=null, checkKey='', overKey='', toppled=false, pickBob=-1;
  const tween=(dur,fn,ez=ease)=>new Promise(res=>{ tweens.push({t0:now(),dur,fn,ez,res}); kick(); });
  const wait=ms=>tween(ms,()=>{});
  function finishAll(){ for(const t of tweens){ t.fn(t.ez(1)); t.res(); } tweens=[]; }

  function place(g,i){ const p=SQ(i); g.position.set(p.x,0,p.z); g.rotation.set(0,homeAng,0); g.scale.setScalar(1);
    const u=g.userData; u.body.position.set(0,0,0); u.body.rotation.set(0,0,0); u.body.scale.setScalar(1); u.arm.rotation.set(0,0,0); }
  // free a removed character's own geometry / cloned materials (shared ones stay) – keeps long games from slowing down
  function drop(g){ if(!g) return; pieceGroup.remove(g); const keep=new Set(Object.values(MATS).flatMap(o=>Object.values(o)));
    g.traverse(o=>{ if(!o.isMesh) return; if(!SHARED.has(o.geometry)) o.geometry.dispose(); if(!keep.has(o.material)) o.material.dispose(); }); }
  function snap(b){ for(let i=0;i<64;i++){ if(pieces[i]){ drop(pieces[i]); pieces[i]=null; } const ch=b[i]; if(ch!=='.'){ const g=makePiece(ch); place(g,i); pieceGroup.add(g); pieces[i]=g; } }
    toppled=false; focus.set(0,0,0); zoom=1; }

  // walk (or leap) a piece from where it stands to a point, facing where it goes, then face home again
  async function turnTo(g,ang,ms=140){ const a0=g.rotation.y; await tween(ms,p=>{ g.rotation.y=lerpAng(a0,ang,p); }); }
  async function walkTo(g,to,{leap=false,face=true,home=true,ms=null}={}){
    const from=g.position.clone(), d=to.clone().sub(from); d.y=0; const dist=d.length(); if(dist<.01) return;
    if(face) await turnTo(g,Math.atan2(d.x,d.z));
    const dur=ms||(leap?700:Math.max(420,Math.min(1400,dist*300))), steps=Math.max(2,Math.round(dist*2.2)), b=g.userData.body;
    if(!leap) FXp('step');
    let lastStep=0;
    await tween(dur,p=>{ g.position.lerpVectors(from,to,p);
      if(leap){ g.position.y=Math.sin(p*Math.PI)*1.3; b.rotation.x=Math.sin(p*Math.PI*2)*-.35; }
      else{ g.position.y=Math.abs(Math.sin(p*steps*Math.PI))*.11; b.rotation.z=Math.sin(p*steps*Math.PI)*.09; const st=Math.floor(p*steps); if(st>lastStep&&st<steps){ lastStep=st; if(st%2===0) FXp('step'); } }
    },leap?lin:ease);
    g.position.y=0; b.rotation.set(0,0,0);
    if(leap){ FXp('hop'); await tween(140,p=>{ b.scale.set(1+.15*Math.sin(p*Math.PI),1-.2*Math.sin(p*Math.PI),1+.15*Math.sin(p*Math.PI)); }); }
    if(home) await turnTo(g,homeAng,180);
  }

  // effects
  const PARTGEO=new THREE.BoxGeometry(.07,.07,.07), PCOL=[0xffd34a,0xffffff,0xff8a2a,0xffef9a];
  function sparks(pos,n=22,cols=PCOL,power=1){ for(let k=0;k<n;k++){ const m=new THREE.Mesh(PARTGEO,new THREE.MeshBasicMaterial({color:cols[k%cols.length],transparent:true}));
    m.position.copy(pos); const a=Math.random()*Math.PI*2, s=(1.5+Math.random()*2.5)*power;
    parts.push({m,v:new THREE.Vector3(Math.cos(a)*s,(2+Math.random()*3)*power,Math.sin(a)*s),life:0,max:.7+Math.random()*.5,spin:Math.random()*10}); scene.add(m); } kick(); }
  const POW=[['POW!','#ffd23a'],['BONK!','#ff7a2a'],['WHAM!','#ff4b4b'],['KAPOW!','#7ee0ff'],['ZAP!','#b98cff'],['THUD!','#9bff7a']];
  async function pow(pos,word){ const [w,c]=word?POW.find(x=>x[0]===word)||POW[0]:POW[Math.floor(Math.random()*4)];
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:powTexture(w,c),depthTest:false,transparent:true})); sp.renderOrder=10; sp.position.copy(pos).add(new THREE.Vector3(0,1.1,0)); scene.add(sp);
    await tween(750,p=>{ const s=p<.2?p/.2*1.25:1.25-.15*(p-.2); sp.scale.set(1.5*s,.75*s,1); sp.material.opacity=p<.7?1:1-(p-.7)/.3; sp.position.y=pos.y+1.1+p*.4; },lin);
    scene.remove(sp); sp.material.map.dispose(); sp.material.dispose(); }
  function flash(g){ g.traverse(o=>{ if(o.isMesh){ o.material=o.material.clone(); if(o.material.emissive){ o.material.emissive.set(0xff2020); o.material.emissiveIntensity=.9; } } }); }
  // banners are timed here (not with CSS animations, which restart every time the page re-adds the board)
  let banT0=0, banDur=0;
  function banner(text,cls){ msg.textContent=text; msg.className='c3dmsg show '+(cls||''); banT0=now(); banDur=cls==='check'?1900:4500; kick(); }
  function paintBanner(t){ if(!banDur) return false; const p=(now()-banT0)/banDur;
    if(p>=1){ banDur=0; msg.className='c3dmsg'; msg.textContent=''; msg.style.opacity=0; return false; }
    const pop=p<.08?.4+p/.08*.75:p<.14?1.15-(p-.08)/.06*.15:1, fade=p<.08?p/.08:p>.75?1-(p-.75)/.25:1;
    msg.style.opacity=fade; msg.style.transform=`translate(-50%,-50%) scale(${pop})`; return true; }

  // break a beaten character into chunks that fly apart and bounce on the board
  function shatter(V,dir){ const c=V.position.clone(), m=mats(V.userData.side), ms=[m.body,m.body,m.trim,m.acc,m.dark];
    for(let k=0;k<26;k++){ const sz=.09+Math.random()*.12, q=new THREE.Mesh(BOX,ms[k%ms.length]); q.scale.setScalar(sz); q.castShadow=true;
      q.position.set(c.x+(Math.random()-.5)*.4,.15+Math.random()*1.1,c.z+(Math.random()-.5)*.4);
      const a=Math.random()*Math.PI*2, sp=1+Math.random()*2.5;
      parts.push({m:q,chunk:true,size:sz,v:new THREE.Vector3(Math.cos(a)*sp+dir.x*3.5,2.5+Math.random()*4,Math.sin(a)*sp+dir.z*3.5),life:0,max:1.4+Math.random()*.6,spin:5+Math.random()*12}); scene.add(q); }
    drop(V); kick(); }
  function scorch(pos){ const m=new THREE.Mesh(new THREE.CircleGeometry(.5,28),new THREE.MeshBasicMaterial({color:0x140800,transparent:true,opacity:.55,depthWrite:false}));
    m.rotation.x=-Math.PI/2; m.position.set(pos.x,.02,pos.z); scene.add(m);
    tween(2600,p=>{ m.material.opacity=.55*(1-p); m.scale.setScalar(.6+p*.6); },lin).then(()=>{ scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); }

  // a fight: camera swoops in, attacker charges up, the victim strikes back and is blocked,
  // then a two-blow combo in the attacker's own style and the victim is smashed to pieces
  async function fight(A,V,vsq,to){
    const tgt=SQ(vsq), start=A.position.clone(), dir=tgt.clone().sub(start); dir.y=0; const dist=dir.length(); dir.normalize();
    const stop=tgt.clone().addScaledVector(dir,-1), u=A.userData, arm=u.arm, b=u.body;
    const zoomIn=focusTo(tgt.clone().addScaledVector(dir,-.5),.62,600);
    if(dist>1.05) await walkTo(A,stop,{leap:u.kind==='kick',home:false,ms:u.kind==='kick'?null:Math.max(380,Math.min(900,dist*190))}); else await turnTo(A,Math.atan2(dir.x,dir.z));
    await zoomIn;
    const base=A.position.clone(), vb=V.userData.body;
    await turnTo(V,Math.atan2(-dir.x,-dir.z),140);
    const lunge=(amt)=>A.position.copy(base).addScaledVector(dir,amt), hitPos=tgt.clone().add(new THREE.Vector3(0,.7,0));
    const recoil=async(amt=.18)=>{ await tween(170,p=>{ const k=Math.sin(p*Math.PI); vb.position.set(dir.x*amt*k,0,dir.z*amt*k); vb.rotation.x=-.45*k; vb.rotation.z=.25*k*(Math.random()<.5?1:-1); }); };
    // victim strikes back – blocked with a clang
    FXp('swing');
    await tween(160,p=>{ vb.position.set(-dir.x*.35*p,0,-dir.z*.35*p); vb.rotation.x=.3*p; },out);
    FXp('clang'); sparks(base.clone().addScaledVector(dir,.5).add(new THREE.Vector3(0,.8,0)),14,[0xffffff,0x9ad7ff,0xffd34a],.7); shake=Math.max(shake,.12);
    await Promise.all([tween(200,p=>{ vb.position.set(-dir.x*.35*(1-p),0,-dir.z*.35*(1-p)); vb.rotation.x=.3*(1-p); }), tween(200,p=>lunge(-.25*Math.sin(p*Math.PI)))]);
    // the combo: a first blow that staggers, then the finisher
    for(const final of [false,true]){
      const P=final?1.6:.8;
      const hit=async(word,snd)=>{ FXp(snd); sparks(hitPos,final?40:16,PCOL,P); shake=Math.max(shake,.16*P);
        if(final){ pow(tgt,word); flash(V); await wait(110); } };     // tiny freeze on the big hit
      switch(u.kind){
        case 'poke':
          await tween(170,p=>{ arm.rotation.x=1.45*p; });
          for(let k=0;k<(final?3:2);k++){ FXp('swing'); await tween(90,p=>lunge(.3*p),out); if(k<(final?2:1)){ FXp('clang'); sparks(hitPos,6,PCOL,.5); recoil(.12); } await tween(80,p=>lunge(.3*(1-p))); }
          await tween(90,p=>lunge(.42*p),out); await hit('POW!','clang'); break;
        case 'slam':
          await tween(200,p=>{ b.scale.set(1+.15*p,1-.25*p,1+.15*p); });
          FXp('swing');
          await tween(final?480:360,p=>{ b.scale.set(1,1,1); A.position.y=Math.sin(p*Math.PI)*(final?1.8:1); lunge(.45*p); b.rotation.x=.6*Math.sin(p*Math.PI); },lin);
          A.position.y=0; await hit('WHAM!','boom'); if(final) shake=.45;
          await tween(200,p=>{ const k=Math.sin(p*Math.PI); b.scale.set(1+.2*k,1-.3*k,1+.2*k); lunge(.45*(1-p)); }); break;
        case 'kick':
          await tween(230,p=>{ b.rotation.x=-.75*p; A.position.y=.2*p; });
          FXp('swing');
          await tween(120,p=>{ b.rotation.x=-.75+1.2*p; lunge(.45*p); A.position.y=.2*(1-p); },out);
          await hit('THUD!','thud');
          await tween(220,p=>{ b.rotation.x=.45*(1-p); lunge(.45*(1-p)); }); break;
        case 'zap':{
          await tween(200,p=>{ arm.rotation.x=.95*p; });
          A.updateMatrixWorld(true); const from=u.tip.getWorldPosition(new THREE.Vector3()), seg=hitPos.clone().sub(from);
          const beam=new THREE.Mesh(CYL,new THREE.MeshBasicMaterial({color:PAL[u.side].acc,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
          beam.position.copy(from).addScaledVector(seg,.5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),seg.clone().normalize()); scene.add(beam);
          FXp('zap');
          await tween(final?650:380,p=>{ const w=(final?.09:.05)+.05*Math.random(); beam.scale.set(w,seg.length(),w); beam.material.opacity=.5+.5*Math.random(); vb.rotation.z=Math.sin(p*45)*.2; if(Math.random()<.4) sparks(hitPos,2,[0xffffff,PAL[u.side].acc],.6); },lin);
          scene.remove(beam); beam.material.dispose(); vb.rotation.z=0; await hit('ZAP!','clang');
          await tween(200,p=>{ arm.rotation.x=.95*(1-p); }); break; }
        case 'magic':{
          FXp('magic');
          await tween(260,p=>{ arm.rotation.x=1.1*p; arm.rotation.y=p*Math.PI*2; });
          A.updateMatrixWorld(true); const from=u.tip.getWorldPosition(new THREE.Vector3());
          const orb=new THREE.Mesh(SPH,new THREE.MeshBasicMaterial({color:PAL[u.side].acc})); orb.scale.setScalar(final?.2:.12); scene.add(orb);
          const halo=new THREE.Mesh(SPH,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false})); orb.add(halo); halo.scale.setScalar(1.8);
          await tween(320,p=>{ orb.position.lerpVectors(from,hitPos,p); orb.position.y+=Math.sin(p*Math.PI)*.6; orb.rotation.y=p*10; if(Math.random()<.5) sparks(orb.position,1,[0xffffff,PAL[u.side].acc],.3); },lin);
          scene.remove(orb); orb.material.dispose(); halo.material.dispose(); await hit('KAPOW!','zap'); sparks(hitPos,final?24:8,[PAL[u.side].acc,0xffffff],P);
          await tween(200,p=>{ arm.rotation.x=1.1*(1-p); arm.rotation.y=0; }); break; }
        default: // bonk
          await tween(220,p=>{ arm.rotation.x=-1.4*p; b.rotation.x=-.15*p; });
          FXp('swing');
          await tween(120,p=>{ arm.rotation.x=-1.4+3.2*p; b.rotation.x=-.15+.35*p; lunge(.35*p); },out);
          await hit('BONK!','clang');
          await tween(220,p=>{ arm.rotation.x=1.8*(1-p); b.rotation.x=.2*(1-p); lunge(.35*(1-p)); });
      }
      if(!final) await recoil(.35);
    }
    // smash! the victim breaks apart and leaves a scorch mark
    FXp('boom'); shatter(V,dir); scorch(tgt); shake=Math.max(shake,.35);
    await wait(250);
    await Promise.all([walkTo(A,tgt,{face:false}), focusTo(new THREE.Vector3(),1,700)]);
  }

  async function animateMove(ops){
    const A=pieces[ops.main.from]; if(!A) return snap(lastSt.b);
    pieces[ops.main.from]=null; pickBob=-1;
    const V=ops.victim?pieces[ops.victim.sq]:null; if(ops.victim) pieces[ops.victim.sq]=null;
    const leap=A.userData.ch.toLowerCase()==='n', jobs=[];
    if(V) jobs.push(fight(A,V,ops.victim.sq,ops.main.to));
    else jobs.push(walkTo(A,SQ(ops.main.to),{leap}));
    if(ops.rook){ const R=pieces[ops.rook.from]; pieces[ops.rook.from]=null; if(R){ pieces[ops.rook.to]=R; jobs.push(wait(250).then(()=>walkTo(R,SQ(ops.rook.to),{leap:true}))); } }
    await Promise.all(jobs);
    place(A,ops.main.to); pieces[ops.main.to]=A;
    if(ops.rook&&pieces[ops.rook.to]) place(pieces[ops.rook.to],ops.rook.to);
    if(ops.promo){ // the pawn becomes a queen in a burst of sparkles
      FXp('magic'); const Q=makePiece(ops.promo); place(Q,ops.main.to); Q.scale.setScalar(.01); pieceGroup.add(Q);
      sparks(SQ(ops.main.to).add(new THREE.Vector3(0,.6,0)),30,[0xffffff,0xffd34a,PAL[cSide(ops.promo)].acc]);
      await tween(300,p=>{ A.scale.setScalar(1-p); A.rotation.y+=.3; });
      drop(A); pieces[ops.main.to]=Q;
      await tween(450,p=>{ Q.scale.setScalar(p<.7?p/.7*1.2:1.2-.2*(p-.7)/.3); Q.rotation.y=homeAng+(1-p)*Math.PI*2; },lin);
      place(Q,ops.main.to);
    }
  }
  function explain(pb,nb,last){
    if(!pb||!last||last.length<2||pb===nb) return null;
    const [f,t]=last, p=pb[f]; if(!p||p==='.'||nb[f]!=='.') return null;
    const b=[...pb], ops={main:{from:f,to:t},victim:null,rook:null,promo:null};
    if(b[t]!=='.') ops.victim={sq:t};
    if(p.toLowerCase()==='p'&&(f&7)!==(t&7)&&b[t]==='.'){ const v=(f&~7)|(t&7); ops.victim={sq:v}; b[v]='.'; }
    if(p.toLowerCase()==='k'&&Math.abs((t&7)-(f&7))===2){ const row=f&~7, ks=(t&7)>(f&7), rf=row+(ks?7:0), rt=row+(ks?5:3); ops.rook={from:rf,to:rt}; b[rt]=b[rf]; b[rf]='.'; }
    b[t]=p; b[f]='.';
    if(nb[t]!==p){ ops.promo=nb[t]; b[t]=nb[t]; }
    return b.join('')===nb?ops:null;
  }

  // check / checkmate / game over effects for the newest state
  async function effects(st){
    const ck=st.b+'|'+(st.check?st.turn:'');
    if(st.check&&!st.over&&ck!==checkKey){ checkKey=ck; const K=pieces[st.b.indexOf(st.turn==='w'?'K':'k')];
      FXp('check'); banner('CHECK!','check');
      if(K){ const b=K.userData.body; await tween(700,p=>{ b.rotation.z=Math.sin(p*Math.PI*8)*.18*(1-p); b.position.y=Math.abs(Math.sin(p*Math.PI*4))*.12*(1-p); },lin); b.rotation.z=0; b.position.y=0; } }
    else if(!st.check) checkKey=ck;
    const ok=st.over?st.b+'|'+JSON.stringify(st.over):'';
    if(st.over&&ok!==overKey){ overKey=ok; const w=st.over.winner;
      if(!w){ banner('DRAW 🤝','draw'); return; }
      const loser=w==='w'?'b':'w', K=pieces[st.b.indexOf(loser==='w'?'K':'k')];
      banner(st.over.mate?'CHECKMATE!':(w==='w'?'WHITE':'BLACK')+' WINS!','mate'); FXp(st.over.mate?'mate':'win');
      if(K&&!toppled){ toppled=true; const b=K.userData.body; const fall=(Math.random()<.5?1:-1)*Math.PI/2*.92; await tween(1100,p=>{ b.rotation.z=fall*p; b.position.y=.25*p; },p=>p<.6?inn(p/.6)*.6:.6+out((p-.6)/.4)*.4); FXp('thud'); sparks(K.position.clone().add(new THREE.Vector3(0,.2,0)),14,[0xdddddd,0x999999],.6); }
      if(st.over.mate) FXp('win');
      const winners=pieces.filter(g=>g&&g.userData.side===w);
      for(let k=0;k<3;k++){ sparks(new THREE.Vector3((Math.random()-.5)*6,3,(Math.random()-.5)*6),20,[0xff4b4b,0xffd34a,0x4fd05a,0x2f7de1,0xffffff],.9); }
      await Promise.all(winners.map((g,k)=>wait(k*60).then(()=>tween(700,p=>{ g.position.y=Math.abs(Math.sin(p*Math.PI*2))*.35; },lin))));
    }
    else if(!st.over){ overKey=''; if(toppled) snap(st.b); if(/mate|draw/.test(msg.className)){ banDur=0; msg.className='c3dmsg'; msg.style.opacity=0; } }
  }

  function paintMarks(st){
    marks.clear(); if(!st) return;
    const add=(geo,mat,i,y=.012)=>{ const m=new THREE.Mesh(geo,mat); const p=SQ(i); m.position.set(p.x,y,p.z); m.rotation.x=-Math.PI/2; marks.add(m); return m; };
    for(const i of st.last||[]) add(PLANE,MK.last,i);
    if(st.check&&!st.over){ const k=st.b.indexOf(st.turn==='w'?'K':'k'); if(k>=0) add(PLANE,MK.check,k,.014).userData.pulse=true; }
    if(st.pick>=0) add(PLANE,MK.pick,st.pick,.016);
    for(const i of st.targets||[]) st.b[i]==='.'?add(DOT,MK.dot,i,.018):add(RING,MK.ring,i,.018);
    pickBob=st.pick>=0?st.pick:-1;
    for(let i=0;i<64;i++){ const g=pieces[i]; if(g&&i!==pickBob&&!running) g.position.y=0; }
  }

  async function pump(){
    if(running) return; running=true; seqT0=now();
    try{
      do{
        while(queue.length){ const st=queue.shift(); curB=st.b; paintMarks({b:st.b,last:[]});
          const ops=explain(shownB,st.b,st.last);
          if(ops){ try{ await animateMove(ops); }catch(e){ console.warn('chess3d',e); snap(st.b); } } else snap(st.b);
          shownB=st.b; curB=null; seqT0=now(); }
        if(lastSt){ paintMarks(lastSt); await effects(lastSt); }
      }while(queue.length);
    }catch(e){ console.warn('chess3d',e); }
    running=false; if(lastSt) paintMarks(lastSt); kick();
  }

  /* render loop: full speed while something moves, slow otherwise */
  let raf=0, lastDraw=0, slowN=0, slowSum=0, slowDone=false, prevT=0;
  let dirty=true;
  function kick(){ dirty=true; if(!raf) raf=requestAnimationFrame(frame); }
  let frames=0;
  function frame(t){ raf=0; frames++;
    const ban=paintBanner(t), active=ban||tweens.length||parts.length||shake>0.001||running;
    const dt=Math.min(.05,(t-(prevT||t))/1000); prevT=t;
    for(const tw of tweens.slice()){ const p=Math.min(1,(t-tw.t0)/tw.dur); let bad=false; try{ tw.fn(tw.ez(Math.max(0,p))); }catch(e){ bad=true; console.warn('chess3d anim',e); } if(p>=1||bad){ tweens.splice(tweens.indexOf(tw),1); tw.res(); } }
    for(const q of parts.slice()){ q.life+=dt; q.v.y-=9*dt; q.m.position.addScaledVector(q.v,dt); q.m.rotation.x+=q.spin*dt; q.m.rotation.y+=q.spin*dt;
      if(q.m.position.y<.03){ q.m.position.y=.03; q.v.multiplyScalar(.5); q.v.y=Math.abs(q.v.y)*.3; }
      const fade=1-Math.max(0,(q.life-q.max*.6)/(q.max*.4)); if(q.chunk) q.m.scale.setScalar(q.size*fade); else q.m.material.opacity=fade;
      if(q.life>=q.max){ scene.remove(q.m); if(!q.chunk) q.m.material.dispose(); parts.splice(parts.indexOf(q),1); } }
    for(const m of marks.children) if(m.userData.pulse) m.material.opacity=.35+.3*Math.sin(t/180);
    if(pickBob>=0&&pieces[pickBob]&&!running) pieces[pickBob].position.y=.12+.06*Math.sin(t/160);
    camAng+=(camTarget-camAng)*Math.min(1,dt*6);
    const r=12.2*Math.max(1,1.3/(W/H))*zoom, sx=shake>0?(Math.random()-.5)*shake:0, sy=shake>0?(Math.random()-.5)*shake:0; shake*=.88; if(shake<.002) shake=0;
    camera.position.set(focus.x+Math.sin(camAng)*r*.62+sx,r*.78+sy,focus.z+Math.cos(camAng)*r*.62); camera.lookAt(focus.x+Math.sin(camAng)*.38*zoom,-.6*zoom,focus.z+Math.cos(camAng)*.38*zoom);
    const idle=!active&&Math.abs(camTarget-camAng)<.001, still=idle&&pickBob<0&&!(lastSt&&lastSt.check&&!lastSt.over)&&!dirty;
    if(!idle||(!still&&t-lastDraw>90)||dirty){ dirty=false; const t0=performance.now(); renderer.render(scene,camera); lastDraw=t;
      if(active&&!slowDone&&!document.hidden){ slowSum+=dt; slowN++; if(slowN>=90){ slowDone=true; if(slowSum/slowN>.058) onSlow(); } } }
    if(!raf&&(active||!idle||el.isConnected)) raf=requestAnimationFrame(frame);   // (kick() may already have asked for the next frame)
  }

  canvas.addEventListener('click',e=>{
    if(running||tweens.length) return;
    const rc=canvas.getBoundingClientRect(), ndc=new THREE.Vector2((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1), ray=new THREE.Raycaster();
    ray.setFromCamera(ndc,camera);
    const hit=ray.intersectObjects(pieceGroup.children,true)[0];
    if(hit){ let o=hit.object; while(o&&o.parent!==pieceGroup) o=o.parent; const i=pieces.indexOf(o); if(i>=0) return onTap(i); }
    const p=new THREE.Vector3(); if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),p)){ const c=Math.floor(p.x+4), r=Math.floor(p.z+4); if(c>=0&&c<8&&r>=0&&r<8) onTap(r*8+c); }
  });

  if(location.hostname==='localhost') window.__c3dbg=()=>({frames,objs:scene.children.length,mem:renderer.info.memory,raf,conn:el.isConnected,tw:tweens.map(t=>[t.dur,now()-t.t0]),running,tweens:tweens.length,queue:queue.length,shownB,lastB:lastSt&&lastSt.b,over:lastSt&&lastSt.over});
  return {
    el,
    size(w,h){ w=Math.round(w); h=Math.round(h); if(w===W&&h===H&&canvas.style.width) return; W=w; H=h; renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix(); kick(); },
    update(st){ lastSt=st; const tail=queue.length?queue[queue.length-1].b:curB||shownB;
      if(st.b!==tail) queue.push(st);
      if(!running) pump(); kick(); },
    busy(){ return (running||tweens.length>0||queue.length>0)&&now()-seqT0<9000; },
    flip(){ flipped=!flipped; camTarget=flipped?Math.PI:0; homeAng=flipped?Math.PI:0;
      if(!running) for(const g of pieces) if(g){ const a0=g.rotation.y; tween(500,p=>{ g.rotation.y=lerpAng(a0,homeAng,p); }); }
      kick(); },
    finish(){ finishAll(); },
    sqToScreen(i,y=0){ const v=SQ(i).setY(y).project(camera), rc=canvas.getBoundingClientRect(); return [rc.left+(v.x+1)/2*rc.width, rc.top+(1-v.y)/2*rc.height]; },
    lowGfx(){ if(lowGfx) return; lowGfx=true; renderer.setPixelRatio(1); renderer.shadowMap.enabled=false; sun.castShadow=false; kick(); },
  };
}
