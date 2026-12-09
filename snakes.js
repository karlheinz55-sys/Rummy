// snakes.js – Snakes & Ladders board art + token animation for board.html (tablet).
// Layout: 5 slanted wooden ladders, 5 winding illustrated snakes, placed so no two pieces cross or touch
// (centre lines at least one square apart) and square numbers sit on badges above everything.
// Game logic stays in board.html; it imports JUMPS from here. Safe to import in node (no DOM at load).

// [bottom/head square, top/tail square, style]
const LADDERS=[[4,21],[7,49],[24,55],[65,99],[69,86]];
const SNAKES=[ // head, tail, colours [body, dark, pattern, belly], pattern kind
  [94,71,['#3fae4a','#1d6b27','#ffd23f','#c9f2a0'],'bands'],
  [81,57,['#e2443b','#8f1a14','#1b1b1b','#ffd0b8'],'coral'],
  [61,38,['#8b4fd6','#4b2290','#ff8fd3','#e2cfff'],'spots'],
  [53,26,['#f08a24','#9a4a06','#5a2c05','#ffe1b0'],'diamonds'],
  [31,9,['#1f9bd1','#0d5a80','#bff3ff','#d8f4ff'],'stripe'],
];
export const JUMPS=Object.fromEntries([...LADDERS,...SNAKES.map(s=>[s[0],s[1]])]);

const U=100; // svg units per square
export const cellXY=n=>{ const i=n-1, row=Math.floor(i/10), col=row%2===0?i%10:9-i%10; return [(col+.5)*U,(9-row+.5)*U]; };

/* ---------- snake geometry (shared by drawing and the slide animation) ---------- */
function snakeCurve([a,b]){ const [x1,y1]=cellXY(a), [x2,y2]=cellXY(b), dx=x2-x1, dy=y2-y1, L=Math.hypot(dx,dy), nx=-dy/L, ny=dx/L;
  const waves=Math.max(2,Math.round(L/120)), amp=Math.min(42,L*.13), N=70, pts=[];
  for(let k=0;k<=N;k++){ const t=k/N, w=Math.sin(Math.PI*t*waves)*amp*Math.pow(Math.sin(Math.PI*Math.min(1,t*1.15)),.6);
    pts.push([x1+dx*t+nx*w, y1+dy*t+ny*w]); }
  return pts; }
const snakeOf=a=>SNAKES.find(s=>s[0]===a);
// point on the snake from head (f=0) to tail (f=1), in board fractions 0..1
export function snakePoint(head,f){ const s=snakeOf(head); if(!s) return null; const p=snakeCurve(s), i=Math.min(p.length-2,Math.floor(f*(p.length-1))), r=f*(p.length-1)-i;
  return [(p[i][0]+(p[i+1][0]-p[i][0])*r)/1000,(p[i][1]+(p[i+1][1]-p[i][1])*r)/1000]; }
export const isSnake=a=>!!snakeOf(a);

const f1=v=>Math.round(v*10)/10;
function drawSnake(s,idx){ const [a,,[body,dark,pat,belly],kind]=s, p=snakeCurve(s), n=p.length;
  const tan=k=>{ const q=p[Math.min(n-1,k+1)], o=p[Math.max(0,k-1)], L=Math.hypot(q[0]-o[0],q[1]-o[1])||1; return [(q[0]-o[0])/L,(q[1]-o[1])/L]; };
  const W=k=>{ const t=k/(n-1); return t<.08?19+t*40:Math.max(2.5,22.2*(1-Math.pow((t-.08)/.92,1.5))+1.5); };
  const left=[], right=[];
  for(let k=0;k<n;k++){ const [tx,ty]=tan(k), w=W(k); left.push([p[k][0]-ty*w,p[k][1]+tx*w]); right.push([p[k][0]+ty*w,p[k][1]-tx*w]); }
  const tip=p[n-1], [ttx,tty]=tan(n-1);
  const outline='M'+left.map(q=>f1(q[0])+' '+f1(q[1])).join('L')+`L${f1(tip[0]+ttx*6)} ${f1(tip[1]+tty*6)}`+'L'+right.reverse().map(q=>f1(q[0])+' '+f1(q[1])).join('L')+'Z';
  let deco='';
  for(let k=4;k<n-3;k++){ const [tx,ty]=tan(k), w=W(k), [x,y]=p[k];
    if(kind==='bands'&&k%5===0) deco+=`<path d="M${f1(x-ty*w*.95)} ${f1(y+tx*w*.95)}L${f1(x+ty*w*.95)} ${f1(y-tx*w*.95)}" stroke="${pat}" stroke-width="${f1(Math.max(2,w*.45))}"/>`;
    if(kind==='coral'&&k%6===0){ deco+=`<path d="M${f1(x-ty*w*.95)} ${f1(y+tx*w*.95)}L${f1(x+ty*w*.95)} ${f1(y-tx*w*.95)}" stroke="${pat}" stroke-width="${f1(Math.max(2,w*.55))}"/>`;
      const x2=x+tx*w*.6, y2=y+ty*w*.6; deco+=`<path d="M${f1(x2-ty*w*.95)} ${f1(y2+tx*w*.95)}L${f1(x2+ty*w*.95)} ${f1(y2-tx*w*.95)}" stroke="#ffe066" stroke-width="${f1(Math.max(1.5,w*.25))}"/>`; }
    if(kind==='spots'&&k%4===0){ const sd=(k/4)%2?1:-1; deco+=`<circle cx="${f1(x+ty*w*.4*sd)}" cy="${f1(y-tx*w*.4*sd)}" r="${f1(Math.max(1.5,w*.32))}" fill="${pat}"/>`; }
    if(kind==='diamonds'&&k%5===0){ const r=w*.62; deco+=`<path d="M${f1(x+tx*r)} ${f1(y+ty*r)}L${f1(x-ty*r*.8)} ${f1(y+tx*r*.8)}L${f1(x-tx*r)} ${f1(y-ty*r)}L${f1(x+ty*r*.8)} ${f1(y-tx*r*.8)}Z" fill="${pat}" stroke="${belly}" stroke-width="1.5"/>`; }
  }
  if(kind==='stripe') deco=`<polyline points="${p.slice(3,n-2).map(q=>f1(q[0])+','+f1(q[1])).join(' ')}" fill="none" stroke="${pat}" stroke-width="5" stroke-dasharray="14 7" stroke-linecap="round"/>`;
  // soft highlight along one side
  const hl=p.slice(5,n-6).map((q,k)=>{ const [tx,ty]=tan(k+5), w=W(k+5); return f1(q[0]-ty*w*.5)+','+f1(q[1]+tx*w*.5); }).join(' ');
  // head: faces away from the body
  const [hx,hy]=p[0], [bx,by]=tan(2), ang=Math.atan2(-by,-bx)*180/Math.PI;
  const head=`<g transform="translate(${f1(hx)} ${f1(hy)}) rotate(${f1(ang)}) scale(1.15)"><g class="slhead" id="slh${a}">
    <g class="sltongue"><path d="M26 0 L44 0 L52 -6 M44 0 L52 6" stroke="#e0182d" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
    <path d="M-16 -22 C6 -28 30 -16 30 0 C30 16 6 28 -16 22 C-26 18 -26 -18 -16 -22Z" fill="${body}" stroke="${dark}" stroke-width="3"/>
    <path d="M-10 -15 C4 -19 18 -12 22 -4" stroke="#fff" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="25" cy="-5" r="1.8" fill="${dark}"/><circle cx="25" cy="5" r="1.8" fill="${dark}"/>
    <circle cx="6" cy="-12" r="9" fill="#fff" stroke="${dark}" stroke-width="2"/><circle cx="6" cy="12" r="9" fill="#fff" stroke="${dark}" stroke-width="2"/>
    <circle class="slpupil" cx="9" cy="-11" r="4.6" fill="#111"/><circle class="slpupil" cx="9" cy="13" r="4.6" fill="#111"/>
    <circle cx="10.5" cy="-13" r="1.6" fill="#fff"/><circle cx="10.5" cy="11" r="1.6" fill="#fff"/>
    <circle cx="-4" cy="-17" r="4" fill="#ff7a9a" opacity=".55"/><circle cx="-4" cy="17" r="4" fill="#ff7a9a" opacity=".55"/>
  </g></g>`;
  const shadow=`<path d="${outline}" transform="translate(5 7)" fill="#3b2405" opacity=".22"/>`;
  return {shadow, body:`<g class="slsnake" style="--d:${idx*0.7}s"><path d="${outline}" fill="${body}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
    <clipPath id="slc${a}"><path d="${outline}"/></clipPath><g clip-path="url(#slc${a})">${deco}</g>
    <polyline points="${hl}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/>${head}</g>`}; }

function drawLadder([a,b]){ const [x1,y1]=cellXY(a), [x2,y2]=cellXY(b), dx=x2-x1, dy=y2-y1, L=Math.hypot(dx,dy), ux=dx/L, uy=dy/L, nx=-uy*19, ny=ux*19;
  // rails run a little past the end squares' centres
  const ax=x1-ux*28, ay=y1-uy*28, bx=x2+ux*24, by=y2+uy*24;
  const rail=(s,c,w)=>`<line x1="${f1(ax+nx*s)}" y1="${f1(ay+ny*s)}" x2="${f1(bx+nx*s)}" y2="${f1(by+ny*s)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  let rungs='', rs='', m=Math.max(3,Math.round((L+52)/34));
  for(let k=1;k<m;k++){ const t=k/m, x=ax+(bx-ax)*t, y=ay+(by-ay)*t;
    rs+=`<line x1="${f1(x+nx*1.05+5)}" y1="${f1(y+ny*1.05+7)}" x2="${f1(x-nx*1.05+5)}" y2="${f1(y-ny*1.05+7)}"/>`;
    rungs+=`<line x1="${f1(x+nx)}" y1="${f1(y+ny)}" x2="${f1(x-nx)}" y2="${f1(y-ny)}" stroke="#9a6430" stroke-width="8" stroke-linecap="round"/><line x1="${f1(x+nx*.9)}" y1="${f1(y+ny*.9-2)}" x2="${f1(x-nx*.9)}" y2="${f1(y-ny*.9-2)}" stroke="#d9a56b" stroke-width="2.5" stroke-linecap="round"/>`; }
  const shadow=`<g transform="translate(5 7)" stroke="#3b2405" opacity=".22" stroke-width="10" stroke-linecap="round"><line x1="${f1(ax+nx)}" y1="${f1(ay+ny)}" x2="${f1(bx+nx)}" y2="${f1(by+ny)}"/><line x1="${f1(ax-nx)}" y1="${f1(ay-ny)}" x2="${f1(bx-nx)}" y2="${f1(by-ny)}"/></g><g stroke="#3b2405" opacity=".18" stroke-width="7">${rs}</g>`;
  return {shadow, body:`<g class="slladder" id="sll${a}">${rungs}${rail(1,'#6b3f17',11)}${rail(-1,'#6b3f17',11)}${rail(1.06,'#c88a4c',3.5)}${rail(-.94,'#c88a4c',3.5)}</g>`}; }

const ROWC=['#ffb4a2','#ffd59e','#fff09a','#c9f0a0','#a8e6cf','#a0dcf0','#b8c4ff','#d6b8ff','#f6b8e6','#ffc2c2'];
let boardSVG=null;
export function svg(){ if(boardSVG) return boardSVG;
  let cells='', nums='';
  for(let n=1;n<=100;n++){ const [cx,cy]=cellXY(n), x=cx-50, y=cy-50, row=Math.floor((n-1)/10), alt=(Math.floor(cx/U)+Math.floor(cy/U))%2;
    cells+=`<rect x="${x+2.5}" y="${y+2.5}" width="95" height="95" rx="10" fill="${alt?ROWC[row]:'#fff8e6'}"/>`;
    const big=n===1||n===100, w=n>=100?44:n>=10?34:24;
    if(!big) nums+=`<rect x="${x+6}" y="${y+6}" width="${w}" height="25" rx="8" fill="#fffdf6" fill-opacity=".92" stroke="#5a3c1c" stroke-opacity=".25"/><text x="${x+6+w/2}" y="${y+25.5}">${n}</text>`; }
  // start and finish squares
  const [sx,sy]=cellXY(1), [fx,fy]=cellXY(100);
  const deco=`<rect x="${sx-47.5}" y="${sy-47.5}" width="95" height="95" rx="10" fill="#6fd17a"/><text x="${sx}" y="${sy-14}" class="slbig">1</text><text x="${sx}" y="${sy+34}" class="slsmall">START</text>
    <rect x="${fx-47.5}" y="${fy-47.5}" width="95" height="95" rx="10" fill="url(#slgold)"/><g transform="translate(${fx} ${fy-6})"><path d="M-24 -22h48v10c0 18-11 28-24 28s-24-10-24-28z" fill="#fff3b0" stroke="#9a6a00" stroke-width="3"/><path d="M-24 -16h-10c0 12 6 18 14 18M24 -16h10c0 12-6 18-14 18" fill="none" stroke="#9a6a00" stroke-width="3"/><rect x="-6" y="15" width="12" height="10" fill="#e8b400"/><rect x="-15" y="24" width="30" height="7" rx="2" fill="#9a6a00"/></g><text x="${fx}" y="${fy+44}" class="slsmall" fill="#6b4300">100</text>`;
  const L=LADDERS.map(drawLadder), S=SNAKES.map(drawSnake);
  boardSVG=`<svg class="slboard" viewBox="-14 -14 1028 1028" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="slgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#f2b705"/></linearGradient>
<radialGradient id="slshine" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect x="-14" y="-14" width="1028" height="1028" rx="26" fill="#7a4a1e"/><rect x="-7" y="-7" width="1014" height="1014" rx="20" fill="#5a3412"/>
${cells}${deco}<g>${L.map(o=>o.shadow).join('')}${S.map(o=>o.shadow).join('')}</g>${L.map(o=>o.body).join('')}${S.map(o=>o.body).join('')}
<g class="slnums">${nums}</g><rect x="0" y="0" width="1000" height="1000" rx="16" fill="url(#slshine)" pointer-events="none"/></svg>`;
  return boardSVG; }

export const CSS=`
.slwrap{position:relative;width:var(--bs);height:var(--bs);flex:0 0 auto}
.slwrap .slboard{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.slnums text{font:800 19px Nunito,system-ui,sans-serif;fill:#4a3115;text-anchor:middle}
.slbig{font:900 40px Fredoka,Nunito,system-ui,sans-serif;fill:#fff;text-anchor:middle;paint-order:stroke;stroke:#1d6b27;stroke-width:5}
.slsmall{font:900 17px Nunito,system-ui,sans-serif;fill:#fff;text-anchor:middle;letter-spacing:1px}
.sltongue{animation:sltongue 3.2s infinite;transform-origin:0% 50%;transform-box:fill-box}
.slsnake:nth-child(2n) .sltongue{animation-delay:-1.1s}.slsnake:nth-child(3n) .sltongue{animation-delay:-2.3s}
@keyframes sltongue{0%,78%,100%{transform:scaleX(0)}82%,92%{transform:scaleX(1)}87%{transform:scaleX(.75)}}
.slhead.gulp{animation:slgulp .7s ease-out}
@keyframes slgulp{0%{transform:none}30%{transform:scale(1.5)}60%{transform:scale(1.2)}100%{transform:none}}
.slhead{transform-box:fill-box;transform-origin:center}
.slladder.glow{animation:slglow 1.2s ease-out}
@keyframes slglow{0%,100%{filter:none}40%{filter:drop-shadow(0 0 10px #ffe680) brightness(1.25)}}
.sltok{position:absolute;width:calc(var(--bs)*.062);height:calc(var(--bs)*.062);margin:calc(var(--bs)*-.031) 0 0 calc(var(--bs)*-.031);border-radius:50%;
  background:radial-gradient(circle at 32% 28%,#fff 0 8%,var(--c) 30%,color-mix(in srgb,var(--c) 55%,#000) 100%);border:3px solid #fff;
  box-shadow:0 4px 0 rgba(0,0,0,.25),0 7px 12px rgba(0,0,0,.4);z-index:2;will-change:left,top,transform}
.sltok.turn{animation:slpulse 1.3s ease-in-out infinite;z-index:3}
@keyframes slpulse{0%,100%{box-shadow:0 4px 0 rgba(0,0,0,.25),0 7px 12px rgba(0,0,0,.4),0 0 0 0 rgba(255,230,128,.9)}50%{box-shadow:0 4px 0 rgba(0,0,0,.25),0 7px 12px rgba(0,0,0,.4),0 0 0 7px rgba(255,230,128,0)}}
.slside .fxdice{justify-content:center}
@media (prefers-reduced-motion:reduce){.sltongue,.sltok.turn{animation:none}}
`;

/* ---------- token animation (tablet) ----------
   room.s.mv[p] = {n, from, land, to, d}: the last move of player p (n = roll number).
   We play it as: hop square by square from `from` to `land` (bouncing back off 100 if needed),
   then climb the ladder / slide down the snake to `to`. Position is a pure function of time,
   so a re-render in the middle of a move just carries on. */
const STEP=270, seen=new Map(), anims=new Map(); let raf=0;
const now=()=>performance.now();
function frac(n){ if(!n) return null; const [x,y]=cellXY(n); return [x/1000,y/1000]; }
function plan(m){ const sq=[]; let p=m.from, dir=1; for(let k=0;k<m.d;k++){ if(p+dir>100) dir=-1; p+=dir; sq.push(p); }
  const jump=m.to!==m.land?(m.to>m.land?'ladder':'snake'):null;
  const jd=jump==='ladder'?Math.max(700,(m.to-m.land)*28):jump==='snake'?Math.max(900,(m.land-m.to)*30):0;
  return {sq, jump, jd, total:sq.length*STEP+(jump?250+jd:0)}; }
// where to draw player p's token now: {x,y,hop} in board fractions (x,y may be null = off board)
export function tokenAt(key,r,p,FX){ const m=r.s.mv&&r.s.mv[p], pos=r.s.pos[p]||0, id=key+':'+p;
  if(!m){ seen.set(id,null); return {x:frac(pos),state:'rest'}; }
  const was=seen.get(id); seen.set(id,m.n);
  let a=anims.get(id);
  if(was!==undefined&&was!==m.n&&(!a||a.n!==m.n)&&FX&&FX.on){ a={n:m.n,m,t0:now()+1150,...plan(m),played:-1}; anims.set(id,a); kick(FX); }
  if(!a||a.n!==m.n) return {x:frac(pos),state:'rest'};
  const t=now()-a.t0;
  if(t>=a.total){ return {x:frac(pos),state:'rest'}; }
  if(t<0) return {x:frac(m.from)||[.05,.95],state:'wait'};
  const walk=a.sq.length*STEP;
  if(t<walk){ const k=Math.floor(t/STEP), f=(t-k*STEP)/STEP, A=frac(k?a.sq[k-1]:m.from)||[.05,.95], B=frac(a.sq[k]);
    const e=f<.15?0:Math.min(1,(f-.15)/.7), ee=e*e*(3-2*e);
    return {x:[A[0]+(B[0]-A[0])*ee, A[1]+(B[1]-A[1])*ee], hop:Math.sin(Math.PI*Math.min(1,f/.85)), state:'walk', k}; }
  const tj=t-walk-250; if(tj<0) return {x:frac(m.land),state:'pause'};
  const f=Math.min(1,tj/a.jd);
  if(a.jump==='snake'){ const e=f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2; return {x:snakePoint(m.land,e),state:'snake',wob:Math.sin(f*Math.PI*8)*(1-f)}; }
  const A=frac(m.land), B=frac(m.to), rungs=Math.max(3,Math.round((m.to-m.land)/4)), e=f; const step=Math.floor(e*rungs), sf=e*rungs-step;
  const ee=(step+Math.min(1,sf*1.6))/rungs; return {x:[A[0]+(B[0]-A[0])*Math.min(1,ee),A[1]+(B[1]-A[1])*Math.min(1,ee)],hop:Math.sin(Math.PI*Math.min(1,sf*1.6))*.35,state:'ladder'}; }
export const busy=()=>{ const t=now(); for(const a of anims.values()) if(t<a.t0+a.total+150) return true; return false; };

// sounds + per-frame token updates while anything moves
let fxRef=null, rKey=null, rRoom=null;
export function frame(key,r,FX){ rKey=key; rRoom=r; fxRef=FX; if(busy()) kick(FX); }
function kick(FX){ fxRef=FX; if(!raf&&typeof requestAnimationFrame!=='undefined') raf=requestAnimationFrame(loop); }
function loop(){ raf=0; const r=rRoom; if(!r||!r.s||!r.s.pos) return; const FX=fxRef, t=now(); let any=false;
  r.order.forEach(p=>{ const id=rKey+':'+p, a=anims.get(id); if(!a) return; const at=t-a.t0;
    if(at<a.total+150) any=true; else return;
    const el=document.querySelector(`.sltok[data-p="${p}"]`);
    const st=tokenAt(rKey,r,p,FX); if(el) place(el,st);
    // sounds keyed to the phase
    const walk=a.sq.length*STEP; let ph=-1;
    if(at>=0&&at<walk) ph=Math.floor(at/STEP); else if(at>=walk&&a.jump&&at>=walk+250) ph=1000; if(at>=a.total) ph=2000;
    if(ph>a.played){ const prev=a.played; a.played=ph;
      if(ph<1000){ if(ph>0&&a.sq[ph-1]===100&&a.sq[ph]<100) FX.play('boing'); else FX.play('step'); }
      if(ph===1000){ FX.play(a.jump==='ladder'?'ladder':'hiss'); if(a.jump==='snake') setTimeout(()=>FX.play('slide'),250);
        const g=document.getElementById((a.jump==='ladder'?'sll':'slh')+a.m.land); if(g){ g.classList.remove('gulp','glow'); g.getBoundingClientRect(); g.classList.add(a.jump==='ladder'?'glow':'gulp'); setTimeout(()=>g.classList.remove('gulp','glow'),1300); } }
      if(ph===2000&&prev<2000){ FX.rerender&&FX.rerender(30); if(a.m.to===100) FX.play('win'); else if(a.jump) FX.play(a.jump==='ladder'?'yay':'aww'); } }
  });
  if(any) raf=requestAnimationFrame(loop); }
export function place(el,st){ const x=st.x; if(!x){ return; }
  el.style.left=(x[0]*100+(+el.dataset.ox||0))+'%'; el.style.top=(x[1]*100+(+el.dataset.oy||0))+'%';
  const h=st.hop||0, w=st.wob||0;
  el.style.transform=`translateY(${-h*55}%) scale(${1+h*.18}) rotate(${w*25}deg)`; }
