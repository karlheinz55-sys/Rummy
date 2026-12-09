// bships.js – Battleships look, fleet placement and shot animations for board.html.
// Game rules (fire, bsReady validation, random fleets) stay in board.html's LOGIC block.
// Board.html calls BS.init(ctx) once, then BS.grid / BS.editor / BS.tally in its views and BS.click for data-act="bs…".
const FXG=()=>globalThis.FX;
let C=null;                 // ctx from board.html: {FLEET, randomFleet, act, render, toast, room(), role(), code(), pid(), localOf}
let draft=null;             // fleet being placed on this device: {who, key, ships:[{n,len,r,c,h,placed}], sel}
let drag=null;              // pointer drag in progress
let seen=null, anim=null;   // shot animation: last shots we drew, and the running animation

export function init(ctx){ C=ctx;
  document.addEventListener('pointerdown',down,{passive:false});
  window.addEventListener('pointermove',move,{passive:false});
  window.addEventListener('pointerup',up); window.addEventListener('pointercancel',cancel);
  if(FXG()) FXG().addBusy(busy);
}

/* ------------------------------------------------------------------ ship pictures */
export const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="bsHull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d5dde6"/><stop offset=".45" stop-color="#97a4b2"/><stop offset="1" stop-color="#4f5b68"/></linearGradient>
<linearGradient id="bsDeck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c3cd"/><stop offset="1" stop-color="#8592a0"/></linearGradient>
<linearGradient id="bsSub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d7c8a"/><stop offset=".5" stop-color="#34414e"/><stop offset="1" stop-color="#151d25"/></linearGradient>
<radialGradient id="bsBoom"><stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffd447"/><stop offset=".6" stop-color="#ff6a00"/><stop offset="1" stop-color="#c41a00" stop-opacity="0"/></radialGradient>
<linearGradient id="bsFlame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3d00"/><stop offset=".55" stop-color="#ffa000"/><stop offset="1" stop-color="#ffec80"/></linearGradient>
</defs></svg>`;
const hull=(W,y1,y2)=>`<path d="M10 ${y1+9}Q7 50 10 ${y2-9}Q12 ${y2} 26 ${y2}L${W-70} ${y2}Q${W-18} ${y2-5} ${W-5} 50Q${W-18} ${y1+5} ${W-70} ${y1}L26 ${y1}Q12 ${y1} 10 ${y1+9}Z" fill="url(#bsHull)" stroke="#1b232c" stroke-width="3"/>`;
const deck=(W,y1,y2)=>`<path d="M22 ${y1+8}L${W-74} ${y1+7}Q${W-34} ${y1+12} ${W-22} 50Q${W-34} ${y2-12} ${W-74} ${y2-7}L22 ${y2-8}Z" fill="url(#bsDeck)" opacity=".9"/>`;
const turret=(x,dir)=>`<g transform="translate(${x} 50)"><rect x="${dir>0?6:-40}" y="-7" width="34" height="5" rx="2" fill="#39434d"/><rect x="${dir>0?6:-40}" y="2" width="34" height="5" rx="2" fill="#39434d"/><circle r="15" fill="#6c7884" stroke="#232b33" stroke-width="2.5"/><circle r="6" cx="-3" cy="-3" fill="#8e9aa6"/></g>`;
const bridge=(x,w)=>`<rect x="${x}" y="34" width="${w}" height="32" rx="6" fill="#e9edf1" stroke="#2a323b" stroke-width="2.5"/><rect x="${x+w-12}" y="39" width="6" height="22" rx="2" fill="#2f5d86"/>`;
const funnel=x=>`<ellipse cx="${x}" cy="50" rx="13" ry="10" fill="#444d57" stroke="#1b232c" stroke-width="2"/><ellipse cx="${x}" cy="50" rx="7" ry="5" fill="#15191e"/>`;
const SHIPS={
  Carrier(W){ let s=hull(W,14,86)+`<rect x="24" y="22" width="${W-96}" height="56" rx="5" fill="#545d68"/>`;
    s+=`<path d="M40 50H${W-90}" stroke="#fff" stroke-width="3" stroke-dasharray="16 12" opacity=".8"/><path d="M60 70L${W-150} 28" stroke="#ffd54a" stroke-width="2.5" opacity=".6"/>`;
    s+=`<rect x="${W*.58}" y="9" width="58" height="20" rx="4" fill="#dfe5ea" stroke="#2a323b" stroke-width="2.5"/><circle cx="${W*.58+44}" cy="19" r="5" fill="#2f5d86"/>`;
    const plane=(x,y)=>`<path transform="translate(${x} ${y})" d="M0 0L26 0L30 3L26 6L0 6ZM10 -11L16 -11L19 0L13 0ZM10 17L16 17L19 6L13 6ZM1 -4L5 -4L6 10L1 10Z" fill="#cfd8e0" stroke="#2a323b" stroke-width="1.2"/>`;
    return s+plane(70,47)+plane(150,32)+plane(230,56); },
  Battleship(W){ return hull(W,22,78)+deck(W,22,78)+turret(60,-1)+turret(118,-1)+bridge(W/2-40,64)+funnel(W/2-62)+turret(W-150,1)+turret(W-96,1); },
  Cruiser(W){ return hull(W,24,76)+deck(W,24,76)+turret(58,-1)+bridge(W/2-30,52)+funnel(W/2-50)+turret(W-96,1); },
  Submarine(W){ return `<path d="M8 50Q8 31 34 31H${W-60}Q${W-6} 33 ${W-6} 50Q${W-6} 67 ${W-60} 69H34Q8 69 8 50Z" fill="url(#bsSub)" stroke="#0d1217" stroke-width="3"/>`+
    `<path d="M14 50L2 36V64Z" fill="#26313b" stroke="#0d1217" stroke-width="2"/><rect x="${W*.42}" y="38" width="62" height="24" rx="12" fill="#26313b" stroke="#0d1217" stroke-width="2.5"/>`+
    `<rect x="${W*.42+44}" y="46" width="22" height="8" rx="3" fill="#56636f"/><path d="M${W*.42-30} 50H${W-50}" stroke="#7e8d9a" stroke-width="2" stroke-dasharray="6 8" opacity=".55"/>`; },
  Destroyer(W){ return hull(W,28,72)+deck(W,28,72)+bridge(W/2-34,44)+funnel(W/2-52)+turret(W-58,1); },
};
export function shipSVG(n,len,h=true){ const W=len*100, body=(SHIPS[n]||SHIPS.Cruiser)(W);
  return `<svg viewBox="0 0 ${h?W:100} ${h?100:W}" preserveAspectRatio="none"><g${h?'':' transform="translate(100 0) rotate(90)"'}>${body}</g></svg>`; }
const FLAME=`<svg viewBox="0 0 40 40"><ellipse cx="20" cy="33" rx="13" ry="5" fill="#000" opacity=".35"/><path d="M20 3C24 12 31 15 31 25A11 11 0 0 1 9 25C9 18 14 16 15 9C17 13 18 15 20 16C21 12 20 7 20 3Z" fill="url(#bsFlame)" stroke="#9a1c00" stroke-width="1.5"/><path d="M20 17C23 21 25 23 25 27A5 5 0 0 1 15 27C15 23 18 22 20 17Z" fill="#fff3b0"/></svg>`;

/* ------------------------------------------------------------------ grid */
const cellsOf=sh=>Array.from({length:sh.len},(_,k)=>sh.h?sh.r*10+sh.c+k:(sh.r+k)*10+sh.c);
const fromCells=(n,cells)=>{ const cs=[...cells].map(Number).sort((a,b)=>a-b); return {n,len:cs.length,r:Math.floor(cs[0]/10),c:cs[0]%10,h:cs.length<2||cs[1]-cs[0]===1,placed:true}; };
const shipDiv=(sh,cls='',extra='',sty='')=>`<div class="bship ${sh.h?'':'v'} ${cls}" ${extra} style="${sty?sty+';':''}left:${sh.c*10}%;top:${sh.r*10}%;width:${sh.h?sh.len*10:10}%;height:${sh.h?10:sh.len*10}%">${shipSVG(sh.n,sh.len,sh.h)}</div>`;
function frame(gs,inner,cls='',id=''){ const lb=Math.round(gs*.07), ss=gs-lb;
  return `<div class="bsb" style="--gs:${gs}px;--lb:${lb}px;--ss:${ss}px"><div class="bsl top">${[...Array(10)].map((_,i)=>`<span>${i+1}</span>`).join('')}</div><div class="bsl left">${'ABCDEFGHIJ'.split('').map(x=>`<span>${x}</span>`).join('')}</div><div class="bsea ${cls}" ${id?`id="${id}"`:''}>${inner}</div></div>`; }
const at=(i,cls,html='',style='')=>`<div class="${cls}" style="left:${i%10*10}%;top:${Math.floor(i/10)*10}%;${style}">${html}</div>`;

// owner's waters: shots fired at them, their ships if showShips (sunk ships always show as wrecks)
export function grid(r,owner,{target=false,showShips=false,gs=300}={}){
  const s=r.s, shooter=r.order.find(p=>p!==owner), shots=(s.shots&&s.shots[shooter])||'.'.repeat(100), ships=(s.ships&&s.ships[owner])||[];
  diff(r);
  const A=anim&&anim.owner===owner&&now()-anim.t0<anim.end?anim:null, age=A?now()-A.t0:0, d=ms=>`--d:${Math.round(ms-age)}ms`;
  let cells='', ov='';
  for(let i=0;i<100;i++){ const st=shots[i]; cells+=`<div class="${st==='.'?'o':''}" ${target&&st==='.'?`data-act="fire" data-i="${i}"`:''}></div>`; }
  ships.forEach(x=>{ const sh=fromCells(x.n,x.cells), sinking=A&&A.sunk===x.n;
    if(x.sunk) ov+=shipDiv(sh,`wreck ${sinking?'sinking'+(showShips?'':' hidden'):''}`,'',sinking?d(A.sinkAt):'');
    else if(showShips) ov+=shipDiv(sh); });
  const sunkCells=new Set(); ships.filter(x=>x.sunk).forEach(x=>x.cells.forEach(c=>sunkCells.add(c)));
  for(let i=0;i<100;i++){ const st=shots[i]; if(st==='.') continue; const fresh=A&&A.cell===i;
    const sty=fresh?d(A.impact):'';
    if(st==='o') ov+=at(i,`bmk miss ${fresh?'fresh':''}`,'',sty);
    else ov+=at(i,`bmk ${sunkCells.has(i)&&!(fresh&&A.sunk)?'dead':'hit'} ${fresh?'fresh':''}`,sunkCells.has(i)&&!(fresh&&A.sunk)?'':FLAME,sty); }
  if(A){ const i=A.cell;
    ov+=at(i,'bfx ret','',d(0))+at(i,'bfx shell','',d(0));
    if(A.hit){ ov+=at(i,'bfx boom','',d(A.impact))+at(i,'bfx smoke','',d(A.impact+120));
      for(let k=0;k<7;k++){ const a=k/7*6.283+.4, L=110+(k%3)*45; ov+=at(i,'bfx spark','',`${d(A.impact)};--dx:${Math.round(Math.cos(a)*L)}%;--dy:${Math.round(Math.sin(a)*L-40)}%`); } }
    else { ov+=at(i,'bfx spout','',d(A.impact))+at(i,'bfx ring','',d(A.impact))+at(i,'bfx ring','',d(A.impact+220)); }
    if(A.sunk){ const x=ships.find(y=>y.n===A.sunk); if(x) x.cells.forEach((c,k)=>{ ov+=at(c,'bfx bubble','',`${d(A.sinkAt+150+k*120)};--bx:${(k*37)%60-30}%`); }); }
  }
  const shake=A&&A.hit?`shake" style="${d(A.impact)}`:'';
  return frame(gs,`<div class="bscells">${cells}</div><div class="bsov">${ov}</div>`,`${target?'target can':''} ${shake}`);
}
// little fleet line: which ships are still afloat
export function tally(r,p){ const ships=(r.s.ships&&r.s.ships[p])||[];
  return `<div class="bstally">${ships.map(x=>`<span class="${x.sunk?'gone':''}" title="${x.n}" style="width:${x.cells.length*20}px">${shipSVG(x.n,x.cells.length)}</span>`).join('')}</div>`; }

/* ------------------------------------------------------------------ shot animation */
const now=()=>performance.now();
export const busy=()=>!!anim&&now()-anim.t0<anim.end;
function diff(r){ const s=r.s; if(!s||!s.shots||!C) return;
  const k=C.code()+'|'+r.order.join(','), sig=r.order.map(p=>s.shots[p]||'').join('|'), prevSig=seen&&seen.k===k?seen.sig:null;
  if(prevSig===sig) return; seen={k,sig};
  if(prevSig==null||!s.last){ return; }
  let n=0; for(let i=0;i<sig.length;i++) if(sig[i]!==prevSig[i]) n++;
  if(n!==1||sig.length!==prevSig.length){ anim=null; return; }
  const by=s.last.by, owner=r.order.find(p=>p!==by), ship=((s.ships||{})[owner]||[]).find(x=>x.cells.includes(s.last.cell));
  const hit=!!s.last.hit, sunk=hit&&ship&&ship.sunk?ship.n:null;
  anim={owner,cell:s.last.cell,hit,sunk,t0:now(),impact:480,sinkAt:1350,end:sunk?2900:hit?1600:1400};
  const F=FXG();
  if(F){ F.play('cannon'); setTimeout(()=>F.play(hit?'blast':'splash'),anim.impact); if(sunk) setTimeout(()=>F.play('sink'),anim.sinkAt); F.rerender(anim.end+40); }
  if(C.role()==='player'&&owner===C.pid()&&hit&&navigator.vibrate) try{ navigator.vibrate(sunk?[120,60,120,60,300]:[90,40,160]); }catch{}
}

/* ------------------------------------------------------------------ placing your own fleet */
function ensureDraft(r,who){ const key=C.code()+'|'+who;
  if(draft&&draft.key===key) return draft;
  const mine=(r.s.ships&&r.s.ships[who])||[];
  draft={key,who,sel:-1,ships:C.FLEET.map(([n,len])=>{ const x=mine.find(y=>y.n===n); return x&&x.cells&&x.cells.length===len?fromCells(n,x.cells):{n,len,r:0,c:0,h:true,placed:false}; })};
  return draft; }
export function clearDraft(){ draft=null; }
const fits=(sh,i,ships)=>{ const cs=cellsOf(sh); if(sh.r<0||sh.c<0||(sh.h?sh.c+sh.len>10:sh.r+sh.len>10)||sh.r>9||sh.c>9) return false;
  const used=new Set(); ships.forEach((y,j)=>{ if(j!==i&&y.placed) cellsOf(y).forEach(c=>used.add(c)); }); return cs.every(c=>!used.has(c)); };
const allPlaced=()=>draft&&draft.ships.every(x=>x.placed);

export function editor(r,who,gs){
  const D=ensureDraft(r,who), dragging=drag&&drag.moved?drag.i:-1, cs=Math.round((gs-Math.round(gs*.07))/10);
  let ov=D.ships.map((sh,i)=>sh.placed?shipDiv(sh,`ed ${D.sel===i?'sel':''} ${dragging===i?'lift':''}`,`data-bs="${i}"`):'').join('');
  let cells=''; for(let i=0;i<100;i++) cells+=`<div data-act="bsCell" data-i="${i}"></div>`;
  const left=D.ships.filter(x=>!x.placed).length, sel=D.ships[D.sel];
  const dock=`<div class="bsdock">${D.ships.map((sh,i)=>`<div class="bsdk ${sh.placed?'used':''} ${D.sel===i?'sel':''}" data-bs="${i}" data-dock="1"><span style="width:${Math.round(sh.len*cs*.55)}px;height:${Math.round(cs*.55)}px">${shipSVG(sh.n,sh.len)}</span><small>${sh.placed?'✓ ':''}${sh.n} · ${sh.len}</small></div>`).join('')}</div>`;
  const hint=left?(sel&&!sel.placed?`Tap the sea where the ${sel.n} should go – or drag it there`:`Drag a ship onto the sea (${left} to place)`):(sel?`Tap the ${sel.n} again to turn it, or drag it somewhere else`:'Drag ships to move them · tap a ship to select, tap again to turn');
  return `${DEFS}<div class="bsedit">${frame(gs,`<div class="bscells">${cells}</div><div class="bsov">${ov}</div>`,'edit','bsEditSea')}
    <div class="bshint">${hint}</div>${dock}
    <div class="row bsbtns"><button class="ghost" data-act="bsRot" ${sel&&sel.placed?'':'disabled'}>🔄 Turn</button><button class="ghost" data-act="bsRand">🎲 Random</button><button class="ghost" data-act="bsClear">🧹 Clear</button><button data-act="bsReady" class="${allPlaced()?'glow':''}" ${allPlaced()?'':'disabled'}>⚓ Ready</button></div></div>`;
}
const snd=n=>{ const F=FXG(); if(F) F.play(n); };
function rotate(i){ const sh={...draft.ships[i]}; sh.h=!sh.h;
  if(sh.h&&sh.c+sh.len>10) sh.c=10-sh.len; if(!sh.h&&sh.r+sh.len>10) sh.r=10-sh.len;
  if(!fits(sh,i,draft.ships)){ snd('error'); C.toast('No room to turn it there – move it first'); return; }
  draft.ships[i]=sh; snd('click'); C.render(); }
function placeAt(i,r,c){ const base=draft.ships[i];
  for(const h of [base.h,!base.h]){ const sh={...base,h,placed:true,r:Math.min(r,h?9:10-base.len),c:Math.min(c,h?10-base.len:9)};
    if(fits(sh,i,draft.ships)){ draft.ships[i]=sh; draft.sel=i; snd('place'); C.render(); return true; } }
  snd('error'); C.toast("It doesn't fit there"); return false; }

// buttons and sea taps; returns true when handled
export function click(el){ const a=el.dataset.act, r=C.room(); if(!r||r.game!=='battleships') return false;
  if(a==='bsShuffle'||a==='bsRand'){ if(!draft) return false; draft.ships=C.randomFleet().map(x=>fromCells(x.n,x.cells)); draft.sel=-1; snd('shuffle'); C.render(); return true; }
  if(!draft) return false;
  switch(a){
    case 'bsCell':{ const i=+el.dataset.i; if(draft.sel<0) return true;
      placeAt(draft.sel,Math.floor(i/10),i%10); return true; }
    case 'bsRot': if(draft.sel>=0&&draft.ships[draft.sel].placed) rotate(draft.sel); return true;
    case 'bsClear': draft.ships.forEach(x=>x.placed=false); draft.sel=0; snd('click'); C.render(); return true;
    case 'bsReady':{ if(!allPlaced()) return true;
      const ships=draft.ships.map(x=>({n:x.n,cells:cellsOf(x)})), who=draft.who;
      C.act({type:'bsReady',ships},false,C.role()==='table'?who:null).then(ok=>{ if(ok){ snd('sonar'); draft=null; C.render(); } }); return true; }
  }
  return false; }

/* drag: pick up a ship on the sea or in the dock, drop it on the sea */
function seaRect(){ const e=document.getElementById('bsEditSea'); return e?e.getBoundingClientRect():null; }
function down(e){ if(!draft||e.button>0) return; const el=e.target.closest&&e.target.closest('[data-bs]'); if(!el) return;
  const i=+el.dataset.bs, sh=draft.ships[i], R=seaRect(); if(!R||!sh) return;
  const cs=R.width/10, dock=!!el.dataset.dock||!sh.placed;
  let grab=Math.floor(sh.len/2);
  if(!dock){ const b=el.getBoundingClientRect(); grab=Math.max(0,Math.min(sh.len-1,Math.floor((sh.h?e.clientX-b.left:e.clientY-b.top)/cs))); }
  drag={i,x0:e.clientX,y0:e.clientY,dock:!!el.dataset.dock,grab,moved:false,id:e.pointerId,ghost:null,hl:null,tgt:null};
  if(e.pointerType!=='mouse') e.preventDefault(); }
function move(e){ if(!drag||e.pointerId!==drag.id) return; const R=seaRect(); if(!R){ cancel(); return; }
  if(!drag.moved){ if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<8) return; drag.moved=true;
    const sh=draft.ships[drag.i];
    drag.ghost=document.createElement('div'); drag.ghost.className='bsghost'; drag.ghost.innerHTML=DEFS+shipSVG(sh.n,sh.len,sh.h); document.body.appendChild(drag.ghost);
    drag.hl=document.createElement('div'); drag.hl.className='bshl'; document.body.appendChild(drag.hl); C.render(); }
  e.preventDefault();
  const sh=draft.ships[drag.i], cs=R.width/10, w=sh.h?sh.len*cs:cs, h=sh.h?cs:sh.len*cs;
  const gx=e.clientX-(sh.h?drag.grab*cs+cs/2:cs/2), gy=e.clientY-(sh.h?cs/2:drag.grab*cs+cs/2)-(e.pointerType==='touch'?cs*.6:0);
  Object.assign(drag.ghost.style,{left:gx+'px',top:gy+'px',width:w+'px',height:h+'px'});
  const c=Math.round((gx-R.left)/cs), r=Math.round((gy-R.top)/cs), test={...sh,r,c,placed:true};
  const onSea=gx+w>R.left-cs&&gx<R.right+cs&&gy+h>R.top-cs&&gy<R.bottom+cs;
  drag.tgt=onSea?{r,c,ok:fits(test,drag.i,draft.ships)}:null;
  if(drag.tgt){ const cl=Math.max(0,Math.min(c,10)), rl=Math.max(0,Math.min(r,10));
    Object.assign(drag.hl.style,{display:'block',left:R.left+cl*cs+'px',top:R.top+rl*cs+'px',width:Math.min(w,R.right-R.left-cl*cs)+'px',height:Math.min(h,R.bottom-R.top-rl*cs)+'px'}); drag.hl.classList.toggle('bad',!drag.tgt.ok); }
  else drag.hl.style.display='none'; }
function up(e){ if(!drag||e.pointerId!==drag.id) return; const d=drag; cleanup();
  if(!d.moved){ // a tap
    const sh=draft.ships[d.i]; if(!d.dock&&sh.placed&&draft.sel===d.i) return rotate(d.i);
    draft.sel=d.i; snd('click'); C.render(); return; }
  if(d.tgt&&d.tgt.ok){ draft.ships[d.i]={...draft.ships[d.i],r:d.tgt.r,c:d.tgt.c,placed:true}; draft.sel=d.i; snd('place'); }
  else if(d.tgt) { snd('error'); }
  C.render(); }
function cleanup(){ if(!drag) return; if(drag.ghost) drag.ghost.remove(); if(drag.hl) drag.hl.remove(); drag=null; }
function cancel(){ if(drag){ cleanup(); if(C) C.render(); } }

/* ------------------------------------------------------------------ styles */
const WAVES=encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><g fill="none" stroke="#bfe6ff" stroke-width="2" stroke-linecap="round"><path d="M4 12q6-6 12 0t12 0"/><path d="M44 30q6-6 12 0t12 0"/></g></svg>`);
const st=typeof document!=='undefined'?document.createElement('style'):null;
if(st){ st.textContent=`
.bsb{display:grid;grid-template-columns:var(--lb) var(--ss);grid-template-rows:var(--lb) var(--ss);width:var(--gs);user-select:none;-webkit-user-select:none;margin:0 auto}
.bsl{display:flex;color:rgba(255,255,255,.62);font-weight:800;font-size:calc(var(--lb)*.52)}
.bsl.top{grid-column:2;grid-row:1}.bsl.top span{flex:1;text-align:center;align-self:flex-end;padding-bottom:2px}
.bsl.left{grid-column:1;grid-row:2;flex-direction:column}.bsl.left span{flex:1;display:flex;align-items:center;justify-content:center}
.bsea{grid-column:2;grid-row:2;position:relative;width:var(--ss);height:var(--ss);border-radius:10px;overflow:hidden;background:radial-gradient(120% 90% at 30% 15%,#2b9be0 0%,#136eb0 40%,#0a4a85 75%,#073564 100%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.18),inset 0 0 30px rgba(0,20,60,.55),0 8px 22px rgba(0,0,0,.45)}
.bsea.target{background:radial-gradient(120% 90% at 30% 15%,#1d6fa8 0%,#0f4f86 45%,#08345f 80%,#062647 100%)}
.bsea::before{content:"";position:absolute;inset:-10% -60% -10% -10%;background:url("data:image/svg+xml,${WAVES}");background-size:calc(var(--ss)/5) calc(var(--ss)/10);opacity:.28;animation:bswave 14s linear infinite;pointer-events:none}
@keyframes bswave{to{transform:translateX(calc(var(--ss)/-5*2))}}
.bscells{position:absolute;inset:0;display:grid;grid-template:repeat(10,1fr)/repeat(10,1fr)}
.bscells div{box-shadow:inset -1px -1px 0 rgba(255,255,255,.14)}
.bsea.can .bscells div.o{cursor:crosshair}
.bsea.can .bscells div.o:hover,.bsea.can .bscells div.o:active{background:radial-gradient(circle closest-side,rgba(255,80,60,.0) 28%,rgba(255,80,60,.9) 30%,rgba(255,80,60,.9) 36%,transparent 38%),linear-gradient(rgba(255,215,64,.18),rgba(255,215,64,.18))}
.bsea.edit .bscells div{cursor:pointer}
.bsov{position:absolute;inset:0;pointer-events:none}
.bship{position:absolute;z-index:1}.bship svg{width:100%;height:100%;display:block;filter:drop-shadow(0 3px 2px rgba(0,20,50,.55))}
.bship.ed{pointer-events:auto;touch-action:none;cursor:grab}
.bship.sel svg{filter:drop-shadow(0 0 3px #ffd54a) drop-shadow(0 0 6px #ffd54a)}
.bship.lift{opacity:.25}
.bship.wreck{opacity:.92;transform:translateY(4%) rotate(-2deg)}.bship.v.wreck{transform:translateX(4%) rotate(2deg)}
.bship.wreck svg{filter:grayscale(1) brightness(.42) sepia(.5) hue-rotate(-25deg) saturate(2.2)}
.bship.sinking{animation:bssink 1300ms var(--d) ease-in both}.bship.sinking svg{animation:bsdark 1300ms var(--d) ease-in both}
.bship.sinking.hidden{animation-name:bssinkin}
@keyframes bssink{0%{transform:none;opacity:1}30%{transform:rotate(-5deg) translateY(2%)}100%{transform:translateY(4%) rotate(-2deg);opacity:.92}}
@keyframes bssinkin{0%{transform:scale(1.04);opacity:0}15%{opacity:1}35%{transform:rotate(-5deg) translateY(2%)}100%{transform:translateY(4%) rotate(-2deg);opacity:.92}}
@keyframes bsdark{0%{filter:brightness(1.4) drop-shadow(0 0 6px #ff7a00)}100%{filter:grayscale(1) brightness(.42) sepia(.5) hue-rotate(-25deg) saturate(2.2)}}
.bmk,.bfx{position:absolute;width:10%;height:10%;display:flex;align-items:center;justify-content:center;z-index:2}
.bmk.miss::after{content:"";width:32%;height:32%;border-radius:50%;border:2px solid rgba(255,255,255,.9);background:rgba(220,240,255,.35);box-shadow:0 0 0 3px rgba(255,255,255,.15)}
.bmk.hit::before{content:"";position:absolute;width:70%;height:70%;border-radius:50%;background:radial-gradient(circle closest-side,rgba(30,10,0,.75),rgba(60,20,0,.4) 60%,transparent 72%)}
.bmk.hit svg{width:86%;height:86%;position:relative;transform-origin:50% 85%;animation:bsflick .45s ease-in-out infinite alternate}
@keyframes bsflick{from{transform:scale(1,1) skewX(-3deg)}to{transform:scale(.92,1.1) skewX(3deg)}}
.bmk.dead::after{content:"";width:46%;height:46%;border-radius:50%;background:radial-gradient(circle closest-side,#ff6a3d 0 22%,#7a1200 30%,rgba(40,0,0,.6) 55%,transparent 70%)}
.bmk.fresh{animation:bspop 380ms var(--d) ease-out both}
@keyframes bspop{0%{transform:scale(0);opacity:0}70%{transform:scale(1.35);opacity:1}100%{transform:none;opacity:1}}
.bfx{z-index:3}
.bfx.ret::after{content:"";width:100%;height:100%;border-radius:50%;border:3px solid #ff4b3a;box-shadow:0 0 8px #ff4b3a;background:linear-gradient(#ff4b3a,#ff4b3a) center/2px 100% no-repeat,linear-gradient(#ff4b3a,#ff4b3a) center/100% 2px no-repeat}
.bfx.ret{animation:bsret 520ms var(--d) ease-out both}
@keyframes bsret{0%{transform:scale(2.4) rotate(-90deg);opacity:0}40%{opacity:1}85%{transform:scale(.9) rotate(0);opacity:1}100%{transform:scale(.9);opacity:0}}
.bfx.shell::after{content:"";width:42%;height:42%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#9aa3ad,#2a2f35 65%);box-shadow:0 0 6px rgba(255,200,120,.8)}
.bfx.shell{animation:bsshell 480ms var(--d) cubic-bezier(.5,0,1,.6) both}
@keyframes bsshell{0%{transform:translate(-60%,-420%) scale(2.2);opacity:0}15%{opacity:1}97%{transform:none;opacity:1}100%{transform:none;opacity:0}}
.bfx.boom::after{content:"";width:100%;height:100%;border-radius:50%;background:radial-gradient(circle closest-side,#fffbe0 0,#ffd447 25%,#ff6a00 50%,rgba(196,26,0,.6) 66%,transparent 72%)}
.bfx.boom{animation:bsboom 650ms var(--d) ease-out both}
@keyframes bsboom{0%{transform:scale(.2);opacity:0}10%{opacity:1}45%{transform:scale(2.6);opacity:1}100%{transform:scale(3.4);opacity:0}}
.bfx.smoke::after{content:"";width:100%;height:100%;border-radius:50%;background:radial-gradient(circle closest-side,rgba(60,60,64,.85),rgba(40,40,44,.5) 50%,transparent 70%)}
.bfx.smoke{animation:bssmoke 1200ms var(--d) ease-out both}
@keyframes bssmoke{0%{transform:scale(.4);opacity:0}20%{opacity:.9}100%{transform:translateY(-90%) scale(2.8);opacity:0}}
.bfx.spark::after{content:"";width:16%;height:16%;border-radius:50%;background:#ffe27a;box-shadow:0 0 6px #ff9a00}
.bfx.spark{animation:bsspark 620ms var(--d) cubic-bezier(.2,.7,.4,1) both}
@keyframes bsspark{0%{transform:none;opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.4);opacity:0}}
.bfx.spout::after{content:"";width:60%;height:100%;border-radius:50% 50% 30% 30%;background:linear-gradient(to top,rgba(255,255,255,.95),rgba(200,235,255,.75) 60%,rgba(255,255,255,0));transform-origin:50% 100%}
.bfx.spout{animation:bsspout 700ms var(--d) ease-out both;transform-origin:50% 75%}
@keyframes bsspout{0%{transform:scale(.3,0);opacity:0}15%{opacity:1}45%{transform:translateY(-55%) scale(1,2.2);opacity:1}100%{transform:translateY(-20%) scale(1.5,.4);opacity:0}}
.bfx.ring::after{content:"";width:100%;height:100%;border-radius:50%;border:3px solid rgba(255,255,255,.9)}
.bfx.ring{animation:bsring 850ms var(--d) ease-out both}
@keyframes bsring{0%{transform:scale(.2);opacity:0}10%{opacity:1}100%{transform:scale(2.6);opacity:0}}
.bfx.bubble::after{content:"";width:22%;height:22%;border-radius:50%;border:2px solid rgba(220,245,255,.9);background:rgba(255,255,255,.2)}
.bfx.bubble{animation:bsbub 900ms var(--d) ease-out both}
@keyframes bsbub{0%{transform:translate(var(--bx),20%) scale(.4);opacity:0}20%{opacity:1}100%{transform:translate(var(--bx),-120%) scale(1.2);opacity:0}}
.bsea.shake{animation:bsshake 420ms var(--d) linear both}
@keyframes bsshake{0%,100%{transform:none}15%{transform:translate(-5px,3px)}30%{transform:translate(5px,-3px)}45%{transform:translate(-4px,-2px)}60%{transform:translate(3px,3px)}80%{transform:translate(-2px,1px)}}
.bstally{display:flex;gap:6px;justify-content:center;align-items:center;margin-top:8px;flex-wrap:wrap}
.bstally span{display:inline-block;height:20px}.bstally svg{width:100%;height:100%;display:block}
.bstally .gone{opacity:.45;filter:grayscale(1) brightness(.6);position:relative}.bstally .gone::after{content:"";position:absolute;left:-2px;right:-2px;top:50%;height:2px;background:#ff5a4a;transform:rotate(-8deg)}
.bsedit{display:flex;flex-direction:column;align-items:center;gap:8px}
.bshint{font-size:14px;color:rgba(255,255,255,.78);text-align:center;min-height:1.2em}
.bsdock{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:var(--gs,480px)}
.bsdk{background:rgba(255,255,255,.09);border:2px solid transparent;border-radius:10px;padding:5px 8px;display:flex;flex-direction:column;align-items:center;gap:3px;touch-action:none;cursor:grab}
.bsdk span{display:block}.bsdk svg{width:100%;height:100%;display:block}
.bsdk small{font-size:11px;font-weight:700;color:rgba(255,255,255,.8)}
.bsdk.used{opacity:.5}.bsdk.sel{border-color:#ffd54a;opacity:1;box-shadow:0 0 10px rgba(255,213,74,.5)}
.bsbtns button{padding:9px 12px}
.bsghost{position:fixed;z-index:90;pointer-events:none;transform:scale(1.06);filter:drop-shadow(0 10px 8px rgba(0,0,0,.5))}.bsghost svg{width:100%;height:100%;display:block}
.bshl{position:fixed;z-index:89;pointer-events:none;border-radius:6px;background:rgba(80,230,120,.35);box-shadow:inset 0 0 0 2px #5ef08a}.bshl.bad{background:rgba(255,70,60,.35);box-shadow:inset 0 0 0 2px #ff5a4a}
@media (prefers-reduced-motion:reduce){.bsea::before,.bmk.hit svg{animation:none}}
`; document.head.appendChild(st); }
