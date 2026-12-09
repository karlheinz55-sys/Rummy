// chess3d.js – the 3D "battle" chess board for the tablet (board.html). Loaded on demand, only when chess is shown in 3D.
// Our own armoured characters (squires, stone golems, armoured war-horses, battle wizards, a dragon queen, a warlord king)
// walk to their square, and every capture is a short fight: the defender strikes back in its own way, the attacker lands
// a combo in its own style and the defender dies in a way that suits the attacker (slashed, squashed, launched, turned to
// stone, burnt to ash, cleaved). High graphics add a castle courtyard with torches and a night sky; low graphics keep
// just the board. The chess rules stay in board.html – this file only draws, animates and turns taps into squares.
//
// API:  const v = create({onTap(i), onSlow(), quality:'high'|'low'})   (throws if WebGL is unavailable)
//   v.el                 element to put in the page (keep re-using it, it holds the canvas)
//   v.size(w,h)          canvas size in CSS pixels
//   v.update(st)         st = {b, last:[from,to], pick, targets:[sq..], check:bool, turn:'w'|'b', over:null|{winner:'w'|'b'|null, mate}}
//   v.busy()             true while a move / fight / effect is still playing (bots wait for it, taps are ignored)
//   v.flip()             look from the other side
//   v.finish()           jump to the end of any animation (used when switching to 2D)
//   v.setQuality(q)      'high' (castle, torches, shadows) or 'low' (board only, no shadows – for slow tablets)
import * as THREE from './lib/three.min.js?v=2';

const FXp=n=>{ const F=globalThis.FX; if(F) F.play(n); };
const now=()=>performance.now();
const cSide=ch=>!ch||ch==='.'?null:ch===ch.toUpperCase()?'w':'b';
const SQ=i=>new THREE.Vector3((i&7)-3.5,0,(i>>3)-3.5);
const ease=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2, lin=p=>p, out=p=>1-(1-p)*(1-p), inn=p=>p*p;
const lerpAng=(a,b,p)=>{ let d=((b-a)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI; return a+d*p; };
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------------- shared geometry / materials ---------------- */
const SPH=new THREE.SphereGeometry(1,16,12), BOX=new THREE.BoxGeometry(1,1,1), CYL=new THREE.CylinderGeometry(1,1,1,14), CONE=new THREE.ConeGeometry(1,1,12);
const PLANE_GEO=new THREE.PlaneGeometry(1,1);
const PSCALE=1.22;                                 // characters are drawn a bit bigger than a square's worth
const SHARED=new Set([SPH,BOX,CYL,CONE,PLANE_GEO]);
const PAL={
  w:{metal:0xdde3ea, trim:0xd9a13b, cloth:0x2f6fe0, leather:0x6b4a2a, stone:0xd9d0bf, glow:0x9fe8ff, horse:0xf1e9dc},
  b:{metal:0x3d414d, trim:0xc07a3a, cloth:0xc4232f, leather:0x2a1d16, stone:0x4a4552, glow:0xff5a1f, horse:0x2b2630}};
const MATS={};
function mats(side){
  if(MATS[side]) return MATS[side]; const c=PAL[side], S=(o)=>new THREE.MeshStandardMaterial(o);
  return MATS[side]={
    metal:S({color:c.metal,roughness:.28,metalness:.85}), trim:S({color:c.trim,roughness:.3,metalness:.8}),
    cloth:S({color:c.cloth,roughness:.75}), leather:S({color:c.leather,roughness:.8}), stone:S({color:c.stone,roughness:.95}),
    horse:S({color:c.horse,roughness:.6}), visor:S({color:0x0b0b10,roughness:.5}),
    glow:S({color:c.glow,emissive:c.glow,emissiveIntensity:1.6}),
    crystal:S({color:c.cloth,emissive:c.cloth,emissiveIntensity:1.2,roughness:.2}),
    wing:S({color:c.cloth,roughness:.6,side:THREE.DoubleSide})};
}
const STONE=new THREE.MeshStandardMaterial({color:0x8d8a85,roughness:1});
function mesh(geo,mat,[x,y,z]=[0,0,0],[sx,sy,sz]=[1,1,1],parent,[rx,ry,rz]=[0,0,0]){ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.rotation.set(rx,ry,rz); m.castShadow=true; if(parent) parent.add(m); return m; }
const lathe=(pts,mat,parent)=>{ const m=new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),20),mat); m.castShadow=true; parent.add(m); return m; };
const grp=(parent,[x,y,z]=[0,0,0])=>{ const g=new THREE.Group(); g.position.set(x,y,z); parent.add(g); return g; };
// visor eyes: two glowing slits
function slits(g,m,y,z,spread=.055){ for(const s of [-1,1]) mesh(BOX,m.glow,[s*spread,y,z],[.055,.022,.02],g); }
// a pair of armoured legs (pivot at the hip) – swung when walking
function legs(body,m,hipY,spread,{mat=m.metal,boot=m.leather,len=null,w=.055}={}){ const L=len||hipY-.03, res=[];
  for(const s of [-1,1]){ const leg=grp(body,[s*spread,hipY,0]); mesh(CYL,mat,[0,-L/2,0],[w,L,w],leg); mesh(BOX,boot,[0,-L+.02,.035],[w*2.1,.07,w*3.2],leg); res.push(leg); }
  return res; }
// merge the plain meshes of every group into as few meshes as possible: colours go into the vertices, so each group needs
// only one shiny-metal mesh, one matte mesh and its glowing bits (far fewer draw calls – a big help on tablets)
const VCM={};
function vcMat(key){ if(!VCM[key]){ const metal=key.includes('metal'); VCM[key]=new THREE.MeshStandardMaterial({vertexColors:true,roughness:metal?.3:.75,metalness:metal?.82:.05,side:key.includes('ds')?THREE.DoubleSide:THREE.FrontSide}); } return VCM[key]; }
function bake(g){
  const kids=g.children.filter(o=>o.isMesh&&!o.userData.keep), groups=g.children.filter(o=>!o.isMesh);
  const byKey=new Map();
  for(const m of kids){ const mt=m.material, glow=mt.emissive&&mt.emissive.getHex()!==0&&mt.emissiveIntensity>0;
    const key=glow||mt.map?mt:(mt.side===THREE.DoubleSide?'ds-':'')+(mt.metalness>.5?'metal':'matte');
    if(!byKey.has(key)) byKey.set(key,[]); byKey.get(key).push(m); }
  for(const [key,list] of byKey){ const vc=typeof key==='string'; if(!vc&&list.length<2) continue;
    const geos=list.map(m=>{ m.updateMatrix(); const q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone(); q.applyMatrix4(m.matrix);
      for(const k of Object.keys(q.attributes)) if(!['position','normal','uv'].includes(k)) q.deleteAttribute(k);
      if(vc){ const n=q.attributes.position.count, c=m.material.color, arr=new Float32Array(n*3); for(let i=0;i<n;i++){ arr[i*3]=c.r; arr[i*3+1]=c.g; arr[i*3+2]=c.b; } q.setAttribute('color',new THREE.BufferAttribute(arr,3)); }
      return q; });
    const merged=THREE.mergeGeometries(geos,false); geos.forEach(q=>q.dispose()); if(!merged) continue;
    for(const m of list){ g.remove(m); if(!SHARED.has(m.geometry)) m.geometry.dispose(); }
    const mm=new THREE.Mesh(merged,vc?vcMat(key):key); mm.castShadow=true; g.add(mm); }
  for(const c of groups) bake(c);
}

/* ---------------- the characters ---------------- */
function wingShape(){ const s=new THREE.Shape(); s.moveTo(0,0); s.quadraticCurveTo(.25,.35,.62,.42); s.lineTo(.5,.22); s.lineTo(.58,.08); s.lineTo(.42,0); s.lineTo(.46,-.16); s.lineTo(.26,-.1); s.quadraticCurveTo(.12,-.12,0,0); return new THREE.ShapeGeometry(s,6); }
function makePiece(ch){
  const side=cSide(ch), t=ch.toLowerCase(), m=mats(side), g=new THREE.Group(), sc=grp(g), body=grp(sc); sc.scale.setScalar(PSCALE);
  const disc=mesh(new THREE.CylinderGeometry(.3,.3,.02,24),m.cloth,[0,.01,0],[1,1,1],g); disc.castShadow=false;   // team-coloured footprint
  let arm=grp(body), shield=null, tip=null, feet=[], wings=null, head=null, kind='sword', block='weapon';
  if(t==='p'){ kind='sword'; block='shield';                       // SQUIRE: helmet, tabard, short sword, round shield
    feet=legs(body,m,.3,.085);
    lathe([[0,.27],[.21,.27],[.19,.42],[.16,.58],[0,.6]],m.cloth,body);
    mesh(CYL,m.metal,[0,.5,0],[.17,.22,.15],body); mesh(CYL,m.trim,[0,.38,0],[.18,.04,.16],body);
    head=grp(body,[0,.72,0]); mesh(SPH,m.metal,[0,0,0],[.15,.15,.15],head); mesh(BOX,m.visor,[0,0,.12],[.2,.06,.06],head); slits(head,m,0,.155,.05);
    mesh(BOX,m.trim,[0,.12,0],[.03,.12,.22],head); mesh(CYL,m.metal,[0,-.03,0],[.165,.03,.165],head);
    arm.position.set(.22,.52,.02); mesh(SPH,m.metal,[0,0,0],[.075,.075,.075],arm); mesh(CYL,m.leather,[0,-.1,.06],[.03,.1,.03],arm,[1.2,0,0]);
    const sw=grp(arm,[0,-.14,.12]); mesh(BOX,m.trim,[0,0,0],[.16,.03,.04],sw); mesh(BOX,m.metal,[0,.25,0],[.045,.46,.018],sw); tip=mesh(BOX,m.metal,[0,.5,0],[.02,.04,.012],sw);
    shield=grp(body,[-.24,.45,.06]); mesh(CYL,m.cloth,[0,0,0],[.17,.035,.17],shield,[Math.PI/2,0,0]); mesh(new THREE.TorusGeometry(.17,.018,6,20),m.trim,[0,0,.02],[1,1,1],shield); mesh(SPH,m.trim,[0,0,.03],[.045,.045,.03],shield);
  } else if(t==='r'){ kind='slam'; block='fists';                   // STONE GOLEM: walking tower with huge fists
    feet=legs(body,m,.28,.13,{mat:m.stone,boot:m.stone,w:.085});
    mesh(BOX,m.stone,[0,.52,0],[.46,.5,.36],body); mesh(BOX,m.stone,[0,.5,0],[.5,.12,.4],body);
    head=grp(body,[0,.85,0]); mesh(CYL,m.stone,[0,0,0],[.2,.22,.2],head);
    for(let k=0;k<4;k++){ const a=k/4*Math.PI*2+Math.PI/4; mesh(BOX,m.stone,[Math.sin(a)*.17,.15,Math.cos(a)*.17],[.1,.1,.1],head,[0,a,0]); }
    mesh(BOX,m.visor,[0,0,.17],[.24,.07,.08],head); slits(head,m,0,.215,.07);
    mesh(BOX,m.trim,[0,.32,.19],[.3,.05,.02],body); mesh(BOX,m.cloth,[0,.62,.185],[.12,.22,.01],body);
    arm.position.set(.33,.68,0); mesh(BOX,m.stone,[0,-.15,0],[.12,.3,.12],arm); mesh(BOX,m.stone,[0,-.34,.03],[.2,.18,.2],arm); tip=mesh(BOX,m.trim,[0,-.34,.13],[.14,.04,.02],arm);
    shield=grp(body,[-.33,.68,0]); mesh(BOX,m.stone,[0,-.15,0],[.12,.3,.12],shield); mesh(BOX,m.stone,[0,-.34,.03],[.2,.18,.2],shield);
  } else if(t==='n'){ kind='trample'; block='rear';                // ARMOURED WAR-HORSE: barding, face plate, horn, plume
    for(const [z,k] of [[.17,0],[.17,1],[-.17,1],[-.17,0]]){ const s=k?1:-1, leg=grp(body,[s*.1,.34,z]); mesh(CYL,m.horse,[0,-.16,0],[.045,.32,.045],leg); mesh(CYL,m.metal,[0,-.31,0],[.055,.05,.055],leg); feet.push(leg); }
    mesh(SPH,m.horse,[0,.48,0],[.21,.19,.34],body); mesh(BOX,m.cloth,[0,.5,0],[.44,.14,.5],body); mesh(BOX,m.trim,[0,.58,0],[.45,.03,.51],body);
    mesh(BOX,m.leather,[0,.63,-.02],[.22,.06,.22],body);
    mesh(CYL,m.horse,[0,.68,.22],[.1,.36,.1],body,[.6,0,0]); mesh(CYL,m.metal,[0,.69,.23],[.105,.22,.105],body,[.6,0,0]);
    head=grp(body,[0,.86,.33]); mesh(BOX,m.horse,[0,0,.06],[.16,.16,.3],head,[.35,0,0]); mesh(BOX,m.metal,[0,.02,.1],[.17,.12,.26],head,[.35,0,0]);
    mesh(CONE,m.trim,[0,.13,.18],[.03,.18,.03],head,[.9,0,0]); slits(head,m,.03,0,.085);
    for(const s of [-1,1]) mesh(CONE,m.metal,[s*.06,.12,-.05],[.03,.09,.03],head);
    mesh(CONE,m.cloth,[0,.14,-.05],[.05,.2,.05],head,[-.5,0,0]); mesh(CONE,m.leather,[0,.5,-.36],[.05,.3,.05],body,[-2.4,0,0]);
    body.remove(arm); arm=head;                                   // (attacks with head & hooves)
  } else if(t==='b'){ kind='zap'; block='barrier';                  // BATTLE WIZARD: hooded robe, pauldrons, crystal staff
    feet=legs(body,m,.18,.07,{len:.16});
    lathe([[0,.06],[.27,.06],[.23,.25],[.17,.5],[.13,.66],[0,.68]],m.cloth,body);
    for(const s of [-1,1]) mesh(SPH,m.metal,[s*.15,.62,0],[.1,.07,.1],body); mesh(BOX,m.trim,[0,.42,.16],[.06,.4,.02],body,[-.25,0,0]);
    head=grp(body,[0,.8,0]); mesh(SPH,m.visor,[0,0,0],[.13,.13,.13],head); mesh(CONE,m.cloth,[0,.12,-.02],[.17,.42,.17],head,[-.15,0,0]); slits(head,m,0,.11,.045);
    arm.position.set(.22,.5,.04); mesh(SPH,m.metal,[0,0,0],[.06,.06,.06],arm);
    mesh(CYL,m.leather,[0,.18,0],[.022,.95,.022],arm); mesh(new THREE.TorusGeometry(.06,.012,6,14),m.trim,[0,.62,0],[1,1,1],arm,[Math.PI/2,0,0]);
    tip=mesh(new THREE.OctahedronGeometry(.08),m.crystal,[0,.73,0],[1,1.5,1],arm);
  } else if(t==='q'){ kind='fire'; block='wings';                   // DRAGON QUEEN: armoured gown, horned crown, wings, breathes fire
    feet=legs(body,m,.16,.07,{len:.14});
    lathe([[0,.06],[.31,.06],[.28,.2],[.19,.45],[.15,.62],[.17,.72],[0,.74]],m.cloth,body);
    lathe([[0,.45],[.19,.45],[.17,.6],[.15,.68],[0,.7]],m.metal,body);
    for(const s of [-1,1]) mesh(SPH,m.metal,[s*.14,.67,0],[.08,.06,.08],body);
    head=grp(body,[0,.86,0]); mesh(SPH,m.metal,[0,0,0],[.14,.14,.14],head); mesh(BOX,m.visor,[0,-.01,.1],[.17,.07,.07],head); slits(head,m,0,.135,.045);
    mesh(new THREE.TorusGeometry(.12,.02,6,18),m.trim,[0,.08,0],[1,1,1],head,[Math.PI/2,0,0]);
    for(let k=0;k<5;k++){ const a=(k-2)*.45; mesh(CONE,m.trim,[Math.sin(a)*.12,.15,Math.cos(a)*.12],[.025,.1,.025],head); }
    for(const s of [-1,1]) mesh(CONE,m.trim,[s*.13,.15,-.04],[.035,.26,.035],head,[-.5,0,-s*.7]);
    tip=grp(head,[0,-.03,.16]);                                    // where the fire comes out
    wings=[]; const wg=wingShape();
    for(const s of [-1,1]){ const w=grp(body,[s*.08,.66,-.14]); const wm=new THREE.Mesh(wg,m.wing); wm.castShadow=true; wm.scale.set(s*1.1,1.1,1); w.add(wm); mesh(CYL,m.trim,[s*.3,.18,0],[.015,.7,.015],w,[0,0,s*-1.1]); w.rotation.y=s*.5; wings.push(w); }
    arm.position.set(.23,.56,.04); mesh(SPH,m.metal,[0,0,0],[.055,.055,.055],arm); mesh(CYL,m.trim,[0,.17,0],[.016,.38,.016],arm); mesh(SPH,m.crystal,[0,.38,0],[.06,.06,.06],arm);
  } else { kind='cleave'; block='shield';                          // WARLORD KING: heavy armour, crown helm, cape, greatsword, kite shield
    feet=legs(body,m,.32,.1,{w:.065});
    lathe([[0,.3],[.25,.3],[.27,.45],[.24,.65],[.2,.8],[0,.82]],m.metal,body);
    mesh(new THREE.CylinderGeometry(.24,.34,.6,18,1,true,Math.PI/2,Math.PI),m.wing,[0,.5,-.02],[1,1,1],body);
    mesh(CYL,m.trim,[0,.5,0],[.27,.04,.27],body); mesh(BOX,m.cloth,[0,.36,.2],[.2,.28,.02],body);
    for(const s of [-1,1]) mesh(SPH,m.metal,[s*.25,.76,0],[.12,.09,.12],body);
    head=grp(body,[0,.98,0]); mesh(SPH,m.metal,[0,0,0],[.16,.17,.16],head); mesh(BOX,m.visor,[0,0,.13],[.2,.07,.07],head); slits(head,m,0,.165,.05);
    mesh(new THREE.CylinderGeometry(.15,.14,.09,14,1,true),m.trim,[0,.15,0],[1,1,1],head);
    for(let k=0;k<6;k++){ const a=k/6*Math.PI*2; mesh(CONE,m.trim,[Math.sin(a)*.14,.24,Math.cos(a)*.14],[.03,.1,.03],head); }
    mesh(SPH,m.crystal,[0,.16,.15],[.035,.035,.02],head);
    arm.position.set(.3,.66,.04); mesh(SPH,m.metal,[0,0,0],[.075,.075,.075],arm);
    const sw=grp(arm,[0,-.08,.1]); mesh(CYL,m.leather,[0,-.06,0],[.025,.16,.025],sw); mesh(BOX,m.trim,[0,.03,0],[.24,.035,.05],sw);
    mesh(BOX,m.metal,[0,.42,0],[.07,.75,.02],sw); tip=mesh(CONE,m.metal,[0,.83,0],[.035,.08,.01],sw);
    shield=grp(body,[-.3,.55,.08]); mesh(BOX,m.cloth,[0,0,0],[.26,.36,.035],shield); mesh(CONE,m.cloth,[0,-.26,0],[.13,.16,.017],shield,[Math.PI,0,0]); mesh(BOX,m.trim,[0,.02,.02],[.04,.36,.01],shield); mesh(BOX,m.trim,[0,.08,.02],[.22,.04,.01],shield);
  }
  if(tip) tip.userData.keep=true;                                  // (the tip is used as a position – keep it a separate mesh)
  bake(sc);
  sc.traverse(o=>{ if(o.isMesh) o.castShadow=o.parent===body||o.parent===head; });   // only the big parts cast shadows (halves the shadow work)
  g.userData={ch,side,t,kind,block,arm,body,shield,feet,wings,head,tip:tip||arm,shieldZ:shield?shield.position.z:0};
  return g;
}

/* ---------------- board, castle, sky ---------------- */
function canvasTex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; }
function boardTexture(){
  return canvasTex(1024,1024,(x,S)=>{ const u=S/9.2, o=.6*u;
    const fr=x.createLinearGradient(0,0,S,S); fr.addColorStop(0,'#6b4426'); fr.addColorStop(1,'#43281a'); x.fillStyle=fr; x.fillRect(0,0,S,S);
    for(let k=0;k<160;k++){ x.strokeStyle=`rgba(0,0,0,${Math.random()*.12})`; x.lineWidth=1+Math.random()*2; x.beginPath(); const y=Math.random()*S; x.moveTo(0,y); x.bezierCurveTo(S*.3,y+8,S*.6,y-8,S,y+Math.random()*10); x.stroke(); }
    for(let r=0;r<8;r++) for(let f=0;f<8;f++){ const dk=(r+f)%2; x.fillStyle=dk?'#a8754d':'#efd9b4'; x.fillRect(o+f*u,o+r*u,u+1,u+1);
      for(let k=0;k<6;k++){ x.strokeStyle=dk?'rgba(70,35,10,.13)':'rgba(150,100,50,.1)'; x.lineWidth=1.5; x.beginPath(); const yy=o+r*u+Math.random()*u; x.moveTo(o+f*u,yy); x.quadraticCurveTo(o+f*u+u/2,yy+(Math.random()-.5)*14,o+(f+1)*u,yy+(Math.random()-.5)*8); x.stroke(); } }
    x.strokeStyle='#f5c542'; x.lineWidth=5; x.strokeRect(o-4,o-4,8*u+8,8*u+8);
    x.fillStyle='#f3dcb0'; x.font=`bold ${u*.32}px Fredoka,system-ui,sans-serif`; x.textAlign='center'; x.textBaseline='middle';
    for(let k=0;k<8;k++){ const L='abcdefgh'[k], N=String(8-k), m=o+(k+.5)*u;
      x.fillText(L,m,S-o/2); x.save(); x.translate(m,o/2); x.rotate(Math.PI); x.fillText(L,0,0); x.restore();
      x.fillText(N,o/2,m); x.save(); x.translate(S-o/2,m); x.rotate(Math.PI); x.fillText(N,0,0); x.restore(); } });
}
function powTexture(word,col){
  return canvasTex(256,128,(x)=>{ x.translate(128,64); x.rotate(-.12);
    x.fillStyle='#fff'; x.beginPath(); for(let k=0;k<22;k++){ const a=k/22*Math.PI*2, r=k%2?44:62; x.lineTo(Math.cos(a)*r*1.9,Math.sin(a)*r); } x.closePath(); x.fill();
    x.font='900 50px Fredoka,Impact,system-ui,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
    x.lineWidth=10; x.strokeStyle='#2a1a00'; x.strokeText(word,0,3); x.fillStyle=col; x.fillText(word,0,3); });
}
const glowTex=()=>canvasTex(64,64,(x)=>{ const g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,220,140,1)'); g.addColorStop(.35,'rgba(255,140,40,.6)'); g.addColorStop(1,'rgba(255,80,0,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); });
function buildCastle(){
  const c=new THREE.Group(), S=(o)=>new THREE.MeshStandardMaterial(o);
  const cob=canvasTex(256,256,(x,w)=>{ x.fillStyle='#4b4652'; x.fillRect(0,0,w,w);
    for(let r=0;r<8;r++) for(let k=0;k<9;k++){ const v=70+Math.random()*40; x.fillStyle=`rgb(${v},${v-6},${v+6})`; x.beginPath(); const X=k*32+(r%2)*16-16+2, Y=r*32+2; if(x.roundRect) x.roundRect(X,Y,28,28,7); else x.rect(X,Y,28,28); x.fill(); } });
  cob.wrapS=cob.wrapT=THREE.RepeatWrapping; cob.repeat.set(14,14);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),S({map:cob,roughness:1})); ground.rotation.x=-Math.PI/2; ground.position.y=-.66; ground.receiveShadow=true; c.add(ground);
  const wallM=S({color:0x6e6878,roughness:1}), darkM=S({color:0x1a1622,roughness:1}), goldM=S({color:0xd9a13b,metalness:.8,roughness:.3});
  const roofM=[S({color:0x2f6fe0,roughness:.7}),S({color:0xc4232f,roughness:.7})], banM=roofM.map(r=>{ const b=r.clone(); b.side=THREE.DoubleSide; return b; });
  const wall=(x1,z1,x2,z2)=>{ const len=Math.hypot(x2-x1,z2-z1), a=Math.atan2(x2-x1,z2-z1), w=grp(c,[(x1+x2)/2,-.66,(z1+z2)/2]); w.rotation.y=a;
    mesh(BOX,wallM,[0,1.3,0],[.9,2.6,len],w); mesh(BOX,wallM,[0,2.62,0],[1.15,.12,len],w);
    for(let k=-len/2+.4;k<len/2;k+=1.1) mesh(BOX,wallM,[0,2.95,k],[1.1,.55,.6],w); };
  wall(-11,-10,11,-10); wall(-11,-10,-11,7); wall(11,-10,11,7);
  mesh(BOX,darkM,[0,.6,-9.5],[2.4,2.6,.2],c); mesh(CYL,darkM,[0,1.9,-9.5],[1.2,.2,1.2],c,[Math.PI/2,0,0]);
  for(const [x,z,k] of [[-11,-10,0],[11,-10,1],[-11,7,0],[11,7,1]]){ mesh(CYL,wallM,[x,1.6,z],[1.5,4.6,1.5],c); mesh(CYL,wallM,[x,4,z],[1.7,.3,1.7],c); mesh(CONE,roofM[k],[x,5.1,z],[1.9,2.2,1.9],c); }
  for(const [x,k] of [[-5,0],[-2.2,1],[2.2,0],[5,1]]){ mesh(PLANE_GEO,banM[k],[x,1.2,-9.5],[1,2.1,1],c); mesh(BOX,goldM,[x,2.3,-9.5],[1.2,.06,.06],c); mesh(CONE,banM[k],[x,.05,-9.49],[.5,.3,.01],c,[0,0,Math.PI]); }
  c.traverse(o=>{ if(o.isMesh){ o.castShadow=false; } });
  bake(c);
  // torches
  const torches=[], glow=glowTex(), postM=S({color:0x3a2a1c,roughness:.9}), bowlM=S({color:0xc07a3a,metalness:.8,roughness:.3}), flameM=S({color:0xffa030,emissive:0xff7a10,emissiveIntensity:2.2});
  for(const [x,z] of [[-5.6,-5.6],[5.6,-5.6],[-5.6,5.6],[5.6,5.6],[-8,-9.3],[8,-9.3]]){ const tg=grp(c,[x,-.66,z]);
    mesh(CYL,postM,[0,.85,0],[.07,1.7,.07],tg).castShadow=false; mesh(CYL,bowlM,[0,1.75,0],[.2,.14,.16],tg).castShadow=false;
    const fl=mesh(CONE,flameM,[0,2,0],[.13,.35,.13],tg); fl.castShadow=false;
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true})); sp.position.set(0,2.02,0); sp.scale.set(1.3,1.6,1); tg.add(sp);
    torches.push({fl,sp,ph:Math.random()*10}); }
  return {group:c,torches};
}
function skyTexture(){
  return canvasTex(512,512,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#070618'); g.addColorStop(.55,'#1d1645'); g.addColorStop(1,'#46305e'); x.fillStyle=g; x.fillRect(0,0,w,h);
    for(let k=0;k<160;k++){ x.fillStyle=`rgba(255,255,255,${Math.random()*.8})`; x.fillRect(Math.random()*w,Math.random()*h*.6,Math.random()<.1?2:1,Math.random()<.1?2:1); }
    x.fillStyle='#fff6d8'; x.shadowColor='#fff3c0'; x.shadowBlur=30; x.beginPath(); x.arc(w*.78,h*.16,22,0,7); x.fill(); });
}

/* ---------------- create ---------------- */
export function create({onTap=()=>{},onSlow=()=>{},quality='high'}={}){
  const el=document.createElement('div'); el.className='c3d';
  const canvas=document.createElement('canvas'); el.appendChild(canvas);
  const msg=document.createElement('div'); msg.className='c3dmsg'; el.appendChild(msg);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  if(!renderer.getContext()) throw new Error('no WebGL');
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(36,1.2,.1,120);
  const hemi=new THREE.HemisphereLight(0xfff4e0,0x3a2f6b,1.3); scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffffff,2.2); sun.position.set(-4,11,6);
  Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:30}); sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0015; scene.add(sun);
  const rim=new THREE.DirectionalLight(0x9ab8ff,.8); rim.position.set(5,6,-8); scene.add(rim);
  // board
  const sideM=new THREE.MeshStandardMaterial({color:0x4a2c19,roughness:.6});
  const top=new THREE.MeshStandardMaterial({map:boardTexture(),roughness:.55});
  const board=new THREE.Mesh(new THREE.BoxGeometry(9.2,.4,9.2),[sideM,sideM,top,sideM,sideM,sideM]); board.position.y=-.2; board.receiveShadow=true; scene.add(board);
  const plinth=new THREE.Mesh(new THREE.BoxGeometry(9.8,.25,9.8),new THREE.MeshStandardMaterial({color:0x2c1a10,roughness:.7})); plinth.position.y=-.52; plinth.receiveShadow=true; scene.add(plinth);
  // square markers
  const marks=new THREE.Group(); scene.add(marks);
  const PLANE=new THREE.PlaneGeometry(.98,.98), DOT=new THREE.CircleGeometry(.15,24), RING=new THREE.RingGeometry(.36,.47,32);
  const mm=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
  const MK={last:mm(0xf5c542,.42),pick:mm(0x4fd05a,.6),dot:mm(0x1a1a1a,.4),ring:mm(0xff3b3b,.75),check:mm(0xff1a1a,.55)};
  const pieces=new Array(64).fill(null), pieceGroup=new THREE.Group(); scene.add(pieceGroup);
  let homeAng=0;            // when standing still every character turns to face the viewer (models face +z)
  let flipped=false, camAng=0, camTarget=0, W=0, H=0, zoom=1, orbit=0, low=0; const focus=new THREE.Vector3();

  /* animation engine */
  let tweens=[], parts=[], shake=0, seqT0=0, running=false, queue=[], shownB=null, curB=null, lastSt=null, checkKey='', overKey='', toppled=false, pickBob=-1;
  let raf=0, lastDraw=0, slowN=0, slowSum=0, slowDone=false, prevT=0, dirty=true, frames=0;
  function kick(){ dirty=true; if(!raf) raf=requestAnimationFrame(frame); }
  const tween=(dur,fn,ez=ease)=>new Promise(res=>{ tweens.push({t0:now(),dur,fn,ez,res}); kick(); });
  const wait=ms=>tween(ms,()=>{});
  function finishAll(){ for(const t of tweens){ try{ t.fn(t.ez(1)); }catch{} t.res(); } tweens=[]; }
  // camera moves: focus point, zoom (1 = whole board), orbit (extra swing around), low (0 = high view, 1 = low battle angle)
  function camTo({pt=new THREE.Vector3(),z=1,orb=0,lw=0}={},ms=450){ const f0=focus.clone(), z0=zoom, o0=orbit, l0=low; return tween(ms,p=>{ focus.lerpVectors(f0,pt,p); zoom=z0+(z-z0)*p; orbit=o0+(orb-o0)*p; low=l0+(lw-l0)*p; }); }

  // castle courtyard (high graphics only), built the first time it's needed
  let castle=null, torchLights=[], sky=null;
  function setQuality(q){ quality=q==='low'?'low':'high'; const hi=quality==='high';
    renderer.setPixelRatio(hi?Math.min(window.devicePixelRatio||1,1.5):1); if(W) renderer.setSize(W,H);
    renderer.shadowMap.enabled=hi; sun.castShadow=hi;
    if(hi&&!castle){ castle=buildCastle(); scene.add(castle.group); sky=skyTexture();
      for(const [x,z] of [[-5.6,-5.6],[5.6,-5.6]]){ const L=new THREE.PointLight(0xff8a30,9,14,1.6); L.position.set(x,1.6,z); scene.add(L); torchLights.push(L); } }
    if(castle) castle.group.visible=hi; torchLights.forEach(L=>{ L.visible=hi; });
    scene.background=hi?sky:null; scene.fog=hi?new THREE.Fog(0x1d1645,22,48):null;
    hemi.intensity=hi?1.05:1.3; sun.intensity=hi?1.9:2.2;
    scene.traverse(o=>{ if(o.material&&!Array.isArray(o.material)) o.material.needsUpdate=true; }); kick(); }

  function rest(g){ const u=g.userData; u.body.position.set(0,0,0); u.body.rotation.set(0,0,0); u.body.scale.setScalar(1); u.arm.rotation.set(0,0,0);
    if(u.shield){ u.shield.rotation.set(0,0,0); u.shield.position.z=u.shieldZ; } u.feet.forEach(f=>f.rotation.set(0,0,0)); if(u.wings) u.wings.forEach((w,k)=>w.rotation.set(0,k?.5:-.5,0)); }
  function place(g,i){ const p=SQ(i); g.position.set(p.x,0,p.z); g.rotation.set(0,homeAng,0); g.scale.setScalar(1); rest(g); }
  // free a removed character's own geometry / cloned materials (shared ones stay) – keeps long games from slowing down
  function drop(g){ if(!g) return; if(g.parent) g.parent.remove(g); const keep=new Set([...Object.values(MATS).flatMap(o=>Object.values(o)),...Object.values(VCM)]); keep.add(STONE);
    g.traverse(o=>{ if(!o.isMesh) return; if(!SHARED.has(o.geometry)) o.geometry.dispose(); if(!keep.has(o.material)) o.material.dispose(); }); }
  function snap(b){ for(let i=0;i<64;i++){ if(pieces[i]){ drop(pieces[i]); pieces[i]=null; } const ch=b[i]; if(ch!=='.'){ const g=makePiece(ch); place(g,i); pieceGroup.add(g); pieces[i]=g; } }
    toppled=false; focus.set(0,0,0); zoom=1; orbit=0; low=0; }

  // limbs: swing legs / wings while moving
  function stride(g,ph,amt=1){ const u=g.userData; u.feet.forEach((f,k)=>{ f.rotation.x=Math.sin(ph+(k%2?Math.PI:0))*.55*amt; });
    if(u.t!=='n'&&u.t!=='r') u.arm.rotation.x=Math.sin(ph+Math.PI)*.25*amt; if(u.wings) u.wings.forEach((w,k)=>{ w.rotation.y=(k?.5:-.5)+(k?1:-1)*Math.sin(ph*1.5)*.45*amt; }); }
  async function turnTo(g,ang,ms=140){ const a0=g.rotation.y; await tween(ms,p=>{ g.rotation.y=lerpAng(a0,ang,p); }); }
  // walk (or leap) a piece to a point, facing where it goes, then face home again
  async function walkTo(g,to,{leap=false,face=true,home=true,ms=null}={}){
    const from=g.position.clone(), d=to.clone().sub(from); d.y=0; const dist=d.length(); if(dist<.01) return;
    if(face) await turnTo(g,Math.atan2(d.x,d.z));
    const u=g.userData, b=u.body, dur=ms||(leap?720:Math.max(450,Math.min(1500,dist*320))), steps=Math.max(2,Math.round(dist*(u.t==='n'?1.6:2.4))), heavy=u.t==='r';
    let lastStep=0;
    await tween(dur,p=>{ g.position.lerpVectors(from,to,p);
      if(leap){ g.position.y=Math.sin(p*Math.PI)*1.4; b.rotation.x=Math.sin(p*Math.PI*2)*-.35; stride(g,p*Math.PI*3,1.4); }
      else{ const ph=p*steps*Math.PI; g.position.y=Math.abs(Math.sin(ph))*(heavy?.05:.09); b.rotation.z=Math.sin(ph)*(heavy?.12:.06); stride(g,ph);
        const st=Math.floor(p*steps); if(st>lastStep&&st<steps){ lastStep=st; FXp(heavy?'thud':'step'); if(heavy) shake=Math.max(shake,.04); } }
    },leap?lin:ease);
    g.position.y=0; rest(g);
    if(leap){ FXp(u.t==='n'?'gallop':'hop'); await tween(140,p=>{ const k=Math.sin(p*Math.PI); b.scale.set(1+.15*k,1-.2*k,1+.15*k); }); }
    if(home) await turnTo(g,homeAng,180);
  }

  /* effects */
  const PARTGEO=new THREE.BoxGeometry(.07,.07,.07), PCOL=[0xffd34a,0xffffff,0xff8a2a,0xffef9a], PMAT=new Map();
  const pmat=c=>{ if(!PMAT.has(c)) PMAT.set(c,new THREE.MeshBasicMaterial({color:c})); return PMAT.get(c); };
  function sparks(pos,n=22,cols=PCOL,power=1){ for(let k=0;k<n;k++){ const m=new THREE.Mesh(PARTGEO,pmat(cols[k%cols.length]));
    m.position.copy(pos); const a=Math.random()*Math.PI*2, s=(1.5+Math.random()*2.5)*power;
    parts.push({m,v:new THREE.Vector3(Math.cos(a)*s,(2+Math.random()*3)*power,Math.sin(a)*s),life:0,max:.7+Math.random()*.5,spin:Math.random()*10,size:1,grav:9}); scene.add(m); } kick(); }
  function embers(pos,n=10,col=[0xff7a10,0xffc040,0xff3010]){ for(let k=0;k<n;k++){ const m=new THREE.Mesh(PARTGEO,pmat(col[k%col.length])); m.position.copy(pos).add(new THREE.Vector3(rnd(-.25,.25),rnd(0,.8),rnd(-.25,.25)));
    parts.push({m,v:new THREE.Vector3(rnd(-.3,.3),rnd(.8,2),rnd(-.3,.3)),life:0,max:rnd(.6,1.2),spin:5,size:rnd(.6,1.2),grav:-.5}); scene.add(m); } kick(); }
  const POW=[['POW!','#ffd23a'],['BONK!','#ff7a2a'],['WHAM!','#ff4b4b'],['KAPOW!','#7ee0ff'],['ZAP!','#b98cff'],['THUD!','#9bff7a'],['SLASH!','#ffffff'],['CRUNCH!','#ffb35a'],['FWOOSH!','#ff8a2a'],['CLANG!','#cfe8ff']];
  async function pow(pos,word){ const [w,c]=POW.find(x=>x[0]===word)||POW[0];
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:powTexture(w,c),depthTest:false,transparent:true})); sp.renderOrder=10; sp.position.copy(pos).add(new THREE.Vector3(0,1.2,0)); scene.add(sp);
    await tween(750,p=>{ const s=p<.2?p/.2*1.25:1.25-.15*(p-.2); sp.scale.set(1.5*s,.75*s,1); sp.material.opacity=p<.7?1:1-(p-.7)/.3; sp.position.y=pos.y+1.2+p*.4; },lin);
    scene.remove(sp); sp.material.map.dispose(); sp.material.dispose(); }
  function tint(g,col,inten=.9,base=null){ g.traverse(o=>{ if(o.isMesh){ o.material=(base||o.material).clone(); if(o.material.emissive){ o.material.emissive.set(col); o.material.emissiveIntensity=inten; } } }); }
  // a white arc for sword swings
  function slash(pos,dir,big=false){ const m=new THREE.Mesh(new THREE.RingGeometry(.45,big?.62:.55,20,1,0,Math.PI*.9),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));
    m.position.copy(pos); m.rotation.set(rnd(-.6,.6),Math.atan2(dir.x,dir.z)+Math.PI/2,rnd(0,Math.PI)); scene.add(m);
    tween(280,p=>{ m.material.opacity=.9*(1-p); m.scale.setScalar(1+p*.5); },lin).then(()=>{ scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); }
  // banners are timed here (not with CSS animations, which restart every time the page re-adds the board)
  let banT0=0, banDur=0;
  function banner(text,cls){ msg.textContent=text; msg.className='c3dmsg show '+(cls||''); banT0=now(); banDur=cls==='check'?1900:4500; kick(); }
  function paintBanner(){ if(!banDur) return false; const p=(now()-banT0)/banDur;
    if(p>=1){ banDur=0; msg.className='c3dmsg'; msg.textContent=''; msg.style.opacity=0; return false; }
    const pop=p<.08?.4+p/.08*.75:p<.14?1.15-(p-.08)/.06*.15:1, fade=p<.08?p/.08:p>.75?1-(p-.75)/.25:1;
    msg.style.opacity=fade; msg.style.transform=`translate(-50%,-50%) scale(${pop})`; return true; }
  // break a character into chunks that fly apart and bounce
  function shatter(V,dir,{mat=null,n=26,power=1}={}){ const c=V.position.clone(), m=mats(V.userData.side), ms=mat?[mat]:[m.metal,m.metal,m.trim,m.cloth,m.leather];
    for(let k=0;k<n;k++){ const sz=.09+Math.random()*.12, q=new THREE.Mesh(BOX,ms[k%ms.length]); q.castShadow=true;
      q.position.set(c.x+rnd(-.2,.2),.15+Math.random()*1.1,c.z+rnd(-.2,.2));
      const a=Math.random()*Math.PI*2, sp=(1+Math.random()*2.5)*power;
      parts.push({m:q,size:sz,v:new THREE.Vector3(Math.cos(a)*sp+dir.x*3.5*power,(2.5+Math.random()*4)*power,Math.sin(a)*sp+dir.z*3.5*power),life:0,max:1.4+Math.random()*.6,spin:5+Math.random()*12,grav:9}); scene.add(q); }
    drop(V); kick(); }
  function scorch(pos,size=.5){ const m=new THREE.Mesh(new THREE.CircleGeometry(size,28),new THREE.MeshBasicMaterial({color:0x140800,transparent:true,opacity:.6,depthWrite:false}));
    m.rotation.x=-Math.PI/2; m.position.set(pos.x,.02,pos.z); scene.add(m);
    tween(3000,p=>{ m.material.opacity=.6*(1-p); m.scale.setScalar(.6+p*.6); },lin).then(()=>{ scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); }

  /* ---------- fights ---------- */
  // how each character answers the attack (by the DEFENDER's type). Returns a function that plays when the
  // first blow is blocked (shield, magic barrier), or null if the defender hit back instead.
  async function defend(V,A,dir,ctx){ const v=V.userData, vb=v.body, a=A.userData;
    switch(v.block){
      case 'shield': FXp('grunt'); await tween(130,p=>{ v.shield.rotation.y=.9*p; v.shield.position.z=v.shieldZ+.12*p; });
        return ()=>{ FXp('clang'); sparks(ctx.hitPos.clone().addScaledVector(dir,-.25),12,[0xffffff,0xcfe8ff,0xffd34a],.7); pow(ctx.tgt,'CLANG!'); shake=Math.max(shake,.12);
          tween(220,p=>{ v.shield.rotation.y=.9*(1-p); v.shield.position.z=v.shieldZ+.12*(1-p); const k=Math.sin(p*Math.PI); vb.position.set(dir.x*.15*k,0,dir.z*.15*k); }); };
      case 'barrier':{ FXp('magic'); const bub=new THREE.Mesh(SPH,new THREE.MeshBasicMaterial({color:PAL[v.side].cloth,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})); bub.position.copy(V.position).add(new THREE.Vector3(0,.6,0)); scene.add(bub);
        await tween(220,p=>{ bub.scale.setScalar(.75*PSCALE*p); bub.material.opacity=.35*p; });
        return ()=>{ FXp('glass'); sparks(bub.position,24,[0xffffff,PAL[v.side].cloth],.9); tween(160,p=>{ bub.scale.setScalar(.75*PSCALE*(1+p*.4)); bub.material.opacity=.35*(1-p); }).then(()=>{ scene.remove(bub); bub.material.dispose(); }); }; }
      case 'wings': FXp('gust'); await tween(380,p=>{ v.wings.forEach((w,k)=>{ w.rotation.y=(k?.5:-.5)+(k?1:-1)*Math.sin(p*Math.PI*3)*.8; }); A.position.copy(ctx.base).addScaledVector(dir,-.3*Math.sin(p*Math.PI)); a.body.rotation.x=-.3*Math.sin(p*Math.PI); });
        sparks(ctx.base.clone().add(new THREE.Vector3(0,.6,0)),10,[0xeeeeff,0xbbccff],.5); FXp('grunt');
        return null;
      default:{ // golem punches, horse rears & kicks – the attacker stumbles back
        FXp('swing'); const isHorse=v.t==='n';
        await tween(170,p=>{ vb.position.set(-dir.x*.3*p,0,-dir.z*.3*p); if(isHorse) vb.rotation.x=-.5*p; else v.arm.rotation.x=1.3*p; },out);
        FXp(v.t==='r'?'thud':'clang'); sparks(ctx.base.clone().addScaledVector(dir,.45).add(new THREE.Vector3(0,.8,0)),12,[0xffffff,0x9ad7ff,0xffd34a],.7); shake=Math.max(shake,.15);
        await Promise.all([tween(220,p=>{ vb.position.set(-dir.x*.3*(1-p),0,-dir.z*.3*(1-p)); if(isHorse) vb.rotation.x=-.5*(1-p); else v.arm.rotation.x=1.3*(1-p); }), tween(220,p=>{ A.position.copy(ctx.base).addScaledVector(dir,-.3*Math.sin(p*Math.PI)); a.body.rotation.x=-.25*Math.sin(p*Math.PI); })]);
        FXp('grunt'); return null; }
    }
  }
  // the attacker's blow (by the ATTACKER's type); calls onHit at the moment of impact
  async function strike(A,dir,ctx,final,onHit){ const u=A.userData, arm=u.arm, b=u.body, P=final?1.5:.8;
    const lunge=amt=>A.position.copy(ctx.base).addScaledVector(dir,amt);
    switch(u.kind){
      case 'sword':
        await tween(180,p=>{ arm.rotation.x=-1.6*p; arm.rotation.z=-.4*p; });
        FXp('swing'); await tween(110,p=>{ arm.rotation.x=-1.6+3.1*p; arm.rotation.z=-.4+.8*p; lunge(.3*p); },out);
        slash(ctx.hitPos,dir,final); await onHit('SLASH!','sword',P);
        await tween(180,p=>{ arm.rotation.x=1.5*(1-p); arm.rotation.z=.4*(1-p); lunge(.3*(1-p)); }); break;
      case 'slam':
        await tween(200,p=>{ b.scale.set(1+.15*p,1-.25*p,1+.15*p); arm.rotation.x=-2.4*p; if(u.shield) u.shield.rotation.x=-2.4*p; });
        FXp('swing'); FXp('grunt');
        await tween(final?460:340,p=>{ b.scale.set(1,1,1); A.position.y=Math.sin(p*Math.PI)*(final?1.6:.8); lunge(.45*p); arm.rotation.x=-2.4+2.4*p; if(u.shield) u.shield.rotation.x=-2.4+2.4*p; },lin);
        A.position.y=0; await onHit('WHAM!','boom',P*1.2); if(final) shake=.5;
        await tween(220,p=>{ const k=Math.sin(p*Math.PI); b.scale.set(1+.2*k,1-.3*k,1+.2*k); lunge(.45*(1-p)); }); break;
      case 'trample':
        FXp('neigh'); await tween(260,p=>{ b.rotation.x=-.8*p; A.position.y=.15*p; u.feet.slice(0,2).forEach((f,k)=>{ f.rotation.x=-1.2*p*(k?1:.7); }); });
        await tween(130,p=>{ b.rotation.x=-.8+1.15*p; lunge(.45*p); A.position.y=.15*(1-p); },out);
        await onHit(final?'CRUNCH!':'THUD!','thud',P); shake=Math.max(shake,.2*P);
        await tween(220,p=>{ b.rotation.x=.35*(1-p); lunge(.45*(1-p)); u.feet.forEach(f=>{ f.rotation.x*=1-p; }); }); break;
      case 'zap':{
        await tween(200,p=>{ arm.rotation.x=.95*p; });
        A.updateMatrixWorld(true); const from=u.tip.getWorldPosition(new THREE.Vector3());
        const bolt=new THREE.Group(); scene.add(bolt); const bm=new THREE.MeshBasicMaterial({color:0xe8f4ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}), cm=new THREE.MeshBasicMaterial({color:PAL[u.side].cloth,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false});
        const zig=()=>{ bolt.clear(); let p0=from.clone(); for(let k=1;k<=6;k++){ const p1=from.clone().lerp(ctx.hitPos,k/6); if(k<6) p1.add(new THREE.Vector3(rnd(-.18,.18),rnd(-.18,.18),rnd(-.18,.18))); const seg=p1.clone().sub(p0), L=seg.length();
          for(const [mat,w] of [[bm,.025],[cm,.07]]){ const s=new THREE.Mesh(CYL,mat); s.position.copy(p0).addScaledVector(seg,.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),seg.clone().normalize()); s.scale.set(w,L,w); bolt.add(s); } p0=p1; } };
        FXp('zap'); zig();
        await tween(final?620:360,p=>{ if(Math.random()<.5) zig(); bm.opacity=cm.opacity=.4+.6*Math.random(); ctx.V.userData.body.rotation.z=Math.sin(p*45)*.2; if(Math.random()<.3) sparks(ctx.hitPos,2,[0xffffff,PAL[u.side].cloth],.6); },lin);
        bolt.clear(); scene.remove(bolt); bm.dispose(); cm.dispose(); ctx.V.userData.body.rotation.z=0; await onHit('ZAP!','zap',P);
        await tween(200,p=>{ arm.rotation.x=.95*(1-p); }); break; }
      case 'fire':{
        FXp('roar'); await tween(300,p=>{ b.rotation.x=-.25*p; u.wings.forEach((w,k)=>{ w.rotation.y=(k?.5:-.5)+(k?1:-1)*.9*p; }); u.head.rotation.x=-.3*p; });
        A.updateMatrixWorld(true); const from=u.tip.getWorldPosition(new THREE.Vector3());
        FXp('fire');
        const fireCols=[0xffe070,0xffa020,0xff5010,0xff2a00];
        await tween(final?700:420,p=>{ b.rotation.x=-.25+.4*Math.min(1,p*3); u.head.rotation.x=-.3+.5*Math.min(1,p*3);
          for(let k=0;k<3;k++){ const m=new THREE.Mesh(PARTGEO,pmat(fireCols[(Math.random()*4)|0])); m.position.copy(from); const v=ctx.hitPos.clone().sub(from).normalize().multiplyScalar(rnd(4,6)).add(new THREE.Vector3(rnd(-.6,.6),rnd(-.3,.6),rnd(-.6,.6)));
            parts.push({m,v,life:0,max:rnd(.25,.4),spin:8,size:rnd(1.5,3),grow:true,grav:-1}); scene.add(m); } },lin);
        await onHit('FWOOSH!','fire',P);
        await tween(240,p=>{ b.rotation.x=.15*(1-p); u.head.rotation.x=.2*(1-p); u.wings.forEach((w,k)=>{ w.rotation.y=(k?.5:-.5)+(k?1:-1)*.9*(1-p); }); }); break; }
      default: // cleave: overhead greatsword
        await tween(240,p=>{ arm.rotation.x=-2.5*p; b.rotation.x=-.15*p; });
        FXp('swing'); FXp('grunt');
        await tween(130,p=>{ arm.rotation.x=-2.5+4.1*p; b.rotation.x=-.15+.4*p; lunge(.35*p); },out);
        slash(ctx.hitPos,dir,true); await onHit(final?'SLASH!':'CLANG!','sword',P*1.1);
        await tween(240,p=>{ arm.rotation.x=1.6*(1-p); b.rotation.x=.25*(1-p); lunge(.35*(1-p)); });
    }
  }
  // how the defender dies – suits the ATTACKER's weapon
  async function die(A,V,dir,ctx){ const u=A.userData, vb=V.userData.body, tgt=ctx.tgt;
    switch(u.kind){
      case 'sword': FXp('groan'); // falls backwards and sinks into the board
        await tween(600,p=>{ vb.rotation.x=-1.45*inn(p); V.position.copy(tgt).addScaledVector(dir,.25*p); },lin); FXp('thud'); sparks(tgt.clone().add(new THREE.Vector3(0,.1,0)),10,[0xaaaaaa,0x777777],.5);
        await tween(650,p=>{ V.position.y=-.9*p; V.scale.setScalar(1-p*.4); }); drop(V); break;
      case 'slam': // squashed flat, then bursts
        await tween(160,p=>{ vb.scale.set(1+.6*p,1-.9*p,1+.6*p); },out); FXp('crumble'); shatter(V,dir,{n:30}); scorch(tgt,.6); break;
      case 'trample': FXp('groan'); // launched off the board, spinning
        { const v0=V.position.clone(), o=dir.clone().multiplyScalar(4.5); await tween(800,p=>{ V.position.set(v0.x+o.x*p,Math.sin(p*Math.PI)*2.4+p*.5,v0.z+o.z*p); V.rotation.x=p*9; V.rotation.z=p*4; V.scale.setScalar(1-p*.8); },lin); drop(V); FXp('thud'); } break;
      case 'zap': // turned to stone, cracks, crumbles
        tint(V,0x000000,0,STONE); FXp('stone'); await tween(450,p=>{ vb.rotation.z=Math.sin(p*60)*.04; });
        FXp('crumble'); shatter(V,dir,{mat:STONE,n:34,power:.6}); break;
      case 'fire': // burns to ash
        tint(V,0xff4a00,1.4); FXp('fire');
        await tween(900,p=>{ if(Math.random()<.6) embers(V.position,2); V.scale.set(1-p*.5,1-p*.9,1-p*.5); vb.rotation.z=Math.sin(p*30)*.05; },lin);
        { const ash=new THREE.Mesh(CONE,pmat(0x222222)); ash.position.copy(tgt).setY(.08); ash.scale.set(.25,.16,.25); scene.add(ash); drop(V); scorch(tgt,.55);
          tween(2200,p=>{ ash.scale.set(.25*(1-p)+.001,.16*(1-p)+.001,.25*(1-p)+.001); }).then(()=>scene.remove(ash)); } break;
      default: // cleaved: a big burst
        FXp('crumble'); shatter(V,dir,{n:36,power:1.3}); sparks(ctx.hitPos,30,[0xffffff,0xffd34a],1.4); scorch(tgt,.6);
    }
  }
  // a fight: camera swoops in low, the defender answers, the attacker lands two blows, the defender dies
  async function fight(A,V,vsq){
    const tgt=SQ(vsq), start=A.position.clone(), dir=tgt.clone().sub(start); dir.y=0; const dist=dir.length(); dir.normalize();
    const stop=tgt.clone().addScaledVector(dir,-1), u=A.userData;
    const side=(dir.x*Math.cos(camAng)-dir.z*Math.sin(camAng))>=0?1:-1;      // swing the camera round to see both fighters side-on
    const cam=camTo({pt:tgt.clone().addScaledVector(dir,-.5),z:.55,orb:.55*side,lw:1},800);
    if(dist>1.05) await walkTo(A,stop,{leap:u.t==='n',home:false,ms:u.t==='n'?null:Math.max(380,Math.min(900,dist*190))}); else await turnTo(A,Math.atan2(dir.x,dir.z));
    await cam;
    const ctx={tgt,base:A.position.clone(),hitPos:tgt.clone().add(new THREE.Vector3(0,.75,0)),V};
    await turnTo(V,Math.atan2(-dir.x,-dir.z),140);
    const vb=V.userData.body;
    const blocked=await defend(V,A,dir,ctx);                       // the defender's answer
    for(const final of [false,true]){
      await strike(A,dir,ctx,final,async(word,snd,P)=>{
        if(!final&&blocked){ blocked(); return; }                  // the first blow is blocked by shield / barrier
        FXp(snd); sparks(ctx.hitPos,final?40:16,PCOL,P); shake=Math.max(shake,.16*P);
        if(!final){ FXp('grunt'); tween(180,p=>{ const k=Math.sin(p*Math.PI); vb.position.set(dir.x*.3*k,0,dir.z*.3*k); vb.rotation.x=-.45*k; }); }
        else{ pow(tgt,word); tint(V,0xff2020,.9); await wait(120); }  // tiny freeze on the big hit
      });
    }
    await die(A,V,dir,ctx);
    await wait(150);
    await Promise.all([walkTo(A,tgt,{face:false}), camTo({},800)]);
  }

  async function animateMove(ops){
    const A=pieces[ops.main.from]; if(!A) return snap(lastSt.b);
    pieces[ops.main.from]=null; pickBob=-1;
    const V=ops.victim?pieces[ops.victim.sq]:null; if(ops.victim) pieces[ops.victim.sq]=null;
    const leap=A.userData.t==='n', jobs=[];
    if(V) jobs.push(fight(A,V,ops.victim.sq));
    else jobs.push(walkTo(A,SQ(ops.main.to),{leap}));
    if(ops.rook){ const R=pieces[ops.rook.from]; pieces[ops.rook.from]=null; if(R){ pieces[ops.rook.to]=R; jobs.push(wait(250).then(()=>walkTo(R,SQ(ops.rook.to),{leap:true}))); } }
    await Promise.all(jobs);
    place(A,ops.main.to); pieces[ops.main.to]=A;
    if(ops.rook&&pieces[ops.rook.to]) place(pieces[ops.rook.to],ops.rook.to);
    if(ops.promo){ // the squire becomes a dragon queen in a burst of sparkles
      FXp('magic'); const Q=makePiece(ops.promo); place(Q,ops.main.to); Q.scale.setScalar(.01); pieceGroup.add(Q);
      sparks(SQ(ops.main.to).add(new THREE.Vector3(0,.6,0)),30,[0xffffff,0xffd34a,PAL[cSide(ops.promo)].cloth]);
      await tween(300,p=>{ A.scale.setScalar(1-p); A.rotation.y+=.3; });
      drop(A); pieces[ops.main.to]=Q; FXp('roar');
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
  // a sweeping camera shot over the castle when a new game starts
  let inIntro=false;   // (taps still work while the opening shot plays)
  async function intro(){ inIntro=true; orbit=1.5; zoom=1.5; low=.6; FXp('horn'); await camTo({},1800); inIntro=false; }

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
      if(K&&!toppled){ toppled=true; const b=K.userData.body; const fall=(Math.random()<.5?1:-1)*Math.PI/2*.92;
        await camTo({pt:K.position.clone(),z:.6,orb:.4,lw:.8},700);
        FXp('groan'); await tween(1100,p=>{ b.rotation.z=fall*p; b.position.y=.25*p; },p=>p<.6?inn(p/.6)*.6:.6+out((p-.6)/.4)*.4); FXp('thud'); shake=.25; sparks(K.position.clone().add(new THREE.Vector3(0,.2,0)),14,[0xdddddd,0x999999],.6);
        await camTo({},900); }
      if(st.over.mate) FXp('win');
      const winners=pieces.filter(g=>g&&g.userData.side===w);
      for(let k=0;k<3;k++){ sparks(new THREE.Vector3(rnd(-3,3),3,rnd(-3,3)),20,[0xff4b4b,0xffd34a,0x4fd05a,0x2f7de1,0xffffff],.9); }
      await Promise.all(winners.map((g,k)=>wait(k*60).then(()=>tween(800,p=>{ g.position.y=Math.abs(Math.sin(p*Math.PI*2))*.35; g.userData.arm.rotation.x=-2.6*Math.sin(p*Math.PI); },lin))));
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

  const START='rnbqkbnrpppppppp'+'.'.repeat(32)+'PPPPPPPPRNBQKBNR';
  async function pump(){
    if(running) return; running=true; seqT0=now();
    try{
      do{
        while(queue.length){ const st=queue.shift(); curB=st.b; paintMarks({b:st.b,last:[]});
          const ops=explain(shownB,st.b,st.last);
          if(ops){ try{ await animateMove(ops); }catch(e){ console.warn('chess3d',e); snap(st.b); } }
          else{ const fresh=st.b===START&&shownB!==START; snap(st.b); if(fresh&&quality==='high') await intro(); }
          shownB=st.b; curB=null; seqT0=now(); }
        if(lastSt){ paintMarks(lastSt); await effects(lastSt); }
      }while(queue.length);
    }catch(e){ console.warn('chess3d',e); }
    running=false; if(lastSt) paintMarks(lastSt); kick();
  }

  /* render loop: full speed while something moves, a few frames a second otherwise */
  function frame(t){ raf=0; frames++;
    const ban=paintBanner(), active=ban||tweens.length||parts.length||shake>0.001||running;
    const dt=Math.min(.05,(t-(prevT||t))/1000); prevT=t;
    for(const tw of tweens.slice()){ const p=Math.min(1,(t-tw.t0)/tw.dur); let bad=false; try{ tw.fn(tw.ez(Math.max(0,p))); }catch(e){ bad=true; console.warn('chess3d anim',e); } if(p>=1||bad){ tweens.splice(tweens.indexOf(tw),1); tw.res(); } }
    for(const q of parts.slice()){ q.life+=dt; q.v.y-=(q.grav??9)*dt; q.m.position.addScaledVector(q.v,dt); q.m.rotation.x+=q.spin*dt; q.m.rotation.y+=q.spin*dt;
      if(q.m.position.y<.03){ q.m.position.y=.03; q.v.multiplyScalar(.5); q.v.y=Math.abs(q.v.y)*.3; }
      const fade=1-Math.max(0,(q.life-q.max*.6)/(q.max*.4)); q.m.scale.setScalar(Math.max(.001,q.size*(q.grow?1+q.life/q.max*2:1)*fade));
      if(q.life>=q.max){ scene.remove(q.m); parts.splice(parts.indexOf(q),1); } }
    for(const m of marks.children) if(m.userData.pulse) m.material.opacity=.35+.3*Math.sin(t/180);
    if(pickBob>=0&&pieces[pickBob]&&!running) pieces[pickBob].position.y=.12+.06*Math.sin(t/160);
    if(castle&&castle.group.visible){ for(const tc of castle.torches){ const f=1+Math.sin(t/70+tc.ph)*.12+Math.sin(t/37+tc.ph*2)*.08; tc.fl.scale.set(.13*f,.35*(2-f),.13*f); tc.sp.material.opacity=.75+.25*Math.sin(t/55+tc.ph); }
      torchLights.forEach((L,k)=>{ L.intensity=8+Math.sin(t/60+k*3)*1.5+Math.sin(t/23+k)*1; }); }
    camAng+=(camTarget-camAng)*Math.min(1,dt*6);
    const a=camAng+orbit, r=12.2*Math.max(1,1.3/(W/H))*zoom, hor=.62+.28*low, ver=.78-.4*low, sx=shake>0?(Math.random()-.5)*shake:0, sy=shake>0?(Math.random()-.5)*shake:0; shake*=.88; if(shake<.002) shake=0;
    camera.position.set(focus.x+Math.sin(a)*r*hor+sx,r*ver+sy,focus.z+Math.cos(a)*r*hor); camera.lookAt(focus.x+Math.sin(a)*.38*zoom,-.6*zoom+low*.5,focus.z+Math.cos(a)*.38*zoom);
    const idle=!active&&Math.abs(camTarget-camAng)<.001, still=idle&&pickBob<0&&!(lastSt&&lastSt.check&&!lastSt.over)&&!dirty;
    const gap=quality==='high'?120:400;                              // idle redraws (torch flicker, pulses) a few times a second
    if(!idle||(t-lastDraw>(still?gap*2.5:gap))||dirty){ dirty=false; renderer.render(scene,camera); lastDraw=t;
      if(active&&!slowDone&&!document.hidden){ slowSum+=dt; slowN++; if(slowN>=90){ slowDone=true; if(slowSum/slowN>.058) onSlow(); } } }
    if(!raf&&(active||!idle||el.isConnected)) raf=requestAnimationFrame(frame);   // (kick() may already have asked for the next frame)
  }

  canvas.addEventListener('click',e=>{
    if((running||tweens.length)&&!inIntro) return;
    const rc=canvas.getBoundingClientRect(), ndc=new THREE.Vector2((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1), ray=new THREE.Raycaster();
    ray.setFromCamera(ndc,camera);
    const hit=ray.intersectObjects(pieceGroup.children,true)[0];
    if(hit){ let o=hit.object; while(o&&o.parent!==pieceGroup) o=o.parent; const i=pieces.indexOf(o); if(i>=0) return onTap(i); }
    const p=new THREE.Vector3(); if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),p)){ const c=Math.floor(p.x+4), r=Math.floor(p.z+4); if(c>=0&&c<8&&r>=0&&r<8) onTap(r*8+c); }
  });

  setQuality(quality);
  if(location.hostname==='localhost') window.__c3dbg=()=>({frames,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,objs:scene.children.length,mem:renderer.info.memory,raf,running,tweens:tweens.length,queue:queue.length,parts:parts.length,quality,castle:castle&&castle.group.visible,bg:!!scene.background});
  return {
    el,
    size(w,h){ w=Math.round(w); h=Math.round(h); if(w===W&&h===H) return; W=w; H=h; renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix(); kick(); },
    update(st){ lastSt=st; const tail=queue.length?queue[queue.length-1].b:curB||shownB;
      if(st.b!==tail) queue.push(st);
      if(!running) pump(); kick(); },
    busy(){ return (running||tweens.length>0||queue.length>0)&&now()-seqT0<15000; },
    flip(){ flipped=!flipped; camTarget=flipped?Math.PI:0; homeAng=flipped?Math.PI:0;
      if(!running) for(const g of pieces) if(g){ const a0=g.rotation.y; tween(500,p=>{ g.rotation.y=lerpAng(a0,homeAng,p); }); }
      kick(); },
    finish(){ finishAll(); },
    sqToScreen(i,y=0){ const v=SQ(i).setY(y).project(camera), rc=canvas.getBoundingClientRect(); return [rc.left+(v.x+1)/2*rc.width, rc.top+(1-v.y)/2*rc.height]; },
    setQuality, quality:()=>quality,
    lowGfx(){ setQuality('low'); },
  };
}
