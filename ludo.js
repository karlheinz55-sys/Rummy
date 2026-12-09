// ludo.js – the Ludo board picture, pawns and move animation for board.html (tablet).
// The game rules stay in board.html (LOGIC). board.html calls LU.init({LOOP,SAFE,HOMECOL,BASE}) once,
// LU.view(...) to draw, LU.after(...) after each render, and registers LU.busy with FX.addBusy so bots wait.
//
// room.s.rn = roll counter (dice key). room.s.mv = {n, p, t, f, to, c:[[q,t,rel],...]} = the last pawn move:
// player p moved pawn t from rel f to rel `to` (-1 = yard, 0..50 track, 51..55 home lane, 56 home);
// c = pawns knocked back (owner q, pawn t, where it stood). The tablet replays it: hop square by square,
// knocked pawns fly back to their yard, a pawn reaching home sets off confetti.

let G=null; // geometry from board.html
export function init(geo){ G=geo; }
const U=100; // svg units per square
const COL=['#e23b3b','#2fae4e','#f2c230','#2f74e0'];
const LIGHT=['#ff8a80','#7fe09a','#ffe680','#86b6ff'];
const DARK=['#8e1616','#14632a','#a87a00','#163f8f'];
export const TINT=['#ffd9d4','#d7f5df','#fff3bf','#d8e6ff'];

/* ---------- where things are (in board fractions 0..1) ---------- */
const yardXY=(seat,t)=>{ const [bx,by]=G.BASE[seat]; return [bx+1.5+(t%2)*3, by+1.5+Math.floor(t/2)*3]; };
const FIN=[[6.5,7.5,0,1],[7.5,6.5,1,0],[8.5,7.5,0,1],[7.5,8.5,1,0]]; // centre of each home triangle + spread direction
function cellXY(seat,rel,t){
  if(rel<0) return yardXY(seat,t);
  if(rel<=50){ const [x,y]=G.LOOP[(seat*13+rel)%52]; return [x+.5,y+.5]; }
  if(rel<=55){ const [x,y]=G.HOMECOL[seat](rel-51); return [x+.5,y+.5]; }
  const [x,y,dx,dy]=FIN[seat], o=(t-1.5)*.34; return [x+dx*o,y+dy*o];
}
export const at=(seat,rel,t)=>{ const [x,y]=cellXY(seat,rel,t); return [x/15,y/15]; };

/* ---------- the static board (built once) ---------- */
let boardSVG=null;
const star=(cx,cy,r,fill,stroke)=>{ let d=''; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, rr=i%2?r*.45:r; d+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+' '+(cy+Math.sin(a)*rr).toFixed(1); }
  return `<path d="${d}Z" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>`; };
const arrow=(cx,cy,rot,fill)=>`<path transform="translate(${cx} ${cy}) rotate(${rot})" d="M-26 -11H4V-24L28 0 4 24V11H-26Z" fill="${fill}" stroke="rgba(0,0,0,.25)" stroke-width="3" stroke-linejoin="round"/>`;
function cell(x,y,fill,extra=''){ const X=x*U, Y=y*U;
  return `<g><rect x="${X+5}" y="${Y+5}" width="90" height="90" rx="16" fill="${fill}" stroke="rgba(40,50,80,.28)" stroke-width="2.5"/>`+
    `<rect x="${X+13}" y="${Y+10}" width="74" height="36" rx="12" fill="url(#luGloss)"/>${extra}</g>`; }
export function svg(){ if(boardSVG) return boardSVG; let defs='', s='';
  defs+=`<linearGradient id="luCell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dde3ef"/></linearGradient>
<linearGradient id="luGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="luRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b2a6e"/><stop offset=".5" stop-color="#22184a"/><stop offset="1" stop-color="#140e30"/></linearGradient>
<linearGradient id="luFace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#efe6d2"/></linearGradient>
<radialGradient id="luGold" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff6c8"/><stop offset=".45" stop-color="#f5c542"/><stop offset="1" stop-color="#a8740a"/></radialGradient>`;
  for(let k=0;k<4;k++) defs+=`<linearGradient id="luC${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${LIGHT[k]}"/><stop offset=".55" stop-color="${COL[k]}"/><stop offset="1" stop-color="${DARK[k]}"/></linearGradient>
<radialGradient id="luP${k}" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="${LIGHT[k]}"/><stop offset=".6" stop-color="${COL[k]}"/><stop offset="1" stop-color="${DARK[k]}"/></radialGradient>
<radialGradient id="luS${k}" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${TINT[k]}"/></radialGradient>`;
  // rim + face
  s+=`<rect x="-34" y="-34" width="1568" height="1568" rx="70" fill="url(#luRim)"/><rect x="-22" y="-22" width="1544" height="1544" rx="60" fill="none" stroke="#f5c542" stroke-width="5" opacity=".8"/>`;
  s+=`<rect x="0" y="0" width="1500" height="1500" rx="34" fill="url(#luFace)"/>`;
  // yards
  for(let k=0;k<4;k++){ const [bx,by]=G.BASE[k], X=bx*U, Y=by*U;
    s+=`<g class="luyard" data-k="${k}"><rect x="${X+8}" y="${Y+8}" width="584" height="584" rx="46" fill="url(#luC${k})" stroke="${DARK[k]}" stroke-width="5"/>`+
      `<rect x="${X+22}" y="${Y+18}" width="556" height="150" rx="40" fill="url(#luGloss)" opacity=".55"/>`+
      `<rect x="${X+82}" y="${Y+82}" width="436" height="436" rx="70" fill="url(#luS${k})" stroke="${DARK[k]}" stroke-width="5"/>`;
    for(let t=0;t<4;t++){ const [cx,cy]=yardXY(k,t).map(v=>v*U);
      s+=`<ellipse cx="${cx}" cy="${cy+10}" rx="68" ry="58" fill="rgba(0,0,0,.12)"/><circle cx="${cx}" cy="${cy}" r="64" fill="${TINT[k]}" stroke="${COL[k]}" stroke-width="9"/><circle cx="${cx}" cy="${cy}" r="42" fill="none" stroke="${COL[k]}" stroke-width="3" stroke-dasharray="8 9" opacity=".6"/>`; }
    s+=`</g>`; }
  // track
  const coloured={}; for(let k=0;k<4;k++){ for(let j=0;j<5;j++){ const [x,y]=G.HOMECOL[k](j); coloured[x+','+y]=k; } const [sx,sy]=G.LOOP[k*13]; coloured[sx+','+sy]=k; }
  G.LOOP.forEach(([x,y],i)=>{ const k=coloured[x+','+y], cx=x*U+50, cy=y*U+52; let extra='';
    if(i%13===0) extra=arrow(cx,cy,(i/13)*90,'#fff');
    else if(G.SAFE.has(i)) extra=star(cx,cy,34,'url(#luGold)','#8a5a00');
    else if(i%13===11) extra=arrow(cx,cy,((i-11)/13+1)*90%360,COL[((i-11)/13+1)%4]); // points into the next colour's home lane
    s+=cell(x,y,k!==undefined?`url(#luC${k})`:'url(#luCell)',extra); });
  for(let k=0;k<4;k++) for(let j=0;j<5;j++){ const [x,y]=G.HOMECOL[k](j); s+=cell(x,y,`url(#luC${k})`); }
  // centre: four triangles meeting in a gold medallion
  const C=[[600,600,600,900],[600,600,900,600],[900,600,900,900],[600,900,900,900]];
  C.forEach(([x1,y1,x2,y2],k)=>{ s+=`<path class="luhome" id="luh${k}" d="M${x1} ${y1}L${x2} ${y2}L750 750Z" fill="url(#luC${k})" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>`; });
  s+=`<circle cx="750" cy="750" r="62" fill="url(#luGold)" stroke="#8a5a00" stroke-width="5"/>${star(750,748,40,'#fff8d8','#b07a08')}`;
  boardSVG=`<svg class="luboard" viewBox="-40 -40 1580 1580" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${s}</svg>`;
  return boardSVG; }

// a classic pawn: round base, waisted body, collar and a ball head (gradient defs live in the board svg)
const PAWN=k=>`<svg viewBox="0 0 60 84"><ellipse cx="30" cy="78" rx="22" ry="6" fill="rgba(0,0,0,.35)"/>
<path d="M8 72c0-7 9-11 13-13 2-9-6-15-6-24 0-4 3-6 6-7h18c3 1 6 3 6 7 0 9-8 15-6 24 4 2 13 6 13 13 0 4-10 7-22 7S8 76 8 72z" fill="url(#luP${k})" stroke="${DARK[k]}" stroke-width="2.4"/>
<ellipse cx="30" cy="29" rx="15" ry="5" fill="${COL[k]}" stroke="${DARK[k]}" stroke-width="2.2"/>
<circle cx="30" cy="16" r="13" fill="url(#luP${k})" stroke="${DARK[k]}" stroke-width="2.4"/>
<ellipse cx="25" cy="11" rx="4.5" ry="3" fill="#fff" opacity=".85"/><path d="M17 64c4 3 9 4 13 4" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".55"/></svg>`;

/* ---------- animation (tablet only) ---------- */
const STEP=230, OUT=520, FLY=820;
const now=()=>typeof performance!=='undefined'?performance.now():Date.now();
let seenKey=null, seenN=null, seenRn=null, rollT=-1e9, A=null;
function sync(key,r,FX){ const s=r.s, m=s.mv;
  if(seenKey!==key){ seenKey=key; seenN=m?m.n:null; seenRn=s.rn; A=null; return; }
  if(s.rn!==seenRn){ seenRn=s.rn; rollT=now(); }
  if(m&&m.n!==seenN){ seenN=m.n; A=FX&&FX.on?plan(m,r):null; } }
function plan(m,r){ const seat=r.seat(m.p), sq=[];
  if(m.f<0) sq.push(0); else for(let x=m.f+1;x<=m.to;x++) sq.push(x);
  const t0=Math.max(now()+80, rollT+1150), walk=m.f<0?OUT:sq.length*STEP, tW=t0+walk;
  const caps=(m.c||[]).map(([q,t,rel])=>({q,t,rel,seat:r.seat(q)}));
  const capT=tW+160, homeT=m.to===56?tW:null;
  const total=Math.max(tW+250, caps.length?capT+FLY+150:0, homeT?homeT+1500:0);
  return {m,seat,sq,t0,tW,caps,capT,homeT,total,played:-1,won:r.status==='over'&&r.winner===m.p}; }
export const busy=()=>!!A&&now()<A.total;
const ease=f=>f*f*(3-2*f);
// where to draw pawn t of player p right now: {x:[fx,fy], hop, spin, fly}
function pawnAt(r,p,t){ const seat=r.seat(p), rel=r.s.tok[p][t], a=A, T=now();
  if(a&&T<a.total){
    if(a.m.p===p&&a.m.t===t){
      if(T<a.t0) return {x:at(seat,a.m.f,t),moving:true};
      if(T<a.tW){
        if(a.m.f<0){ const f=(T-a.t0)/OUT, A0=at(seat,-1,t), B=at(seat,0,t), e=ease(f); return {x:[A0[0]+(B[0]-A0[0])*e,A0[1]+(B[1]-A0[1])*e],hop:Math.sin(Math.PI*f)*2.2,moving:true}; }
        const k=Math.floor((T-a.t0)/STEP), f=(T-a.t0-k*STEP)/STEP, A0=at(seat,k?a.sq[k-1]:a.m.f,t), B=at(seat,a.sq[k],t), e=ease(Math.min(1,Math.max(0,(f-.1)/.75)));
        return {x:[A0[0]+(B[0]-A0[0])*e,A0[1]+(B[1]-A0[1])*e],hop:Math.sin(Math.PI*Math.min(1,f/.9)),moving:true}; }
      const sq=T<a.capT+260&&a.caps.length?Math.max(0,1-Math.abs(T-a.capT)/130)*.35:0; // little stomp when knocking
      return {x:at(seat,a.m.to,t),squash:sq,moving:true}; }
    const c=a.caps.find(c=>c.q===p&&c.t===t);
    if(c){ if(T<a.capT) return {x:at(c.seat,c.rel,t)};
      if(T<a.capT+FLY){ const f=(T-a.capT)/FLY, A0=at(c.seat,c.rel,t), B=at(c.seat,-1,t), e=ease(f);
        return {x:[A0[0]+(B[0]-A0[0])*e,A0[1]+(B[1]-A0[1])*e],hop:Math.sin(Math.PI*f)*4,spin:f*720,fly:true,moving:true}; } }
  }
  return {x:at(seat,rel,t)}; }

/* ---------- drawing ---------- */
// opts: {seat(p), cur, can(p,t), bs}
export function view(key,r,opts,FX){ r=Object.assign(Object.create(r),{seat:opts.seat}); if(FX) sync(key,r,FX);
  const s=r.s, groups={}, pawns=[];
  r.order.forEach(p=>s.tok[p].forEach((rel,t)=>{ const st=pawnAt(r,p,t); pawns.push({p,t,st,seat:opts.seat(p)});
    if(!st.moving&&rel>=0&&rel<56){ const g=st.x.map(v=>v.toFixed(3)).join(); (groups[g]=groups[g]||[]).push(pawns[pawns.length-1]); } }));
  Object.values(groups).forEach(g=>{ if(g.length<2) return; g.forEach((pw,j)=>{ pw.ox=(j%2?1:-1)*1.25; pw.oy=(j>1?1:-1)*1.25+(g.length===2?1.25:0); pw.sm=1; }); });
  const idle=!busy()&&!(FX&&FX.rolling&&FX.rolling());
  const html=pawns.map(pw=>{ const can=idle&&opts.can(pw.p,pw.t), st=pw.st, home=s.tok[pw.p][pw.t]===56;
    return `<div class="lupawn${can?' can':''}${home?' home':''}${pw.sm?' sm':''}${st.moving?' mv':''}" data-k="${pw.p}:${pw.t}" data-ox="${pw.ox||0}" data-oy="${pw.oy||0}" ${can?`data-act="ludo" data-t="${pw.t}"`:''} style="${place(st,pw.ox||0,pw.oy||0)}">${can?'<i class="luring"></i>':''}<b>${PAWN(pw.seat)}</b></div>`; }).join('');
  // one-off effects, timed by the animation clock so re-renders don't restart them
  let fx=''; const a=A, T=now();
  if(a&&a.caps.length&&T>=a.capT&&T<a.capT+900){ const [x,y]=at(a.seat,a.m.to,a.m.t); fx+=`<div class="lupow" style="left:${x*100}%;top:${y*100}%;animation-delay:${a.capT-T}ms"><svg viewBox="0 0 100 100">${star(50,50,46,'#fff3a0','#e23b3b').replace('stroke-width="4"','stroke-width="5"')}<text x="50" y="58" text-anchor="middle" font-size="24" font-weight="900" fill="#c01818" font-family="Fredoka,Nunito,sans-serif">POW!</text></svg></div>`; }
  if(a&&a.homeT&&T>=a.homeT&&T<a.homeT+1500){ const d=a.homeT-T;
    fx+=`<div class="luglow" style="animation-delay:${d}ms;--c:${COL[a.seat]}"></div><div class="luconf" style="left:${at(a.seat,56,1.5)[0]*100}%;top:${at(a.seat,56,1.5)[1]*100}%">${Array.from({length:18},(_,i)=>`<i style="--a:${i*20+(i%3)*7}deg;--r:${60+(i*37)%70};--c:${COL[i%4]};animation-delay:${d-(i%4)*30}ms"></i>`).join('')}</div>`; }
  return `<div class="luwrap" style="--bs:${opts.bs}px" data-off="${[0,1,2,3].filter(k=>!r.order.some(p=>opts.seat(p)===k)).join('')}"><div id="luslot" class="luslot"></div><div class="luover">${html}${fx}</div></div>`; }
function place(st,ox,oy){ const h=st.hop||0, sq=st.squash||0;
  return `left:${st.x[0]*100+ox}%;top:${st.x[1]*100+oy}%;transform:translate(-50%,-66%) translateY(${-h*40}%) rotate(${st.spin||0}deg) scale(${(1+h*.12)*(1+sq*.3)},${(1+h*.12)*(1-sq)})`; }

let boardEl=null, rKey=null, rRoom=null, fxRef=null, raf=0;
export function after(key,r,seat,FX){ const slot=document.getElementById('luslot'); if(!slot) return;
  if(!boardEl){ const t=document.createElement('div'); t.innerHTML=svg(); boardEl=t.firstElementChild; }
  slot.appendChild(boardEl); rKey=key; rRoom=Object.assign(Object.create(r),{seat}); fxRef=FX; if(busy()) kick(); }
function kick(){ if(!raf&&typeof requestAnimationFrame!=='undefined') raf=requestAnimationFrame(loop); }
function loop(){ raf=0; const a=A, r=rRoom, FX=fxRef; if(!a||!r) return; const T=now()-a.t0;
  // move the pawns that are in flight
  const ids=[a.m.p+':'+a.m.t, ...a.caps.map(c=>c.q+':'+c.t)];
  ids.forEach(id=>{ const el=document.querySelector(`.lupawn[data-k="${id}"]`); if(!el) return; const [p,t]=id.split(':');
    const st=pawnAt(r,p,+t); el.style.cssText=place(st,+el.dataset.ox||0,+el.dataset.oy||0); el.classList.toggle('fly',!!st.fly); });
  // sounds + re-renders at the key moments
  let ph=-1; const n=a.m.f<0?1:a.sq.length;
  if(T>=0) ph=a.m.f<0?0:Math.min(n-1,Math.floor(T/STEP));
  if(T>=a.tW-a.t0) ph=100; if(a.caps.length&&T>=a.capT-a.t0) ph=200; if(a.homeT&&T>=a.homeT-a.t0) ph=Math.max(ph,300); if(now()>=a.total) ph=1000;
  if(ph>a.played&&FX){ const prev=a.played; a.played=ph;
    if(ph<100){ if(a.m.f<0) FX.play('lout'); else for(let k=Math.max(0,prev+1);k<=ph;k++) FX.play('step'); }
    if(ph>=200&&prev<200&&a.caps.length){ FX.play('lcap'); FX.rerender(0); }
    if(ph>=300&&prev<300&&a.homeT){ FX.play(a.won?'win':'lhome'); FX.rerender(0); }
    if(ph===1000){ FX.rerender(20); return; } }
  raf=requestAnimationFrame(loop); }

export const CSS=`
.luwrap{position:relative;width:var(--bs);height:var(--bs);flex:0 0 auto}
.luslot{position:absolute;inset:0}
.luboard{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 12px 20px rgba(0,0,0,.5))}
.luwrap[data-off*="0"] .luyard[data-k="0"],.luwrap[data-off*="1"] .luyard[data-k="1"],.luwrap[data-off*="2"] .luyard[data-k="2"],.luwrap[data-off*="3"] .luyard[data-k="3"]{opacity:.4}
.luover{position:absolute;inset:2.5%;pointer-events:none}
.lupawn{position:absolute;width:calc(var(--bs)*.06);height:calc(var(--bs)*.084);z-index:2;will-change:left,top,transform;pointer-events:none}
.lupawn b{display:block;width:100%;height:100%}.lupawn svg{display:block;width:100%;height:100%;overflow:visible}
.lupawn.sm b{transform:scale(.78);transform-origin:50% 92%}
.lupawn.home b{transform:scale(.72);transform-origin:50% 92%}
.lupawn.mv{z-index:5}.lupawn.fly{z-index:6}
.lupawn.can{pointer-events:auto;cursor:pointer;z-index:4}
.lupawn.can b{animation:lubob .9s ease-in-out infinite;transform-origin:50% 92%}
.luring{position:absolute;left:50%;top:92%;width:170%;height:62%;transform:translate(-50%,-50%);border-radius:50%;border:4px solid #ffe680;box-shadow:0 0 12px #ffe680,inset 0 0 10px #ffe680;animation:luring 1s ease-in-out infinite}
@keyframes lubob{0%,100%{transform:translateY(0)}50%{transform:translateY(-14%)}}
@keyframes luring{0%,100%{opacity:.95;transform:translate(-50%,-50%) scale(1)}50%{opacity:.5;transform:translate(-50%,-50%) scale(1.18)}}
.lupow{position:absolute;width:calc(var(--bs)*.13);height:calc(var(--bs)*.13);margin:calc(var(--bs)*-.065) 0 0 calc(var(--bs)*-.065);z-index:7;animation:lupow .9s ease-out both}
@keyframes lupow{0%{transform:scale(.2) rotate(-30deg);opacity:0}20%{transform:scale(1.15) rotate(8deg);opacity:1}70%{opacity:1;transform:scale(1) rotate(0)}100%{opacity:0;transform:scale(1.3)}}
.luglow{position:absolute;left:40%;top:40%;width:20%;height:20%;border-radius:50%;z-index:1;background:radial-gradient(circle,#fff8 0,var(--c) 30%,transparent 70%);animation:luglow 1.5s ease-out both}
@keyframes luglow{0%{transform:scale(.4);opacity:0}25%{transform:scale(1.6);opacity:1}100%{transform:scale(2.4);opacity:0}}
.luconf{position:absolute;width:0;height:0;z-index:8}
.luconf i{position:absolute;width:calc(var(--bs)*.022);height:calc(var(--bs)*.034);background:var(--c);border-radius:2px;animation:luconf 1.4s cubic-bezier(.2,.7,.4,1) both}
@keyframes luconf{0%{transform:rotate(var(--a)) translateY(0) scale(.3);opacity:1}60%{opacity:1}100%{transform:rotate(var(--a)) translateY(calc(var(--bs)*-.3*var(--r)/100)) rotate(540deg) scale(1);opacity:0}}
.luside{display:flex;flex-direction:column;align-items:center;gap:4px}.luside .fxdice{justify-content:center}
.luside small{font-weight:800;opacity:.85}
@media (prefers-reduced-motion:reduce){.lupawn.can b,.luring,.lupow,.luconf i,.luglow{animation-duration:1ms}}
`;
