// World Conquest – a dice-and-armies map game for board.html (own world, own names).
// Tablet = the world map (tap lands to place, attack, move), phones = each player's cards and controls.
import {MAP} from './worldmap.js?v=4';
// State lives in room.s (Firebase rooms/b_<code>). Every move goes through apply().

export const META={name:'World Conquest',blurb:'The real world: 6 continents, 45 lands. Place troops, attack with dice, capture whole continents for bonus troops. Last one standing wins.',min:2,max:4};
const COLORS=['#e23b3b','#2fae4e','#f2c230','#2f74e0'];
const TXT=['#fff','#fff','#2a2000','#fff'];

/* ---------- the world (a real world map, see worldmap.js) ---------- */
export const REGIONS=[
  {n:'North America',b:4,c:'#d9bd4f'},
  {n:'South America',b:2,c:'#e08a3e'},
  {n:'Europe',b:5,c:'#7590d0'},
  {n:'Africa',b:3,c:'#d0624c'},
  {n:'Asia',b:7,c:'#86b35e'},
  {n:'Oceania',b:2,c:'#a77cc0'}];
const rd=v=>Math.round(v*100)/100;
export const T=MAP.T.map((t,i)=>({k:t.k,n:t.n,reg:t.reg,x:t.x,y:t.y,room:t.r,ic:t.ic||[],adj:MAP.adj[i]}));
export const NT=T.length;
const IDX={}; T.forEach((t,i)=>IDX[t.k]=i);
export const REG_T=REGIONS.map((_,g)=>T.map((t,i)=>t.reg===g?i:-1).filter(i=>i>=0));

/* ---------- cards ---------- */
export const SYM=[{n:'Soldier',i:'⚔️'},{n:'Rider',i:'🐎'},{n:'Tower',i:'🏰'},{n:'Wild',i:'⭐'}];
const NCARDS=NT+2;
export const cardSym=c=>c>=NT?3:c%3;
export const cardName=c=>c>=NT?'Wild card':T[c].n;
export const tradeValue=n=>n<6?[4,6,8,10,12,15][n]:15+5*(n-5);
export function validSet(cards){
  if(cards.length!==3||new Set(cards).size!==3) return false;
  const s=cards.map(cardSym).filter(x=>x!==3);
  if(s.length<3) return true;
  return new Set(s).size===1||new Set(s).size===3; }
export function findSet(hand){
  for(let i=0;i<hand.length;i++) for(let j=i+1;j<hand.length;j++) for(let k=j+1;k<hand.length;k++){
    const c=[hand[i],hand[j],hand[k]]; if(validSet(c)) return c; }
  return null; }
// prefer a set without wilds, and one that includes a land you own (+2 troops there)
function bestSet(r,p){ const s=r.s, h=s.hand[p]; let best=null, bs=-1;
  for(let i=0;i<h.length;i++) for(let j=i+1;j<h.length;j++) for(let k=j+1;k<h.length;k++){
    const c=[h[i],h[j],h[k]]; if(!validSet(c)) continue;
    const sc=(c.some(x=>x<NT&&s.own[x]===p)?2:0)+(c.filter(x=>x>=NT).length?0:1);
    if(sc>bs){ bs=sc; best=c; } }
  return best; }

/* ---------- helpers ---------- */
function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
const roll6=()=>1+Math.floor(Math.random()*6);
const nameOf=(r,p)=>(r.players[p]&&r.players[p].name)||'?';
function addLog(r,m){ r.log=[...(r.log||[]),m].slice(-8); }
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const colorOf=(r,p)=>COLORS[r.order.indexOf(p)]||'#999';
const txtOf=(r,p)=>TXT[r.order.indexOf(p)]||'#fff';
export const goalOf=r=>r.cqGoal==='quick'?'quick':'world';
export const setupOf=r=>r.cqSetup==='quick'?'quick':'cards';
export const QUICK=30;
const START={2:40,3:35,4:30};

export function N(r){ const s=r.s=r.s||{};
  s.own=s.own||[]; s.tr=s.tr||[]; s.hand=s.hand||{}; s.deck=s.deck||[]; s.used=s.used||[]; s.out=s.out||{};
  if(s.from==null) s.from=-1; if(s.to==null) s.to=-1; s.trades=s.trades||0; s.sl=s.sl||{}; s.left=s.left||0; s.amt=s.amt==null?1:s.amt;
  r.order.forEach(p=>{ s.hand[p]=s.hand[p]||[]; });
  return s; }
export const landsOf=(r,p)=>r.s.own.reduce((n,o)=>n+(o===p),0);
export const troopsOf=(r,p)=>r.s.own.reduce((n,o,i)=>n+(o===p?r.s.tr[i]:0),0);
export const regionsOf=(r,p)=>REGIONS.map((_,g)=>g).filter(g=>REG_T[g].every(i=>r.s.own[i]===p));
export function income(r,p){ const lands=landsOf(r,p), base=Math.max(3,Math.floor(lands/3)), regs=regionsOf(r,p);
  return {base,regs,total:base+regs.reduce((a,g)=>a+REGIONS[g].b,0)}; }
// lands reachable from t through your own lands (for the end-of-turn move)
export function linked(s,t){ const p=s.own[t], seen=new Set([t]), st=[t];
  while(st.length){ const x=st.pop(); for(const y of T[x].adj) if(!seen.has(y)&&s.own[y]===p){ seen.add(y); st.push(y); } }
  seen.delete(t); return seen; }
// shortest route through your own lands (for the marching animation)
function pathOf(s,f,t){ const p=s.own[f], prev={[f]:-1}, q=[f];
  while(q.length){ const x=q.shift(); if(x===t) break; for(const y of T[x].adj) if(!(y in prev)&&s.own[y]===p){ prev[y]=x; q.push(y); } }
  const path=[]; for(let x=t;x!=null&&x!==-1;x=prev[x]) path.unshift(x); return path[0]===f?path:[f,t]; }
// the latest move, numbered, so the tablet can animate it
function ev(s,e){ e.n=((s.ev&&s.ev.n)||0)+1; s.ev=e; return e; }
const enemyAdj=(s,t)=>T[t].adj.filter(j=>s.own[j]!==s.own[t]);

/* ---------- setup ---------- */
export function init(r){
  const s=r.s={}, n=r.order.length;
  s.own=[]; s.tr=[];
  const lands=shuffle(T.map((_,i)=>i));
  lands.forEach((t,k)=>{ s.own[t]=r.order[(k+1)%n]; s.tr[t]=1; });
  s.deck=shuffle(Array.from({length:NCARDS},(_,i)=>i)); s.used=[]; s.hand={}; s.out={}; s.trades=0; s.amt=1;
  N(r); r.turn=0;
  const goal=`Goal: ${goalOf(r)==='quick'?`hold ${QUICK} lands at the end of your turn`:'conquer the whole world'}.`;
  if(setupOf(r)==='quick'){
    // spread each player's remaining starting troops, mostly on lands that face an enemy
    r.order.forEach(p=>{ let left=START[n]-landsOf(r,p); const mine=T.map((_,i)=>i).filter(i=>s.own[i]===p);
      while(left>0){ const front=mine.filter(i=>enemyAdj(s,i).length), pool=front.length&&Math.random()<.8?front:mine;
        s.tr[pool[Math.floor(Math.random()*pool.length)]]++; left--; } });
    ev(s,{k:'dl',L:lands,q:1}); startTurn(r,true); addLog(r,`Land cards dealt and troops spread out. ${goal}`); return; }
  // classic setup: deal the land cards, then everyone places their starting troops, a few at a time, in turns
  s.sl={}; r.order.forEach(p=>{ s.sl[p]=START[n]-landsOf(r,p); });
  s.phase='setup'; s.st=Math.min(3,s.sl[r.order[0]]);
  ev(s,{k:'dl',L:lands});
  addLog(r,`🃏 The land cards are dealt. Now place your starting troops in turns, ${s.st} at a time. ${goal}`);
}
// next player who still has starting troops; when nobody has, the game begins
function nextSetup(r){ const s=r.s, n=r.order.length;
  for(let k=1;k<=n;k++){ const i=(r.turn+k)%n, p=r.order[i]; if((s.sl[p]||0)>0){ r.turn=i; s.st=Math.min(3,s.sl[p]); return; } }
  addLog(r,'All starting troops are placed – the war begins!'); r.turn=0; startTurn(r,true); }
function startTurn(r,first){
  const s=r.s;
  if(!first){ let k=0; do{ r.turn=(r.turn+1)%r.order.length; k++; }while(s.out[r.order[r.turn]]&&k<=r.order.length); }
  const p=r.order[r.turn], inc=income(r,p);
  s.phase='reinforce'; s.left=inc.total; s.back=null; s.from=-1; s.to=-1; s.mv=null; s.conq=false; s.dice=null; s.natk=0; s.amt=1;
  addLog(r,`${nameOf(r,p)} gets ${inc.total} troops (${inc.base} for lands${inc.regs.map(g=>` + ${REGIONS[g].b} ${REGIONS[g].n}`).join('')}).`);
}
function endTurn(r){
  const s=r.s, p=r.order[r.turn];
  if(s.conq){ if(!s.deck.length){ s.deck=shuffle(s.used); s.used=[]; }
    if(s.deck.length){ s.hand[p].push(s.deck.pop()); addLog(r,`🃏 ${nameOf(r,p)} conquered a land and draws a card.`); } }
  if(goalOf(r)==='quick'&&landsOf(r,p)>=QUICK){ win(r,p,`🏆 ${nameOf(r,p)} holds ${landsOf(r,p)} lands and wins!`); return; }
  startTurn(r);
}
function win(r,p,msg){ r.status='over'; r.winner=p; r.players[p].wins=(r.players[p].wins||0)+1; r.s.phase='over'; addLog(r,msg||`🏆 ${nameOf(r,p)} rules the world!`); }
function phaseMsg(s){ return {setup:'Place your starting troops first',defend:'Waiting for the defender to roll',reinforce:'Place your new troops first',attack:'You are attacking now',move:'Choose how many troops move in first',fortify:'Make your end-of-turn move'}[s.phase]||'Not now'; }
const okT=t=>Number.isInteger(t)&&t>=0&&t<NT;

/* ---------- moves ---------- */
export function apply(r,pid,a){
  if(a.type==='cqGoal'){ if(r.status==='playing') throw new Error('Finish this game first'); r.cqGoal=a.goal==='quick'?'quick':'world'; return r; }
  if(a.type==='cqSetup'){ if(r.status==='playing') throw new Error('Finish this game first'); r.cqSetup=a.v==='quick'?'quick':'cards'; return r; }
  if(r.status!=='playing') throw new Error('No game in progress');
  const s=N(r), cur=r.order[r.turn], me=nameOf(r,pid);
  if(a.type==='cqDefend'){ // the defender rolls (anyone may roll for them – the tablet does after a while)
    if(s.phase!=='defend'||!s.pend) throw new Error('Nobody is being attacked right now');
    const {f,t,a:da,pn}=s.pend, nd=Math.max(1,Math.min(2,s.tr[t],Math.floor(+a.n||2)));
    const dd=Array.from({length:nd},roll6).sort((x,y)=>y-x);
    s.phase='attack'; s.pend=null; fight(r,cur,f,t,{first:[da,dd],pn}); return r; }
  if(pid!==cur) throw new Error(`It's ${nameOf(r,cur)}'s turn`);
  const need=ph=>{ if(s.phase!==ph) throw new Error(phaseMsg(s)); };
  const mine=t=>okT(t)&&s.own[t]===pid;
  switch(a.type){
    case 'cqSetupAuto':{ need('setup'); const mine=T.map((_,i)=>i).filter(i=>s.own[i]===pid), add={};
      for(let k=s.sl[pid];k>0;k--){ const front=mine.filter(i=>enemyAdj(s,i).length), pool=front.length&&Math.random()<.8?front:mine, t=pool[Math.floor(Math.random()*pool.length)]; s.tr[t]++; add[t]=(add[t]||0)+1; }
      ev(s,{k:'sa',p:pid,A:Object.entries(add).map(([t,n])=>[+t,n])}); addLog(r,`${me} placed all ${s.sl[pid]} remaining starting troops.`); s.sl[pid]=0; nextSetup(r); return r; }
    case 'cqAmt': s.amt=[1,3,0].includes(a.n)?a.n:1; return r;
    case 'cqCancel': s.from=-1; s.to=-1; return r;
    case 'cqTrade':{
      need('reinforce'); const c=(a.cards||[]).map(Number);
      if(!c.every(x=>s.hand[pid].includes(x))) throw new Error("You don't have those cards");
      if(!validSet(c)) throw new Error('A set is 3 of the same picture, one of each, or any 2 with a ⭐ wild');
      const val=tradeValue(s.trades); s.trades++; s.left+=val;
      s.hand[pid]=s.hand[pid].filter(x=>!c.includes(x)); s.used.push(...c);
      const bonus=c.find(x=>x<NT&&s.own[x]===pid);
      addLog(r,`🃏 ${me} traded cards for ${val} troops${bonus!=null?` (+2 on ${T[bonus].n})`:''}.`);
      if(bonus!=null) s.tr[bonus]+=2;
      ev(s,{k:'tr',p:pid,val,c,b:bonus??-1});
      return r; }
    case 'cqPlace': case 'cqTap':{
      const t=a.t; if(!okT(t)) throw new Error('Tap a land');
      if(s.phase==='setup'){
        if(!mine(t)) throw new Error('Place troops on one of your own lands');
        const n=Math.max(1,Math.min(s.st,a.type==='cqPlace'?Math.floor(+a.n||1):1));
        s.tr[t]+=n; s.sl[pid]-=n; s.st-=n; ev(s,{k:'pl',p:pid,t,m:n});
        if(!s.st||!s.sl[pid]) nextSetup(r); return r; }
      if(s.phase==='reinforce'){
        if(!mine(t)) throw new Error('Place troops on one of your own lands');
        if(s.hand[pid].length>=5) throw new Error(`${me} has ${s.hand[pid].length} cards – trade a set on your phone first`);
        if(s.left<=0) throw new Error('No troops left to place');
        const want=a.type==='cqPlace'?Math.floor(+a.n||0):(s.amt||s.left), n=Math.max(1,Math.min(want||s.left,s.left));
        s.tr[t]+=n; s.left-=n; ev(s,{k:'pl',p:pid,t,m:n});
        if(!s.left){ addLog(r,`${me} placed all new troops.`); s.phase=s.back||'attack'; s.back=null; }
        return r; }
      if(a.type==='cqPlace') throw new Error(phaseMsg(s));
      if(s.phase==='attack'){
        if(mine(t)){ if(s.from===t){ s.from=-1; s.to=-1; return r; }
          if(s.tr[t]<2) throw new Error('You need at least 2 troops to attack from there');
          if(!enemyAdj(s,t).length) throw new Error('No enemy lands next to that one');
          s.from=t; s.to=-1; return r; }
        if(s.from<0) throw new Error('First tap one of your lands to attack from');
        if(!T[s.from].adj.includes(t)) throw new Error(`${T[t].n} doesn't border ${T[s.from].n}`);
        s.to=t; return r; }
      if(s.phase==='fortify'){
        if(!mine(t)) throw new Error('Move between your own lands');
        if(s.from===t){ s.from=-1; s.to=-1; return r; }
        if(s.from>=0&&linked(s,s.from).has(t)){ s.to=t; return r; }
        if(s.tr[t]<2) throw new Error('Pick a land with at least 2 troops to move from');
        if(!linked(s,t).size) throw new Error('That land is not joined to any other land of yours');
        s.from=t; s.to=-1; return r; }
      throw new Error(phaseMsg(s)); }
    case 'cqAttack':{
      need('attack');
      if(a.from!=null){ s.from=a.from; s.to=a.to; }
      const f=s.from, t=s.to;
      if(!mine(f)) throw new Error('Tap one of your lands to attack from');
      if(!okT(t)||s.own[t]===pid||!T[f].adj.includes(t)) throw new Error('Tap an enemy land next to it');
      if(s.tr[f]<2) throw new Error('You need at least 2 troops to attack');
      const def=s.own[t];
      // a person defending rolls their own dice (on their phone) – except in a Blitz, which rolls for both
      if(!a.blitz&&!(r.players[def]&&r.players[def].bot)){
        const da=Array.from({length:Math.min(3,s.tr[f]-1)},roll6).sort((x,y)=>y-x), pn=(s.pnc||0)+1; s.pnc=pn;
        s.pend={f,t,a:da,d:def,pn}; s.phase='defend'; ev(s,{k:'ar',p:pid,f,t,d:def,a:da,pn});
        addLog(r,`🎲 ${me} attacks ${T[t].n} from ${T[f].n} with ${da.join(' ')} – ${nameOf(r,def)}, roll to defend!`); return r; }
      fight(r,pid,f,t,{blitz:!!a.blitz,stop:Math.max(1,Math.floor(+a.stop||1))}); return r; }
    case 'cqMove':{
      need('move'); const {f,t,min}=s.mv, max=s.tr[f]-1, n=Math.max(min,Math.min(max,Math.floor(+a.n||0)));
      s.tr[f]-=n; s.tr[t]+=n; s.mv=null; s.phase='attack'; ev(s,{k:'mv',p:pid,f,t,m:n,pre:[s.tr[f]+n,s.tr[t]-n]}); afterMove(r,pid,f,t); return r; }
    case 'cqEndAttack': need('attack'); s.phase='fortify'; s.from=-1; s.to=-1; return r;
    case 'cqFort':{
      need('fortify'); if(a.from!=null){ s.from=a.from; s.to=a.to; }
      const f=s.from, t=s.to;
      if(!mine(f)||!mine(t)||!linked(s,f).has(t)) throw new Error('Tap two of your lands that are joined by your own lands');
      const n=Math.floor(+a.n||0); if(n<1||n>s.tr[f]-1) throw new Error(`Move 1 to ${s.tr[f]-1} troops`);
      s.tr[f]-=n; s.tr[t]+=n; ev(s,{k:'ft',p:pid,f,t,m:n,pre:[s.tr[f]+n,s.tr[t]-n],path:pathOf(s,f,t)}); addLog(r,`🚶 ${me} moved ${n} from ${T[f].n} to ${T[t].n}.`);
      endTurn(r); return r; }
    case 'cqEnd':
      if(s.phase==='attack'||s.phase==='fortify'){ endTurn(r); return r; }
      throw new Error(phaseMsg(s));
  }
  throw new Error('Unknown move');
}
// one attack: a single roll, or a Blitz (rolls until the land falls or the attacker is down to `stop`)
function fight(r,pid,f,t,o){
      const s=r.s, def=s.own[t], me=nameOf(r,pid), blitz=!!o.blitz, stop=o.stop||1, start=[s.tr[f],s.tr[t]];
      let lostA=0, lostD=0, rounds=0, used=0; const R=[];
      do{ const da=rounds===0&&o.first?o.first[0]:Array.from({length:Math.min(3,s.tr[f]-1)},roll6).sort((x,y)=>y-x), dd=rounds===0&&o.first?o.first[1]:Array.from({length:Math.min(2,s.tr[t])},roll6).sort((x,y)=>y-x), na=da.length, nd=dd.length;
        let la=0, ld=0; for(let k=0;k<Math.min(na,nd);k++){ if(da[k]>dd[k]){ s.tr[t]--; lostD++; ld++; } else { s.tr[f]--; lostA++; la++; } }
        R.push([da,dd,la,ld]);
        s.dice={a:da,d:dd,f,t}; used=na; rounds++;
      }while(blitz&&s.tr[t]>0&&s.tr[f]>Math.max(1,stop)&&rounds<200);
      s.natk=(s.natk||0)+1;
      const E=ev(s,{k:'at',p:pid,f,t,d:def,pre:start,R:R.length>40?[...R.slice(0,3),...R.slice(-37)]:R,cap:s.tr[t]>0?0:1,pn:o.pn||0});
      const head=`⚔️ ${me} ${T[f].n} → ${T[t].n} (${nameOf(r,def)})`;
      if(s.tr[t]>0){ addLog(r,blitz?`${head}: ${start[0]} vs ${start[1]}, lost ${lostA}, killed ${lostD}.`:`${head}: 🎲 ${s.dice.a.join(' ')} vs ${s.dice.d.join(' ')} – lost ${lostA}, killed ${lostD}.`);
        if(s.tr[f]<2){ s.from=-1; s.to=-1; } return; }
      // captured
      s.own[t]=pid; s.conq=true; addLog(r,`🚩 ${me} captured ${T[t].n} from ${nameOf(r,def)}!${blitz?` (lost ${lostA})`:''}`);
      if(!landsOf(r,def)){ s.out[def]=true; E.out=1; const got=s.hand[def]||[]; s.hand[pid].push(...got); s.hand[def]=[];
        addLog(r,`💀 ${nameOf(r,def)} is out of the game!${got.length?` ${me} takes their ${got.length} card${got.length>1?'s':''}.`:''}`);
        if(r.order.every(p=>p===pid||s.out[p])){ s.tr[t]=s.tr[f]-1; s.tr[f]=1; win(r,pid); return; } }
      const min=Math.min(used,s.tr[f]-1), max=s.tr[f]-1;
      if(max<=min){ s.tr[t]=max; s.tr[f]-=max; E.mv=max; afterMove(r,pid); }
      else { s.tr[t]=0; s.mv={f,t,min}; s.phase='move'; }
      }
function afterMove(r,pid,f,t){ const s=r.s;
  if(f!=null){ s.from=s.tr[t]>=2&&enemyAdj(s,t).length?t:s.tr[f]>=2&&enemyAdj(s,f).length?f:-1; } else s.from=-1;
  s.to=-1;
  if(s.hand[pid].length>=6){ s.phase='reinforce'; s.back='attack'; s.left=0; addLog(r,`🃏 ${nameOf(r,pid)} has ${s.hand[pid].length} cards – trade now!`); } }

/* ---------- tablet / phone text ---------- */
export function hint(r){ const s=N(r), cur=r.order[r.turn];
  switch(s.phase){
    case 'setup': return `Starting troops: tap your lands to place ${s.st} (${s.sl[cur]} still to place)`;
    case 'defend': return `🛡️ ${nameOf(r,s.pend.d)} – roll your defence dice on your phone!`;
    case 'reinforce': return s.hand[cur].length>=5?`${s.hand[cur].length} cards – trade a set on your phone first`:s.left?`Tap your lands to place ${s.left} troop${s.left>1?'s':''}`:'Trade cards on your phone';
    case 'attack': return s.from<0?'Tap your land to attack from – or End attacks':s.to<0?'Now tap an enemy land next to it (gold)':'Tap 🎲 Attack or ⚡ Blitz';
    case 'move': return `Captured! Choose how many troops move into ${T[s.mv.t].n}`;
    case 'fortify': return s.from<0?'End-of-turn move: tap a land to move troops from – or End turn':s.to<0?'Tap a gold land to move troops to':'Choose how many to move';
  } return ''; }
export function chip(r,p){ const s=N(r); if(r.status==='lobby'||!s.own.length) return `${r.players[p].wins||0} win${r.players[p].wins===1?'':'s'}`;
  if(s.out[p]) return '💀 out'; return `${landsOf(r,p)} lands · ${troopsOf(r,p)} troops · ${s.hand[p].length}🃏`; }
export function lobby(r){ const g=goalOf(r);
  return `<div class="panel" style="text-align:center"><h2>🌍 How long a game?</h2><div class="row">
    <button class="${g==='world'?'':'ghost'}" data-act="cqGoal" data-g="world">Whole world<br><small>conquer all ${NT} lands</small></button>
    <button class="${g==='quick'?'':'ghost'}" data-act="cqGoal" data-g="quick">Quick game<br><small>hold ${QUICK} lands at the end of your turn</small></button></div>
    <h2 style="margin-top:14px">🃏 How to start?</h2><div class="row">
    <button class="${setupOf(r)==='cards'?'':'ghost'}" data-act="cqSetup" data-v="cards">Deal land cards<br><small>then take turns placing your starting troops</small></button>
    <button class="${setupOf(r)==='quick'?'':'ghost'}" data-act="cqSetup" data-v="quick">Quick setup<br><small>troops are spread out for you</small></button></div></div>`; }
// how long a computer pauses before each step, so everyone can follow it
export function botDelay(r,a){ if(!a) return 1000; const t=a.type, s=r.s||{};
  if(s.phase==='setup') return 700;
  return {cqTap:1300,cqAttack:1100,cqPlace:1000,cqTrade:1400,cqDefend:500,cqMove:1200,cqFort:1200,cqCancel:700,cqEndAttack:1200,cqEnd:1100}[t]||1000; }
// a person who doesn't roll their defence within DEFEND_MS gets an automatic roll (so the game never stalls)
const DEFEND_MS=20000, DEF={pn:-1,t:0};
const nowMs=()=>typeof performance!=='undefined'?performance.now():Date.now();
function defendLeft(r){ const s=r.s; if(s.phase!=='defend'||!s.pend) return null; if(DEF.pn!==s.pend.pn){ DEF.pn=s.pend.pn; DEF.t=nowMs(); } return Math.max(0,DEFEND_MS-(nowMs()-DEF.t)); }
export function defendDue(r){ const l=defendLeft(r); return l!=null&&l<=0; }

/* ---------- styles ---------- */
if(typeof document!=='undefined'&&!document.getElementById('cqcss')){ const st=document.createElement('style'); st.id='cqcss'; st.textContent=`
.cqstage{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.cqmap{position:relative;border-radius:10px;overflow:hidden;touch-action:manipulation;box-shadow:0 0 0 4px #6b4a22,0 0 0 7px #3a260f,0 10px 26px rgba(0,0,0,.55);background:#e8d6a8}
.cqbase,.cqbase>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.cqbase .land{cursor:pointer}
.cqsvg{position:absolute;inset:0;pointer-events:none;display:block}
.cqsvg .glowT{animation:cqp 1s infinite}
@keyframes cqp{50%{opacity:.35}}
.cqmap text{pointer-events:none}
.cqbase .lane{stroke:#3b2a18;stroke-width:.09;stroke-dasharray:.3 .22;opacity:.75;fill:none}
.cqsvg .cqflow{stroke-dasharray:.6 .25;animation:cqflow 1s linear infinite}
@keyframes cqflow{to{stroke-dashoffset:-.85}}
.cqship{animation:cqship 3.2s ease-in-out infinite}
@keyframes cqship{0%,100%{transform:translateY(-.06px) rotate(-4deg)}50%{transform:translateY(.1px) rotate(4deg)}}
.cqsmoke{animation:cqsmoke 3s ease-out infinite}
@keyframes cqsmoke{0%{transform:translateY(.1px);opacity:.3}50%{opacity:1}100%{transform:translateY(-.3px);opacity:0}}
.cqpanel{position:absolute;left:1%;bottom:2.5%;width:21%;min-width:230px;display:flex;flex-direction:column;gap:6px}
.cqpanel .cqbox{background:rgba(32,20,8,.86);color:#fff;box-shadow:0 4px 12px rgba(0,0,0,.4);border:1px solid rgba(217,181,106,.5);padding:8px 10px}
.table.g-conquest .players{display:none}
.cqside{display:flex;flex-direction:column;gap:8px;width:100%;max-width:520px}
.cqbox{background:rgba(0,0,0,.25);border-radius:14px;padding:10px 12px;font-size:15px}
.cqbox h3{margin:0 0 6px;font-size:15px;opacity:.85}
.cqbox button{padding:9px 12px}
.cqtbl{width:100%;border-collapse:collapse;font-size:14px}
.cqtbl td{padding:3px;text-align:center}.cqtbl td:nth-child(2){text-align:left;font-weight:700}
.cqtbl tr.cur{background:rgba(245,197,66,.18)} .cqtbl tr.out{opacity:.4;text-decoration:line-through}
.cqdice{display:flex;gap:5px;justify-content:center;align-items:center;flex-wrap:wrap}
.cqmini{width:34px;height:34px;border-radius:7px;box-shadow:0 2px 0 rgba(0,0,0,.35)}
.cqmini.a{background:#e23b3b;fill:#fff}.cqmini.d{background:#fff;fill:#222}
.cqreg{display:flex;justify-content:space-between;font-size:14px;padding:2px 0}
.cqcards{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.cqcard{background:#fff7e3;color:#3a2a10;border-radius:12px;padding:8px 4px;text-align:center;font-weight:800;font-size:13px;border:3px solid transparent;box-shadow:0 3px 0 #c9b89a}
.cqcard span{display:block;font-size:30px;line-height:1.2}
.cqcard.sel{border-color:var(--gold);transform:translateY(-4px);box-shadow:0 0 12px rgba(245,197,66,.8)}
.cqcard.mine{background:#e6f6dc}
.cqsec{background:rgba(0,0,0,.25);border-radius:14px;padding:10px}
.cqsec h3{margin:0 0 8px;font-size:15px}
.cqrow{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center}
.cqrow button.on{outline:3px solid #fff;outline-offset:2px}
.cqnum{font-size:30px;font-weight:900;min-width:54px;text-align:center}
#cqfx{position:absolute;pointer-events:none;z-index:40;font-family:Nunito,system-ui,sans-serif}
#cqfx>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#cqfx text{font-family:Nunito,system-ui,sans-serif}
#cqfx svg text{font-family:Nunito,system-ui,sans-serif}
.cqfxh{position:absolute;inset:0}
.cqfxa{position:absolute;transform:translate(-50%,-50%)}
.cqfloat span{display:block;font-size:30px;font-weight:900;white-space:nowrap;text-shadow:0 2px 0 #000,0 0 8px rgba(0,0,0,.8);animation:cqfloat 1.3s ease-out both}
@keyframes cqfloat{0%{transform:translateY(10px) scale(.6);opacity:0}15%{transform:translateY(0) scale(1.25);opacity:1}70%{opacity:1}100%{transform:translateY(-40px) scale(1);opacity:0}}
.cqtraywrap{transform:translate(-50%,-100%)}
.cqtray{display:flex;align-items:center;gap:10px;background:linear-gradient(#3b2412,#24150a);border:3px solid #d9b56a;border-radius:18px;padding:6px 12px;box-shadow:0 10px 24px rgba(0,0,0,.6);animation:cqtray .25s ease-out both}
.cqtray .cqts{display:flex}.cqtray .cqvs{font-size:28px}
.cqtray .cqts.a{filter:drop-shadow(0 0 6px rgba(255,60,60,.8))}.cqtray .cqts.d{filter:drop-shadow(0 0 6px rgba(255,255,255,.6))}
@keyframes cqtray{from{transform:scale(.5);opacity:0}to{transform:none;opacity:1}}
.cqbwrap{left:50%;top:9%;transform:translateX(-50%)}
.cqbanner{background:linear-gradient(135deg,rgba(20,12,4,.92),rgba(40,26,10,.92));color:#fff;border:4px solid var(--bc);border-radius:20px;padding:14px 34px;font-size:26px;text-align:center;white-space:nowrap;box-shadow:0 0 0 3px rgba(255,255,255,.25),0 14px 30px rgba(0,0,0,.6);animation:cqban .35s cubic-bezier(.2,1.4,.4,1) both}
.cqbanner .cqbc{display:inline-block;font-size:34px;margin:0 2px;animation:cqcard .5s ease-out both}
.cqbanner .cqbc:nth-child(2){animation-delay:.1s}.cqbanner .cqbc:nth-child(3){animation-delay:.2s}
@keyframes cqcard{from{transform:translateY(-30px) rotate(-30deg);opacity:0}}
.cqbwrap.gone{opacity:0;transition:opacity .35s}
@keyframes cqban{from{transform:translateY(-30px) scale(.7);opacity:0}}
.cqdealw{transition:left .45s cubic-bezier(.3,.7,.4,1),top .45s cubic-bezier(.3,.7,.4,1)}
.cqdeal{width:62px;height:84px;border-radius:7px;background:linear-gradient(#fffaf0,#efe2c0);border:3px solid var(--c);box-shadow:0 4px 12px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:700 10px Georgia,serif;color:#3a2a10;text-align:center;padding:3px;box-sizing:border-box;transform:scale(1.3) rotate(-8deg);transition:transform .45s,opacity .45s}
.cqdeal span{font-size:24px}.cqdealw.go .cqdeal{transform:scale(.35) rotate(0);opacity:.15}
.cqwait{width:70px;text-align:center;font-size:30px;line-height:1;animation:cqp 1s infinite}.cqwait small{display:block;font-size:12px;color:#fff;margin-top:4px}
.cqdef{border:3px solid var(--gold);text-align:center;animation:cqdef 1.2s ease-in-out infinite}
@keyframes cqdef{50%{box-shadow:0 0 18px rgba(245,197,66,.7)}}
.cqcap{font-size:16px}
@media (prefers-reduced-motion:reduce){.cqwave,.cqship,.cqsmoke,.cqsvg .lane,.cqsvg .cqflow{animation:none}}
`; document.head.appendChild(st); }

/* ---------- tablet view ---------- */
const mix=(a,b,k)=>{ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); const A=p(a),B=p(b); return '#'+A.map((v,i)=>Math.round(v*(1-k)+B[i]*k).toString(16).padStart(2,'0')).join(''); };
const VB=[0,0,MAP.W,MAP.H];
const hash=(i,k)=>{ let h=(i*374761393+k*668265263)>>>0; h=(h^(h>>>13))*1274126177>>>0; return (h&0xffff)/0xffff; };
const PT=MAP.pts;
// little terrain pictures (our own drawings), chosen per land
const SYMS={
  mount:'<path d="M-.6 .34L-.14 -.42L.08 -.1L.24 -.3L.6 .34Z" fill="#8b7559"/><path d="M-.14 -.42L.02 -.16L-.12 .34H-.6Z" fill="#a6916f"/><path d="M-.14 -.42L-.27 -.2L-.17 -.23L-.1 -.15L-.02 -.24Z" fill="#fff"/><path d="M.24 -.3L.33 -.14L.26 -.16L.2 -.12L.17 -.18Z" fill="#fff"/>',
  snow:'<path d="M-.6 .34L-.12 -.44L.1 -.12L.26 -.3L.6 .34Z" fill="#cfdde6"/><path d="M-.12 -.44L.04 -.18L-.1 .34H-.6Z" fill="#f4f9fc"/><path d="M-.12 -.44L.1 -.12L.26 -.3L.6 .34H.1Z" fill="#a9bfcc" opacity=".6"/>',
  pine:'<rect x="-.05" y=".22" width=".1" height=".16" fill="#6b4a2a"/><path d="M0 -.52L.26 -.12H.13L.34 .24H-.34L-.13 -.12H-.26Z" fill="#2e6a3c"/><path d="M0 -.52L-.26 -.12H-.13L-.34 .24H0Z" fill="#3d8450"/>',
  snowpine:'<rect x="-.05" y=".22" width=".1" height=".16" fill="#6b4a2a"/><path d="M0 -.52L.26 -.12H.13L.34 .24H-.34L-.13 -.12H-.26Z" fill="#3c6f5a"/><path d="M0 -.52L.12 -.33L0 -.37L-.12 -.33Z M-.13 -.12L.13 -.12L.2 -.02L0 -.06L-.2 -.02Z" fill="#fff"/>',
  tree:'<rect x="-.05" y=".05" width=".1" height=".32" fill="#6b4a2a"/><circle cy="-.1" r=".3" fill="#3f8f45"/><circle cx="-.1" cy="-.2" r=".13" fill="#68b665"/>',
  hill:'<path d="M-.6 .3Q-.22 -.32 .14 .3Z" fill="#5f9e5c"/><path d="M-.12 .3Q.24 -.14 .6 .3Z" fill="#78b46a"/>',
  dune:'<path d="M-.6 .28Q-.18 -.2 .26 .28Z" fill="#d6a24a"/><path d="M-.18 -.04Q-.02 .1 .02 .28H.26Q-.04 -.12 -.18 -.04Z" fill="#b9853a"/><path d="M0 .3Q.3 .02 .6 .3Z" fill="#c89340"/>',
  cactus:'<path d="M-.07 .36V-.34a.07 .07 0 0 1 .14 0V.36Z M.07 -.02h.12V-.2a.05 .05 0 0 1 .1 0V.02q0 .08-.08 .08H.07Z M-.07 .1h-.12q-.08 0-.08-.08V-.12a.05 .05 0 0 1 .1 0V0h.1Z" fill="#3e8a48"/>',
  palm:'<path d="M.04 .38Q-.04 .04 .1 -.2" stroke="#7a5530" stroke-width=".09" fill="none"/><path d="M.1 -.2Q-.14 -.36 -.38 -.12Q-.12 -.2 .1 -.2Q-.02 -.46 .24 -.48Q.14 -.3 .1 -.2Q.36 -.32 .48 -.06Q.3 -.18 .1 -.2Z" fill="#2f8f4a"/>',
  acacia:'<path d="M0 .36V-.05M0 0L-.15 -.18M0 0L.15 -.16" stroke="#6b4a2a" stroke-width=".06" fill="none"/><path d="M-.45 -.18Q0 -.42 .45 -.18Q0 -.1 -.45 -.18Z" fill="#6c8f3a"/>',
  castle:'<path d="M-.4 .36V-.12h.1v.08h.1v-.08h.1v.08h.1v-.08h.1v.08h.1v-.08h.1V.36Z" fill="#a39d90"/><path d="M-.12 .36V.16a.12 .12 0 0 1 .24 0V.36Z" fill="#4a3a2a"/><path d="M0 -.12V-.5" stroke="#5a4a3a" stroke-width=".03"/><path d="M0 -.5L.18 -.44L0 -.38Z" fill="#d33"/>',
  pyramid:'<path d="M-.55 .32L0 -.42L.55 .32Z" fill="#e6be66"/><path d="M0 -.42L.55 .32H.1Z" fill="#b98b3b"/>',
  volcano:'<path d="M-.6 .36L-.16 -.24H.16L.6 .36Z" fill="#6d4c3b"/><path d="M-.16 -.24L-.06 -.02L.04 -.14L.1 0L.16 -.24Z" fill="#ff5a1f"/><g class="cqsmoke"><circle cx=".04" cy="-.42" r=".12" fill="#c9c9c9" opacity=".85"/><circle cx="-.1" cy="-.58" r=".09" fill="#ddd" opacity=".7"/></g>',
  pagoda:'<rect x="-.06" y=".05" width=".12" height=".3" fill="#7a2a1a"/><path d="M-.36 .1Q0 0 .36 .1L.22 -.04H-.22Z" fill="#c33"/><path d="M-.28 -.1Q0 -.2 .28 -.1L.16 -.22H-.16Z" fill="#c33"/><path d="M-.18 -.28Q0 -.36 .18 -.28L0 -.46Z" fill="#c33"/>',
  ice:'<path d="M-.42 .32L-.3 -.2L-.16 .32Z" fill="#bfe6f7"/><path d="M-.18 .32L0 -.48L.16 .32Z" fill="#e6f7ff"/><path d="M0 -.48L.16 .32H.04Z" fill="#9fd0ea"/><path d="M.12 .32L.3 -.1L.44 .32Z" fill="#cdefff"/>',
};
// which pictures each land gets (first one = its landmark)
const LAND_SYM={alaska:['snow','snowpine'],canw:['mount','snowpine','pine'],cane:['pine','snowpine'],grl:['ice','snow'],usw:['mount','cactus','pine'],use:['tree','hill'],mex:['cactus','pyramid','palm'],
  gcol:['palm','tree'],andes:['mount','snow'],amaz:['palm','tree'],brs:['tree','hill'],cone:['mount','hill','snow'],
  brit:['castle'],scan:['snowpine','pine'],weu:['castle'],iber:['hill'],ceu:['tree','castle'],balk:['hill'],eeu:['tree','hill'],rusw:['pine','tree','snowpine'],
  magh:['dune','palm'],egy:['pyramid','dune'],sahel:['dune','acacia'],wafr:['palm'],cafr:['palm','tree'],eafr:['acacia','volcano','mount'],safr:['acacia','hill','mount'],mada:['palm'],
  mide:['hill'],arab:['dune','palm'],pers:['mount','dune'],casia:['dune','hill','mount'],ind:['mount','palm'],sib:['snowpine','pine','snow'],fe:['snow','snowpine','volcano'],mong:['hill'],chn:['pagoda','mount','hill'],seas:['palm'],jpk:['volcano','pagoda'],
  indo:['volcano','palm'],phil:['palm'],ng:['palm'],ausw:['dune','acacia'],ause:['acacia','hill'],nz:['mount']};
const TERRAIN=T.map((t,i)=>{ const fam=LAND_SYM[t.k]||['tree'];
  return t.ic.map(([x,y],k)=>{ const sym=k===0?fam[0]:fam[Math.floor(hash(i,k+7)*fam.length)], sc=.95+hash(i,k+3)*.25;
    return `<g transform="translate(${x} ${y}) scale(${rd(sc)})"><ellipse cy=".36" rx=".42" ry=".09" fill="rgba(60,30,0,.2)"/>${SYMS[sym]}</g>`; }).join(''); }).join('');
const SHIP=`<g stroke="#3a220e" stroke-width=".05" stroke-linejoin="round"><path d="M-1.1 -.05H1.2L.95 .38Q0 .5 -.85 .38Z" fill="#7a4a22"/><path d="M-1.1 -.05L-1.25 -.3L-.75 -.15Z" fill="#7a4a22"/>
  <path d="M-.45 -.05V-1.5M.35 -.05V-1.75M.95 -.05V-1.1" fill="none"/>
  <path d="M-.8 -1.35Q-.45 -1.2 -.1 -1.35Q-.05 -.9 -.1 -.45Q-.45 -.3 -.8 -.45Q-.75 -.9 -.8 -1.35Z" fill="#f3ead2"/>
  <path d="M-.05 -1.6Q.35 -1.45 .75 -1.6Q.8 -1.05 .75 -.5Q.35 -.35 -.05 -.5Q0 -1.05 -.05 -1.6Z" fill="#f7efdb"/>
  <path d="M.7 -1Q.95 -.9 1.2 -1Q1.22 -.7 1.2 -.4Q.95 -.32 .7 -.4Z" fill="#efe4c6"/></g>
  <path d="M.35 -1.75L.75 -1.68L.35 -1.6Z" fill="#c0392b"/><path d="M-1.4 .42Q-.7 .3 0 .45T1.5 .42" stroke="#6b8fa8" stroke-width=".05" fill="none"/>`;
const WHALE=`<path d="M-1 .1Q-.9 -.45 -.1 -.45Q.7 -.45 .9 0Q1.1 -.1 1.25 -.35Q1.2 0 1 .1Q.7 .3 -.2 .3Q-.9 .32 -1 .1Z" fill="#7d8f9c" stroke="#3b4650" stroke-width=".05"/><circle cx="-.6" cy="-.1" r=".05" fill="#222"/><path d="M-.3 -.5Q-.35 -.85 -.5 -.95M-.3 -.5Q-.2 -.85 -.05 -.9" stroke="#8fb4cc" stroke-width=".05" fill="none"/>`;
const COMPASS=r=>{ let s=`<circle r="${r}" fill="rgba(255,248,225,.55)" stroke="#5a4020" stroke-width=".05"/><circle r="${r*.86}" fill="none" stroke="#5a4020" stroke-width=".025"/>`;
  for(let k=0;k<32;k++){ const a=k*Math.PI/16, l=k%4?r*.9:r*.82; s+=`<path d="M${rd(Math.sin(a)*l)} ${rd(-Math.cos(a)*l)}L${rd(Math.sin(a)*r)} ${rd(-Math.cos(a)*r)}" stroke="#5a4020" stroke-width=".02"/>`; }
  const star=(rr,w,rot,c1,c2)=>[0,1,2,3].map(k=>`<g transform="rotate(${rot+k*90})"><path d="M0 ${-rr}L${w} 0L0 0Z" fill="${c1}"/><path d="M0 ${-rr}L${-w} 0L0 0Z" fill="${c2}"/></g>`).join('');
  s+=star(r*.62,r*.1,45,'#8a6a3a','#d9c08a')+star(r*.95,r*.15,0,'#3b2a18','#e9d6a6')+`<circle r="${r*.08}" fill="#b8913a"/>`;
  s+=`<path d="M0 ${-r*.95}L${r*.15} 0L${-r*.15} 0Z" fill="#b8312a" opacity=".85"/>`;
  [['N',0,-1],['E',1,0],['S',0,1],['W',-1,0]].forEach(([l,x,y])=>{ s+=`<text x="${rd(x*r*1.2)}" y="${rd(y*r*1.2+r*.14)}" font-size="${rd(r*.36)}" text-anchor="middle" fill="#3b2a18" font-weight="700" font-family="Georgia,serif">${l}</text>`; });
  return s; };
// troop figures: foot soldier (1–4), horseman (5–9), cannon (10+) – our own simple drawings
const SKIN='#f0d0a8', INK='#1d1309';
const FIG={
  foot:c=>`<g stroke="${INK}" stroke-width=".045" stroke-linejoin="round"><path d="M.2 -.05V-1.05" stroke="#4a3420" stroke-width=".06"/><path d="M.2 -1.05l-.03 -.1l.06 0Z" fill="#ccc"/>
    <path d="M-.13 0L-.1 -.4H.1L.13 0H.04L.01 -.22H-.01L-.04 0Z" fill="${mix(c,'#000000',.35)}"/><path d="M-.15 -.38Q-.17 -.7 0 -.72Q.17 -.7 .15 -.38Z" fill="${c}"/><path d="M.12 -.62L.22 -.5" stroke-width=".07"/>
    <circle cy="-.8" r=".1" fill="${SKIN}"/><path d="M-.1 -.86L-.09 -1.04H.09L.1 -.86Z" fill="${c}"/><path d="M-.12 -.86H.12" stroke-width=".05"/></g>`,
  horse:c=>`<g stroke="${INK}" stroke-width=".045" stroke-linejoin="round"><path d="M-.55 -.5Q-.78 -.45 -.82 -.15" fill="none" stroke-width=".09"/>
    <path d="M-.5 -.32Q-.55 -.6 -.2 -.6H.25Q.36 -.78 .48 -.9L.66 -.84L.64 -.72L.5 -.58Q.44 -.36 .32 -.3L.36 0H.25L.2 -.27H-.24L-.28 0H-.38L-.42 -.28Q-.48 -.3 -.5 -.32Z" fill="${mix(c,'#000000',.15)}"/>
    <path d="M-.12 -.58L-.13 -.9Q0 -.98 .09 -.9L.07 -.58Z" fill="${c}"/><circle cx="-.02" cy="-1.02" r=".09" fill="${SKIN}"/><path d="M-.11 -1.07L-.1 -1.22H.07L.08 -1.07Z" fill="${c}"/>
    <path d="M.07 -.8L.38 -1.15" stroke="#ddd" stroke-width=".05"/><path d="M-.02 -.62L.08 -.42" stroke-width=".06"/></g>`,
  cannon:c=>`<g stroke="${INK}" stroke-width=".045" stroke-linejoin="round"><path d="M-.72 0L-.12 -.36L0 -.26L-.6 .04Z" fill="#6b4a2a"/>
    <path d="M-.48 -.44L.52 -.7L.56 -.52L-.44 -.26Z" fill="${c}"/><circle cx="-.5" cy="-.35" r=".1" fill="${c}"/><ellipse cx=".56" cy="-.61" rx=".05" ry=".1" fill="${INK}"/>
    <circle cx="-.02" cy="-.24" r=".26" fill="none" stroke="#5a3a1a" stroke-width=".07"/><path d="M-.28 -.24H.24M-.02 -.5V.02M-.2 -.42L.16 -.06M-.2 -.06L.16 -.42" stroke="#5a3a1a" stroke-width=".03"/><circle cx="-.02" cy="-.24" r=".05" fill="${c}"/></g>`};
const figOf=n=>n>=10?'cannon':n>=5?'horse':'foot';
const BASE_FIG={foot:FIG.foot,horse:FIG.horse,cannon:FIG.cannon};
const MAN=(x,y,c)=>`<g transform="translate(${rd(x)} ${rd(y)}) scale(.55)">${FIG.foot(c)}</g>`;
const DIE_PIPS={1:[[.5,.5]],2:[[.27,.27],[.73,.73]],3:[[.27,.27],[.5,.5],[.73,.73]],4:[[.27,.27],[.73,.27],[.27,.73],[.73,.73]],5:[[.27,.27],[.73,.27],[.5,.5],[.27,.73],[.73,.73]],6:[[.27,.25],[.73,.25],[.27,.5],[.73,.5],[.27,.75],[.73,.75]]};
const flatDie=(v,a)=>`<svg class="cqmini ${a?'a':'d'}" viewBox="0 0 1 1">${DIE_PIPS[v].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".1"/>`).join('')}</svg>`;
// land name labels: small tweaks where the map is crowded [dx,dy]
const NAMEPOS0={brit:[-1.6,.2],weu:[-1.9,.7],iber:[-1,1.05],ceu:[.1,-1.55],balk:[-.2,1.35],eeu:[1.5,-1.3],scan:[-.6,-1.6],mide:[-.6,1.2],jpk:[1.6,.3],phil:[1.4,.6],mex:[-1.6,.9],seas:[-.4,1.25],nz:[1.5,.4],mada:[1.5,.5],egy:[0,1.25],wafr:[-.4,1.15],arab:[.3,1.2],pers:[0,1.2]};
const NAMEPOS={brit:[-1.5,.3],iber:[-.8,1.15],weu:[-1.5,-.7],ceu:[0,-.95],eeu:[.6,1.2],balk:[.3,1.25],scan:[-.3,1.2]};
const NAMES=T.map((t,i)=>{ const [dx,dy]=NAMEPOS[t.k]||[0,1.15], sz=t.reg===2?.42:t.room<.6?.42:t.room<1.2?.48:.56;
  return `<text x="${rd(t.x+dx)}" y="${rd(t.y+dy)}" font-size="${sz}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" fill="#2a1a08" stroke="#f3e6c2" stroke-width=".14" paint-order="stroke" stroke-opacity=".9">${esc(t.n)}</text>`; }).join('');
// the static map: built once and kept (re-used on every render, so the tablet only redraws badges)
let BASE=null;
function parchment(){ try{ const c=document.createElement('canvas'); c.width=720; c.height=360; const g=c.getContext('2d');
    const gr=g.createRadialGradient(360,180,60,360,180,420); gr.addColorStop(0,'#f4e8c6'); gr.addColorStop(.7,'#e8d6a8'); gr.addColorStop(1,'#c9ab73'); g.fillStyle=gr; g.fillRect(0,0,720,360);
    const im=g.getImageData(0,0,720,360), d=im.data; let s=7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<d.length;i+=4){ const n=(rnd()-.5)*18; d[i]+=n; d[i+1]+=n; d[i+2]+=n*.8; } g.putImageData(im,0,0);
    g.globalAlpha=.06; for(let k=0;k<90;k++){ g.fillStyle=rnd()<.5?'#8a6a3a':'#fff8e0'; g.beginPath(); g.ellipse(rnd()*720,rnd()*360,8+rnd()*60,4+rnd()*30,rnd()*3,0,7); g.fill(); }
    return c.toDataURL('image/jpeg',.85); }catch{ return ''; } }
function buildBase(){
  const W=MAP.W, H=MAP.H; let g=`<defs>${T.map((t,i)=>`<path id="cqg${i}" d="${MAP.T[i].d}"/><path id="cqo${i}" d="${MAP.T[i].o}"/>`).join('')}<path id="cqland" d="${MAP.land}"/>
    ${T.map((t,i)=>`<clipPath id="cqc${i}"><use href="#cqg${i}"/></clipPath>`).join('')}
    <radialGradient id="cqvig" cx=".5" cy=".5" r=".72"><stop offset=".6" stop-color="#5a3a10" stop-opacity="0"/><stop offset="1" stop-color="#5a3a10" stop-opacity=".35"/></radialGradient>
    <marker id="cqarr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker></defs>`;
  const img=parchment();
  g+=img?`<image href="${img}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none"/>`:`<rect width="${W}" height="${H}" fill="#ecdcb0"/>`;
  g+=`<rect width="${W}" height="${H}" fill="#6f9fb4" opacity=".16"/>`;
  g+=`<path d="${MAP.grat}" fill="none" stroke="#7a6a4a" stroke-width=".03" opacity=".45"/><path d="M0 ${MAP.eq}H${W}" stroke="#8a5a2a" stroke-width=".05" stroke-dasharray=".4 .2" opacity=".5"/>`;
  // engraved coastal water lines
  [[1.5,.10],[1.05,.13],[.7,.16],[.4,.2]].forEach(([w,o])=>{ g+=`<use href="#cqland" fill="none" stroke="#3f7f9c" stroke-width="${w}" stroke-linejoin="round" opacity="${o}"/>`; });
  [.95,.62].forEach(w=>{ g+=`<use href="#cqland" fill="none" stroke="#2f6a86" stroke-width="${w}" stroke-linejoin="round" opacity=".35" stroke-dasharray=".02 .0" style="stroke-width:${w};" /><use href="#cqland" fill="none" stroke="#e5d6a8" stroke-width="${w-.05}" stroke-linejoin="round" opacity=".55"/>`; });
  // ocean names, ships, compass, whale
  const ocean=(p,txt,sz=.95)=>`<text x="${p[0]}" y="${p[1]}" font-size="${sz}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-style="italic" fill="#2d5670" opacity=".8" letter-spacing=".12">${txt}</text>`;
  g+=ocean(PT.pac,'Pacific Ocean')+ocean(PT.pac2,'Pacific Ocean')+ocean(PT.atl,'Atlantic')+ocean([PT.atl[0],PT.atl[1]+1.1],'Ocean')+ocean(PT.ind,'Indian Ocean')+ocean(PT.arc,'Arctic Ocean',.8)+ocean(PT.sou,'Southern Ocean',.8);
  g+=`<g transform="translate(${PT.comp[0]} ${PT.comp[1]})">${COMPASS(2)}</g>`;
  [PT.ship1,PT.ship2,PT.ship3,PT.ship4].forEach((p,k)=>{ g+=`<g transform="translate(${p[0]} ${p[1]}) scale(${k%2?-.9:.9} .9)"><g class="cqship" style="animation-delay:-${k*.8}s">${SHIP}</g></g>`; });
  g+=`<g transform="translate(${PT.whale[0]} ${PT.whale[1]}) scale(.9)"><g class="cqship" style="animation-duration:5s">${WHALE}</g></g>`;
  // sea routes
  MAP.lanes.forEach(([a,b,x1,y1,x2,y2,wrap])=>{
    if(wrap){ g+=`<path d="M${x1} ${y1}H.15M${x2} ${y2}H${rd(W-.15)}" class="lane"/>`;
      const lab=(x,y,t,anc)=>`<text x="${x}" y="${y}" font-size=".45" fill="#3a2a18" text-anchor="${anc}" font-weight="700" font-family="Georgia,serif" font-style="italic">${t}</text>`;
      g+=lab(.3,y1-.35,'◀ to Far East','start')+lab(rd(W-.3),y2+.75,'to Alaska ▶','end'); return; }
    const mx=(x1+x2)/2, my=(y1+y2)/2, L=Math.hypot(x2-x1,y2-y1), nx=-(y2-y1)*.15, ny=(x2-x1)*.15;
    g+=`<path d="M${x1} ${y1}Q${rd(mx+nx)} ${rd(my+ny)} ${x2} ${y2}" class="lane"/>`; });
  // land
  g+=`<use href="#cqland" fill="#4a3418" opacity=".35" transform="translate(.08 .12)"/>`;
  T.forEach((t,i)=>{ g+=`<use href="#cqg${i}" class="land" fill="${REGIONS[t.reg].c}" data-act="cqT" data-t="${i}"/>`; });
  T.forEach((t,i)=>{ g+=`<use href="#cqo${i}" clip-path="url(#cqc${i})" fill="none" stroke="${mix(REGIONS[t.reg].c,'#3a2000',.35)}" stroke-width=".45" opacity=".5" pointer-events="none"/>`; });
  g+=`<g pointer-events="none">${TERRAIN}</g>`;
  g+=`<path d="${MAP.cb}" fill="none" stroke="#3b2814" stroke-width=".035" stroke-dasharray=".12 .08" opacity=".6" pointer-events="none"/>`;
  T.forEach((t,i)=>{ g+=`<use href="#cqo${i}" fill="none" stroke="#3b2814" stroke-width=".075" stroke-linejoin="round" pointer-events="none"/>`; });
  g+=`<use href="#cqland" fill="none" stroke="#2e1e0c" stroke-width=".06" pointer-events="none"/>`;
  g+=`<rect width="${W}" height="${H}" fill="url(#cqvig)" pointer-events="none"/><rect x=".12" y=".12" width="${rd(W-.24)}" height="${rd(H-.24)}" fill="none" stroke="#6b4a22" stroke-width=".12" pointer-events="none"/>`;
  const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
  el.setAttribute('viewBox',`0 0 ${W} ${H}`); el.setAttribute('class','cqbasesvg'); el.innerHTML=g;
  return el; }
const ui={n:null,key:'',sel:[],amt:null};
function targets(r){ const s=r.s, cur=r.order[r.turn], out=new Set();
  if(r.status!=='playing') return out;
  if(s.phase==='reinforce'&&s.left>0&&s.hand[cur].length<5||s.phase==='setup') s.own.forEach((o,i)=>{ if(o===cur) out.add(i); });
  if(s.phase==='attack'){ if(s.from>=0&&s.to<0) enemyAdj(s,s.from).forEach(i=>out.add(i)); if(s.from<0) s.own.forEach((o,i)=>{ if(o===cur&&s.tr[i]>=2&&enemyAdj(s,i).length) out.add(i); }); }
  if(s.phase==='fortify'){ if(s.from>=0&&s.to<0) linked(s,s.from).forEach(i=>out.add(i)); if(s.from<0) s.own.forEach((o,i)=>{ if(o===cur&&s.tr[i]>=2&&linked(s,i).size) out.add(i); }); }
  return out; }
// keeps looping CSS animations smooth across re-renders
const clk=ms=>`animation-delay:-${(typeof performance!=='undefined'?performance.now():0)%ms|0}ms`;
function arrowPath(A,B,bend=.18){ const dx=B.x-A.x, dy=B.y-A.y, L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L;
  const x1=A.x+ux*.6, y1=A.y+uy*.6, x2=B.x-ux*.75, y2=B.y-uy*.75, mx=(x1+x2)/2-uy*L*bend, my=(y1+y2)/2+ux*L*bend;
  return `M${rd(x1)} ${rd(y1)}Q${rd(mx)} ${rd(my)} ${rd(x2)} ${rd(y2)}`; }
// where the troop marker of a land stands
const BAD=T.map(t=>({x:t.x,y:t.y}));
function badge(i,o,n,col,tc,k){ const {x,y}=BAD[i], f=figOf(+n||1), big=String(n).length>2;
  return `<g transform="translate(${x} ${y})"><ellipse cx="-.05" cy=".38" rx=".7" ry=".17" fill="rgba(40,20,0,.4)"/><g transform="translate(-.12 .38) scale(1.25)">${FIG[f](col)}</g>
    <circle cx=".55" cy=".14" r="${big?.5:.45}" fill="url(#cqb${k})" stroke="#fff" stroke-width=".09"/><text x=".55" y="${big?.31:.34}" font-size="${big?.44:.56}" text-anchor="middle" font-weight="900" fill="${tc}">${n}</text></g>`; }
export function view(r,bs){
  const s=N(r), cur=r.order[r.turn], playing=r.status==='playing', glow=targets(r);
  animWatch(r);
  const own=s.own.map((o,i)=>AN.hold[i]?AN.hold[i].o:o), tr=s.tr.map((n,i)=>AN.hold[i]?AN.hold[i].tr:n);
  const P=r.order;
  let g=`<defs>${['#888888',...P.map(p=>colorOf(r,p))].map((c,k)=>`<radialGradient id="cqb${k}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${mix(c,'#ffffff',.5)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${mix(c,'#000000',.4)}"/></radialGradient>`).join('')}</defs>`;
  // owner colour band inside each land
  T.forEach((t,i)=>{ const o=own[i]; if(o) g+=`<use href="#cqg${i}" fill="${colorOf(r,o)}" fill-opacity=".13"/><use href="#cqo${i}" clip-path="url(#cqc${i})" fill="none" stroke="${colorOf(r,o)}" stroke-width=".34" stroke-opacity=".9"/>`; });
  glow.forEach(i=>{ g+=`<g class="glowT" style="${clk(1000)}"><use href="#cqg${i}" fill="#fff6c8" fill-opacity=".25"/><use href="#cqo${i}" fill="none" stroke="#ffcf2e" stroke-width=".13" stroke-linejoin="round"/></g>`; });
  [[s.from,'#fff'],[s.to,s.phase==='fortify'?'#f5c542':'#ff3b3b']].forEach(([i,c])=>{ if(playing&&i>=0) g+=`<use href="#cqg${i}" fill="${c}" fill-opacity=".28"/><use href="#cqo${i}" fill="none" stroke="${c}" stroke-width=".24" stroke-linejoin="round"/>`; });
  if(playing&&s.from>=0&&s.to>=0){ const fort=s.phase==='fortify', d=arrowPath(T[s.from],T[s.to]);
    g+=`<path d="${d}" stroke="#fff" stroke-width=".42" fill="none" stroke-linecap="round" opacity=".9"/><path class="cqflow" style="${clk(1000)}" d="${d}" stroke="${fort?'#2fae4e':'#e02424'}" stroke-width=".24" fill="none" stroke-linecap="round" marker-end="url(#cqarr)"/>`; }
  g+=NAMES;
  // continent cartouches
  const CP=[PT.cNA,PT.cSA,PT.cEU,PT.cAF,PT.cAS,PT.cOC];
  REGIONS.forEach((R,gi)=>{ const held=r.order.find(p=>REG_T[gi].every(i=>own[i]===p)), [x,y]=CP[gi], w=R.n.length*.4+1.6;
    g+=`<g transform="translate(${x} ${y})"><path d="M${rd(-w/2-.4)} -.55L${rd(-w/2)} -.05L${rd(-w/2-.4)} .45H${rd(-w/2+.3)}V-.55Z M${rd(w/2+.4)} -.55L${rd(w/2)} -.05L${rd(w/2+.4)} .45H${rd(w/2-.3)}V-.55Z" fill="${mix(R.c,'#000000',.3)}"/>
      <rect x="${rd(-w/2)}" y="-.8" width="${rd(w)}" height="1.2" rx=".15" fill="${held?colorOf(r,held):R.c}" stroke="#3b2814" stroke-width=".06"/>
      <text y="-.12" font-size=".52" text-anchor="middle" font-family="Georgia,serif" font-weight="700" fill="${held?txtOf(r,held):'#2a1a08'}">${held?'👑 ':''}${R.n}</text><text y=".27" font-size=".34" text-anchor="middle" font-family="Georgia,serif" fill="${held?txtOf(r,held):'#2a1a08'}">+${R.b} troops · ${REG_T[gi].length} lands</text></g>`; });
  // troop figures + numbers
  T.forEach((t,i)=>{ const o=own[i]; if(!o&&tr[i]==null) return; const k=o?P.indexOf(o)+1:0;
    g+=badge(i,o,tr[i]??'',o?colorOf(r,o):'#888',o?txtOf(r,o):'#fff',k); });
  const vw=typeof innerWidth==='number'?innerWidth:1200, vh=typeof innerHeight==='number'?innerHeight:800;
  const wide=vw>=1000, W=Math.round(Math.max(300,Math.min(vw-(wide?24:20),wide?(vh-150)*MAP.W/MAP.H:1e9)));
  const H=Math.round(W*MAP.H/MAP.W);
  // side panel
  let side='';
  const key=r.turn+'|'+s.phase+'|'+s.from+'|'+s.to; if(ui.key!==key){ ui.key=key; ui.n=null; }
  if(playing&&!(r.players[cur]&&r.players[cur].bot)) side+=controls(r,cur,true);
  else if(playing) side+=`<div class="cqbox cqcap" style="text-align:center">🤖 <b>${esc(nameOf(r,cur))}</b> ${botCaption(r)}</div>`;
  if(playing&&s.phase==='defend'&&r.players[cur]&&r.players[cur].bot) side=controls(r,cur,true)+side;
  if(playing&&s.phase==='defend'){ const F=globalThis.FX; if(F&&F.rerender) F.rerender(1000); }
  side+=`<div class="cqbox"><table class="cqtbl"><tr class="muted"><td></td><td></td><td>🗺️</td><td>⚔️</td><td>🃏</td><td>+</td></tr>
    ${r.order.map((p,i)=>`<tr class="${playing&&i===r.turn?'cur':''} ${s.out[p]?'out':''}"><td><span class="dot" style="display:inline-block;background:${colorOf(r,p)}"></span></td><td>${esc(nameOf(r,p))}</td><td>${landsOf(r,p)}</td><td>${troopsOf(r,p)}</td><td>${s.hand[p].length}</td><td>${s.out[p]?'':income(r,p).total}</td></tr>`).join('')}</table>
    <div class="muted" style="margin-top:4px">Next trade: <b>${tradeValue(s.trades)}</b> · ${goalOf(r)==='quick'?`Goal: ${QUICK} lands`:'Goal: the world'}</div></div>`;
  if(typeof document!=='undefined') queueMicrotask(mountBase);
  return `<div class="cqstage"><div class="cqmap ${wide?'wide':''}" style="width:${W}px;height:${H}px"><div class="cqbase"></div><svg class="cqsvg" viewBox="0 0 ${MAP.W} ${MAP.H}" width="${W}" height="${H}">${g}</svg>${wide?`<div class="cqpanel">${side}</div>`:''}</div>${wide?'':`<div class="cqside">${side}</div>`}</div>`;
}
function botCaption(r){ const s=r.s;
  switch(s.phase){
    case 'setup': return `is placing starting troops (${s.sl[r.order[r.turn]]} left)`;
    case 'reinforce': return s.left?`is placing ${s.left} new troops`:'is trading cards';
    case 'attack': return s.from>=0&&s.to>=0?`attacks <b>${esc(T[s.to].n)}</b> from ${esc(T[s.from].n)}`:s.from>=0?`is looking for a target from ${esc(T[s.from].n)}`:'is choosing where to attack…';
    case 'defend': return 'waits for the defender';
    case 'move': return `moves troops into ${esc(T[s.mv.t].n)}`;
    case 'fortify': return s.from>=0?`moves troops from ${esc(T[s.from].n)}${s.to>=0?` to ${esc(T[s.to].n)}`:''}`:'is making the end-of-turn move';
  } return 'is playing…'; }
function mountBase(){ const slot=document.querySelector('.cqbase'); if(!slot) return; if(!BASE) BASE=buildBase(); if(BASE.parentNode!==slot) slot.appendChild(BASE); }

/* ---------- tablet animations (dice battles, marching troops, banners) + sounds ---------- */
// Every move stores s.ev (numbered). The tablet plays them one after another in a layer on top of the map;
// while a move plays, the lands it touches keep showing their old owner/troops (AN.hold) so the map
// changes in step with the dice and the marching. Bots wait (FX.addBusy) until the queue is empty.
const AN={q:[],cur:null,seen:null,room:null,turn:null,hold:{},r:null,busy:()=>!!AN.cur||AN.q.length>0};
const FXg=()=>globalThis.FX;
const sfx=n=>{ const F=FXg(); if(F&&F.play) F.play(n); };
const redraw=()=>{ const F=FXg(); if(F&&F.rerender) F.rerender(0); };
let rdT=null; const redrawSoon=()=>{ if(!rdT) rdT=setTimeout(()=>{ rdT=null; redraw(); },450); };
const wait=ms=>new Promise(res=>setTimeout(res,ms*(AN.q.length>2?.45:AN.q.length>0?.75:1)));
function animWatch(r){
  if(typeof document==='undefined') return;
  const F=FXg(); if(F&&!AN.reg){ AN.reg=1; if(F.addBusy) F.addBusy(AN.busy); if(F.dice){ F.dice('cqa','-',[1]); F.dice('cqd','-',[1]); } }
  AN.r=r; const s=r.s, e=s.ev, n=e?e.n:0;
  if(AN.room!==r.created||AN.seen==null||n<AN.seen){ AN.room=r.created; AN.q=[]; AN.hold={}; AN.turn=r.turn;
    if(e&&e.k==='dl'){ AN.seen=n; push(JSON.parse(JSON.stringify(e))); } else AN.seen=n; requestAnimationFrame(sync); return; }
  if(n>AN.seen){ AN.seen=n; push(JSON.parse(JSON.stringify(e))); }
  if(r.status==='playing'&&r.turn!==AN.turn){ AN.turn=r.turn; push({k:'turn',p:r.order[r.turn]}); }
  if(r.status==='over'&&AN.over!==r.created+':'+n){ AN.over=r.created+':'+n; push({k:'win',p:r.winner}); }
  requestAnimationFrame(sync);
}
function lands(e){ return e.k==='dl'?e.L:e.k==='sa'?e.A.map(x=>x[0]):e.k==='pl'?[e.t]:e.k==='at'||e.k==='mv'||e.k==='ft'?[e.f,e.t]:[]; }
function push(e){
  // freeze the lands this move touches at their state before it
  const pre={};
  if(e.k==='pl') pre[e.t]={o:e.p,tr:AN.r.s.tr[e.t]-e.m};
  if(e.k==='dl') e.L.forEach(i=>{ pre[i]={o:null,tr:null}; });
  if(e.k==='sa') e.A.forEach(([i,n])=>{ pre[i]={o:e.p,tr:AN.r.s.tr[i]-n}; });
  if(e.k==='at'){ pre[e.f]={o:e.p,tr:e.pre[0]}; pre[e.t]={o:e.d,tr:e.pre[1]}; }
  if(e.k==='mv'||e.k==='ft'){ pre[e.f]={o:e.p,tr:e.pre[0]}; pre[e.t]={o:e.p,tr:e.pre[1]}; }
  for(const i in pre) if(!AN.hold[i]) AN.hold[i]=pre[i];
  e.preH=pre; AN.q.push(e); if(!AN.cur) run();
}
async function run(){
  while(AN.q.length){ const e=AN.cur=AN.q.shift();
    for(const i in e.preH) AN.hold[i]={...e.preH[i]};
    try{ await PLAY[e.k]?.(e); }catch(err){ console.warn('cq anim',err); }
    // let go of the lands unless a later move needs them frozen
    for(const i of lands(e)){ const nxt=AN.q.find(x=>x.preH&&x.preH[i]); if(nxt) AN.hold[i]={...nxt.preH[i]}; else delete AN.hold[i]; }
    redraw(); }
  AN.cur=null; redraw();
}
/* --- the layer on top of the map --- */
function layer(){ let L=document.getElementById('cqfx');
  if(!L){ L=document.createElement('div'); L.id='cqfx';
    L.innerHTML=`<svg viewBox="${VB.map(rd).join(' ')}" preserveAspectRatio="none"></svg><div class="cqfxh"></div>`; document.body.appendChild(L);
    addEventListener('resize',sync); addEventListener('scroll',sync,{passive:true}); }
  return L; }
function sync(){ const L=layer(), m=document.querySelector('.cqsvg');
  if(!m){ L.style.display='none'; return; }
  const b=m.getBoundingClientRect(); Object.assign(L.style,{display:'',left:b.left+scrollX+'px',top:b.top+scrollY+'px',width:b.width+'px',height:b.height+'px'}); }
const svgL=()=>layer().firstChild, htmlL=()=>layer().lastChild;
const NS='http://www.w3.org/2000/svg';
function add(markup){ const g=document.createElementNS(NS,'g'); g.innerHTML=markup; svgL().appendChild(g); return g; }
function addH(markup,x,y,cls=''){ const d=document.createElement('div'); d.className='cqfxa '+cls; d.innerHTML=markup;
  if(x!=null){ d.style.left=(x-VB[0])/VB[2]*100+'%'; d.style.top=(y-VB[1])/VB[3]*100+'%'; } htmlL().appendChild(d); return d; }
function tween(ms,fn){ return new Promise(res=>{ const t0=performance.now(); const f=now=>{ const k=Math.min(1,(now-t0)/ms); fn(k); if(k<1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }); }
const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
const setTr=(i,n)=>{ if(AN.hold[i]){ AN.hold[i].tr=n; redraw(); } };
function floatText(i,txt,col){ const t=T[i]; const el=addH(`<span style="color:${col}">${txt}</span>`,t.x,t.y-.6,'cqfloat'); setTimeout(()=>el.remove(),1300); }
function ring(i,col){ const t=T[i]; const g=add(`<circle cx="${t.x}" cy="${t.y+.15}" r="1" fill="none" stroke="${col}" stroke-width=".25"/>`), c=g.firstChild;
  return tween(600,k=>{ c.setAttribute('r',.9+k*1.6); c.setAttribute('opacity',1-k); }).then(()=>g.remove()); }
function sparks(x,y,col='#ffd447'){ let m=''; for(let k=0;k<10;k++){ const a=k/10*Math.PI*2+Math.random()*.3; m+=`<line data-a="${a}" stroke="${k%2?col:'#fff'}" stroke-width=".12" stroke-linecap="round"/>`; }
  const g=add(m+`<circle cx="${x}" cy="${y}" r=".5" fill="#fff"/>`), ls=[...g.querySelectorAll('line')], c=g.querySelector('circle');
  return tween(520,k=>{ ls.forEach(l=>{ const a=+l.dataset.a, r1=.3+k*1.4, r2=.6+k*2; l.setAttribute('x1',x+Math.cos(a)*r1); l.setAttribute('y1',y+Math.sin(a)*r1); l.setAttribute('x2',x+Math.cos(a)*r2); l.setAttribute('y2',y+Math.sin(a)*r2); l.setAttribute('opacity',1-k); });
    c.setAttribute('r',.5+k*1.2); c.setAttribute('opacity',(1-k)*.8); }).then(()=>g.remove()); }
function banner(html,col,ms=1500){ const d=addH(`<div class="cqbanner" style="--bc:${col}">${html}</div>`,null,null,'cqbwrap'); return wait(ms).then(()=>{ d.classList.add('gone'); setTimeout(()=>d.remove(),400); }); }
const colP=p=>colorOf(AN.r,p);
// soldiers marching from land to land, one land at a time
async function march(path,n,p,hop=520){
  const col=colP(p), k=Math.min(5,Math.max(1,Math.ceil(n/3))), off=[[0,0],[-.38,.18],[.38,.18],[-.2,-.3],[.2,-.3]];
  const g=add(`<g>${off.slice(0,k).map(([x,y])=>`<g class="cqm" transform="translate(${x} ${y}) scale(.85)">${FIG.foot(col)}</g>`).join('')}<g transform="translate(0 .6)"><rect x="-.62" y="-.33" width="1.24" height=".64" rx=".32" fill="${col}" stroke="#fff" stroke-width=".09"/><text y=".14" font-size=".46" text-anchor="middle" font-weight="900" fill="${txtOf(AN.r,p)}">×${n}</text></g></g>`), body=g.firstChild, men=[...g.querySelectorAll('.cqm')];
  const put=(x,y,k)=>{ body.setAttribute('transform',`translate(${x} ${y-Math.sin(k*Math.PI)*.5})`); men.forEach((m,j)=>{ const [ox,oy]=off[j]; m.setAttribute('transform',`translate(${ox} ${oy}) rotate(${Math.sin((k*4+j)*Math.PI)*8}) scale(.85)`); }); };
  put(T[path[0]].x,T[path[0]].y,0);
  setTr(path[0],AN.hold[path[0]].tr-n); sfx('march');
  for(let h=1;h<path.length;h++){ const A=T[path[h-1]], B=T[path[h]];
    await tween(hop,k=>{ const e=ease(k); put(A.x+(B.x-A.x)*e,A.y+(B.y-A.y)*e,k); }); sfx('step'); }
  g.remove(); const t=path[path.length-1]; setTr(t,AN.hold[t].tr+n); ring(t,col);
}
function diceTray(e,i,first){ const A=T[e.f], B=T[e.t], x=Math.max(VB[0]+5.5,Math.min(VB[0]+VB[2]-5.5,(A.x+B.x)/2)), y=Math.min(A.y,B.y)-1.4, R=e.R?e.R[i]:null;
  const F=FXg(), sz=Math.round(Math.max(28,Math.min(42,(document.querySelector('.cqsvg')?.getBoundingClientRect().width||900)/32)));
  const dice=(v,c,id,key)=>F&&F.dice?F.dice('cq'+id,key,v,sz,{color:c}):v.map(d=>flatDie(d,c!=='#fff')).join('');
  // a defended roll: the attacker's dice were already rolled (same key = no new tumble), only the defender's tumble now
  const ak=i===0&&e.pn?'p'+e.pn:e.n+'_'+i;
  const def=R?dice(R[1],'#ffffff','d',e.n+'_'+i):`<div class="cqwait">🛡️<small>${esc(nameOf(AN.r,e.d))}<br>rolls…</small></div>`;
  const el=addH(`<div class="cqtray"><div class="cqts a">${dice(R?R[0]:e.a,'#ffb3b3','a',ak)}</div><div class="cqvs">⚔️</div><div class="cqts d">${def}</div></div>`,x,Math.max(VB[1]+3,y),'cqtraywrap');
  return el; }
function cardFly(i,col){ const t=T[i], el=addH(`<div class="cqdeal" style="--c:${col}"><b>${esc(t.n)}</b><span>${SYM[cardSym(i)].i}</span></div>`,VB[2]/2,VB[3]/2,'cqdealw');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ el.style.left=(t.x/VB[2]*100)+'%'; el.style.top=(t.y/VB[3]*100)+'%'; el.classList.add('go'); }));
  return wait(520).then(()=>{ el.remove(); }); }
function clearTray(){ if(AN.tray){ AN.tray.remove(); AN.tray=null; } if(AN.arrow){ AN.arrow.remove(); AN.arrow=null; } }
function drawArrow(A,B,col,animate){ const d=add(`<path d="${arrowPath(A,B)}" stroke="${col}" stroke-width=".42" fill="none" stroke-linecap="round" stroke-dasharray="40" stroke-dashoffset="${animate?40:0}" marker-end="url(#cqarr2)"/><defs><marker id="cqarr2" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.4" markerHeight="2.4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${col}" stroke="#fff" stroke-width="1"/></marker></defs>`), p=d.firstChild;
  return animate?tween(380,k=>p.setAttribute('stroke-dashoffset',40-40*ease(k)*.999)).then(()=>d):Promise.resolve(d); }
const PLAY={
  async dl(e){ const r=AN.r; sfx('shuffle');
    const bn=banner(`<div style="font-size:1.15em">🃏 Dealing the land cards…</div><div style="font-size:.75em">${r.order.map(p=>`<span style="color:${colP(p)}">■</span> ${esc(nameOf(r,p))}`).join(' &nbsp; ')}</div>`,'#d9b56a',e.q?1600:2600);
    await wait(500);
    for(let k=0;k<e.L.length;k++){ const i=e.L[k], o=r.s.own[i];
      cardFly(i,o?colP(o):'#888').then(()=>{ delete AN.hold[i]; redrawSoon(); });
      if(k%3===0) sfx('card'); await wait(e.q?70:115); }
    await wait(700); await bn; },
  async sa(e){ for(const [i,n] of e.A){ setTr(i,AN.hold[i].tr+n); floatText(i,'+'+n,'#fff'); sfx('place'); await wait(170); } await wait(300); },
  async ar(e){ clearTray(); const A=T[e.f], B=T[e.t];
    AN.arrow=await drawArrow(A,B,colP(e.p),true); sfx('march');
    AN.tray=diceTray(e,0); await wait(1250); },
  async pl(e){ await wait(120); setTr(e.t,AN.hold[e.t].tr+e.m); sfx('place'); floatText(e.t,'+'+e.m,'#fff'); await ring(e.t,colP(e.p)); },
  async tr(e){ sfx('card'); const cards=e.c.map(c=>`<span class="cqbc">${SYM[cardSym(c)].i}</span>`).join('');
    await banner(`${cards}<div><b>${esc(nameOf(AN.r,e.p))}</b> traded cards for <b>+${e.val}</b> troops</div>`,colP(e.p),1500); },
  async turn(e){ if(AN.r.status!=='playing') return; const s=AN.r.s; sfx('turn');
    if(s.phase==='setup'){ if(AN.r.players[e.p]&&AN.r.players[e.p].bot) return; await banner(`<div><b>${esc(nameOf(AN.r,e.p))}</b>: place ${s.st} starting troop${s.st>1?'s':''}</div>`,colP(e.p),800); return; }
    await banner(`<div style="font-size:1.25em"><b>${esc(nameOf(AN.r,e.p))}</b>'s turn</div>${s.left&&s.phase==='reinforce'?`<div>+${s.left} new troops</div>`:''}`,colP(e.p),1100); },
  async win(e){ sfx('win'); const g=add(''); const cols=AN.r.order.map(p=>colP(p));
    for(let b=0;b<6;b++){ const x=VB[0]+VB[2]*(.15+.7*Math.random()), y=VB[1]+VB[3]*(.2+.4*Math.random()); sparks(x,y,cols[b%cols.length]); sfx(b%2?'boom':'bell'); await wait(380); }
    g.remove(); },
  async at(e){
    const A=T[e.f], B=T[e.t], col=colP(e.p), wasPending=!!(e.pn&&AN.tray); clearTray();
    const d=await drawArrow(A,B,col,!wasPending);
    const R=e.R, many=R.length>2, dur=k=>k===0||k===R.length-1;
    let fa=e.pre[0], ta=e.pre[1];
    for(let i=0;i<R.length;i++){
      const [, ,la,ld]=R[i];
      if(dur(i)||!many){ const tray=diceTray(e,i); await wait(1250); 
        tray.querySelector('.cqtray').classList.add('done'); }
      else await wait(Math.max(300,650-i*40));
      fa-=la; ta-=ld; setTr(e.f,fa); setTr(e.t,ta);
      const bx=(A.x*.35+B.x*.65), by=(A.y*.35+B.y*.65);
      sparks(bx,by); sfx(ld>=2?'boom':'battle');
      if(la) floatText(e.f,'−'+la,'#ff6b6b'); if(ld) floatText(e.t,'−'+ld,'#ffd447');
      if(dur(i)||!many){ await wait(650); htmlL().querySelectorAll('.cqtraywrap').forEach(x=>x.remove()); }
    }
    d.remove();
    if(!e.cap) return;
    // captured: plant the flag, recolour, march in
    AN.hold[e.t]={o:e.p,tr:0}; redraw(); sfx('boom');
    const fl=add(`<g transform="translate(${B.x} ${B.y+.15})"><g class="cqflag"><path d="M0 0V-2.1" stroke="#3a2812" stroke-width=".1"/><path d="M0 -2.1L1.2 -1.75L0 -1.4Z" fill="${col}" stroke="#fff" stroke-width=".05"/></g></g>`), fg=fl.querySelector('.cqflag');
    await tween(380,k=>fg.setAttribute('transform',`scale(1 ${ease(k)})`));
    floatText(e.t,'🚩 Captured!','#fff'); ring(e.t,col);
    if(e.mv) await march([e.f,e.t],e.mv,e.p,480);
    await wait(250); fl.remove();
    const g=T[e.t].reg, r=AN.r;
    if(REG_T[g].every(i=>r.s.own[i]===e.p)){ sfx('coins'); await banner(`<div style="font-size:1.2em">👑 <b>${esc(nameOf(r,e.p))}</b> holds <b>${REGIONS[g].n}</b>!</div><div>+${REGIONS[g].b} extra troops every turn</div>`,col,1700); }
    if(e.out){ sfx('lose'); await banner(`<div style="font-size:1.2em">💀 <b>${esc(nameOf(r,e.d))}</b> is out of the game!</div>`,colP(e.d),1700); }
  },
  async mv(e){ await march([e.f,e.t],e.m,e.p,480); },
  async ft(e){ await march(e.path&&e.path.length>1?e.path:[e.f,e.t],e.m,e.p,520); },
};

// the buttons for the current step – shown on the tablet and the current player's phone
function controls(r,p,tablet){
  const s=r.s, box=tablet?'cqbox':'cqsec';
  if(s.phase==='setup') return `<div class="${box}" style="text-align:center"><h3>Starting troops</h3><div>Tap your lands${tablet?'':' on the tablet'} to place <b style="font-size:22px;color:var(--gold)">${s.st}</b></div>
      <div class="muted" style="margin:4px 0">${s.sl[p]} still to place in total</div><button class="ghost" data-act="cqSetupAuto">Place all my remaining troops for me</button></div>`;
  if(s.phase==='defend'){ const d=s.pend.d, left=tablet?defendLeft(r):null;
    return `<div class="${box}" style="text-align:center;border:2px solid var(--gold)"><h3>🛡️ ${esc(nameOf(r,d))} is defending ${esc(T[s.pend.t].n)}</h3>
      <div class="cqdice">${s.pend.a.map(v=>flatDie(v,1)).join('')}<b style="margin:0 4px">vs</b><span style="font-size:26px">❔</span></div>
      <div class="muted" style="margin:6px 0">${esc(nameOf(r,d))} rolls on their phone${left!=null?` – automatic roll in <b>${Math.ceil(left/1000)}</b> s`:''}</div>
      ${tablet?`<button class="ghost" data-act="cqDefRoll">🎲 Roll for ${esc(nameOf(r,d))}</button>`:''}</div>`; }
  if(s.phase==='reinforce'){ const amt=ui.amt??s.amt;
    if(s.hand[p].length>=5) return `<div class="${box}" style="text-align:center;border:2px solid var(--gold)"><b>${s.hand[p].length} cards – trade a set first</b><br><span class="muted">${tablet?`${esc(nameOf(r,p))}: pick 3 cards on your phone and tap Trade.`:'Pick 3 cards below and tap Trade.'}</span>${s.left?`<div class="muted">Then place ${s.left} troops.</div>`:''}</div>`;
    if(!s.left) return `<div class="${box}" style="text-align:center"><b>Trade a set of cards</b><br><span class="muted">You have ${s.hand[p].length} cards – trade on ${tablet?'the phone':'this phone'} below.</span></div>`;
    return `<div class="${box}" style="text-align:center"><h3>Place troops: <b style="font-size:22px;color:var(--gold)">${s.left}</b> left</h3>
      <div class="muted" style="margin-bottom:6px">Each tap on a land adds:</div><div class="cqrow">${[[1,'1'],[3,'3'],[0,'All']].map(([n,l])=>`<button class="${amt===n?'':'ghost'}" data-act="cqAmt" data-n="${n}">${l}</button>`).join('')}</div></div>`; }
  if(s.phase==='attack'){
    const ready=s.from>=0&&s.to>=0;
    return `<div class="${box}" style="text-align:center"><h3>${ready?`${esc(T[s.from].n)} (${s.tr[s.from]}) → ${esc(T[s.to].n)} (${s.tr[s.to]})`:s.from>=0?`Attack from ${esc(T[s.from].n)} (${s.tr[s.from]})`:'Attack!'}</h3>
      <div class="cqrow"><button data-act="cqRoll" ${ready?'':'disabled'} style="background:#e23b3b;color:#fff">🎲 Attack</button><button data-act="cqBlitz" ${ready?'':'disabled'}>⚡ Blitz</button></div>
      <div class="muted" style="margin:6px 0">Blitz keeps rolling until you win the land or have 1 troop left.</div>
      <div class="cqrow">${s.from>=0?'<button class="ghost" data-act="cqCancel">Cancel</button>':''}<button class="ghost" data-act="cqEndAttack">End attacks →</button></div></div>`; }
  if(s.phase==='move'){ const {f,t,min}=s.mv, max=s.tr[f]-1, n=Math.max(min,Math.min(max,ui.n??max));
    return `<div class="${box}" style="text-align:center;border:2px solid var(--gold)"><h3>🚩 Move troops into ${esc(T[t].n)}</h3>
      <div class="cqrow"><button class="ghost" data-act="cqN" data-n="${min}">Min</button><button class="ghost" data-act="cqN" data-n="${n-1}" ${n<=min?'disabled':''}>−</button><span class="cqnum">${n}</span><button class="ghost" data-act="cqN" data-n="${n+1}" ${n>=max?'disabled':''}>＋</button><button class="ghost" data-act="cqN" data-n="${max}">All</button></div>
      <div class="muted" style="margin:6px 0">${esc(T[f].n)} keeps ${s.tr[f]-n}</div><button class="big" data-act="cqMove" data-n="${n}">Move ${n}</button></div>`; }
  if(s.phase==='fortify'){
    if(s.from>=0&&s.to>=0){ const max=s.tr[s.from]-1, n=Math.max(1,Math.min(max,ui.n??max));
      return `<div class="${box}" style="text-align:center"><h3>Move ${esc(T[s.from].n)} → ${esc(T[s.to].n)}</h3>
        <div class="cqrow"><button class="ghost" data-act="cqN" data-n="${n-1}" ${n<=1?'disabled':''}>−</button><span class="cqnum">${n}</span><button class="ghost" data-act="cqN" data-n="${n+1}" ${n>=max?'disabled':''}>＋</button><button class="ghost" data-act="cqN" data-n="${max}">All</button></div>
        <div class="cqrow" style="margin-top:6px"><button data-act="cqFort" data-n="${n}">Move ${n} & end turn</button><button class="ghost" data-act="cqCancel">Cancel</button></div></div>`; }
    return `<div class="${box}" style="text-align:center"><h3>End-of-turn move (optional)</h3><div class="muted">Move troops once between two of your joined lands.</div>
      <div class="cqrow" style="margin-top:6px">${s.from>=0?'<button class="ghost" data-act="cqCancel">Cancel</button>':''}<button data-act="cqEnd" style="background:#2fae4e;color:#fff">✓ End turn</button></div></div>`; }
  return '';
}

/* ---------- phone ---------- */
export function phone(r,pid,myTurn){
  const s=N(r), playing=r.status==='playing', h=s.hand[pid]||[];
  const key=r.turn+'|'+s.phase+'|'+s.from+'|'+s.to; if(ui.key!==key){ ui.key=key; ui.n=null; }
  ui.sel=ui.sel.filter(c=>h.includes(c));
  let small='', c='';
  if(s.out[pid]) small='You have been conquered – watch the others fight it out!';
  else if(playing&&myTurn) small=hint(r);
  else if(playing) small='Plan your next move…';
  const inc=income(r,pid);
  c+=`<div class="cqsec" style="text-align:center"><b>${landsOf(r,pid)}</b> lands · <b>${troopsOf(r,pid)}</b> troops · next turn <b>+${s.out[pid]?0:inc.total}</b>${inc.regs.length?`<div class="muted">Holding: ${inc.regs.map(g=>REGIONS[g].n).join(', ')}</div>`:''}</div>`;
  if(playing&&s.phase==='defend'&&s.pend&&s.pend.d===pid){ const {f,t,a:da,pn}=s.pend, max=Math.min(2,s.tr[t]);
    small=`🛡️ ${nameOf(r,r.order[r.turn])} attacks ${T[t].n}! Roll to defend`;
    if(ui.vib!==pn){ ui.vib=pn; try{ navigator.vibrate&&navigator.vibrate([200,100,200,100,300]); }catch{} }
    c+=`<div class="cqsec cqdef"><h3>🛡️ Defend ${esc(T[t].n)}!</h3><div class="muted">${esc(nameOf(r,r.order[r.turn]))} attacks from ${esc(T[f].n)} (${s.tr[f]} troops) – you have ${s.tr[t]} there.</div>
      <div class="cqdice" style="margin:8px 0">${da.map(v=>flatDie(v,1)).join('')}</div>
      <div class="muted" style="margin-bottom:8px">Your highest die must beat theirs – ties go to you. 2 dice = more chances, but you can lose 2 troops.</div>
      <div class="cqrow">${max>=2?`<button class="big" data-act="cqDef" data-n="2" style="background:#fff;color:#222">🎲🎲 Roll 2</button>`:''}<button class="big ${max>=2?'ghost':''}" data-act="cqDef" data-n="1">🎲 Roll 1</button></div></div>`; }
  else if(playing&&s.phase==='defend'&&myTurn) c+=`<div class="cqsec" style="text-align:center">🛡️ Waiting for <b>${esc(nameOf(r,s.pend.d))}</b> to roll their defence…<div class="cqdice" style="margin-top:6px">${s.pend.a.map(v=>flatDie(v,1)).join('')}</div></div>`;
  else if(playing&&myTurn&&!s.out[pid]) c+=controls(r,pid,false);
  const canTrade=playing&&myTurn&&s.phase==='reinforce', ok=validSet(ui.sel);
  c+=`<div class="cqsec"><h3>🃏 Your cards (${h.length})${h.length>=5&&canTrade?' – you must trade!':''}</h3>
    ${h.length?`<div class="cqcards">${h.map(x=>`<button class="cqcard ${ui.sel.includes(x)?'sel':''} ${x<NT&&s.own[x]===pid?'mine':''}" data-act="cqCard" data-c="${x}"><span>${SYM[cardSym(x)].i}</span>${esc(cardName(x))}</button>`).join('')}</div>`
      :'<div class="muted">Capture at least one land in a turn to get a card.</div>'}
    ${h.length>=3?`<button class="big" data-act="cqTrade" ${canTrade&&ok?'':'disabled'} style="margin-top:8px">Trade set for ${tradeValue(s.trades)} troops</button>
      <div class="muted" style="text-align:center">${canTrade?'Pick 3: same picture, one of each, or any 2 + ⭐':'Trade at the start of your turn'}. Green card = your land (+2 there).</div>`:''}</div>`;
  return {small,controls:c};
}

/* ---------- clicks (return true when handled) ---------- */
export function click(el,{act,render,room}){
  const a=el.dataset.act, n=+el.dataset.n;
  switch(a){
    case 'cqGoal': act({type:'cqGoal',goal:el.dataset.g}); return true;
    case 'cqSetup': act({type:'cqSetup',v:el.dataset.v}); return true;
    case 'cqSetupAuto': act({type:'cqSetupAuto'},true); return true;
    case 'cqDef': act({type:'cqDefend',n}); return true;
    case 'cqDefRoll': act({type:'cqDefend',n:2}); return true;
    case 'cqT': if(room.status==='playing') act({type:'cqTap',t:+el.dataset.t},true); return true;
    case 'cqAmt': ui.amt=n; act({type:'cqAmt',n},true).then(()=>{ ui.amt=null; }); render(); return true;
    case 'cqRoll': act({type:'cqAttack'},true); return true;
    case 'cqBlitz': act({type:'cqAttack',blitz:true},true); return true;
    case 'cqCancel': act({type:'cqCancel'},true); return true;
    case 'cqEndAttack': act({type:'cqEndAttack'},true); return true;
    case 'cqEnd': act({type:'cqEnd'},true); return true;
    case 'cqN': ui.n=n; render(); return true;
    case 'cqMove': act({type:'cqMove',n},true); return true;
    case 'cqFort': act({type:'cqFort',n},true); return true;
    case 'cqCard':{ const x=+el.dataset.c; ui.sel=ui.sel.includes(x)?ui.sel.filter(y=>y!==x):[...ui.sel,x].slice(-3); render(); return true; }
    case 'cqTrade': act({type:'cqTrade',cards:ui.sel}).then(ok=>{ if(ok){ ui.sel=[]; render(); } }); return true;
  }
  return false;
}

/* ---------- computer players ---------- */
// One action per call. Easy: random-ish. Medium: steady, continent-minded. Hard: plans around a target continent,
// stacks troops, breaks enemy continents, hunts weak players and moves idle troops to the front.
export function botMove(r,p,level){
  const s=N(r);
  if(s.phase==='defend') return {type:'cqDefend',n:2};
  if(s.phase==='setup') return {type:'cqPlace',t:placeTarget(r,p,level),n:s.st};
  if(s.phase==='reinforce'){
    const h=s.hand[p];
    if(h.length>=5||(level!=='easy'&&h.length>=3&&findSet(h))){ const set=level==='easy'?findSet(h):bestSet(r,p); if(set) return {type:'cqTrade',cards:set}; }
    if(!s.left) return null;
    // a few troops at a time, so people can follow where they go
    const t=placeTarget(r,p,level), n=Math.min(s.left,level==='easy'?2:3);
    return {type:'cqPlace',t,n}; }
  if(s.phase==='attack'){
    // step by step: pick the land to attack from, then the target (the tablet shows the arrow), then roll
    if(s.from>=0&&s.to>=0){ const a=s.tr[s.from]-1, d=s.tr[s.to], need=level==='hard'?d:level==='easy'?d:d+1;
      if(a>=2&&(a>=need||(d===1&&level==='hard'))) return {type:'cqAttack',blitz:bothBots(r,s.to),stop:1};
      return {type:'cqCancel'}; }
    const atk=pickAttack(r,p,level);
    if(s.from>=0&&(!atk||atk.from!==s.from)){ const t=enemyAdj(s,s.from).sort((x,y)=>s.tr[x]-s.tr[y])[0];
      return t!=null&&s.tr[s.from]-1>=Math.max(1,s.tr[t])?{type:'cqTap',t}:{type:'cqCancel'}; }
    if(!atk) return {type:'cqEndAttack'};
    if(s.from!==atk.from) return {type:'cqTap',t:atk.from};
    return {type:'cqTap',t:atk.to}; }
  if(s.phase==='move'){ const {f,t,min}=s.mv, max=s.tr[f]-1;
    if(level==='easy') return {type:'cqMove',n:max};
    const fe=threat(s,f), te=threat(s,t);
    const n=!fe?max:!te?min:Math.max(min,Math.min(max,Math.round(max*(te.sum+1)/(te.sum+fe.sum+2))));
    return {type:'cqMove',n}; }
  if(s.phase==='fortify'){ if(level==='easy') return {type:'cqEnd'}; const m=fortifyMove(r,p,level); if(!m) return {type:'cqEnd'};
    if(s.from!==m.from) return {type:'cqTap',t:m.from}; if(s.to!==m.to) return {type:'cqTap',t:m.to}; return m; }
  return null;
}
// computers fight each other with a Blitz; against a person they roll one round at a time so the person can defend
const bothBots=(r,t)=>{ const d=r.s.own[t]; return !!(r.players[d]&&r.players[d].bot); };
export function botFallback(r,p){ const s=N(r);
  if(s.phase==='defend') return {type:'cqDefend',n:1};
  if(s.phase==='setup') return {type:'cqSetupAuto'};
  if(s.phase==='attack'&&s.from>=0) return {type:'cqCancel'};
  if(s.phase==='reinforce'){ const set=findSet(s.hand[p]); if(s.hand[p].length>=5&&set) return {type:'cqTrade',cards:set};
    const t=s.own.findIndex(o=>o===p); return s.left&&t>=0?{type:'cqPlace',t,n:s.left}:null; }
  if(s.phase==='attack') return {type:'cqEndAttack'};
  if(s.phase==='move') return {type:'cqMove',n:s.mv.min};
  if(s.phase==='fortify') return {type:'cqEnd'};
  return null; }
function threat(s,t){ const e=enemyAdj(s,t); return e.length?{sum:e.reduce((a,j)=>a+s.tr[j],0),max:Math.max(...e.map(j=>s.tr[j]))}:null; }
const mineL=(s,p)=>s.own.map((o,i)=>o===p?i:-1).filter(i=>i>=0);
// how attractive each continent is for p (owned share, bonus, enemy strength inside)
function regionScore(r,p){ const s=r.s;
  return REGIONS.map((R,g)=>{ const ts=REG_T[g], own=ts.filter(i=>s.own[i]===p).length, foe=ts.filter(i=>s.own[i]!==p).reduce((a,i)=>a+s.tr[i],0);
    return own/ts.length*3+R.b/ts.length*2-foe/12+(own===ts.length?2:0); }); }
function placeTarget(r,p,level){ const s=r.s, mine=mineL(s,p), front=mine.filter(i=>enemyAdj(s,i).length);
  const pool=front.length?front:mine;
  if(level==='easy') return pool[Math.floor(Math.random()*pool.length)];
  const rs=regionScore(r,p);
    let best=pool[0], bs=-1e9;
  pool.forEach(i=>{ const e=enemyAdj(s,i); let sc=rs[T[i].reg];
    e.forEach(j=>{ sc+=Math.max(0,(s.tr[i]-s.tr[j])/6)+rs[T[j].reg]*.3; if(level==='hard'&&regionsOf(r,s.own[j]).includes(T[j].reg)) sc+=1.5; });
    sc+=Math.random()*(level==='medium'?.6:.2);
    if(sc>bs){ bs=sc; best=i; } });
  return best; }
function pickAttack(r,p,level){ const s=r.s, rs=regionScore(r,p);
  const opts=[];
  mineL(s,p).forEach(f=>{ if(s.tr[f]<2) return; enemyAdj(s,f).forEach(t=>{ const a=s.tr[f]-1, d=s.tr[t], o=s.own[t];
    let sc=(a-d)/Math.max(1,d)+rs[T[t].reg]*.4;
    const regOf=T[t].reg, theirs=REG_T[regOf].every(i=>s.own[i]===o); if(theirs) sc+=1.2; // break their continent
    const left=REG_T[regOf].filter(i=>s.own[i]!==p).length; if(left===1) sc+=1.5; // completes ours
    const oL=landsOf(r,o); if(level==='hard'&&oL<=3) sc+=2+s.hand[o].length*.3; // finish off a weak player
    opts.push({f,t,a,d,sc}); }); });
  if(!opts.length) return null;
  if(level==='easy'){ if((s.natk||0)>=6) return null; const ok=opts.filter(o=>o.a>=o.d&&o.a>=2); if(!ok.length||Math.random()<.15) return null;
    const o=ok[Math.floor(Math.random()*ok.length)]; return {type:'cqAttack',from:o.f,to:o.t,blitz:true,stop:1}; }
  opts.sort((x,y)=>y.sc-x.sc);
  for(const o of opts){
    const need=level==='hard'?o.d:o.d+1; // hard presses on at even odds
    if(o.a>=need&&o.a>=2) return {type:'cqAttack',from:o.f,to:o.t,blitz:true,stop:1}; }
  // try for a card: one easy capture
  if(level==='hard'&&!s.conq){ const o=opts.filter(o=>o.a>=2&&o.d===1).sort((x,y)=>y.a-x.a)[0]; if(o) return {type:'cqAttack',from:o.f,to:o.t,blitz:true,stop:1}; }
  return null; }
function fortifyMove(r,p,level){ const s=r.s, mine=mineL(s,p);
  const idle=mine.filter(i=>!enemyAdj(s,i).length&&s.tr[i]>1).sort((a,b)=>s.tr[b]-s.tr[a]);
  for(const f of idle){ const reach=[...linked(s,f)].filter(i=>enemyAdj(s,i).length); if(!reach.length) continue;
    reach.sort((a,b)=>{ const ta=threat(s,a), tb=threat(s,b); return (tb.sum-s.tr[b])-(ta.sum-s.tr[a]); });
    return {type:'cqFort',from:f,to:reach[0],n:s.tr[f]-1}; }
  if(level==='hard'){ // shift from a safe-ish front to the most threatened front
    const front=mine.filter(i=>enemyAdj(s,i).length), need=i=>threat(s,i).sum-s.tr[i];
    const weak=[...front].sort((a,b)=>need(b)-need(a))[0], rich=[...front].sort((a,b)=>need(a)-need(b))[0];
    if(weak!=null&&rich!=null&&weak!==rich&&need(weak)>0&&need(rich)<-3&&linked(s,rich).has(weak)){ const n=Math.floor(-need(rich)/2); if(n>=1&&n<s.tr[rich]) return {type:'cqFort',from:rich,to:weak,n}; } }
  return null; }

export const RULES=[
  'The board is a <b>real world map</b>: <b>6 continents</b> and <b>45 lands</b> (groups of real countries). At the start the <b>land cards are dealt</b> out like a deck, so every land gets an owner. Then everyone takes turns placing their starting troops on their own lands, 3 at a time (or tap “Place all my remaining troops for me”). Choose <b>Quick setup</b> in the lobby to have the troops spread out for you. The <b>tablet</b> is the map; your <b>phone</b> holds your cards and buttons.',
  '<b>1. Place troops.</b> At the start of your turn you get troops: your lands ÷ 3 (at least 3), plus a bonus for every whole continent you hold (shown on the map, e.g. <b>Asia +7</b>). Tap your lands on the tablet to place them – choose 1, 3 or All per tap.',
  '<b>2. Attack</b> (as often as you like). Tap your land (2+ troops), then a gold enemy land next to it – dashed lines across the sea count as neighbours, and Alaska and the Far East join across the edge of the map. Tap <b>🎲 Attack</b>.',
  '<b>Dice:</b> you roll up to 3 dice (one less than your troops there). The <b>defender rolls their own dice on their phone</b> – 1 or 2 (2 only with 2+ troops there); if they don\'t roll within 20 seconds the tablet rolls 2 for them. Computers defend straight away. Highest die against highest, second against second: the higher die wins, <b>ties go to the defender</b>. Each loss removes one troop. <b>⚡ Blitz</b> keeps rolling until you win the land or have 1 troop left.',
  'Win the land and you move troops in (at least as many as dice you rolled). You can keep attacking from there.',
  '<b>3. End-of-turn move</b> (optional): move troops once from one of your lands to another that\'s joined to it through your own lands. Then the next player goes.',
  '<b>Cards:</b> capture at least one land in your turn and you get a card (⚔️ Soldier, 🐎 Rider, 🏰 Tower or ⭐ Wild). At the start of your turn you can trade 3 – all the same, one of each, or any two plus a wild – for troops: 4, 6, 8, 10, 12, 15, then 5 more each time. If a card shows a land you own you get +2 troops there. With 5 or more cards you must trade.',
  '<b>Troop figures:</b> a foot soldier shows 1–4 troops, a horseman 5–9 and a cannon 10 or more – the number is always next to it.',
  'Knock a player out by taking their last land and you get all their cards (with 6 or more you trade straight away).',
  '<b>Winning:</b> conquer the whole world – or, in a <b>Quick game</b> (chosen in the lobby), hold <b>30 lands</b> at the end of your turn.'
];
