// Slimkop – our own round-the-wheel quiz board game for board.html.
// A round board: an outer ring, six spokes and a hub. Roll, walk your token square by square, answer a question
// in the colour you land on. Answer right on a slice square (the big ones on the ring) to win that slice.
// Collect all the slices, get to the hub and answer the final question to win.
// Tablet = the board + question card, phones = roll / choose a square / answer (or everything on the tablet).
// State lives in room.s (Firebase rooms/b_<code>); every move goes through apply().
import {Q} from './quizq.js?v=1';

export const META={name:'Slimkop Quiz',blurb:'Roll round the wheel, answer questions in 6 colours (lots about Mzansi), win all six slices, then crack the final question in the middle.',min:1,max:6};
export const CATS=[
  {k:'PL',n:'Places',i:'🌍',c:'#2f7fe0'},
  {k:'SH',n:'Showtime',i:'🎬',c:'#e0479e'},
  {k:'HI',n:'History',i:'📜',c:'#f2b630'},
  {k:'SN',n:'Science & Nature',i:'🔬',c:'#2fae4e'},
  {k:'SP',n:'Sport & Leisure',i:'⚽',c:'#f07a24'},
  {k:'MZ',n:'Mzansi',i:'🇿🇦',c:'#8a4fd8'}];
const PCOL=['#ff4d4d','#ffffff','#ffd23f','#33c9ff','#b06bff','#59e07a'];
const PNAME=['Red','White','Yellow','Sky blue','Purple','Lime'];
export const colorOf=(r,p)=>PCOL[r.order.indexOf(p)]||'#999';
export const colorName=(r,p)=>PNAME[r.order.indexOf(p)]||'';

/* ---------- the board: ring 0..41 (slice squares at 0,7,…,35), spokes 42..71, hub 72 ---------- */
export const RING=42, HUB=72;
export const NODES=[];
for(let i=0;i<RING;i++){ const k=Math.floor(i/7), o=i%7;
  if(o===0) NODES.push({t:'hq',c:k}); else if(o===4) NODES.push({t:'again'}); else NODES.push({t:'cat',c:(k+[0,1,3,5,0,2,4][o])%6}); }
for(let k=0;k<6;k++) for(let j=1;j<=5;j++) NODES.push({t:'cat',c:(k+[2,4,1,5,3][j-1])%6,k,j});
NODES.push({t:'hub'});
const spokeNode=(k,j)=>RING+k*5+j-1;
export const ADJ=NODES.map(()=>[]);
const link=(a,b)=>{ ADJ[a].push(b); ADJ[b].push(a); };
for(let i=0;i<RING;i++) link(i,(i+1)%RING);
for(let k=0;k<6;k++){ link(7*k,spokeNode(k,1)); for(let j=1;j<5;j++) link(spokeNode(k,j),spokeNode(k,j+1)); link(spokeNode(k,5),HUB); }
// all-pairs distances (73 squares – tiny)
export const DIST=NODES.map((_,a)=>{ const d=NODES.map(()=>1e9); d[a]=0; const q=[a]; while(q.length){ const n=q.shift(); for(const m of ADJ[n]) if(d[m]>d[n]+1){ d[m]=d[n]+1; q.push(m); } } return d; });
// squares reachable with exactly `steps` moves without turning back; Map(dest -> path incl. start)
export function walks(from,steps){ const out=new Map();
  (function go(n,prev,left,path){ if(!left){ if(!out.has(n)) out.set(n,path); return; } for(const m of ADJ[n]) if(m!==prev) go(m,n,left-1,[...path,m]); })(from,-1,steps,[from]);
  return out; }

/* ---------- helpers ---------- */
const roll6=()=>1+Math.floor(Math.random()*6);
function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
const nameOf=(r,p)=>(r.players[p]&&r.players[p].name)||'?';
function addLog(r,m){ r.log=[...(r.log||[]),m].slice(-8); }
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const cur=r=>r.order[r.turn];
export const modeOf=r=>r.qzMode==='say'?'say':'mc';
export const needOf=r=>r.qzLen==='quick'?4:6;
const isBot=(r,p)=>!!(r.players[p]&&r.players[p].bot);
export const slices=(s,p)=>String((s.sl||{})[p]||'');
export const done=(r,p)=>slices(r.s,p).length>=(r.s.need||6);
export const alive=r=>r.order.filter(p=>!(r.s.out||{})[p]);
export const qOf=q=>q?Q[CATS[q.c].k][q.i]:null; // [question, right, wrong, wrong, wrong]
export const optText=(q,k)=>qOf(q)[1+q.o[k]];
export const rightText=q=>qOf(q)[1];
const LET='ABCD';

export function N(r){ const s=r.s=r.s||{};
  s.pos=s.pos||{}; s.sl=s.sl||{}; s.out=s.out||{}; s.deck=s.deck||{}; s.dp=s.dp||{};
  r.order.forEach(p=>{ if(s.pos[p]==null) s.pos[p]=HUB; if(s.sl[p]==null) s.sl[p]=''; });
  if(!Array.isArray(s.dests)) s.dests=s.dests?Object.values(s.dests):[];
  CATS.forEach(c=>{ if(!Array.isArray(s.deck[c.k])) s.deck[c.k]=s.deck[c.k]?Object.values(s.deck[c.k]):[]; });
  if(s.q&&!Array.isArray(s.q.o)) s.q.o=Object.values(s.q.o||{});
  if(s.res&&!Array.isArray(s.res.o)) s.res.o=Object.values(s.res.o||{});
  if(s.mv&&!Array.isArray(s.mv.path)) s.mv.path=Object.values(s.mv.path||{});
  return s; }

export function init(r){
  const s=r.s={}; s.pos={}; s.sl={}; s.out={}; s.deck={}; s.dp={};
  r.order.forEach(p=>{ s.pos[p]=HUB; s.sl[p]=''; });
  CATS.forEach(c=>{ s.deck[c.k]=shuffle([...Q[c.k].keys()]); s.dp[c.k]=0; });
  s.phase='roll'; s.need=needOf(r); s.mode=modeOf(r); s.n=0; s.rollN=0; s.dests=[];
  addLog(r,`Everyone starts in the middle. Collect ${s.need===6?'all six slices':'any 4 slices'}, then come back for the final question.`);
}

function nextTurn(r){ const s=r.s, n=r.order.length; let t=r.turn;
  for(let k=0;k<n;k++){ t=(t+1)%n; if(!s.out[r.order[t]]) break; }
  r.turn=t; s.phase='roll'; s.dests=[]; s.q=null; s.shown=0; }
function finish(r,p,msg){ r.status='over'; r.winner=p||null; if(p) r.players[p].wins=(r.players[p].wins||0)+1; addLog(r,msg); r.s.phase='over'; }
function ask(r,c,final){ const s=r.s, k=CATS[c].k, deck=s.deck[k];
  if(!deck.length) s.deck[k]=shuffle([...Q[k].keys()]);
  if(s.dp[k]>=s.deck[k].length){ s.deck[k]=shuffle([...Q[k].keys()]); s.dp[k]=0; }
  const i=s.deck[k][s.dp[k]++], at=s.pos[cur(r)];
  s.q={c,i,o:shuffle([0,1,2,3]),f:final?1:0,sl:NODES[at].t==='hq'&&NODES[at].c===c&&!slices(s,cur(r)).includes(String(c))?1:0,n:++s.n};
  s.phase='q'; s.shown=0; s.picker=null; }
function land(r,p){ const s=r.s, nd=NODES[s.pos[p]];
  if(nd.t==='again'){ addLog(r,`🔁 ${nameOf(r,p)} landed on Roll again!`); s.phase='roll'; s.dests=[]; return; }
  if(nd.t==='hub'){
    if(done(r,p)){ const others=alive(r).filter(q=>q!==p), i=r.order.indexOf(p);
      let pk=p; for(let k=1;k<=r.order.length;k++){ const q=r.order[(i+k)%r.order.length]; if(others.includes(q)){ pk=q; break; } }
      s.phase='fpick'; s.picker=pk; addLog(r,`👑 ${nameOf(r,p)} is in the middle for the FINAL question! ${pk===p?'Pick a category.':nameOf(r,pk)+' picks the category.'}`); }
    else { s.phase='pick'; addLog(r,`🎯 ${nameOf(r,p)} is in the middle and picks any category.`); }
    s.dests=[]; return; }
  ask(r,nd.c,false); s.dests=[];
}
function resolve(r,ok,k){ const s=r.s, p=cur(r), q=s.q, c=CATS[q.c];
  s.res={p,c:q.c,i:q.i,o:q.o,k,ok:ok?1:0,f:q.f||0,sl:0,n:++s.n};
  if(ok){
    if(q.f){ s.q=null; finish(r,p,`🏆 ${nameOf(r,p)} answered the final question and wins Slimkop!`); return; }
    addLog(r,`✅ ${nameOf(r,p)} got it right (${rightText(q)}) – roll again!`);
    if(q.sl&&!slices(s,p).includes(String(q.c))){ s.sl[p]=slices(s,p)+q.c; s.res.sl=1;
      addLog(r,`🍰 ${nameOf(r,p)} wins the ${c.n} slice! (${s.sl[p].length} of ${s.need})`);
      if(done(r,p)) addLog(r,`👑 ${nameOf(r,p)} has all the slices – now get to the middle!`); }
    s.phase='roll'; s.q=null; s.shown=0; s.dests=[];
  } else { addLog(r,`❌ ${nameOf(r,p)}: not quite – it was "${rightText(q)}".`); nextTurn(r); }
}
export function resign(r,p){ const s=N(r); if(s.out[p]) throw new Error('You are already out');
  s.out[p]=1; addLog(r,`${nameOf(r,p)} left the game.`);
  const a=alive(r);
  if(r.order.length>1&&a.length===1){ finish(r,a[0],`🏆 ${nameOf(r,a[0])} is the last one standing and wins!`); return r; }
  if(!a.length){ finish(r,null,'Game over.'); return r; }
  if(cur(r)===p) nextTurn(r);
  else if(s.phase==='fpick'&&s.picker===p){ s.picker=cur(r); }
  return r; }

/* ---------- actions ---------- */
export function apply(r,pid,a){
  if(a.type==='qzMode'){ if(r.status==='playing') throw new Error('Finish this game first'); r.qzMode=a.m==='say'?'say':'mc'; return r; }
  if(a.type==='qzLen'){ if(r.status==='playing') throw new Error('Finish this game first'); r.qzLen=a.m==='quick'?'quick':'full'; return r; }
  if(r.status!=='playing') throw new Error('No game in progress');
  const s=N(r), c=cur(r), me=nameOf(r,pid);
  switch(a.type){
    case 'qzRoll':{
      if(pid!==c) throw new Error(`It's ${nameOf(r,c)}'s turn`);
      if(s.phase!=='roll') throw new Error(s.phase==='move'?'Choose where to go first':'Not time to roll');
      const d=roll6(); s.die=d; s.rollN=(s.rollN||0)+1;
      const w=walks(s.pos[c],d); s.dests=[...w.keys()];
      addLog(r,`🎲 ${me} rolled ${d}.`);
      if(s.dests.length===1) return doMove(r,s.dests[0]);
      s.phase='move'; return r; }
    case 'qzMove':{
      if(pid!==c) throw new Error(`It's ${nameOf(r,c)}'s turn`);
      if(s.phase!=='move') throw new Error('Roll first');
      const to=+a.to; if(!s.dests.includes(to)) throw new Error("You can't reach that square with this roll");
      return doMove(r,to); }
    case 'qzPick':{
      const cc=+a.c; if(!(cc>=0&&cc<6)) throw new Error('Pick a category');
      if(s.phase==='pick'){ if(pid!==c) throw new Error(`${nameOf(r,c)} picks the category`); ask(r,cc,false); addLog(r,`${me} chose ${CATS[cc].n}.`); return r; }
      if(s.phase==='fpick'){
        if(pid!==s.picker&&!(a.tab&&!isBot(r,s.picker))) throw new Error(`${nameOf(r,s.picker)} picks the final category`);
        const pk=s.picker; ask(r,cc,true); addLog(r,`👑 Final question for ${nameOf(r,c)}: ${CATS[cc].n}${pk!==c?` (picked by ${nameOf(r,pk)})`:''}.`); return r; }
      throw new Error('Not time to pick a category'); }
    case 'qzShow':{ if(s.phase!=='q') throw new Error('No question on the table'); s.shown=1; return r; }
    case 'qzAns':{
      if(s.phase!=='q') throw new Error('No question on the table');
      if(pid!==c) throw new Error(`Only ${nameOf(r,c)} answers this one`);
      if(s.mode==='say'&&!isBot(r,pid)) throw new Error('Say your answer out loud – the others judge it');
      const k=+a.k; if(!(k>=0&&k<4)) throw new Error('Pick an answer');
      resolve(r,s.q.o[k]===0,k); return r; }
    case 'qzJudge':{
      if(s.phase!=='q') throw new Error('No question on the table');
      if(s.mode!=='say') throw new Error('Tap an answer instead');
      if(pid===c&&!a.tab) throw new Error('The others judge your answer');
      resolve(r,!!a.ok,-1); return r; }
  }
  throw new Error('Unknown move');
}
function doMove(r,to){ const s=r.s, c=cur(r), path=walks(s.pos[c],s.die).get(to)||[s.pos[c],to];
  s.pos[c]=to; s.mv={p:c,path,k:++s.n}; land(r,c); return r; }

/* ---------- computer players ---------- */
export function botWho(r){ if(!r||r.status!=='playing') return null; const s=N(r);
  if(s.phase==='fpick') return isBot(r,s.picker)?s.picker:null;
  const c=cur(r); return isBot(r,c)?c:null; }
const SKILL={easy:.5,medium:.6,hard:.72};
export function botMove(r,bp,level){ const s=N(r);
  if(s.phase==='fpick') return {type:'qzPick',c:Math.floor(Math.random()*6)};
  if(s.phase==='roll') return {type:'qzRoll'};
  if(s.phase==='move') return {type:'qzMove',to:botDest(r,bp,level)};
  if(s.phase==='pick'){ const miss=[0,1,2,3,4,5].filter(c=>!slices(s,bp).includes(String(c))); const l=miss.length?miss:[0,1,2,3,4,5]; return {type:'qzPick',c:l[Math.floor(Math.random()*l.length)]}; }
  if(s.phase==='q'){ const right=s.q.o.indexOf(0);
    if(Math.random()<(SKILL[level]||.65)) return {type:'qzAns',k:right};
    const wrong=[0,1,2,3].filter(k=>k!==right); return {type:'qzAns',k:wrong[Math.floor(Math.random()*3)]}; }
  return null; }
function botDest(r,bp,level){ const s=r.s, D=s.dests; if(D.length===1) return D[0];
  if(level==='easy'&&Math.random()<.5) return D[Math.floor(Math.random()*D.length)];
  if(done(r,bp)) return D.includes(HUB)?HUB:D.reduce((b,n)=>DIST[n][HUB]<DIST[b][HUB]?n:b,D[0]);
  const miss=[0,1,2,3,4,5].filter(c=>!slices(s,bp).includes(String(c))), hqs=miss.map(c=>7*c);
  const score=n=>{ const nd=NODES[n]; if(nd.t==='hq'&&miss.includes(nd.c)) return 100;
    let v=-Math.min(...hqs.map(h=>DIST[n][h])); if(nd.t==='again') v+=level==='hard'?4:2; if(n===HUB) v-=3; return v+Math.random()*.5; };
  return D.reduce((b,n)=>score(n)>score(b)?n:b,D[0]); }
export function botDelay(r,a){ const s=r.s||{};
  if(!a) return 900;
  if(a.type==='qzRoll') return 900;
  if(a.type==='qzMove') return 1300;
  if(a.type==='qzPick') return 1600;
  if(a.type==='qzAns'){ const q=qOf(s.q); const len=q?q.join(' ').length:80; return Math.min(9000,2800+len*35); }
  return 1000; }
export function botFallback(r,bp){ const s=N(r);
  if(s.phase==='roll') return {type:'qzRoll'};
  if(s.phase==='move'&&s.dests.length) return {type:'qzMove',to:s.dests[0]};
  if(s.phase==='pick'||s.phase==='fpick') return {type:'qzPick',c:0};
  if(s.phase==='q') return {type:'qzAns',k:0};
  return null; }

/* ---------- text bits ---------- */
export function hint(r){ const s=N(r), c=cur(r), nm=nameOf(r,c);
  switch(s.phase){
    case 'roll': return `${nm}: roll the dice (phone, or 🎲 on the tablet)`;
    case 'move': return `${nm}: rolled ${s.die} – tap a glowing square`;
    case 'pick': return `${nm}: pick any category`;
    case 'fpick': return `${nameOf(r,s.picker)} picks the final category for ${nm}`;
    case 'q': return s.mode==='say'?`${nm}: say your answer out loud!`:`${nm}: pick your answer`;
  } return ''; }
export function chip(r,p){ const s=r.s||{}; if(r.status==='lobby'||!s.sl) return `${r.players[p].wins||0} win${r.players[p].wins===1?'':'s'}`;
  return `${slices(s,p).length}/${s.need||6} slices · ${r.players[p].wins||0} wins`; }
export const RULES=[
  '<b>Slimkop</b> (Afrikaans for "clever clogs") is our own quiz board game for 1–6 players or teams. A team just shares one phone – or play everything on the tablet.',
  'Six colours = six categories: 🌍 <b>Places</b> (blue), 🎬 <b>Showtime</b> – music, film, TV, books & art (pink), 📜 <b>History</b> (yellow), 🔬 <b>Science & Nature</b> (green), ⚽ <b>Sport & Leisure</b> – sport, games & food (orange) and 🇿🇦 <b>Mzansi</b> – all things South African (purple). There are over 500 questions.',
  'Everyone starts in the <b>middle</b>. On your turn tap <b>🎲 Roll</b> (on your phone or the tablet). Walk exactly that many squares, in any direction, but you may not turn back during one move. The squares you can reach glow and get a number – tap one on the tablet, or tap its number on your phone.',
  'Answer a question in the colour you land on. <b>Right = roll again</b>. Wrong = the next player\'s turn. 🔁 squares give you another roll straight away.',
  'The six big squares with a ⭐ on the outer ring are <b>slice squares</b>. Answer right there to win that colour\'s <b>slice</b> for your wheel. Landing in the middle before you are ready lets you pick any category (but no slice).',
  'When you have <b>all six slices</b> (or 4 in a <b>Quick game</b>), get to the middle with an exact roll. The next player picks the category of your <b>👑 final question</b>. Get it right to win! Get it wrong and you must leave and come back.',
  '<b>How to answer</b> (choose in the lobby): <b>Tap an answer</b> – four choices show on the tablet and your phone; tap one. Or <b>Say it out loud</b> – only the question shows; say your answer, then the others tap <b>Show answer</b> and judge it ✓ or ✗ on the tablet (or on their phones).',
  'The tablet reads every question out loud – tap <b>🗣</b> beside the board to switch reading on or off. 🔊 bottom-left mutes all sounds.',
  'Computer players (Easy, Medium, Hard) answer more or fewer questions right. One person can play on the tablet alone against them.'];

/* ---------- tablet view ---------- */
const FXg=()=>globalThis.FX;
const now=()=>typeof performance!=='undefined'?performance.now():0;
const C0=500, R_IN=372, R_OUT=486, HQ_IN=350, HQ_OUT=497, SP0=318, SPD=45;
const ang=i=>(-90+i*360/RING)*Math.PI/180;
const P=(r,a)=>[C0+r*Math.cos(a),C0+r*Math.sin(a)];
export function nodeXY(n){ if(n===HUB) return [C0,C0];
  if(n<RING) return P(NODES[n].t==='hq'?(R_IN+R_OUT)/2:(R_IN+R_OUT)/2,ang(n));
  const nd=NODES[n]; return P(SP0-(nd.j-1)*SPD,ang(7*nd.k)); }
const f1=x=>x.toFixed(1);
function sector(i,r1,r2,pad=.012){ const a1=ang(i-.5)+pad, a2=ang(i+.5)-pad, [x1,y1]=P(r2,a1),[x2,y2]=P(r2,a2),[x3,y3]=P(r1,a2),[x4,y4]=P(r1,a1);
  return `M${f1(x1)} ${f1(y1)} A${r2} ${r2} 0 0 1 ${f1(x2)} ${f1(y2)} L${f1(x3)} ${f1(y3)} A${r1} ${r1} 0 0 0 ${f1(x4)} ${f1(y4)}Z`; }
function spokeRect(n){ const [x,y]=nodeXY(n), a=ang(7*NODES[n].k)*180/Math.PI; return {x,y,a}; }
const shade=(hex,f)=>{ const v=parseInt(hex.slice(1),16); let r=v>>16,g=v>>8&255,b=v&255; const m=x=>Math.round(f<0?x*(1+f):x+(255-x)*f); return `rgb(${m(r)},${m(g)},${m(b)})`; };
// a player's token: a round wheel with six slots, filled in with the slices they have won
export function wheelSVG(sl,col,R,x=0,y=0,extra=''){ let g=`<g transform="translate(${f1(x)} ${f1(y)})" ${extra}><circle r="${R+R*.16}" fill="${col}" stroke="#111" stroke-width="${R*.08}"/>`;
  for(let c=0;c<6;c++){ const a1=(-90+c*60)*Math.PI/180, a2=(-30+c*60)*Math.PI/180, rr=R*.86;
    g+=`<path d="M0 0 L${f1(rr*Math.cos(a1))} ${f1(rr*Math.sin(a1))} A${rr} ${rr} 0 0 1 ${f1(rr*Math.cos(a2))} ${f1(rr*Math.sin(a2))}Z" fill="${sl.includes(String(c))?CATS[c].c:'#2a2440'}" stroke="#111" stroke-width="${R*.05}"/>`; }
  return g+`</g>`; }
export function wheelIcon(sl,col,px){ return `<svg width="${px}" height="${px}" viewBox="-60 -60 120 120" style="vertical-align:middle">${wheelSVG(sl,col,50)}</svg>`; }

let boardSVG=null; // static part, built once
const lg=(id,c1,c2,x2=0,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
function staticBoard(){ if(boardSVG) return boardSVG;
  let d=`<radialGradient id="qzbg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#34407e"/><stop offset=".7" stop-color="#1e2456"/><stop offset="1" stop-color="#11143a"/></radialGradient>
    <radialGradient id="qzhub" cx="42%" cy="35%" r="70%"><stop offset="0" stop-color="#fffbe9"/><stop offset=".55" stop-color="#ffd85c"/><stop offset="1" stop-color="#c98a00"/></radialGradient>
    <linearGradient id="qzrim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".35" stop-color="#d9a22b"/><stop offset=".65" stop-color="#a8740f"/><stop offset="1" stop-color="#f3c95a"/></linearGradient>
    <radialGradient id="qzshine" cx="50%" cy="0%" r="90%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <filter id="qzsh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-opacity=".5"/></filter>
    <filter id="qzsm" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity=".45"/></filter>`;
  CATS.forEach((c,k)=>{ d+=lg('qzc'+k,shade(c.c,.28),shade(c.c,-.18)); d+=lg('qzh'+k,shade(c.c,.4),shade(c.c,-.3)); });
  d+=lg('qzag','#6a54b8','#2e2160');
  let g=`<defs>${d}</defs>
    <circle cx="500" cy="500" r="500" fill="#7a5208"/><circle cx="500" cy="500" r="496" fill="url(#qzrim)"/><circle cx="500" cy="500" r="${HQ_OUT-2}" fill="#3a2a05"/>`;
  // studs on the gold rim
  for(let k=0;k<84;k++){ const [x,y]=P(498,ang(k/2+.25)); g+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="1.6" fill="#fff6cf" opacity=".8"/>`; }
  g+=`<circle cx="500" cy="500" r="${HQ_OUT-4}" fill="url(#qzbg)"/>`;
  // stars in the sky between the spokes
  for(let k=0;k<90;k++){ const a=k*2.399, rr=125+((k*137)%215); const [x,y]=P(rr,a); g+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="${1+(k%3)*.8}" fill="#fff" opacity="${.12+(k%4)*.1}"/>`; }
  // faint category pie between the spokes (shows which colours lie where)
  for(let k=0;k<6;k++){ const a1=ang(7*k)+.06, a2=ang(7*k+7)-.06, [x1,y1]=P(R_IN-28,a1),[x2,y2]=P(R_IN-28,a2);
    g+=`<path d="M500 500 L${f1(x1)} ${f1(y1)} A${R_IN-28} ${R_IN-28} 0 0 1 ${f1(x2)} ${f1(y2)}Z" fill="#fff" opacity="${k%2?.035:.06}"/>`; }
  // spoke tracks
  for(let k=0;k<6;k++){ const a=ang(7*k)*180/Math.PI;
    g+=`<rect x="95" y="-38" width="${HQ_IN-95}" height="76" rx="14" fill="#0a0b26" opacity=".6" transform="translate(500 500) rotate(${a})"/>`; }
  // ring track underneath
  g+=`<circle cx="500" cy="500" r="${(R_IN+R_OUT)/2}" fill="none" stroke="#0a0b26" stroke-width="${R_OUT-R_IN+10}"/>`;
  const label=(x,y,rot,txt,size,fill='#fff')=>{ rot=((rot%360)+360)%360; if(rot>90&&rot<270) rot-=180; return `<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" font-weight="900" text-anchor="middle" dominant-baseline="central" fill="${fill}" stroke="rgba(0,0,0,.55)" stroke-width="${size/6}" paint-order="stroke" style="font-family:Fredoka,Nunito,'Arial Black',sans-serif" transform="rotate(${f1(rot)} ${f1(x)} ${f1(y)})">${txt}</text>`; };
  // ring squares: shiny tiles, big icons
  for(let i=0;i<RING;i++){ const nd=NODES[i]; if(nd.t==='hq') continue;
    const fill=nd.t==='again'?'url(#qzag)':`url(#qzc${nd.c})`, rot=(ang(i)*180/Math.PI)+90, [x,y]=P(R_IN+(R_OUT-R_IN)*.56,ang(i));
    g+=`<path d="${sector(i,R_IN,R_OUT,.01)}" fill="${fill}" stroke="#0a0b26" stroke-width="2.5"/>
      <path d="${sector(i,R_IN+5,R_OUT-5,.022)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
      <path d="${sector(i,R_OUT-30,R_OUT-5,.024)}" fill="url(#qzshine)"/>`;
    g+=`<text x="${f1(x)}" y="${f1(y)}" font-size="${nd.t==='again'?38:36}" text-anchor="middle" dominant-baseline="central">${nd.t==='again'?'🎲':CATS[nd.c].i}</text>`;
    if(nd.t==='again'){ const [lx,ly]=P(R_IN+16,ang(i)); g+=label(lx,ly,rot,'AGAIN',11); } }
  // slice squares: big, gold-framed, with the category name
  for(let k=0;k<6;k++){ const i=7*k, c=CATS[k], rot=(ang(i)*180/Math.PI)+90, [x,y]=P(HQ_IN+(HQ_OUT-HQ_IN)*.55,ang(i)), [lx,ly]=P(HQ_IN+19,ang(i)), [sx,sy]=P(HQ_OUT-12,ang(i));
    g+=`<path d="${sector(i,HQ_IN,HQ_OUT,-.085)}" fill="url(#qzrim)" stroke="#5a3a00" stroke-width="3" filter="url(#qzsh)"/>
      <path d="${sector(i,HQ_IN+7,HQ_OUT-7,-.075)}" fill="url(#qzh${k})"/>
      <path d="${sector(i,HQ_OUT-48,HQ_OUT-7,-.073)}" fill="url(#qzshine)"/>
      <text x="${f1(x)}" y="${f1(y)}" font-size="54" text-anchor="middle" dominant-baseline="central">${c.i}</text>
      ${label(lx,ly,rot,c.n.replace(' & ',' &amp; ').toUpperCase(),c.n.length>12?11:14)}
      <text x="${f1(sx)}" y="${f1(sy)}" font-size="20" text-anchor="middle" dominant-baseline="central">⭐</text>`; }
  // spoke squares
  for(let n=RING;n<HUB;n++){ const nd=NODES[n], {x,y,a}=spokeRect(n);
    g+=`<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})"><rect x="-21" y="-33" width="42" height="66" rx="9" fill="url(#qzc${nd.c})" stroke="#0a0b26" stroke-width="2.5"/>
      <rect x="-17" y="-29" width="34" height="58" rx="6" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><rect x="-17" y="-29" width="12" height="58" rx="5" fill="#fff" opacity=".22"/></g>
      <text x="${f1(x)}" y="${f1(y)}" font-size="33" text-anchor="middle" dominant-baseline="central">${CATS[nd.c].i}</text>`; }
  // hub: coloured petals + golden dome
  g+=`<circle cx="500" cy="500" r="104" fill="#0a0b26"/>`;
  for(let c=0;c<6;c++){ const a1=ang(7*c)-Math.PI/6+.02, a2=ang(7*c)+Math.PI/6-.02, [x1,y1]=P(98,a1),[x2,y2]=P(98,a2);
    g+=`<path d="M500 500 L${f1(x1)} ${f1(y1)} A98 98 0 0 1 ${f1(x2)} ${f1(y2)}Z" fill="url(#qzc${c})"/>`; }
  g+=`<circle cx="500" cy="500" r="70" fill="url(#qzhub)" stroke="#7a4a00" stroke-width="4" filter="url(#qzsh)"/>
    <ellipse cx="486" cy="470" rx="34" ry="14" fill="#fff" opacity=".45"/>
    <text x="500" y="500" font-size="26" font-weight="900" text-anchor="middle" fill="#5a2d00" style="font-family:Fredoka,Nunito,'Arial Black',sans-serif">Slimkop</text>
    <text x="500" y="522" font-size="11" font-weight="800" text-anchor="middle" fill="#7a4200" font-family="Nunito,Arial,sans-serif" letter-spacing="1.5" style="font-family:Nunito,Arial,sans-serif">QUIZ · 👑 FINAL</text>`;
  return boardSVG=g; }

// cute 3D-look playing piece: shaded body + round head with a face, a slice-wheel badge on its tummy
let pawnDefs=null;
function pawnGrads(){ if(pawnDefs) return pawnDefs;
  return pawnDefs='<defs>'+PCOL.map((c,k)=>`<radialGradient id="qzp${k}" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="${shade(c,.75)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,c==='#ffffff'?-.45:-.5)}"/></radialGradient>`).join('')+'</defs>'; }
export function pawnSVG(r,p,x,y,sc,{cur=false,hop=false,crown=false,t=0}={}){
  const k=Math.max(0,r.order.indexOf(p)), g=`url(#qzp${k})`, sl=slices(r.s,p);
  let pie=''; for(let c=0;c<6;c++){ const a1=(-90+c*60)*Math.PI/180, a2=(-30+c*60)*Math.PI/180, rr=10;
    pie+=`<path d="M0 0 L${f1(rr*Math.cos(a1))} ${f1(rr*Math.sin(a1))} A${rr} ${rr} 0 0 1 ${f1(rr*Math.cos(a2))} ${f1(rr*Math.sin(a2))}Z" fill="${sl.includes(String(c))?CATS[c].c:'#3a3350'}" stroke="#1b1530" stroke-width="1"/>`; }
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${sc})">
    ${cur?`<ellipse class="qzglow" cx="0" cy="0" rx="34" ry="13" fill="none" stroke="#ffe27a" stroke-width="5"/>`:''}
    <ellipse cx="0" cy="1" rx="24" ry="9" fill="#000" opacity=".4"/>
    <g class="qzpawn${hop?' hop':''}${cur?' bob':''}">
      <ellipse cx="0" cy="-4" rx="23" ry="9" fill="${g}" stroke="#1b1530" stroke-width="2"/>
      <path d="M-21 -5 Q-24 -30 -11 -42 L11 -42 Q24 -30 21 -5 Q0 4 -21 -5Z" fill="${g}" stroke="#1b1530" stroke-width="2"/>
      <g transform="translate(0 -21)"><circle r="12" fill="#fff" stroke="#1b1530" stroke-width="1.5"/>${pie}</g>
      <circle cx="0" cy="-58" r="19" fill="${g}" stroke="#1b1530" stroke-width="2"/>
      <ellipse cx="-7" cy="-66" rx="6" ry="4" fill="#fff" opacity=".55"/>
      <g class="qzeyes" style="animation-delay:-${(k*1.3).toFixed(1)}s"><ellipse cx="-6.5" cy="-57" rx="4.6" ry="5.6" fill="#fff"/><ellipse cx="6.5" cy="-57" rx="4.6" ry="5.6" fill="#fff"/><circle cx="-5.6" cy="-56" r="2.7" fill="#1b1530"/><circle cx="7.4" cy="-56" r="2.7" fill="#1b1530"/><circle cx="-4.8" cy="-57.4" r=".9" fill="#fff"/><circle cx="8.2" cy="-57.4" r=".9" fill="#fff"/></g>
      <ellipse cx="-13" cy="-50" rx="3.6" ry="2.2" fill="#ff7a9a" opacity=".75"/><ellipse cx="13" cy="-50" rx="3.6" ry="2.2" fill="#ff7a9a" opacity=".75"/>
      <path d="M-5 -49 Q0 ${cur?-43:-45} 5 -49" fill="${cur?'#7a1f3a':'none'}" stroke="#1b1530" stroke-width="2" stroke-linecap="round"/>
      ${crown?`<path d="M-12 -74 L-12 -84 L-6 -79 L0 -87 L6 -79 L12 -84 L12 -74Z" fill="#ffd23f" stroke="#7a4a00" stroke-width="1.5"/>`:''}
    </g></g>`; }
export function pawnIcon(r,p,px){ return `<svg width="${px}" height="${px}" viewBox="-32 -92 64 98" style="vertical-align:middle;overflow:visible">${pawnGrads()}${pawnSVG(r,p,0,0,1,{crown:done(r,p)})}</svg>`; }

// token walking: each player's token steps along the path of its last move
const W={}; const STEP=300; let pend=[], lastRes=-1, lastQ=-1, lastTurn=null, resAt=-1e9, spoken=-1;
const RES_MS=3600;
function shownNode(r,p){ const s=r.s, mv=s.mv, FX=FXg();
  if(!FX||!FX.on||!mv||mv.p!==p||!mv.path||mv.path.length<2){ W[p]={k:mv&&mv.p===p?mv.k:null,path:[s.pos[p]],t0:-1e9,last:0}; return {n:s.pos[p],hop:false}; }
  let w=W[p];
  if(!w){ W[p]={k:mv.k,path:mv.path,t0:-1e9,last:mv.path.length-1}; return {n:s.pos[p],hop:false}; }
  if(w.k!==mv.k){ w.k=mv.k; w.path=mv.path; w.t0=now()+(FX.rolling()?1150:150); w.last=0; }
  const t=now()-w.t0, last=w.path.length-1;
  if(t<0){ FX.rerender(-t+10); return {n:w.path[0],hop:false}; }
  const i=Math.min(last,1+Math.floor(t/STEP));
  if(i>w.last){ w.last=i; FX.play('step'); }
  if(i<last||t<(last)*STEP+260) FX.rerender(Math.max(16,STEP-(t%STEP)+5));
  return {n:w.path[i],hop:t-(i-1)*STEP<260&&t<last*STEP+260}; }
const walkingAny=()=>Object.values(W).some(w=>w.path&&w.t0>-1e8&&now()-w.t0<(w.path.length-1)*STEP+300);
const resShowing=()=>now()-resAt<RES_MS;
if(typeof window!=='undefined'&&globalThis.FX) globalThis.FX.addBusy(()=>walkingAny()||resShowing());

let speakOn=true; try{ speakOn=localStorage.getItem('qzSpeak')!=='0'; }catch{}
function say(text){ const FX=FXg(); if(!speakOn||!FX||!FX.on||(FX.isMuted&&FX.isMuted())||typeof speechSynthesis==='undefined') return;
  try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text.replace(/–/g,',').replace(/🇿🇦/g,''));
    const v=speechSynthesis.getVoices(); const pick=v.find(x=>/en[-_]ZA/i.test(x.lang))||v.find(x=>/en[-_]GB/i.test(x.lang))||v.find(x=>/^en/i.test(x.lang)); if(pick) u.voice=pick;
    u.rate=.98; speechSynthesis.speak(u); }catch{} }
function sounds(r,walking){ const FX=FXg(); if(!FX||!FX.on) return; const s=r.s;
  for(const l of FX.lines('qz',r.log)){
    if(l.includes('🏆')) pend.push('win');
    else if(l.includes('🍰')) pend.push('magic');
    else if(l.includes('✅')) pend.push('buy');
    else if(l.includes('❌')) pend.push('error');
    else if(l.includes('🔁')) pend.push('hop');
    else if(l.includes('👑')) pend.push('horn'); }
  const tk=r.status==='playing'?r.turn:null; if(lastTurn!==null&&tk!==null&&tk!==lastTurn) pend.push('turn'); lastTurn=tk;
  if(!walking&&pend.length){ const l=pend; pend=[]; l.forEach((n,k)=>setTimeout(()=>FX.play(n),k*280)); } }

const seenAt={}; // when each card first showed, so re-renders don't restart its pop-in animation
const age=key=>{ const t=now(); if(seenAt[key]==null) seenAt[key]=t; return t-seenAt[key]; };
function card(r,q,{res=null,tap=false,say:sayMode=false,shown=false,judge=false,key=''}={}){
  const c=CATS[q.c], Qd=qOf(q), right=q.o.indexOf(0);
  const tag=q.f?'👑 FINAL QUESTION':q.sl?'⭐ Slice question':'';
  let body;
  if(sayMode&&!res){ body=shown?`<div class="qzans">✔ ${esc(Qd[1])}</div>${judge?`<div class="qzjudge"><button data-act="qzJudge" data-ok="1">✓ Right</button><button class="no" data-act="qzJudge" data-ok="0">✗ Wrong</button></div>`:''}`
      :`<div class="qzsay">🗣 Say your answer out loud!</div><button class="qzshow" data-act="qzShow">👀 Show answer</button>`; }
  else body=`<div class="qzopts">${[0,1,2,3].map(k=>{ let cls='';
      if(res){ if(k===right) cls='ok'; else if(k===res.k) cls='bad'; else cls='dim'; }
      return `<button class="qzopt ${cls}" ${tap&&!res?`data-act="qzAns" data-k="${k}"`:'disabled'}><b>${LET[k]}</b><span>${esc(optText(q,k))}</span></button>`; }).join('')}</div>`;
  let banner='';
  if(res){ banner=res.ok?`<div class="qzres ok">✅ ${esc(nameOf(r,res.p))} got it right!${res.sl?` 🍰 ${esc(c.n)} slice won!`:''}${res.f?' 🏆':''}</div>`
      :`<div class="qzres bad">❌ Not quite${res.k<0?'':` – ${esc(nameOf(r,res.p))} said ${LET[res.k]}`}. ${sayMode||res.k<0?`Answer: <b>${esc(Qd[1])}</b>`:''}</div>`; }
  return `<div class="qzcard" style="--cc:${c.c};animation-delay:-${Math.round(age(key))}ms"><div class="qzhead"><span>${c.i} ${esc(c.n)}</span>${tag?`<em>${tag}</em>`:''}</div>
    <div class="qzq">${esc(Qd[0])}</div>${body}${banner}</div>`; }
function pickCard(r){ const s=r.s, c=cur(r), fin=s.phase==='fpick', pk=fin?s.picker:c, bot=isBot(r,pk);
  return `<div class="qzcard" style="--cc:#f5c542;animation-delay:-${Math.round(age('p'+s.n))}ms"><div class="qzhead"><span>${fin?'👑 Final question':'🎯 In the middle'}</span></div>
    <div class="qzq" style="font-size:1em">${fin?`${esc(nameOf(r,pk))}${pk===c?'':','} choose the category for ${pk===c?'your final question':esc(nameOf(r,c))+"'s final question"}${bot?' (🤖 thinking…)':''}`:`${esc(nameOf(r,c))}, pick any category${bot?' (🤖 thinking…)':''}`}</div>
    <div class="qzcats">${CATS.map((x,k)=>`<button style="--cc:${x.c}" ${bot?'disabled':`data-act="qzPick" data-c="${k}"`}>${x.i}<span>${esc(x.n)}</span></button>`).join('')}</div></div>`; }

export function view(r,bsArg){
  const s=N(r), playing=r.status==='playing', c=cur(r), FX=FXg(), t=now();
  const bs=boardSize();
  // dice first (so a new roll starts tumbling before the token sets off)
  const dsz=Math.round(bs*.07);
  const dice=s.die&&playing&&(s.phase==='move'||s.phase==='roll'||walkingAny())?(FX?FX.dice('qzd',s.rollN||0,[s.die],dsz):`<div style="font-size:${dsz}px">${'⚀⚁⚂⚃⚄⚅'[s.die-1]}</div>`):'';
  if(FX&&s.die&&!dice) FX.dice('qzd',s.rollN||0,[s.die],dsz);
  const at={}; let walking=false; const hops={};
  alive(r).forEach(p=>{ const o=shownNode(r,p); at[p]=o.n; hops[p]=o.hop; });
  walking=walkingAny();
  sounds(r,walking);
  // result pop-up timing
  if(lastRes===-1) lastRes=s.res?s.res.n:null; // don't replay an old result when the tablet (re)loads
  if(s.res&&s.res.n!==lastRes){ resAt=t; lastRes=s.res.n;
    if(t-resAt<RES_MS){ const Qd=Q[CATS[s.res.c].k][s.res.i]; say(s.res.ok?(s.res.f?`Correct! ${nameOf(r,s.res.p)} wins!`:'Correct!'+(s.res.sl?` ${nameOf(r,s.res.p)} wins the ${CATS[s.res.c].n} slice.`:'')):`Not quite. The answer is ${Qd[1]}.`); } }
  const showRes=s.res&&t-resAt<RES_MS;
  if(showRes&&FX) FX.rerender(RES_MS-(t-resAt)+30);
  // destinations
  const D=playing&&s.phase==='move'&&!walking?s.dests:[];
  let hl='', nums='';
  D.forEach((n,k)=>{ const [x,y]=nodeXY(n);
    const shape=n===HUB?`<circle cx="500" cy="500" r="100"`:n<RING?`<path d="${sector(n,NODES[n].t==='hq'?HQ_IN:R_IN,NODES[n].t==='hq'?HQ_OUT:R_OUT,NODES[n].t==='hq'?-.085:.01)}"`
      :(()=>{ const {x:sx,y:sy,a}=spokeRect(n); return `<rect x="-23" y="-35" width="46" height="70" rx="10" transform="translate(${f1(sx)} ${f1(sy)}) rotate(${f1(a)})"`; })();
    hl+=`${shape} class="qzdest" data-act="qzMove" data-to="${n}"/>`;
    const [bx,by]=n===HUB?[500,410]:[x,y]; nums+=`<g class="qznum" data-act="qzMove" data-to="${n}"><circle cx="${f1(bx)}" cy="${f1(by-30)}" r="21" fill="#fff" stroke="#111" stroke-width="3"/><text x="${f1(bx)}" y="${f1(by-29)}" font-size="25" font-weight="900" text-anchor="middle" dominant-baseline="central" fill="#111">${k+1}</text></g>`; });
  // tokens (several on one square sit in a little circle)
  const groups={}; alive(r).forEach(p=>(groups[at[p]]=groups[at[p]]||[]).push(p));
  const pcs=[];
  Object.entries(groups).forEach(([n,ps])=>{ const [x,y]=nodeXY(+n), m=ps.length, hub=+n===HUB, rad=m===1?0:hub?54:m>2?28:22, sc=hub?(m>3?1.05:1.25):m>2?.95:m>1?1.1:1.38;
    ps.forEach((p,k)=>{ const a=-Math.PI/2+k*2*Math.PI/m+(hub?0:.4), tx=x+rad*Math.cos(a), ty=y+rad*Math.sin(a)+14*sc;
      pcs.push({y:ty,svg:pawnSVG(r,p,tx,ty,sc,{cur:playing&&p===c,hop:hops[p],crown:done(r,p),t})}); }); });
  const toks=pawnGrads()+pcs.sort((a,b)=>a.y-b.y).map(o=>o.svg).join('');
  // middle overlay: question / result / category picker / roll button
  let over='';
  if(playing&&!walking){
    if(s.phase==='q'&&s.q){
      if(s.q.n!==lastQ){ lastQ=s.q.n; if(FX) FX.play('card'); const Qd=qOf(s.q);
        say(`${CATS[s.q.c].n}${s.q.f?', final question':''}. ${Qd[0]}`+(s.mode==='mc'?' '+[0,1,2,3].map(k=>`${LET[k]}: ${optText(s.q,k)}.`).join(' '):'')); }
      const human=!isBot(r,c);
      over=card(r,s.q,{tap:s.mode==='mc'&&human,say:s.mode==='say'&&human,shown:!!s.shown,judge:true,key:'q'+s.q.n});
    } else if(showRes) over=card(r,{c:s.res.c,i:s.res.i,o:s.res.o,f:s.res.f,sl:s.res.sl},{res:s.res,say:s.res.k<0,key:'q'+(s.res.n-1)});
    else if(s.phase==='pick'||s.phase==='fpick') over=pickCard(r);
  } else if(!playing&&showRes) over=card(r,{c:s.res.c,i:s.res.i,o:s.res.o,f:s.res.f,sl:s.res.sl},{res:s.res,say:s.res.k<0,key:'q'+(s.res.n-1)});
  const midBtn=playing&&!walking&&!over&&s.phase==='roll'&&!isBot(r,c)?`<button class="qzroll" data-act="qzRoll">🎲 Roll</button>`:'';
  const midDice=!over&&dice?`<div class="qzdice">${dice}</div>`:'';
  const board=`<div class="qzwrap" style="--bs:${bs}px"><svg class="qzsvg" viewBox="0 0 1000 1000" width="${bs}" height="${bs}">${staticBoard()}${hl}${toks}${nums}</svg>
    ${midDice}${midBtn?`<div class="qzmid">${midBtn}</div>`:''}${over?`<div class="qzover">${over}</div>`:''}</div>`;
  // side panel
  const rows=r.order.map((p,k)=>{ const out=s.out[p];
    return `<div class="qzpl ${playing&&p===c?'cur':''} ${out?'out':''}">${pawnIcon(r,p,44)}${wheelIcon(slices(s,p),colorOf(r,p),30)}
      <div class="nmw"><b>${r.players[p].bot?'🤖 ':r.players[p].local?'🖐 ':''}${esc(nameOf(r,p))}</b><small>${out?'left the game':`${slices(s,p).length} of ${s.need||6} slices${done(r,p)?' – go to the middle! 👑':''}`}</small></div>
      <div class="w">${r.players[p].wins||0}🏆</div></div>`; }).join('');
  let stat='';
  if(playing){ const bot=isBot(r,s.phase==='fpick'?s.picker:c);
    stat=`<div class="qzstat"><span>${pawnIcon(r,c,46)}</span><div><b>${esc(nameOf(r,c))}'s turn</b><small>${walking?'Moving…':bot?'🤖 Thinking…':hint(r)}</small></div></div>`; }
  const legend=`<div class="qzbox qzleg">${CATS.map(x=>`<span style="--cc:${x.c}">${x.i} ${esc(x.n)}</span>`).join('')}</div>`;
  const side=`${stat}<div class="qzbox">${rows}</div>${legend}
    <div class="qzbox qzlog">${(r.log||[]).slice(-6).map(l=>`<div>${esc(l)}</div>`).join('')}</div>
    <div class="row" style="justify-content:center"><button class="ghost" data-act="qzSpeak">${speakOn?'🗣 Reading aloud: on':'🤐 Reading aloud: off'}</button></div>
    <div class="muted" style="text-align:center;font-size:12.5px">${s.mode==='say'?'Say-it-out-loud mode':'Tap-an-answer mode'} · ${s.need===4?'Quick game (4 slices)':'Full game (6 slices)'}</div>`;
  return `<div class="qzstage">${board}<div class="qzside">${side}</div></div>`;
}
export function boardSize(){ if(typeof window==='undefined') return 700; const W=window.innerWidth, H=window.innerHeight;
  if(H>W*1.1) return Math.max(300,Math.min(W-16,H-300,1100)); // portrait tablet: big board, players + log underneath
  return Math.max(300,Math.min(W>900?W-300:W-16,H-(W>900?64:300),1100)); }

/* ---------- lobby ---------- */
export function lobby(r){ const m=modeOf(r), l=needOf(r);
  return `<div class="panel" style="text-align:center"><h2>🧠 Slimkop options</h2>
    <div class="row"><button class="${m==='mc'?'':'ghost'}" data-act="qzMode" data-m="mc">Tap an answer<br><small>four choices on the tablet & phones</small></button>
    <button class="${m==='say'?'':'ghost'}" data-act="qzMode" data-m="say">Say it out loud<br><small>the others judge – like the real thing</small></button></div>
    <div class="row" style="margin-top:8px"><button class="${l===6?'':'ghost'}" data-act="qzLen" data-m="full">Full game<br><small>win all 6 slices</small></button>
    <button class="${l===4?'':'ghost'}" data-act="qzLen" data-m="quick">Quick game<br><small>any 4 slices</small></button></div>
    <p class="muted">Up to 6 players or teams – a team shares one phone. No phones? Everything can be tapped on the tablet too.</p></div>`; }

/* ---------- phone ---------- */
const destLabel=n=>{ const nd=NODES[n]; if(n===HUB) return '🎯 The middle'+''; if(nd.t==='again') return '🔁 Roll again';
  const c=CATS[nd.c]; return `${c.i} ${c.n}${nd.t==='hq'?' ⭐ slice square':''}`; };
export function phone(r,pid,myTurn){
  const s=N(r), c=cur(r), playing=r.status==='playing', sl=slices(s,pid);
  let h=`<div class="qzph"><div class="qzme">${pawnIcon(r,pid,78)}${wheelIcon(sl,colorOf(r,pid),58)}<div><b>${sl.length} of ${s.need||6} slices</b><div class="muted">${s.out[pid]?'You left the game':done(r,pid)?'👑 Get to the middle for the final question!':sl.length?sl.split('').map(k=>CATS[k].i).join(' '):'No slices yet'}</div></div></div>`;
  let small='';
  if(!playing){ return {small:'',controls:h+`</div>`}; }
  if(s.out[pid]) return {small:'You left this game',controls:h+`</div>`};
  const res=s.res, freshRes=res&&res.n===s.n;
  if(freshRes){ const Qd=Q[CATS[res.c].k][res.i]; h+=`<div class="qzres ${res.ok?'ok':'bad'}" style="font-size:16px">${res.ok?'✅':'❌'} ${esc(nameOf(r,res.p))}: ${res.ok?'right!':'not quite.'} <span style="opacity:.85">Answer: <b>${esc(Qd[1])}</b></span>${res.sl?' 🍰':''}</div>`; }
  if(s.phase==='roll'){
    if(myTurn){ small=freshRes&&res.ok&&res.p===pid?'Right! Roll again':'Roll the dice!'; h+=`<button class="rollbtn" data-act="qzRoll">🎲 Roll</button>`; }
  } else if(s.phase==='move'){
    if(globalThis.FX) h+=`<div class="row">${globalThis.FX.dice('qzdp',s.rollN||0,[s.die],46)}</div>`;
    if(myTurn){ small=`You rolled ${s.die} – where to?`;
      h+=`<div class="qzdl">${s.dests.map((n,k)=>`<button data-act="qzMove" data-to="${n}" style="--cc:${n===HUB?'#f5c542':NODES[n].t==='again'?'#3b2a63':CATS[NODES[n].c].c}"><b>${k+1}</b><span>${destLabel(n)}</span></button>`).join('')}</div>
        <div class="muted" style="text-align:center">The numbers match the glowing squares on the tablet.</div>`; }
    else small=`${esc(nameOf(r,c))} rolled ${s.die}`;
  } else if(s.phase==='pick'||s.phase==='fpick'){
    const pk=s.phase==='fpick'?s.picker:c;
    if(pk===pid){ small=s.phase==='fpick'?(pk===c?'Pick your final category':`Pick ${nameOf(r,c)}'s final category!`):'Pick any category';
      h+=`<div class="qzcats ph">${CATS.map((x,k)=>`<button style="--cc:${x.c}" data-act="qzPick" data-c="${k}">${x.i}<span>${esc(x.n)}</span></button>`).join('')}</div>`; }
    else small=`${esc(nameOf(r,pk))} is picking a category`;
  } else if(s.phase==='q'&&s.q){
    const q=s.q, cc=CATS[q.c], Qd=qOf(q);
    h+=`<div class="qzcard ph" style="--cc:${cc.c}"><div class="qzhead"><span>${cc.i} ${esc(cc.n)}</span>${q.f?'<em>👑 FINAL</em>':q.sl?'<em>⭐ Slice</em>':''}</div><div class="qzq">${esc(Qd[0])}</div>`;
    if(s.mode==='mc'){
      h+=`<div class="qzopts ph">${[0,1,2,3].map(k=>`<button class="qzopt" ${myTurn?`data-act="qzAns" data-k="${k}"`:'disabled'}><b>${LET[k]}</b><span>${esc(optText(q,k))}</span></button>`).join('')}</div>`;
      small=myTurn?'Tap your answer!':`${esc(nameOf(r,c))} is answering`;
    } else if(myTurn){ h+=`<div class="qzsay">🗣 Say your answer out loud!</div>`; small='Say your answer – the others judge'; }
    else { h+=`<div class="qzans">✔ ${esc(Qd[1])}</div><div class="muted" style="text-align:center">Only you can see this. Did ${esc(nameOf(r,c))} say it?</div>
      <div class="qzjudge"><button data-act="qzJudge" data-ok="1">✓ Right</button><button class="no" data-act="qzJudge" data-ok="0">✗ Wrong</button></div>`; small=`Judge ${esc(nameOf(r,c))}'s answer`; }
    h+=`</div>`;
  }
  return {small,controls:h+`</div>`};
}
export function click(el,{act,render,table}){
  const a=el.dataset.act;
  switch(a){
    case 'qzMode': case 'qzLen': act({type:a,m:el.dataset.m}); return true;
    case 'qzRoll': if(navigator.vibrate) try{navigator.vibrate(60);}catch{} act({type:'qzRoll'},table); return true;
    case 'qzMove': act({type:'qzMove',to:+el.dataset.to},table); return true;
    case 'qzAns': act({type:'qzAns',k:+el.dataset.k},table); return true;
    case 'qzPick': act({type:'qzPick',c:+el.dataset.c,tab:table?1:0},table); return true;
    case 'qzShow': act({type:'qzShow'},table); return true;
    case 'qzJudge': act({type:'qzJudge',ok:el.dataset.ok==='1',tab:table?1:0},table); return true;
    case 'qzSpeak': speakOn=!speakOn; try{ localStorage.setItem('qzSpeak',speakOn?'1':'0'); }catch{} if(!speakOn&&typeof speechSynthesis!=='undefined') speechSynthesis.cancel(); render(); return true;
  }
  return false;
}

/* ---------- styles ---------- */
if(typeof document!=='undefined'&&!document.getElementById('qzcss')){ const st=document.createElement('style'); st.id='qzcss'; st.textContent=`
.table.g-quiz .players,.table.g-quiz .turnbar,.table.g-quiz .stage>.side{display:none}
.table.g-quiz{gap:8px;padding-top:8px}
.qzstage{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;align-items:flex-start;width:100%}
.qzwrap{position:relative;width:var(--bs);height:var(--bs);flex:none}
.qzsvg{display:block;overflow:visible;width:100%;height:100%;filter:drop-shadow(0 10px 24px rgba(0,0,0,.55));touch-action:manipulation}
.qzsvg text{pointer-events:none;font-family:"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",Nunito,sans-serif}
.qzdest{fill:#fff;fill-opacity:.18;stroke:#fff;stroke-width:6;cursor:pointer;animation:qzglow 1s ease-in-out infinite}
.qznum{cursor:pointer}
.qzpawn{transform-origin:0 0}
.qzpawn.bob{animation:qzbobp 1.1s ease-in-out infinite}
@keyframes qzbobp{50%{transform:translateY(-6px)}}
.qzpawn.hop{animation:qzhopp .3s ease-out}
@keyframes qzhopp{0%{transform:translateY(-26px) scale(.92,1.08)}70%{transform:translateY(2px) scale(1.08,.92)}100%{transform:none}}
.qzeyes{animation:qzblink 4.2s infinite;transform-box:fill-box;transform-origin:center}
@keyframes qzblink{0%,95%,100%{transform:none}97%{transform:scaleY(.1)}}
.qzglow{animation:qzglowp 1.1s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes qzglowp{50%{opacity:.35;transform:scale(1.2)}}
.qzleg{display:grid;grid-template-columns:1fr 1fr;gap:5px;font-size:13px;font-weight:800}
.qzleg span{background:var(--cc);border-radius:8px;padding:3px 7px;text-shadow:0 1px 2px rgba(0,0,0,.5)}
@keyframes qzglow{50%{fill-opacity:.42;stroke:#ffe27a}}
.qztok.hop{animation:qzhop .26s ease-out}
@keyframes qzhop{0%{transform:translateY(-14px)}100%{transform:none}}
.qzring{animation:qzpulse 1.2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes qzpulse{50%{opacity:.35;transform:scale(1.12)}}
.qzdice{position:absolute;left:37.5%;top:29%;transform:translate(-50%,-50%);pointer-events:none}
.qzmid{position:absolute;left:63%;top:71%;transform:translate(-50%,-50%)}
.qzroll{font-size:calc(var(--bs)*.032);padding:.55em 1em;border-radius:999px;background:linear-gradient(#ffd84d,#f0a400);color:#3a2200;font-weight:900;border:3px solid #fff;box-shadow:0 6px 18px rgba(0,0,0,.5);animation:qzbob 1.4s ease-in-out infinite;cursor:pointer}
@keyframes qzbob{50%{transform:scale(1.07)}}
.qzover{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:8%;pointer-events:none}
.qzover>*{pointer-events:auto}
.qzcard{width:100%;max-width:640px;background:#fffdf6;color:#222;border-radius:22px;overflow:hidden;box-shadow:0 0 0 5px var(--cc),0 18px 40px rgba(0,0,0,.6);font-size:calc(var(--bs,700px)*.03);animation:qzin .35s cubic-bezier(.2,1.4,.4,1)}
@keyframes qzin{0%{transform:scale(.6) rotate(-4deg);opacity:0}100%{transform:none;opacity:1}}
.qzhead{background:var(--cc);color:#fff;font-weight:900;padding:.45em .8em;display:flex;justify-content:space-between;gap:8px;text-shadow:0 1px 2px rgba(0,0,0,.4);font-family:Fredoka,Nunito,sans-serif}
.qzhead em{font-style:normal;background:rgba(0,0,0,.25);border-radius:999px;padding:0 .6em;font-size:.85em}
.qzq{padding:.7em .9em .4em;font-weight:800;font-size:1.12em;line-height:1.25;text-align:center}
.qzopts{display:grid;grid-template-columns:1fr 1fr;gap:.45em;padding:.4em .7em .8em}
.qzopt{display:flex;align-items:center;gap:.5em;text-align:left;background:#f1ecff;color:#222;border:2px solid #d6cdf5;border-radius:14px;padding:.45em .6em;font-size:.9em;font-weight:700;cursor:pointer;min-height:2.6em}
.qzopt b{flex:none;width:1.6em;height:1.6em;border-radius:50%;background:var(--cc,#555);color:#fff;display:flex;align-items:center;justify-content:center}
.qzopt:disabled{cursor:default;opacity:1}
.qzopt.ok{background:#c9f7d2;border-color:#2fae4e;box-shadow:0 0 0 3px #2fae4e}
.qzopt.bad{background:#ffd0d0;border-color:#e23b3b}
.qzopt.dim{opacity:.45}
.qzres{margin:0 .7em .8em;padding:.45em .7em;border-radius:12px;font-weight:800;text-align:center}
.qzres.ok{background:#2fae4e;color:#fff}.qzres.bad{background:#e23b3b;color:#fff}
.qzsay{text-align:center;font-weight:900;font-size:1.05em;color:#6a3ad0;padding:.2em .6em .5em}
.qzshow{display:block;margin:0 auto .8em;font-size:.95em}
.qzans{margin:.2em .7em .5em;padding:.45em;background:#c9f7d2;border-radius:12px;text-align:center;font-weight:900;font-size:1.1em;color:#11602a}
.qzjudge{display:flex;gap:.6em;justify-content:center;padding:0 .7em .8em}
.qzjudge button{flex:1;font-size:1em;background:#2fae4e}.qzjudge button.no{background:#e23b3b}
.qzcats{display:grid;grid-template-columns:repeat(3,1fr);gap:.45em;padding:.4em .7em .8em}
.qzcats button{background:var(--cc);color:#fff;border-radius:14px;font-size:1.3em;padding:.35em .2em;display:flex;flex-direction:column;align-items:center;text-shadow:0 1px 2px rgba(0,0,0,.4)}
.qzcats button span{font-size:.5em;font-weight:900}
.qzside{flex:1;min-width:240px;max-width:280px;display:flex;flex-direction:column;gap:10px}
.qzbox{background:rgba(0,0,0,.28);border-radius:14px;padding:8px 10px}
.qzpl{display:flex;align-items:center;gap:8px;padding:5px 4px;border-radius:10px}
.qzpl.cur{background:rgba(255,215,80,.18);box-shadow:inset 0 0 0 2px #f5c542}
.qzpl.out{opacity:.4}
.qzpl .nmw{flex:1;min-width:0}.qzpl small{display:block;opacity:.75;font-size:12px}
.qzpl .w{font-weight:900;font-size:13px;opacity:.85}
.qzlog{font-size:13px;max-height:170px;overflow:auto}.qzlog div{padding:2px 0;border-bottom:1px solid rgba(255,255,255,.08)}
.qzstat{display:flex;gap:10px;align-items:center;background:linear-gradient(90deg,rgba(245,197,66,.3),rgba(245,197,66,.08));border-radius:14px;padding:8px 12px}
.qzstat small{display:block;opacity:.85;font-size:13px}
.qzph{display:flex;flex-direction:column;gap:10px;width:100%}
.qzme{display:flex;gap:12px;align-items:center;justify-content:center}
.qzdl{display:flex;flex-direction:column;gap:8px}
.qzdl button{display:flex;align-items:center;gap:10px;text-align:left;background:var(--cc);color:#fff;font-size:17px;text-shadow:0 1px 2px rgba(0,0,0,.45)}
.qzdl button b{background:#fff;color:#111;border-radius:50%;width:30px;height:30px;display:flex;align-items:center;justify-content:center;flex:none;text-shadow:none}
.qzcard.ph{font-size:17px;max-width:none;animation:none}
.qzopts.ph{grid-template-columns:1fr}
.qzopts.ph .qzopt{font-size:17px;min-height:52px}
.qzcats.ph{font-size:22px;padding:0}
@media (max-width:900px),(orientation:portrait){.qzside{max-width:none;width:100%;flex-direction:row;flex-wrap:wrap;align-items:flex-start}.qzside>*{flex:1 1 300px}.qzside>.qzstat,.qzside>.row,.qzside>.muted{flex-basis:100%}}
`; document.head.appendChild(st); }
