// bships.js – Battleships look, fleet placement and shot animations for board.html.
// Game rules (fire, bsReady validation, random fleets) stay in board.html's LOGIC block.
// Board.html calls BS.init(ctx) once, then BS.grid / BS.editor / BS.tally in its views and BS.click for data-act="bs…".
import {SOUNDS as BSND} from './bsfx.js?v=1';
const FXG=()=>globalThis.FX;
// battleship sounds come from bsfx.js (louder, more realistic); others from fx.js
const bsPlay=n=>{ const F=FXG(); if(!F) return; if(BSND[n]&&F.raw) F.raw((ac,t)=>BSND[n](ac,t)); else F.play(n); };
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
<pattern id="bsTeak" width="40" height="6" patternUnits="userSpaceOnUse"><rect width="40" height="6" fill="#c99a5e"/><path d="M0 5.6H40" stroke="#8d6434" stroke-width=".9"/><path d="M14 0V5.6M34 0V5.6" stroke="#9c7240" stroke-width=".7"/></pattern>
</defs></svg>`;
// --- ship parts (drawn lying left→right, bow on the right; 100 units = one square)
const hull=(W,y1,y2,fill='url(#bsHull)',sw=3)=>`<path d="M10 ${y1+9}Q7 50 10 ${y2-9}Q12 ${y2} 26 ${y2}L${W-70} ${y2}Q${W-18} ${y2-5} ${W-5} 50Q${W-18} ${y1+5} ${W-70} ${y1}L26 ${y1}Q12 ${y1} 10 ${y1+9}Z" fill="${fill}" stroke="#1b232c" stroke-width="${sw}"/>`;
// red anti-fouling rim, grey hull, portholes, bow/stern foam
const body=(W,y1,y2)=>`<path d="M${W-26} ${y1-3}Q${W+2} ${y1+12} ${W+2} 50Q${W+2} ${y2-12} ${W-26} ${y2+3}" fill="none" stroke="#e8f6ff" stroke-width="3" opacity=".55" stroke-linecap="round"/>`+
  `<path d="M14 ${y1+6}Q0 ${y1+2} -4 ${y1-2}M14 ${y2-6}Q0 ${y2-2} -4 ${y2+2}M10 50H-4" stroke="#e8f6ff" stroke-width="2.5" opacity=".5" stroke-linecap="round"/>`+
  hull(W,y1,y2,'#8a2c2c',3)+hull(W,y1+3.5,y2-3.5,'url(#bsHull)',1.2)+
  `<path d="M34 ${y1+6}H${W-84}M34 ${y2-6}H${W-84}" stroke="#1c232a" stroke-width="2.4" stroke-dasharray="1.5 11" stroke-linecap="round" opacity=".8"/>`;
const deck=(W,y1,y2,fill='url(#bsDeck)')=>`<path d="M22 ${y1+9}L${W-76} ${y1+8}Q${W-36} ${y1+13} ${W-24} 50Q${W-36} ${y2-13} ${W-76} ${y2-8}L22 ${y2-9}Z" fill="${fill}" stroke="#eef3f6" stroke-width="1.3" stroke-dasharray="3 3"/>`;
const anchors=(W,y1,y2)=>`<path d="M${W-62} ${y1+13}L${W-30} 47M${W-62} ${y2-13}L${W-30} 53" stroke="#3a434c" stroke-width="1.6" stroke-dasharray="2.5 1.5"/><circle cx="${W-62}" cy="${y1+13}" r="4.5" fill="#2b333b"/><circle cx="${W-62}" cy="${y2-13}" r="4.5" fill="#2b333b"/><path d="M${W-36} 50H${W-14}" stroke="#eef3f6" stroke-width="1.2"/>`;
const flag=()=>`<path d="M20 50H8" stroke="#1b232c" stroke-width="1.6"/><rect x="2" y="43" width="11" height="7" fill="#e23b3b"/><rect x="2" y="45.3" width="11" height="2.3" fill="#fff"/>`;
const turret=(x,dir,n=3,sz=1)=>`<g transform="translate(${x} 50) scale(${dir*sz} ${sz})">${[...Array(n)].map((_,k)=>{ const y=(k-(n-1)/2)*6.6; return `<rect x="8" y="${y-2.1}" width="40" height="4.2" rx="1.6" fill="#2b333b"/><rect x="44" y="${y-2.6}" width="5" height="5.2" rx="1.5" fill="#151a1f"/>`; }).join('')}<circle r="18" fill="#47515b" opacity=".55"/><path d="M-16 -12Q-16 -14 -12 -14H6Q15 -14 15 0Q15 14 6 14H-12Q-16 14 -16 12Z" fill="#7a8794" stroke="#1d242b" stroke-width="2"/><path d="M-12 -10H4Q11 -10 11 0" fill="none" stroke="#a9b5c0" stroke-width="2" opacity=".8"/><circle cx="-7" cy="-5" r="2.6" fill="#5b6672"/><circle cx="-7" cy="5" r="2.6" fill="#5b6672"/><rect x="-14" y="-17" width="4" height="34" rx="2" fill="#3a434c"/></g>`;
const aa=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M2 -2.5H13M2 2.5H13" stroke="#20272e" stroke-width="2"/><circle r="5" fill="#8c98a4" stroke="#20272e" stroke-width="1.5"/></g>`;
const boat=(x,y)=>`<rect x="${x}" y="${y}" width="20" height="7" rx="3.5" fill="#ff8a1e" stroke="#6b3a00" stroke-width="1.1"/><path d="M${x+4} ${y+3.5}H${x+16}" stroke="#fff3e0" stroke-width="1.4"/>`;
const bridge=(x,w,y1=31,y2=69)=>`<rect x="${x}" y="${y1}" width="${w}" height="${y2-y1}" rx="7" fill="#d9e0e6" stroke="#232b33" stroke-width="2.2"/><rect x="${x+6}" y="${y1+6}" width="${w-20}" height="${y2-y1-12}" rx="5" fill="#f3f6f8" stroke="#8a96a2" stroke-width="1.2"/><rect x="${x+w-11}" y="${y1+4}" width="6" height="${y2-y1-8}" rx="2.5" fill="#1f4f7a"/><path d="M${x+w-10} ${y1+7}V${y2-7}" stroke="#8fd0ff" stroke-width="1.2" opacity=".8"/>`;
const mast=x=>`<path d="M${x} 30V70M${x-10} 50H${x+10}" stroke="#262e36" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="${x}" cy="50" rx="4.5" ry="11" fill="#eef2f5" stroke="#262e36" stroke-width="1.6"/><circle cx="${x}" cy="33" r="2.2" fill="#ff3b30"/>`;
const funnel=x=>`<ellipse cx="${x}" cy="50" rx="15" ry="11" fill="#3d454e" stroke="#151a1f" stroke-width="2"/><ellipse cx="${x}" cy="50" rx="15" ry="11" fill="none" stroke="#1b232c" stroke-width="3" stroke-dasharray="4 3" opacity=".6"/><ellipse cx="${x+1}" cy="50" rx="8" ry="5.5" fill="#0d1013"/><circle cx="${x-10}" cy="44" r="6" fill="#b9c0c7" opacity=".35"/><circle cx="${x-18}" cy="47" r="8" fill="#b9c0c7" opacity=".22"/>`;
const jet=(x,y,a=0,c='#c9d3dc')=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M18 0L10 -2.5H-12L-15 -1V1L-12 2.5H10Z" fill="${c}" stroke="#2a323b" stroke-width="1"/><path d="M4 -2L-6 -14H-9L-5 -2ZM4 2L-6 14H-9L-5 2ZM-10 -2L-15 -7H-17L-14 -1ZM-10 2L-15 7H-17L-14 1Z" fill="${c}" stroke="#2a323b" stroke-width="1"/><path d="M8 -1.2H13V1.2H8Z" fill="#2f5d86"/></g>`;
const heli=(x,y)=>`<g transform="translate(${x} ${y})"><ellipse rx="9" ry="5" fill="#5c7a4f" stroke="#1f2a1a" stroke-width="1"/><path d="M-6 0H-20" stroke="#5c7a4f" stroke-width="2.5"/><path d="M-14 -14L14 14M-14 14L14 -14" stroke="#20272e" stroke-width="1.8" opacity=".75"/></g>`;
const SHIPS={
  Carrier(W){ let s=body(W,12,88)+`<path d="M18 17L${W-86} 15Q${W-36} 20 ${W-24} 50Q${W-36} 80 ${W-86} 85L18 83Z" fill="#4c555f" stroke="#2a3138" stroke-width="2"/>`;
    s+=`<path d="M18 17H${W-86}M18 83H${W-86}" stroke="#f4f4f4" stroke-width="1.4" opacity=".6"/><path d="M34 52H${W-60}" stroke="#fff" stroke-width="2.6" stroke-dasharray="14 10" opacity=".85"/>`;
    s+=`<path d="M40 76L${W*.52} 30" stroke="#ffd54a" stroke-width="2.4" opacity=".75"/><path d="M40 70L${W*.52} 24" stroke="#fff" stroke-width="1.2" stroke-dasharray="6 6" opacity=".55"/>`;
    s+=`<path d="M${W-170} 38H${W-58}M${W-170} 62H${W-58}" stroke="#d9dde0" stroke-width="1.6" opacity=".65"/><rect x="${W*.34}" y="68" width="26" height="15" fill="#5d6772" stroke="#9aa5af" stroke-width="1.2"/><rect x="${W*.72}" y="17" width="26" height="15" fill="#5d6772" stroke="#9aa5af" stroke-width="1.2"/>`;
    s+=`<text x="${W-88}" y="58" font-size="20" font-weight="900" fill="#fff" opacity=".85" font-family="Arial,sans-serif">07</text>`;
    s+=`<rect x="${W*.5}" y="5" width="70" height="20" rx="4" fill="#d9e0e6" stroke="#232b33" stroke-width="2"/><rect x="${W*.5+54}" y="8" width="6" height="14" rx="2" fill="#1f4f7a"/><ellipse cx="${W*.5+22}" cy="15" rx="8" ry="6" fill="#3d454e" stroke="#151a1f" stroke-width="1.5"/><path d="M${W*.5+40} 4V26" stroke="#262e36" stroke-width="2.4"/><ellipse cx="${W*.5+40}" cy="15" rx="3" ry="7" fill="#eef2f5" stroke="#262e36" stroke-width="1.2"/>`;
    return s+jet(70,60,-25)+jet(110,62,-25)+jet(150,64,-25,'#b8c4ce')+jet(W-160,47,0)+jet(W*.38,32,180)+heli(W*.27,30)+flag(); },
  Battleship(W){ const T='url(#bsTeak)'; return body(W,20,80)+deck(W,20,80,T)+anchors(W,20,80)+flag()+turret(55,-1)+turret(108,-1,3,.95)+
    boat(W/2-70,24)+boat(W/2-70,69)+aa(W/2-80,36)+aa(W/2-80,64)+aa(W/2+52,32)+aa(W/2+52,68)+funnel(W/2-44)+bridge(W/2-24,66)+mast(W/2+10)+turret(W-150,1,3,.95)+turret(W-96,1); },
  Cruiser(W){ return body(W,22,78)+deck(W,22,78)+anchors(W,22,78)+flag()+`<path d="M24 34L60 50L24 66" fill="none" stroke="#5b6672" stroke-width="2"/>`+jet(42,50,0,'#d5dce2')+turret(78,-1,2,.85)+
    boat(W/2-50,26)+boat(W/2-50,67)+funnel(W/2-58)+funnel(W/2-24)+bridge(W/2-6,50)+mast(W/2+20)+aa(W/2+50,32)+aa(W/2+50,68)+turret(W-96,1,2,.9); },
  Submarine(W){ return `<path d="M${W-22} 31Q${W+2} 40 ${W+2} 50Q${W+2} 60 ${W-22} 69" fill="none" stroke="#e8f6ff" stroke-width="2.5" opacity=".45" stroke-linecap="round"/>`+
    `<path d="M22 50L4 32H10L26 44ZM22 50L4 68H10L26 56Z" fill="#26313b" stroke="#0d1217" stroke-width="1.6"/><path d="M8 50H-2" stroke="#0d1217" stroke-width="4"/><path d="M-2 43V57" stroke="#8c7a3a" stroke-width="3" stroke-linecap="round"/>`+
    `<path d="M14 50Q14 31 40 31H${W-60}Q${W-6} 33 ${W-6} 50Q${W-6} 67 ${W-60} 69H40Q14 69 14 50Z" fill="url(#bsSub)" stroke="#0d1217" stroke-width="3"/>`+
    `<path d="M30 50H${W-24}" stroke="#7e8d9a" stroke-width="1.4" opacity=".45"/>`+
    [0,1,2,3].map(k=>`<rect x="${W*.62+k*18}" y="41" width="11" height="6" rx="2" fill="#1a232c" stroke="#56636f" stroke-width="1"/><rect x="${W*.62+k*18}" y="53" width="11" height="6" rx="2" fill="#1a232c" stroke="#56636f" stroke-width="1"/>`).join('')+
    `<circle cx="${W*.25}" cy="50" r="4" fill="#1a232c" stroke="#56636f" stroke-width="1.2"/><circle cx="${W-70}" cy="50" r="4" fill="#1a232c" stroke="#56636f" stroke-width="1.2"/>`+
    `<path d="M${W*.4+10} 28H${W*.4+34}M${W*.4+10} 72H${W*.4+34}" stroke="#26313b" stroke-width="5" stroke-linecap="round"/><rect x="${W*.4}" y="38" width="66" height="24" rx="12" fill="#26313b" stroke="#0d1217" stroke-width="2.2"/><rect x="${W*.4+8}" y="43" width="40" height="14" rx="7" fill="#33404c"/><circle cx="${W*.4+22}" cy="50" r="2.6" fill="#a9b5c0"/><circle cx="${W*.4+32}" cy="50" r="2.2" fill="#a9b5c0"/><circle cx="${W*.4+54}" cy="50" r="3" fill="#ff3b30" opacity=".85"/>`; },
  Destroyer(W){ return body(W,26,74)+deck(W,26,74)+anchors(W,26,74)+`<circle cx="34" cy="50" r="15" fill="#5f6a75" stroke="#f2f4f6" stroke-width="1.6"/><text x="34" y="56" font-size="16" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" transform="rotate(90 34 50)">H</text>`+flag()+
    `<rect x="52" y="40" width="24" height="20" fill="#3a434c" stroke="#1b232c" stroke-width="1.5"/><path d="M52 46.7H76M52 53.3H76M58 40V60M64 40V60M70 40V60" stroke="#8592a0" stroke-width="1"/>`+
    boat(54,29)+boat(54,64)+funnel(W-112)+bridge(W-100,32,34,66)+mast(W-62)+turret(W-36,1,1,.75); },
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
const box=(sh,cls,sty='')=>`<div class="${cls}" style="${sty?sty+';':''}left:${sh.c*10}%;top:${sh.r*10}%;width:${sh.h?sh.len*10:10}%;height:${sh.h?10:sh.len*10}%"></div>`;
const BOMB=`<svg viewBox="0 0 24 48"><path d="M6 4H18L16 12H8Z" fill="#59636d" stroke="#1d242b" stroke-width="1.5"/><path d="M12 4V13" stroke="#1d242b" stroke-width="1.5"/><ellipse cx="12" cy="28" rx="8" ry="17" fill="#3c454e" stroke="#151a1f" stroke-width="1.6"/><path d="M8 18Q8 30 9 40" stroke="#8a96a2" stroke-width="2" fill="none" opacity=".8"/><rect x="4" y="22" width="16" height="3" fill="#ffcc33"/></svg>`;
const at=(i,cls,html='',style='')=>`<div class="${cls}" style="left:${i%10*10}%;top:${Math.floor(i/10)*10}%;${style}">${html}</div>`;

// owner's waters: shots fired at them, their ships if showShips (sunk ships always show as wrecks)
export function grid(r,owner,{target=false,showShips=false,gs=300}={}){
  const s=r.s, shooter=r.order.find(p=>p!==owner), shots=(s.shots&&s.shots[shooter])||'.'.repeat(100), ships=(s.ships&&s.ships[owner])||[];
  diff(r);
  const A=anim&&anim.owner===owner&&now()-anim.t0<anim.end?anim:null, age=A?now()-A.t0:0, d=ms=>`--d:${Math.round(ms-age)}ms`;
  let cells='', ov='';
  for(let i=0;i<100;i++){ const st=shots[i]; cells+=`<div class="${st==='.'?'o':''}" ${target&&st==='.'?`data-act="fire" data-i="${i}"`:''}></div>`; }
  ships.forEach(x=>{ const sh=fromCells(x.n,x.cells), sinking=A&&A.sunk===x.n;
    if(x.sunk){ ov+=box(sh,`bslick ${sinking?'fresh':''}`,sinking?d(A.sinkAt+1300):'');
      ov+=shipDiv(sh,`wreck ${sinking?'sinking'+(showShips?'':' hidden'):''}`,'',sinking?d(A.sinkAt):''); }
    else if(showShips) ov+=shipDiv(sh); });
  const sunkCells=new Set(); ships.filter(x=>x.sunk).forEach(x=>x.cells.forEach(c=>sunkCells.add(c)));
  for(let i=0;i<100;i++){ const st=shots[i]; if(st==='.') continue; const fresh=A&&A.cell===i;
    const sty=fresh?d(A.impact):'';
    if(st==='o') ov+=at(i,`bmk miss ${fresh?'fresh':''}`,'',sty);
    else ov+=at(i,`bmk ${sunkCells.has(i)&&!(fresh&&A.sunk)?'dead':'hit'} ${fresh?'fresh':''}`,sunkCells.has(i)&&!(fresh&&A.sunk)?'':FLAME,sty); }
  if(A){ const i=A.cell;
    ov+=at(i,'bfx ret','',d(0))+at(i,'bfx shadow','',d(0))+at(i,'bfx shell',BOMB,d(0));
    if(A.hit){ ov+=at(i,'bfx boom','',d(A.impact))+at(i,'bfx smoke','',d(A.impact+120));
      for(let k=0;k<7;k++){ const a=k/7*6.283+.4, L=110+(k%3)*45; ov+=at(i,'bfx spark','',`${d(A.impact)};--dx:${Math.round(Math.cos(a)*L)}%;--dy:${Math.round(Math.sin(a)*L-40)}%`); } }
    else { ov+=at(i,'bfx spout','',d(A.impact))+at(i,'bfx ring','',d(A.impact))+at(i,'bfx ring','',d(A.impact+220)); }
    if(A.sunk){ const x=ships.find(y=>y.n===A.sunk); if(x){ const cs=[...x.cells].sort((a,b)=>a-b), sh=fromCells(x.n,x.cells), n=cs.length;
      // fire races along the deck, secondary explosions, a whirlpool, smoke and bubbles as it goes under
      cs.forEach((c,k)=>{ ov+=at(c,'bfx fire',FLAME,d(A.sinkAt+k*110))+at(c,'bfx smoke big','',d(A.sinkAt+300+k*140));
        for(let j=0;j<2;j++) ov+=at(c,'bfx bubble','',`${d(A.sinkAt+1200+k*110+j*260)};--bx:${((k*37+j*23)%60)-30}%`); });
      [0,Math.floor(n/2),n-1].forEach((k,j)=>{ ov+=at(cs[k],'bfx boom','',d(A.sinkAt+j*450)); });
      ov+=box(sh,'bfx whirl',d(A.sinkAt+900)); } }
  }
  const shake=A&&A.hit?`shake" style="${d(A.impact)};--d2:${Math.round((A.sunk?A.sinkAt:1e6)-age)}ms`:'';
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
  anim={owner,cell:s.last.cell,hit,sunk,t0:now(),impact:760,sinkAt:1500,end:sunk?4300:hit?2100:1800};
  const F=FXG();
  if(F){ bsPlay('bomb'); setTimeout(()=>bsPlay(hit?'blast':'splash'),anim.impact); if(sunk){ setTimeout(()=>bsPlay('kaboom'),anim.sinkAt); setTimeout(()=>bsPlay('sink'),anim.sinkAt+1100); } F.rerender(anim.end+40); }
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
      C.act({type:'bsReady',ships},false,C.role()==='table'?who:null).then(ok=>{ if(ok){ bsPlay('sonar'); draft=null; C.render(); } }); return true; }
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
.bship.wreck{opacity:.78;transform:translateY(3%) rotate(-4deg) scale(.92)}.bship.v.wreck{transform:translateX(3%) rotate(4deg) scale(.92)}
.bship.wreck::after{content:"";position:absolute;inset:6% 3%;border-radius:45%;background:linear-gradient(160deg,rgba(40,140,210,.5),rgba(10,60,120,.55))}
.bslick{position:absolute;z-index:0;border-radius:50%;background:radial-gradient(closest-side,rgba(10,10,20,.55),rgba(40,30,60,.4) 55%,rgba(120,90,200,.18) 75%,transparent);transform:scale(1.25,1.6)}
.bslick.fresh{animation:bsslick 1500ms var(--d) ease-out both}
@keyframes bsslick{0%{opacity:0;transform:scale(.4)}100%{opacity:1;transform:scale(1.25,1.6)}}
.bship.wreck svg{filter:grayscale(1) brightness(.42) sepia(.5) hue-rotate(-25deg) saturate(2.2)}
.bship.sinking{animation:bssink 2700ms var(--d) ease-in-out both;z-index:2}.bship.sinking svg{animation:bsdark 2700ms var(--d) ease-in both}
.bship.sinking::after{animation:bsflood 2700ms var(--d) ease-in both}
.bship.sinking.hidden{animation-name:bssinkin}
@keyframes bssink{0%{transform:none;opacity:1}3%{transform:translate(-3%,2%)}6%{transform:translate(3%,-2%)}9%{transform:translate(-2%,1%)}12%{transform:translate(2%,0)}18%{transform:rotate(1.5deg)}40%{transform:rotate(-6deg) scale(.99)}55%{transform:rotate(-9deg) translateY(3%) scale(.96);opacity:1}80%{transform:rotate(-7deg) translateY(4%) scale(.93);opacity:.85}100%{transform:translateY(3%) rotate(-4deg) scale(.92);opacity:.78}}
@keyframes bssinkin{0%{transform:scale(1.08);opacity:0}4%{opacity:1;transform:translate(-3%,2%)}8%{transform:translate(3%,-2%)}12%{transform:translate(-2%,1%)}18%{transform:rotate(1.5deg)}40%{transform:rotate(-6deg) scale(.99)}55%{transform:rotate(-9deg) translateY(3%) scale(.96);opacity:1}80%{transform:rotate(-7deg) translateY(4%) scale(.93);opacity:.85}100%{transform:translateY(3%) rotate(-4deg) scale(.92);opacity:.78}}
@keyframes bsdark{0%{filter:brightness(1.5) drop-shadow(0 0 8px #ff7a00)}35%{filter:brightness(.9) sepia(.6) drop-shadow(0 0 6px #ff4a00)}100%{filter:grayscale(1) brightness(.42) sepia(.5) hue-rotate(-25deg) saturate(2.2)}}
@keyframes bsflood{0%,45%{opacity:0}100%{opacity:1}}
.bfx.fire svg{width:120%;height:120%;transform-origin:50% 85%}
.bfx.fire{animation:bsfire 2000ms var(--d) ease-out both;z-index:4}
@keyframes bsfire{0%{transform:scale(0);opacity:0}10%{transform:scale(1.3);opacity:1}25%{transform:scale(1,1.2)}40%{transform:scale(1.2,1)}55%{transform:scale(1,1.25);opacity:1}100%{transform:scale(.3) translateY(30%);opacity:0}}
.bfx.smoke.big{animation-duration:1800ms}
.bfx.whirl{width:auto;height:auto;z-index:1}
.bfx.whirl::before,.bfx.whirl::after{content:"";position:absolute;inset:-15%;border-radius:50%;border:3px dashed rgba(220,245,255,.75)}
.bfx.whirl::before{animation:bswhirl 1700ms var(--d) ease-out both}.bfx.whirl::after{inset:10%;border-style:solid;border-color:rgba(255,255,255,.5);animation:bswhirl 1700ms calc(var(--d) + 250ms) ease-out both}
@keyframes bswhirl{0%{transform:scale(.4) rotate(0);opacity:0}20%{opacity:1}100%{transform:scale(1.5) rotate(200deg);opacity:0}}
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
.bfx.ret{animation:bsret 800ms var(--d) ease-out both}
@keyframes bsret{0%{transform:scale(2.4) rotate(-90deg);opacity:0}40%{opacity:1}85%{transform:scale(.9) rotate(0);opacity:1}100%{transform:scale(.9);opacity:0}}
.bfx.shell svg{width:46%;height:92%;transform:rotate(-20deg);filter:drop-shadow(0 4px 3px rgba(0,0,0,.5))}
.bfx.shell{animation:bsshell 760ms var(--d) cubic-bezier(.55,0,1,.7) both;z-index:5}
@keyframes bsshell{0%{transform:translate(-120%,-560%) scale(2.6);opacity:0}12%{opacity:1}96%{transform:translateY(-20%) scale(.7);opacity:1}100%{transform:scale(.5);opacity:0}}
.bfx.shadow::after{content:"";width:60%;height:40%;border-radius:50%;background:rgba(0,10,30,.55);filter:blur(2px)}
.bfx.shadow{animation:bsshadow 760ms var(--d) ease-in both}
@keyframes bsshadow{0%{transform:scale(2.2);opacity:0}100%{transform:scale(.7);opacity:1}}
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
.bsea.shake{animation:bsshake 420ms var(--d) linear none,bsshake 420ms var(--d2) linear none,bsshake 420ms calc(var(--d2) + 450ms) linear none,bsshake 420ms calc(var(--d2) + 900ms) linear none}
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
