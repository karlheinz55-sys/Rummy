// Island Builders – a hex-island trading & building game for board.html
// Tablet = the island board, phones = each player's hand / controller.
// State lives in room.s (Firebase rooms/b_<code>). All moves go through apply().

import * as A from './islandart.js?v=1';

export const META={name:'Island Builders',blurb:'Settle a hex island: gather timber, clay, wool, grain and stone, build roads, villages and towns, trade. First to 10 points.',min:2,max:4};
const COLORS=['#e23b3b','#2fae4e','#f2c230','#2f74e0'];
export const RES=['T','C','W','G','S'];
export const RINFO={
  T:{n:'Timber',i:'🌲',land:'Forest',c:'#2f7d3a'},
  C:{n:'Clay',i:'🧱',land:'Clay pits',c:'#c2643a'},
  W:{n:'Wool',i:'🐑',land:'Pasture',c:'#93c95e'},
  G:{n:'Grain',i:'🌾',land:'Fields',c:'#e8bf3c'},
  S:{n:'Stone',i:'🪨',land:'Mountains',c:'#8f93a3'},
  D:{n:'',i:'🏜️',land:'Dunes',c:'#e3cf98'}};
export const COST={road:{T:1,C:1},village:{T:1,C:1,W:1,G:1},town:{G:2,S:3},card:{W:1,G:1,S:1}};
const LIMIT={road:15,village:5,town:4};
export const CARDS={
  guard:{n:'Guard',i:'🛡️',d:'Move the bandit and steal a card. Can be played before you roll.'},
  monument:{n:'Monument',i:'🏛️',d:'+1 point. Kept secret, counts automatically.'},
  roads:{n:'Roadworks',i:'🛤️',d:'Build 2 roads for free.'},
  plenty:{n:'Bumper Harvest',i:'🎁',d:'Take any 2 resources from the bank.'},
  hoard:{n:'Hoard',i:'💰',d:'Name a resource – everyone hands you all of theirs.'}};

/* ---------- geometry: 19 pointy-top hexes, 54 corners, 72 edges ---------- */
const S3=Math.sqrt(3);
export const HEX=[], VERT=[], EDGE=[];
(()=>{
  const vk=new Map(), ek=new Map();
  for(let r=-2;r<=2;r++) for(let q=-2;q<=2;q++){ if(Math.abs(q+r)>2) continue;
    const x=S3*(q+r/2), y=1.5*r, h={x,y,v:[]};
    for(let k=0;k<6;k++){ const a=Math.PI/180*(60*k-90), vx=x+Math.cos(a), vy=y+Math.sin(a), key=Math.round(vx*1000)+','+Math.round(vy*1000);
      let i=vk.get(key); if(i==null){ i=VERT.length; vk.set(key,i); VERT.push({x:vx,y:vy,h:[],e:[],n:[]}); }
      h.v.push(i); VERT[i].h.push(HEX.length); }
    HEX.push(h); }
  HEX.forEach((h,hi)=>{ for(let k=0;k<6;k++){ const a=Math.min(h.v[k],h.v[(k+1)%6]), b=Math.max(h.v[k],h.v[(k+1)%6]), key=a+'-'+b;
    let i=ek.get(key); if(i==null){ i=EDGE.length; ek.set(key,i); EDGE.push({a,b,h:[]}); VERT[a].e.push(i); VERT[b].e.push(i); VERT[a].n.push(b); VERT[b].n.push(a); }
    EDGE[i].h.push(hi); } });
})();
const HADJ=EDGE.filter(e=>e.h.length===2).map(e=>e.h);
export const PORT_EDGES=(()=>{ const coast=EDGE.map((_,i)=>i).filter(i=>EDGE[i].h.length===1);
  const ang=i=>{const e=EDGE[i]; return Math.atan2((VERT[e.a].y+VERT[e.b].y)/2,(VERT[e.a].x+VERT[e.b].x)/2);};
  coast.sort((a,b)=>ang(a)-ang(b));
  return Array.from({length:9},(_,k)=>coast[Math.floor(k*coast.length/9)]); })();

/* ---------- helpers ---------- */
const roll6=()=>1+Math.floor(Math.random()*6);
function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
const nameOf=(r,p)=>(r.players[p]&&r.players[p].name)||'?';
function addLog(r,m){ r.log=[...(r.log||[]),m].slice(-8); }
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const colorOf=(r,p)=>COLORS[r.order.indexOf(p)]||'#999';
const tot=h=>RES.reduce((a,k)=>a+(h[k]||0),0);
const has=(h,c)=>Object.entries(c).every(([k,n])=>(h[k]||0)>=n);
const pay=(h,c)=>Object.entries(c).forEach(([k,n])=>h[k]-=n);
export const fmt=o=>RES.filter(k=>o&&o[k]).map(k=>`${o[k]}${RINFO[k].i}`).join(' ');
const vb=(s,v)=>s.v['v'+v];
const eb=(s,e)=>s.e['e'+e];
const seq=(r,step)=>{ const n=r.order.length; return step<n?step:2*n-1-step; };
const count=(s,p,kind)=>kind==='road'?Object.values(s.e).filter(x=>x===p).length:Object.values(s.v).filter(b=>b.p===p&&b.t===(kind==='town'?2:1)).length;

function N(r){ const s=r.s=r.s||{};
  s.v=s.v||{}; s.e=s.e||{}; s.hand=s.hand||{}; s.dev=s.dev||{}; s.deck=s.deck||[]; s.knights=s.knights||{}; s.fresh=s.fresh||[]; s.disc=s.disc||{}; s.hex=s.hex||[]; s.ports=s.ports||[];
  r.order.forEach(p=>{ s.hand[p]=Object.assign({T:0,C:0,W:0,G:0,S:0},s.hand[p]||{}); s.dev[p]=s.dev[p]||[]; s.knights[p]=s.knights[p]||0; });
  return s; }

function canVillage(s,p,v,setup){
  if(vb(s,v)||VERT[v].n.some(u=>vb(s,u))) return false;
  return setup||VERT[v].e.some(e=>eb(s,e)===p); }
function canRoad(s,p,e,fromV){
  if(eb(s,e)) return false; const E=EDGE[e];
  if(fromV!=null) return E.a===fromV||E.b===fromV;
  return [E.a,E.b].some(v=>{ const b=vb(s,v); if(b) return b.p===p; return VERT[v].e.some(x=>x!==e&&eb(s,x)===p); }); }
export function rate(s,p,k){ let best=4;
  PORT_EDGES.forEach((e,i)=>{ const E=EDGE[e]; if([E.a,E.b].some(v=>{const b=vb(s,v); return b&&b.p===p;})){ const t=s.ports[i]; if(t==='3') best=Math.min(best,3); else if(t===k) best=2; } });
  return best; }
export function pubVP(r,p){ const s=r.s; let n=0; Object.values(s.v).forEach(b=>{ if(b.p===p) n+=b.t; }); if(s.longest===p) n+=2; if(s.army===p) n+=2; return n; }
export const secretVP=(r,p)=>(r.s.dev[p]||[]).filter(c=>c==='monument').length;
export const vp=(r,p)=>pubVP(r,p)+secretVP(r,p);
function roadLen(s,p){ let best=0; const used=new Set();
  const dfs=(v,len)=>{ if(len>best) best=len; const b=vb(s,v); if(len>0&&b&&b.p!==p) return;
    for(const e of VERT[v].e){ if(used.has(e)||eb(s,e)!==p) continue; used.add(e); const E=EDGE[e]; dfs(E.a===v?E.b:E.a,len+1); used.delete(e); } };
  Object.keys(s.e).forEach(k=>{ if(s.e[k]!==p) return; const E=EDGE[+k.slice(1)]; dfs(E.a,0); dfs(E.b,0); });
  return best; }
function updateLongest(r){ const s=r.s, L={}; r.order.forEach(p=>L[p]=roadLen(s,p)); s.roadLen=L;
  const max=Math.max(...Object.values(L)), cur=s.longest||null;
  if(cur&&L[cur]>=5&&L[cur]===max) return;
  const top=r.order.filter(p=>L[p]===max), nw=max>=5&&top.length===1?top[0]:null;
  if(nw!==cur){ s.longest=nw; addLog(r,nw?`🛤️ ${nameOf(r,nw)} takes Longest Road (${max})!`:`🛤️ Nobody holds Longest Road now.`); } }
function checkWin(r,p){ if(r.status==='playing'&&vp(r,p)>=10){ r.status='over'; r.winner=p; r.players[p].wins=(r.players[p].wins||0)+1;
  const sec=secretVP(r,p); addLog(r,`🏆 ${nameOf(r,p)} reaches ${vp(r,p)} points and wins!${sec?` (incl. ${sec} secret Monument${sec>1?'s':''})`:''}`); return true; } return false; }
function produce(r,t){ const s=r.s, g={};
  s.hex.forEach((h,i)=>{ if(h.n!==t||i===s.bandit) return;
    HEX[i].v.forEach(v=>{ const b=vb(s,v); if(!b) return; s.hand[b.p][h.t]+=b.t; g[b.p]=g[b.p]||{}; g[b.p][h.t]=(g[b.p][h.t]||0)+b.t; }); });
  const parts=r.order.filter(p=>g[p]).map(p=>`${nameOf(r,p)} +${fmt(g[p]).replace(/ /g,' +')}`);
  const blocked=s.hex[s.bandit]&&s.hex[s.bandit].n===t?' (bandit blocks one)':'';
  addLog(r,`🎲 ${t}: ${parts.length?parts.join(', '):'nobody collects'}${blocked}`); }
const idx=n=>Array.from({length:n},(_,i)=>i);
export function spots(r){ const s=r.s, cur=r.order[r.turn], out={v:[],e:[],h:[]};
  if(r.status!=='playing') return out;
  if(s.phase==='setup'){ if(s.sub==='village') out.v=idx(VERT.length).filter(v=>canVillage(s,cur,v,true)); else out.e=idx(EDGE.length).filter(e=>canRoad(s,cur,e,s.lastV)); }
  else if(s.phase==='robber') out.h=idx(HEX.length).filter(h=>h!==s.bandit);
  else if(s.phase==='main'){
    if(s.mode==='road') out.e=idx(EDGE.length).filter(e=>canRoad(s,cur,e));
    if(s.mode==='village') out.v=idx(VERT.length).filter(v=>canVillage(s,cur,v,false));
    if(s.mode==='town') out.v=idx(VERT.length).filter(v=>{const b=vb(s,v); return b&&b.p===cur&&b.t===1;}); }
  return out; }
const playable=(r,p,c)=>{ const s=r.s; if(c==='monument'||s.played||r.order[r.turn]!==p||r.status!=='playing') return false;
  if(!(c==='guard'?['roll','main']:['main']).includes(s.phase)||s.mode) return false;
  return s.dev[p].filter(x=>x===c).length-s.fresh.filter(x=>x===c).length>0; };

/* ---------- setup ---------- */
export function init(r){
  const s=r.s={}, hot=n=>n===6||n===8;
  for(;;){ const t=shuffle('TTTTWWWWGGGGCCCSSSD'.split('')), nums=shuffle([2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12]);
    s.hex=t.map(x=>({t:x,n:x==='D'?0:nums.pop()}));
    if(HADJ.every(([a,b])=>!(hot(s.hex[a].n)&&hot(s.hex[b].n)))) break; }
  s.ports=shuffle(['3','3','3','3','T','C','W','G','S']);
  s.bandit=s.hex.findIndex(h=>h.t==='D');
  s.deck=shuffle([...Array(14).fill('guard'),...Array(5).fill('monument'),'roads','roads','plenty','plenty','hoard','hoard']);
  s.v={}; s.e={}; s.hand={}; s.dev={}; s.knights={};
  N(r);
  s.phase='setup'; s.step=0; s.sub='village'; r.turn=0;
}

/* ---------- moves ---------- */
export function apply(r,pid,a){
  const s=N(r), me=nameOf(r,pid), cur=r.order[r.turn];
  const need=(...ph)=>{ if(pid!==cur) throw new Error(`It's ${nameOf(r,cur)}'s turn`); if(ph.length&&!ph.includes(s.phase)) throw new Error(phaseMsg(r)); };
  switch(a.type){
    // ---- moves anyone can make ----
    case 'ibDiscard':{
      const n=s.disc[pid]; if(s.phase!=='discard'||!n) throw new Error('You have nothing to discard');
      const g={}; RES.forEach(k=>{ const x=Math.max(0,Math.floor(+((a.give||{})[k])||0)); if(x) g[k]=x; });
      if(tot(g)!==n) throw new Error(`Choose exactly ${n} cards to discard`);
      if(!has(s.hand[pid],g)) throw new Error("You don't have those cards");
      pay(s.hand[pid],g); delete s.disc[pid]; addLog(r,`${me} discarded ${n}.`);
      if(!Object.keys(s.disc).length){ s.phase='robber'; addLog(r,`${nameOf(r,cur)}: move the bandit.`); }
      return r; }
    case 'ibAccept': case 'ibDecline':{
      const o=s.offer; if(!o||s.phase!=='main') throw new Error('No offer on the table');
      if(pid===cur) throw new Error("You can't accept your own offer");
      if(a.type==='ibDecline'){ o.no=[...new Set([...(o.no||[]),pid])]; return r; }
      if(!has(s.hand[pid],o.get)) throw new Error("You don't have what they want");
      if(!has(s.hand[cur],o.give)) throw new Error(`${nameOf(r,cur)} no longer has those cards`);
      pay(s.hand[cur],o.give); pay(s.hand[pid],o.get);
      RES.forEach(k=>{ s.hand[pid][k]+=o.give[k]||0; s.hand[cur][k]+=o.get[k]||0; });
      addLog(r,`🤝 ${nameOf(r,cur)} gave ${fmt(o.give)} to ${me} for ${fmt(o.get)}`); s.offer=null; return r; }
  }
  // ---- current player only ----
  switch(a.type){
    case 'ibVert':{
      const v=a.v; if(!(v>=0&&v<VERT.length)) throw new Error('Bad spot');
      if(s.phase==='setup'){ need('setup'); if(s.sub!=='village') throw new Error('Now place a road next to your village');
        if(!canVillage(s,pid,v,true)) throw new Error('Too close to another building (must be 2 roads away)');
        s.v['v'+v]={p:pid,t:1}; s.lastV=v; s.sub='road';
        if(s.step>=r.order.length){ const g={}; VERT[v].h.forEach(h=>{ const t=s.hex[h].t; if(t!=='D'){ s.hand[pid][t]++; g[t]=(g[t]||0)+1; } }); addLog(r,`🏠 ${me} built a village and takes ${fmt(g)||'nothing'}.`); }
        else addLog(r,`🏠 ${me} built a village.`);
        return r; }
      need('main');
      if(s.mode==='village'){
        if(!canVillage(s,pid,v,false)) throw new Error('A village needs your road leading to it, and no building next door');
        if(!has(s.hand[pid],COST.village)) throw new Error('Not enough resources');
        pay(s.hand[pid],COST.village); s.v['v'+v]={p:pid,t:1}; s.mode=null; addLog(r,`🏠 ${me} built a village.`);
        updateLongest(r); checkWin(r,pid); return r; }
      if(s.mode==='town'){
        const b=vb(s,v); if(!b||b.p!==pid||b.t!==1) throw new Error('Tap one of your own villages to upgrade it');
        if(!has(s.hand[pid],COST.town)) throw new Error('Not enough resources');
        pay(s.hand[pid],COST.town); b.t=2; s.mode=null; addLog(r,`🏰 ${me} upgraded to a town.`); checkWin(r,pid); return r; }
      throw new Error(`${me}: choose what to build on your phone first`); }
    case 'ibEdge':{
      const e=a.e; if(!(e>=0&&e<EDGE.length)) throw new Error('Bad spot');
      if(s.phase==='setup'){ need('setup'); if(s.sub!=='road') throw new Error('Place your village first');
        if(!canRoad(s,pid,e,s.lastV)) throw new Error('The road must touch the village you just built');
        s.e['e'+e]=pid; s.step++; addLog(r,`🛤️ ${me} built a road.`);
        if(s.step>=2*r.order.length){ s.phase='roll'; s.sub=null; s.lastV=null; r.turn=0; updateLongest(r); addLog(r,`Setup done! ${nameOf(r,r.order[0])} rolls first.`); }
        else { s.sub='village'; r.turn=seq(r,s.step); }
        return r; }
      need('main'); if(s.mode!=='road') throw new Error(`${me}: choose Road on your phone first`);
      if(!canRoad(s,pid,e)) throw new Error('A road must join your own road, village or town');
      if(s.freeRoads>0){ s.freeRoads--; if(!s.freeRoads) s.mode=null; }
      else { if(!has(s.hand[pid],COST.road)) throw new Error('Not enough resources'); pay(s.hand[pid],COST.road); s.mode=null; }
      s.e['e'+e]=pid; addLog(r,`🛤️ ${me} built a road.`);
      if(count(s,pid,'road')>=LIMIT.road){ s.mode=null; s.freeRoads=0; }
      updateLongest(r); checkWin(r,pid); return r; }
    case 'ibMode':{
      need('main'); const m=a.mode||null;
      if(!m){ s.mode=null; s.freeRoads=0; return r; }
      if(s.freeRoads>0) throw new Error('Place your free roads first');
      if(!COST[m]||m==='card') throw new Error('Unknown build');
      if(count(s,pid,m)>=LIMIT[m]) throw new Error(`You have no ${m}s left (max ${LIMIT[m]})`);
      if(m==='village'&&count(s,pid,'village')>=LIMIT.village) throw new Error('No villages left');
      if(!has(s.hand[pid],COST[m])) throw new Error(`Not enough for a ${m}: needs ${fmt(COST[m])}`);
      s.mode=m; if(!spots(r).v.length&&!spots(r).e.length){ s.mode=null; throw new Error(`Nowhere to build a ${m} right now`); }
      return r; }
    case 'ibRoll':{
      need('roll'); if(checkWin(r,pid)) return r; const d1=roll6(), d2=roll6(), t=d1+d2; s.dice=[d1,d2]; s.rolls=(s.rolls||0)+1;
      if(t===7){ s.ret='main'; const disc={};
        r.order.forEach(p=>{ const c=tot(s.hand[p]); if(c>7) disc[p]=Math.floor(c/2); });
        if(Object.keys(disc).length){ s.disc=disc; s.phase='discard'; addLog(r,`🎲 7! ${Object.keys(disc).map(p=>`${nameOf(r,p)} discards ${disc[p]}`).join(', ')} (on their phones).`); }
        else { s.phase='robber'; addLog(r,`🎲 7! ${me}: move the bandit.`); }
      } else { produce(r,t); s.phase='main'; }
      return r; }
    case 'ibHex':{
      need('robber'); const h=a.h; if(!(h>=0&&h<HEX.length)||h===s.bandit) throw new Error('Move the bandit to a different hex');
      s.bandit=h; const victims=r.order.filter(p=>p!==pid&&tot(s.hand[p])>0&&HEX[h].v.some(v=>{const b=vb(s,v); return b&&b.p===p;}));
      addLog(r,`🥷 ${me} moved the bandit to the ${RINFO[s.hex[h].t].land}${s.hex[h].n?' '+s.hex[h].n:''}.`);
      if(victims.length===1) steal(r,pid,victims[0]);
      else if(victims.length>1){ s.phase='steal'; s.victims=victims; return r; }
      s.phase=s.ret||'main'; return r; }
    case 'ibSteal':{
      need('steal'); if(!(s.victims||[]).includes(a.p)) throw new Error('Pick one of the players next to the bandit');
      steal(r,pid,a.p); s.victims=null; s.phase=s.ret||'main'; return r; }
    case 'ibBuy':{
      need('main'); if(!s.deck.length) throw new Error('No progress cards left');
      if(!has(s.hand[pid],COST.card)) throw new Error(`Not enough: a progress card costs ${fmt(COST.card)}`);
      pay(s.hand[pid],COST.card); const c=s.deck.pop(); s.dev[pid].push(c); s.fresh.push(c);
      addLog(r,`📜 ${me} bought a progress card.`); checkWin(r,pid); return r; }
    case 'ibPlay':{
      need(); const c=a.card;
      if(!CARDS[c]) throw new Error('Unknown card');
      if(!playable(r,pid,c)) throw new Error(c==='monument'?'Monuments count automatically':s.played?'Only one progress card per turn':s.fresh.includes(c)?"You can't play a card the turn you buy it":c==='guard'?'Play it before rolling or after':'Roll first, then play it');
      s.dev[pid].splice(s.dev[pid].indexOf(c),1); s.played=true;
      if(c==='guard'){ s.knights[pid]++; addLog(r,`🛡️ ${me} played a Guard.`);
        const k=s.knights[pid]; if(k>=3&&s.army!==pid&&(!s.army||k>s.knights[s.army])){ s.army=pid; addLog(r,`🛡️ ${me} now has the Strongest Guard (+2)!`); }
        s.ret=s.phase; s.phase='robber'; checkWin(r,pid); return r; }
      if(c==='roads'){ s.freeRoads=Math.min(2,LIMIT.road-count(s,pid,'road')); s.mode=s.freeRoads?'road':null; addLog(r,`🛤️ ${me} played Roadworks: ${s.freeRoads} free road${s.freeRoads===1?'':'s'}.`);
        if(s.mode&&!spots(r).e.length){ s.mode=null; s.freeRoads=0; } return r; }
      if(c==='plenty'){ const pick=(a.res||[]).filter(k=>RES.includes(k)).slice(0,2); if(pick.length!==2) throw new Error('Pick 2 resources');
        const g={}; pick.forEach(k=>{ s.hand[pid][k]++; g[k]=(g[k]||0)+1; }); addLog(r,`🎁 ${me} took ${fmt(g)} from the bank.`); return r; }
      if(c==='hoard'){ const k=(a.res||[])[0]; if(!RES.includes(k)) throw new Error('Pick a resource');
        let n=0; r.order.forEach(p=>{ if(p===pid) return; n+=s.hand[p][k]; s.hand[p][k]=0; }); s.hand[pid][k]+=n;
        addLog(r,`💰 ${me} called Hoard on ${RINFO[k].n} and collected ${n}${RINFO[k].i}.`); return r; }
      return r; }
    case 'ibBank':{
      need('main'); const g=a.give, w=a.get; if(!RES.includes(g)||!RES.includes(w)||g===w) throw new Error('Pick two different resources');
      const n=rate(s,pid,g); if(s.hand[pid][g]<n) throw new Error(`You need ${n} ${RINFO[g].n} for that trade`);
      s.hand[pid][g]-=n; s.hand[pid][w]++; addLog(r,`🏦 ${me} traded ${n}${RINFO[g].i} for 1${RINFO[w].i}.`); return r; }
    case 'ibOffer':{
      need('main'); const clean=o=>{ const x={}; RES.forEach(k=>{ const n=Math.max(0,Math.floor(+((o||{})[k])||0)); if(n) x[k]=n; }); return x; };
      const give=clean(a.give), get=clean(a.get);
      if(!tot(give)||!tot(get)) throw new Error('Choose what you give and what you want');
      if(RES.some(k=>give[k]&&get[k])) throw new Error("Don't give and ask for the same resource");
      if(!has(s.hand[pid],give)) throw new Error("You don't have those cards");
      s.offer={give,get}; addLog(r,`🤝 ${me} offers ${fmt(give)} for ${fmt(get)}.`); return r; }
    case 'ibCancelOffer': need(); s.offer=null; return r;
    case 'ibEnd':{
      need('main'); s.mode=null; s.freeRoads=0; s.played=false; s.fresh=[]; s.offer=null; s.dice=null; s.phase='roll';
      r.turn=(r.turn+1)%r.order.length; return r; }
  }
  throw new Error('Unknown move');
}
function steal(r,pid,v){ const s=r.s, pool=[]; RES.forEach(k=>{ for(let i=0;i<s.hand[v][k];i++) pool.push(k); });
  if(!pool.length) return; const k=pool[Math.floor(Math.random()*pool.length)];
  s.hand[v][k]--; s.hand[pid][k]++; s.lastSteal={by:pid,from:v,k}; addLog(r,`🥷 ${nameOf(r,pid)} stole a card from ${nameOf(r,v)}.`); }
function phaseMsg(r){ const s=r.s;
  return {setup:'Still placing starting villages',roll:'Roll the dice first',discard:'Waiting for players to discard',robber:'Move the bandit first',steal:'Choose who to steal from first',main:'You already rolled'}[s.phase]||'Not now'; }

export function hint(r){ const s=r.s;
  switch(s.phase){
    case 'setup': return s.sub==='village'?`Place a starting village – tap a glowing corner${s.step>=r.order.length?' (this one collects resources)':''}`:'Now place a road next to it – tap a glowing edge';
    case 'roll': return 'Roll the dice on your phone';
    case 'discard': return 'Rolled 7 – players with more than 7 cards discard half on their phones';
    case 'robber': return 'Tap a hex to move the bandit 🥷';
    case 'steal': return 'Choose who to steal from';
    case 'main': return s.mode==='road'?(s.freeRoads?`Free road${s.freeRoads>1?'s':''}: tap a glowing edge (${s.freeRoads} left)`:'Tap a glowing edge to build a road'):s.mode==='village'?'Tap a glowing corner to build a village':s.mode==='town'?'Tap a glowing village to upgrade it':'Build, trade or play a card on your phone – then End turn';
  } return ''; }
export function chip(r,p){ const s=N(r); if(r.status==='lobby'||!s.hex.length) return `${r.players[p].wins||0} win${r.players[p].wins===1?'':'s'}`;
  return `${r.status==='over'?vp(r,p):pubVP(r,p)} pts · ${tot(s.hand[p])} cards`; }

/* ---------- styles ---------- */
if(typeof document!=='undefined'&&!document.getElementById('ibcss')){ const st=document.createElement('style'); st.id='ibcss'; st.textContent=`
.table.g-island .players{display:none}
.table.g-island .turnbar{font-size:19px;padding:5px 10px}
.table.g-island .turnbar small{display:inline;margin-left:10px;font-size:15px}
.table.g-island .stage{display:block}
.table.g-island .stage>.side{display:none}
.ibstage{display:flex;gap:14px;justify-content:center;align-items:flex-start}
@media (max-width:899px){.ibstage{flex-wrap:wrap}}
.ibwrap{position:relative;flex:none;border-radius:22px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.45),inset 0 0 0 3px rgba(255,255,255,.08)}
.ibsvg{display:block;touch-action:manipulation}
.ibsvg .spot{fill:url(#ibglowg);stroke:#fff;stroke-width:.05;animation:ibp 1s ease-in-out infinite;pointer-events:none;transform-box:fill-box;transform-origin:center}
.ibsvg .hit{fill:transparent;cursor:pointer}
.ibsvg .hexsel{fill:rgba(255,230,120,.18);stroke:#ffe27a;stroke-width:.09;animation:ibs 1s infinite;cursor:pointer}
@keyframes ibs{50%{stroke-opacity:.2;fill-opacity:.05}}
@keyframes ibp{50%{opacity:.45;transform:scale(.8)}}
.ibwave{animation:ibwave 4s ease-in-out infinite}
@keyframes ibwave{50%{transform:translate(.12px,.04px);opacity:.15}}
.ibboat{animation:ibboat 3s ease-in-out infinite}
@keyframes ibboat{50%{transform:translate(0,.05px) rotate(2deg)}}
.ibsmoke{animation:ibsmoke 3s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes ibsmoke{0%{transform:translate(0,.2px) scale(.4);opacity:0}30%{opacity:.7}100%{transform:translate(.1px,-.25px) scale(1.6);opacity:0}}
.ibflag{animation:ibflag 1.2s ease-in-out infinite;transform-box:fill-box;transform-origin:left center}
@keyframes ibflag{50%{transform:scaleX(.75)}}
.ibdrop{animation:ibdrop 700ms cubic-bezier(.3,.7,.4,1.2) both}
@keyframes ibdrop{0%{transform:translate(0,-1.6px);opacity:0}15%{opacity:1}70%{transform:translate(0,.06px)}85%{transform:translate(0,-.08px)}100%{transform:none}}
.ibslide{animation:ibslide 900ms ease-in-out both}
@keyframes ibslide{0%{transform:translate(var(--dx),var(--dy))}50%{transform:translate(calc(var(--dx)*.5),calc(var(--dy)*.5 - 1px)) scale(1.15)}100%{transform:none}}
.ibglow{animation:ibglow 1500ms ease-out both;pointer-events:none}
@keyframes ibglow{0%{opacity:0}25%{opacity:1}70%{opacity:.8}100%{opacity:0}}
.ibbig{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:ibbigout 2600ms both}
@keyframes ibbigout{0%,80%{opacity:1}100%{opacity:0;transform:scale(.7)}}
.ibreveal{animation:ibreveal 300ms both}
@keyframes ibreveal{from{opacity:0;transform:scale(.5)}}
.ibside{display:flex;flex-direction:column;gap:8px;width:310px;max-width:100%}
.ibbox{background:rgba(0,0,0,.28);border-radius:14px;padding:10px 12px;font-size:15px}
.ibbox h3{margin:0 0 6px;font-size:15px;opacity:.85}
.ibplayers{display:flex;flex-direction:column;gap:6px}
.ibpl{display:flex;align-items:center;gap:10px;border-radius:12px;padding:6px 10px;background:rgba(255,255,255,.06);border-left:6px solid var(--pc);transition:background .3s}
.ibpl.cur{background:rgba(245,197,66,.2);box-shadow:0 0 0 2px rgba(245,197,66,.6)}
.ibpl .nm{flex:1;font-weight:800;font-size:16px;line-height:1.1}.ibpl .nm small{display:block;font-weight:600;font-size:12px;opacity:.75}
.ibpl .vp{font-family:Fredoka,Nunito,sans-serif;font-size:26px;font-weight:700;min-width:34px;text-align:center;background:var(--pc);color:#fff;border-radius:10px;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.ibpl .st{display:flex;gap:6px;font-size:13px;opacity:.9}.ibpl .st span.gold{color:var(--gold);font-weight:900}
.ibpl.hit{animation:ibhit 500ms}
@keyframes ibhit{40%{transform:scale(1.05);background:rgba(255,255,255,.25)}}
.ibdice{display:flex;gap:10px;justify-content:center}
.ibcost div{display:flex;justify-content:space-between;padding:2px 0}
.iblog{font-size:14px;max-height:120px;overflow:auto}.iblog div{padding:1px 0;opacity:.8}.iblog div:last-child{opacity:1;font-weight:700}
#ibfly{position:fixed;inset:0;pointer-events:none;z-index:50;overflow:hidden}
#ibfly .ibtok{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.45)}
#ibfly .ibcardf{position:absolute;left:0;top:0;width:40px;height:56px;margin:-28px 0 0 -20px;border-radius:7px;background:linear-gradient(135deg,#7b3fb3,#3a1d6e);border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;font-size:20px}
#ibfly .ibconf{position:absolute;top:-20px;width:10px;height:16px;border-radius:2px}
.ibhand{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.ibres{border-radius:12px;padding:8px 2px;text-align:center;color:#1a1a1a;font-weight:800;box-shadow:inset 0 -4px 0 rgba(0,0,0,.2)}
.ibres b{font-size:28px;display:block;line-height:1.1}.ibres span{font-size:11px;display:block}
.ibsec{background:rgba(0,0,0,.25);border-radius:14px;padding:10px}
.ibsec h3{margin:0 0 8px;font-size:15px}
.ibgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ibgrid button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 6px}
.ibgrid button small{font-weight:600;font-size:13px}
.ibgrid button.on{outline:3px solid #fff;outline-offset:2px}
.ibrow{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center}
.ibrb{padding:8px 4px;min-width:54px;background:rgba(255,255,255,.14);color:#fff;font-size:15px;font-weight:700}
.ibrb.sel{background:var(--gold);color:#2a2000}
.ibstep{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;text-align:center}
.ibstep div{background:rgba(255,255,255,.1);border-radius:10px;padding:4px 0}
.ibstep button{padding:4px 0;width:44%;font-size:18px;background:rgba(255,255,255,.2);color:#fff}
.ibstep b{display:block;font-size:18px}
.ibcard{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.1);border-radius:12px;padding:8px;margin:5px 0}
.ibcard div{flex:1;font-size:13px}.ibcard div b{font-size:15px;display:block}
.ibcard button{padding:8px 12px}
`; document.head.appendChild(st); }

/* ---------- tablet view ---------- */
const VB=[-5.4,-4.85,10.8,9.7];
const now=()=>(typeof performance!=='undefined'?performance.now():Date.now());
const DICE_MS=1100;
let fitPx=0, artKey='', artSVG='', busyUntil=0, lastRolls=null, fxBusyAdded=false;
function staticArt(s){ const key=JSON.stringify([s.hex,s.ports]); if(key===artKey) return artSVG;
  let g=A.defs()+'<defs>'+HEX.map((h,i)=>`<clipPath id="ibcl${i}"><polygon points="${A.hexPts(h.x,h.y,.97)}"/></clipPath>`).join('')+'</defs>';
  g+=A.sea(HEX,VB);
  PORT_EDGES.forEach((e,i)=>{ const E=EDGE[e]; g+=A.port(VERT[E.a],VERT[E.b],s.ports[i],RINFO[s.ports[i]]||{}); });
  HEX.forEach((h,i)=>{ const H=s.hex[i]; if(H) g+=A.terrain(i,H.t,h.x,h.y); });
  let t=''; HEX.forEach((h,i)=>{ const H=s.hex[i]; if(H&&H.n) t+=A.token(h.x,h.y,H.n); });
  artKey=key; artSVG=[g,t]; return artSVG; }
function fitBoard(){ const svg=document.querySelector('.ibsvg'); if(!svg) return;
  const rc=svg.getBoundingClientRect(), wide=innerWidth>=900;
  const availH=wide?innerHeight-rc.top-14:1e9, availW=wide?innerWidth-310-14-48:innerWidth-36;
  const w=Math.max(260,Math.floor(Math.min(availW,availH*VB[2]/VB[3])));
  if(Math.abs(w-rc.width)>2){ fitPx=w; svg.setAttribute('width',w); svg.setAttribute('height',Math.round(w*VB[3]/VB[2])); } }
const toScreen=(svg,x,y)=>{ const m=svg.getScreenCTM(); return {x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f}; };
function flyLayer(){ let L=document.getElementById('ibfly'); if(!L){ L=document.createElement('div'); L.id='ibfly'; document.body.appendChild(L); } return L; }
function rowCenter(p){ const el=document.querySelector(`.ibpl[data-ibp="${p}"]`); if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.left+r.width-40,y:r.top+r.height/2}; }
function bumpRow(p){ const el=document.querySelector(`.ibpl[data-ibp="${p}"]`); if(!el) return; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
function hold(ms){ busyUntil=Math.max(busyUntil,now()+ms); }
// resource cards fly from the hex, past the building, into the player's row
function flyRes(list,delay){ const svg=document.querySelector('.ibsvg'); if(!svg||!svg.animate) return; const L=flyLayer(); let maxEnd=0;
  list.forEach((f,k)=>{ const a=toScreen(svg,f.hx,f.hy), b=toScreen(svg,f.vx,f.vy), c=rowCenter(f.p); if(!c) return;
    const el=document.createElement('div'); el.className='ibtok'; el.style.background=RINFO[f.k].c; el.textContent=RINFO[f.k].i; L.appendChild(el);
    const d=delay+k*90, T=1300; maxEnd=Math.max(maxEnd,d+T);
    const an=el.animate([{transform:`translate(${a.x}px,${a.y}px) scale(.2)`,opacity:0},{transform:`translate(${a.x}px,${a.y-30}px) scale(1.25)`,opacity:1,offset:.2},{transform:`translate(${b.x}px,${b.y-20}px) scale(1)`,opacity:1,offset:.45},{transform:`translate(${c.x}px,${c.y}px) scale(.55)`,opacity:.9}],{duration:T,delay:d,easing:'ease-in-out',fill:'both'});
    an.onfinish=()=>{ el.remove(); bumpRow(f.p); }; });
  if(maxEnd){ hold(maxEnd+100); const FX=globalThis.FX; setTimeout(()=>FX&&FX.play('coins'),delay+700); } }
function flyCard(from,to,delay=0){ const svg=document.querySelector('.ibsvg'); const a=rowCenter(from), b=rowCenter(to); if(!a||!b||!svg||!svg.animate) return;
  const el=document.createElement('div'); el.className='ibcardf'; el.textContent='?'; flyLayer().appendChild(el);
  const an=el.animate([{transform:`translate(${a.x}px,${a.y}px) rotate(0) scale(.6)`,opacity:0},{transform:`translate(${(a.x+b.x)/2-60}px,${(a.y+b.y)/2}px) rotate(200deg) scale(1.3)`,opacity:1,offset:.5},{transform:`translate(${b.x}px,${b.y}px) rotate(360deg) scale(.6)`,opacity:.9}],{duration:1000,delay,easing:'ease-in-out',fill:'both'});
  an.onfinish=()=>{ el.remove(); bumpRow(to); }; hold(delay+1100); }
function confetti(){ const L=flyLayer(); if(!document.body.animate) return; const cols=['#e23b3b','#2fae4e','#f2c230','#2f74e0','#fff','#ff8ad8'];
  for(let i=0;i<120;i++){ const el=document.createElement('div'); el.className='ibconf'; el.style.left=(Math.random()*100)+'vw'; el.style.background=cols[i%cols.length]; L.appendChild(el);
    const an=el.animate([{transform:`translate(0,0) rotate(0)`},{transform:`translate(${(Math.random()-.5)*200}px,${innerHeight+60}px) rotate(${720*(Math.random()-.5)}deg)`}],{duration:2500+Math.random()*2500,delay:Math.random()*1200,easing:'cubic-bezier(.3,.1,.6,1)',fill:'both'});
    an.onfinish=()=>el.remove(); } }
const LOG_SOUNDS=[[/takes Longest Road|Strongest Guard/,'bell'],[/wins!/,'win'],[/^🎲 7!/,'robber'],[/^🥷 .* moved the bandit/,'robber'],[/^🥷 .* stole/,'card'],[/built a village|upgraded to a town/,'build'],[/built a road/,'road'],[/^🤝 .* gave/,'trade'],[/^🤝 .* offers/,'bell'],[/^🏦/,'cash'],[/^📜/,'card'],[/^🛡️ .* played/,'card'],[/^🎁|^💰/,'coins'],[/discarded/,'card'],[/Setup done/,'turn']];
// work out what just happened (compared to the last time the tablet drew the board) and start sounds/animations
function effects(r){ const FX=globalThis.FX, s=r.s; if(!FX||typeof document==='undefined') return {};
  if(!fxBusyAdded&&FX.addBusy){ fxBusyAdded=true; FX.addBusy(()=>now()<busyUntil); }
  const out={};
  // dice: register every time so the very first roll animates too
  const big=FX.dice('ibbig',s.rolls||0,s.dice||[1,1],Math.round((fitPx||560)*.12),{});
  const rec=FX.recent('ibroll',s.rolls||0,2600);
  if(rec&&s.dice){ out.big=big; out.rollAge=rec.age; }
  if(lastRolls!==null&&(s.rolls||0)!==lastRolls&&s.dice){ const t=s.dice[0]+s.dice[1], age=rec?rec.age:0;
    if(t!==7){ const list=[]; s.hex.forEach((h,i)=>{ if(h.n!==t||i===s.bandit) return; HEX[i].v.forEach(v=>{ const b=vb(s,v); if(!b) return; for(let q=0;q<b.t;q++) list.push({hx:HEX[i].x,hy:HEX[i].y,vx:VERT[v].x,vy:VERT[v].y,p:b.p,k:h.t}); }); });
      const d=Math.max(0,DICE_MS-age)+500; hold(d+400); setTimeout(()=>flyRes(list,0),d); } }
  lastRolls=s.rolls||0;
  // log-driven sounds + one-off animations
  FX.lines('ib',r.log).forEach(l=>{ const m=LOG_SOUNDS.find(([re])=>re.test(l)); if(m) FX.later(m[1]);
    if(/built a village and takes/.test(l)&&s.lastV!=null){ const v=s.lastV, b=vb(s,v); if(b){ const list=VERT[v].h.filter(h=>s.hex[h].t!=='D').map(h=>({hx:HEX[h].x,hy:HEX[h].y,vx:VERT[v].x,vy:VERT[v].y,p:b.p,k:s.hex[h].t})); setTimeout(()=>flyRes(list,0),700); } }
    if(/stole a card/.test(l)&&s.lastSteal) setTimeout(()=>flyCard(s.lastSteal.from,s.lastSteal.by),950);
    if(/wins!/.test(l)) setTimeout(confetti,200); });
  const tr=FX.recent('ibturn',r.turn+'|'+r.status,400); if(tr&&s.phase==='roll'&&r.status==='playing'&&tr.age<50) FX.later('turn');
  return out; }
function pieceAnim(id,val,ms){ const FX=globalThis.FX; if(!FX) return null; const x=FX.recent(id,val,ms); if(x&&val&&!x.prev) return x; return null; }

export function view(r,bs){
  const s=N(r), sp=spots(r), cur=r.order[r.turn], playing=r.status==='playing';
  const fx=effects(r);
  const [base,tokens]=staticArt(s); let g=base;
  // producing hexes light up once the dice land
  if(fx.big&&s.dice&&s.dice[0]+s.dice[1]!==7){ const t=s.dice[0]+s.dice[1];
    s.hex.forEach((h,i)=>{ if(h.n===t&&i!==s.bandit) g+=`<polygon class="ibglow" style="animation-delay:${DICE_MS-fx.rollAge}ms" points="${A.hexPts(HEX[i].x,HEX[i].y,.97)}" fill="url(#ibglowg)" stroke="#fff3a0" stroke-width=".08"/>`; }); }
  g+=tokens;
  // bandit-able hexes
  sp.h.forEach(i=>{ g+=`<polygon class="hexsel" points="${A.hexPts(HEX[i].x,HEX[i].y,.95)}" data-act="ibHex" data-h="${i}"/>`; });
  // roads
  EDGE.forEach((E,i)=>{ const p=s.e['e'+i]; const an=pieceAnim('ibe'+i,p||0,700); if(!p) return;
    g+=A.road(VERT[E.a],VERT[E.b],colorOf(r,p),an?'ibdrop':'',an?`animation-delay:${-an.age}ms`:''); });
  // buildings (draw back to front)
  VERT.map((V,i)=>[V,i]).sort((a,b)=>a[0].y-b[0].y).forEach(([V,i])=>{ const b=s.v['v'+i]; const an=pieceAnim('ibv'+i,b?b.p+b.t:0,700); if(!b) return;
    g+=A.building(V.x,V.y,b.t,colorOf(r,b.p),an?'ibdrop':'',an?`animation-delay:${-an.age}ms`:''); });
  // bandit (slides over from its old hex)
  { const h=HEX[s.bandit]; if(h){ const x=h.x+.5, y=h.y-.05; const FX=globalThis.FX, mv=FX&&FX.recent('ibbandit',s.bandit,900);
    let cls='',st=''; if(mv&&mv.prev!=null&&HEX[mv.prev]){ hold(900-mv.age); cls='ibslide'; st=`--dx:${(HEX[mv.prev].x-h.x).toFixed(3)}px;--dy:${(HEX[mv.prev].y-h.y).toFixed(3)}px;animation-delay:${-mv.age}ms`; }
    g+=A.bandit(x,y,cls,st); } }
  // tap spots
  sp.e.forEach(e=>{ const E=EDGE[e], P=VERT[E.a], Q=VERT[E.b], x=(P.x+Q.x)/2, y=(P.y+Q.y)/2;
    g+=`<circle class="spot" cx="${x}" cy="${y}" r=".17"/><circle class="hit" cx="${x}" cy="${y}" r=".32" data-act="ibEdge" data-e="${e}"/>`; });
  sp.v.forEach(v=>{ const V=VERT[v]; g+=`<circle class="spot" cx="${V.x}" cy="${V.y}" r="${s.mode==='town'?.32:.18}" ${s.mode==='town'?'fill-opacity=".5"':''}/><circle class="hit" cx="${V.x}" cy="${V.y}" r=".36" data-act="ibVert" data-v="${v}"/>`; });
  const size=fitPx||Math.round(bs*1.05);
  if(typeof window!=='undefined') setTimeout(fitBoard,0);
  const svg=`<div class="ibwrap"><svg class="ibsvg" viewBox="${VB.join(' ')}" width="${size}" height="${Math.round(size*VB[3]/VB[2])}">${g}</svg>${fx.big?`<div class="ibbig" style="animation-delay:${-fx.rollAge}ms">${fx.big}</div>`:''}</div>`;

  // side panel
  let side='';
  if(s.dice) side+=`<div class="ibdice ${fx.big?'ibreveal':''}" style="${fx.big?`animation-delay:${DICE_MS-fx.rollAge}ms`:''}">${s.dice.map(d=>A.dieFace(d,58)).join('')}</div>`;
  if(playing&&s.phase==='main'&&s.mode) side+=`<div class="ibbox" style="text-align:center"><b>${s.freeRoads?`Free roads: ${s.freeRoads}`:`Building: ${s.mode}`}</b><br><button class="ghost" style="margin-top:6px" data-act="ibCancel">Cancel</button></div>`;
  if(playing&&s.phase==='steal') side+=`<div class="ibbox" style="text-align:center"><h3>${esc(nameOf(r,cur))}, steal from:</h3><div class="row">${(s.victims||[]).map(p=>`<button data-act="ibSteal" data-p="${p}" style="background:${colorOf(r,p)};color:#fff">${esc(nameOf(r,p))}</button>`).join('')}</div></div>`;
  if(playing&&s.phase==='discard') side+=`<div class="ibbox"><h3>Discarding…</h3>${Object.keys(s.disc).map(p=>`${esc(nameOf(r,p))}: ${s.disc[p]}`).join('<br>')}</div>`;
  if(playing&&s.offer) side+=`<div class="ibbox" style="border:2px solid var(--gold)"><h3>🤝 Trade offer</h3><b>${esc(nameOf(r,cur))}</b> gives ${fmt(s.offer.give)}<br>wants ${fmt(s.offer.get)}<div class="muted">Accept on your phone${(s.offer.no||[]).length?` · No: ${s.offer.no.map(p=>esc(nameOf(r,p))).join(', ')}`:''}</div></div>`;
  const rl=s.roadLen||{};
  side+=`<div class="ibplayers">${r.order.map((p,i)=>{ const P=r.players[p]||{};
    return `<div class="ibpl ${playing&&i===r.turn?'cur':''}" data-ibp="${p}" style="--pc:${colorOf(r,p)}"><div class="nm">${P.bot?'🤖 ':''}${esc(nameOf(r,p))}<small><span>🃏 ${tot(s.hand[p])}</span> · <span>📜 ${s.dev[p].length}</span> · <span style="${s.longest===p?'color:var(--gold);font-weight:900':''}">🛤️ ${rl[p]||0}</span> · <span style="${s.army===p?'color:var(--gold);font-weight:900':''}">🛡️ ${s.knights[p]}</span></small></div><div class="vp" title="points">${r.status==='over'?vp(r,p):pubVP(r,p)}</div></div>`; }).join('')}</div>
    <div class="muted" style="font-size:12px;margin-top:-2px">Gold = Longest Road / Strongest Guard (+2 each). 10 points wins.</div>`;
  const LG=r.log||[]; side+=`<div class="ibbox iblog">${LG.map((l,k)=>fx.big&&k===LG.length-1&&/^🎲/.test(l)?`<div class="ibreveal" style="animation-delay:${DICE_MS-fx.rollAge}ms">${esc(l)}</div>`:`<div>${esc(l)}</div>`).join('')}</div>`;
  side+=`<div class="ibbox ibcost"><h3>Building costs</h3><div><span>🛤️ Road</span><span>${fmt(COST.road)}</span></div><div><span>🏠 Village (1)</span><span>${fmt(COST.village)}</span></div><div><span>🏰 Town (2)</span><span>${fmt(COST.town)}</span></div><div><span>📜 Progress card</span><span>${fmt(COST.card)}</span></div></div>`;
  if(typeof window!=='undefined') setTimeout(()=>{ const lg=document.querySelector('.iblog'); if(lg) lg.scrollTop=lg.scrollHeight; },0);
  return `<div class="ibstage">${svg}<div class="ibside">${side}</div></div>`;
}

/* ---------- phone ---------- */
const ui={bank:null,give:{},get:{},disc:{},pick:null,key:''};
export function phone(r,pid,myTurn){
  const s=N(r), h=s.hand[pid], cur=r.order[r.turn], playing=r.status==='playing';
  const key=r.turn+'|'+s.phase; if(ui.key!==key){ ui.key=key; ui.bank=null; ui.pick=null; if(s.phase!=='discard') ui.disc={}; }
  let small='', c='', endBtn='';
  c+=`<div class="ibhand">${RES.map(k=>`<div class="ibres" style="background:${RINFO[k].c}"><span>${RINFO[k].i}</span><b>${h[k]}</b><span>${RINFO[k].n}</span></div>`).join('')}</div>`;
  const sec=secretVP(r,pid);
  c+=`<div class="muted" style="text-align:center">You have <b>${vp(r,pid)}</b> points${sec?` (incl. ${sec} secret 🏛️)`:''} · ${tot(h)} cards · 10 to win</div>`;
  if(playing){
    if(s.phase==='setup'){ small=myTurn?(s.sub==='village'?'Tap a glowing corner on the tablet for your village':'Tap a glowing edge on the tablet for your road'):'Starting villages are being placed'; }
    if(s.phase==='discard'&&s.disc[pid]){ const n=s.disc[pid], sum=tot(ui.disc);
      small=`Rolled 7 – discard ${n} cards`;
      c+=`<div class="ibsec" style="border:2px solid var(--gold)"><h3>Discard ${n} (chosen ${sum})</h3><div class="ibstep">${RES.map(k=>`<div>${RINFO[k].i}<b>${ui.disc[k]||0}</b><button data-act="ibDS" data-k="${k}" data-d="-1">−</button><button data-act="ibDS" data-k="${k}" data-d="1" ${(ui.disc[k]||0)>=h[k]?'disabled':''}>+</button></div>`).join('')}</div>
        <button class="big" data-act="ibDiscard" ${sum===n?'':'disabled'}>Discard ${n}</button></div>`; }
    else if(s.phase==='discard') small=myTurn?'Waiting for others to discard…':small;
    if(myTurn&&s.phase==='roll'){ small='Roll the dice!'; c+=`<button class="rollbtn" data-act="ibRoll">🎲 Roll</button>`; }
    if(myTurn&&(s.phase==='robber'||s.phase==='steal')) small=s.phase==='robber'?'Tap a hex on the tablet to move the bandit':'Choose who to rob on the tablet';
    if(myTurn&&s.phase==='main'){
      small=s.mode?'Tap a glowing spot on the tablet':'Build, trade, then End turn';
      const can=m=>has(h,COST[m]);
      const b=(m,ic,label)=>`<button class="${s.mode===m?'on':''}" data-act="ibMode" data-m="${s.mode===m?'':m}" ${s.mode===m||(can(m)&&!s.freeRoads)?'':'disabled'}>${ic} ${s.mode===m?'Cancel':label}<small>${fmt(COST[m])}</small></button>`;
      c+=`<div class="ibsec"><h3>Build</h3><div class="ibgrid">${b('road','🛤️','Road')}${b('village','🏠','Village')}${b('town','🏰','Town')}
        <button data-act="ibBuy" ${can('card')&&s.deck.length?'':'disabled'}>📜 Progress card<small>${fmt(COST.card)}</small></button></div></div>`;
      c+=`<div class="ibsec"><h3>Trade with the bank – give:</h3><div class="ibrow">${RES.map(k=>{const n=rate(s,pid,k); return `<button class="ibrb ${ui.bank===k?'sel':''}" data-act="ibBG" data-k="${k}" ${h[k]>=n?'':'disabled'}>${n}${RINFO[k].i}</button>`;}).join('')}</div>
        ${ui.bank?`<h3 style="margin-top:8px">…and get 1:</h3><div class="ibrow">${RES.filter(k=>k!==ui.bank).map(k=>`<button class="ibrb" data-act="ibBank" data-k="${k}">${RINFO[k].i}</button>`).join('')}</div>`:''}</div>`;
      if(s.offer) c+=`<div class="ibsec" style="border:2px solid var(--gold)"><h3>Your offer: ${fmt(s.offer.give)} for ${fmt(s.offer.get)}</h3><div class="muted">Waiting for someone to accept…${(s.offer.no||[]).length?` No: ${s.offer.no.map(p=>esc(nameOf(r,p))).join(', ')}`:''}</div><button class="ghost" data-act="ibCancelOffer" style="margin-top:6px">Cancel offer</button></div>`;
      else { const st=(o,nm,lim)=>`<div class="ibstep">${RES.map(k=>`<div>${RINFO[k].i}<b>${o[k]||0}</b><button data-act="${nm}" data-k="${k}" data-d="-1">−</button><button data-act="${nm}" data-k="${k}" data-d="1" ${lim&&(o[k]||0)>=h[k]?'disabled':''}>+</button></div>`).join('')}</div>`;
        c+=`<div class="ibsec"><h3>Offer to players – you give:</h3>${st(ui.give,'ibOG',true)}<h3 style="margin-top:8px">you want:</h3>${st(ui.get,'ibOW',false)}<button class="big ghost" data-act="ibOffer" ${tot(ui.give)&&tot(ui.get)?'':'disabled'}>🤝 Offer trade</button></div>`; }
      endBtn=`<button class="big" data-act="ibEnd" style="background:#2fae4e;color:#fff">✓ End turn</button>`;
    }
    if(!myTurn&&s.offer&&s.phase==='main'){ const ok=has(h,s.offer.get), said=(s.offer.no||[]).includes(pid);
      c+=`<div class="ibsec" style="border:2px solid var(--gold)"><h3>🤝 ${esc(nameOf(r,cur))} offers ${fmt(s.offer.give)}<br>and wants ${fmt(s.offer.get)}</h3><div class="ibrow"><button data-act="ibAccept" ${ok?'':'disabled'}>Accept</button><button class="ghost" data-act="ibDecline" ${said?'disabled':''}>${said?'Declined':'No thanks'}</button></div>${ok?'':'<div class="muted">You don\'t have enough to accept.</div>'}</div>`; }
    if(!myTurn&&!small) small=s.phase==='main'?'Trade offers appear here':'';
  }
  // progress cards
  const cards=s.dev[pid];
  if(cards.length){
    const kinds=[...new Set(cards)];
    c+=`<div class="ibsec"><h3>Your progress cards</h3>${kinds.map(k=>{ const n=cards.filter(x=>x===k).length, pl=playable(r,pid,k);
      let extra='';
      if(ui.pick&&ui.pick.card===k){ const need=k==='plenty'?2:1, sel=ui.pick.sel;
        extra=`<div style="width:100%"><div class="muted">Pick ${need===2?'2 resources (same twice is fine)':'a resource'}: ${fmt(sel.reduce((o,x)=>(o[x]=(o[x]||0)+1,o),{}))}</div><div class="ibrow">${RES.map(x=>`<button class="ibrb" data-act="ibPR" data-k="${x}" ${sel.length>=need?'disabled':''}>${RINFO[x].i}</button>`).join('')}</div>
          <div class="ibrow" style="margin-top:6px"><button data-act="ibPlayPick" ${sel.length===need?'':'disabled'}>Play</button><button class="ghost" data-act="ibPickX">Back</button></div></div>`; }
      return `<div class="ibcard" style="flex-wrap:wrap"><span style="font-size:28px">${CARDS[k].i}</span><div><b>${CARDS[k].n}${n>1?` ×${n}`:''}</b>${CARDS[k].d}</div>${k!=='monument'&&!extra?`<button data-act="ibPlay" data-k="${k}" ${pl?'':'disabled'}>Play</button>`:''}${extra}</div>`; }).join('')}
      ${s.fresh.length&&myTurn?'<div class="muted">Cards bought this turn can be played from your next turn.</div>':''}</div>`;
  }
  return {small,controls:c+endBtn};
}

/* ---------- clicks (return true when handled) ---------- */
export function click(el,{act,render,room,pid}){
  const a=el.dataset.act, k=el.dataset.k, d=+el.dataset.d;
  const bump=(o,lim)=>{ o[k]=Math.max(0,(o[k]||0)+d); if(lim!=null) o[k]=Math.min(o[k],lim); if(!o[k]) delete o[k]; render(); };
  const s=room&&room.s, h=s&&s.hand&&s.hand[pid];
  switch(a){
    // tablet (acts as the player whose turn it is)
    case 'ibVert': act({type:'ibVert',v:+el.dataset.v},true); return true;
    case 'ibEdge': act({type:'ibEdge',e:+el.dataset.e},true); return true;
    case 'ibHex': act({type:'ibHex',h:+el.dataset.h},true); return true;
    case 'ibSteal': act({type:'ibSteal',p:el.dataset.p},true); return true;
    case 'ibCancel': act({type:'ibMode',mode:null},true); return true;
    // phone
    case 'ibRoll': if(navigator.vibrate) try{navigator.vibrate(60);}catch{} act({type:'ibRoll'}); return true;
    case 'ibMode': act({type:'ibMode',mode:el.dataset.m||null}); return true;
    case 'ibBuy': act({type:'ibBuy'}); return true;
    case 'ibEnd': ui.give={}; ui.get={}; act({type:'ibEnd'}); return true;
    case 'ibBG': ui.bank=ui.bank===k?null:k; render(); return true;
    case 'ibBank': act({type:'ibBank',give:ui.bank,get:k}).then(ok=>{ if(ok){ ui.bank=null; render(); } }); return true;
    case 'ibOG': bump(ui.give,h?h[k]:0); return true;
    case 'ibOW': bump(ui.get); return true;
    case 'ibOffer': act({type:'ibOffer',give:ui.give,get:ui.get}).then(ok=>{ if(ok){ ui.give={}; ui.get={}; } }); return true;
    case 'ibCancelOffer': act({type:'ibCancelOffer'}); return true;
    case 'ibAccept': act({type:'ibAccept'}); return true;
    case 'ibDecline': act({type:'ibDecline'}); return true;
    case 'ibDS': bump(ui.disc,h?h[k]:0); return true;
    case 'ibDiscard': act({type:'ibDiscard',give:ui.disc}).then(ok=>{ if(ok) ui.disc={}; }); return true;
    case 'ibPlay': if(k==='plenty'||k==='hoard'){ ui.pick={card:k,sel:[]}; render(); } else act({type:'ibPlay',card:k}); return true;
    case 'ibPR': if(ui.pick){ ui.pick.sel.push(k); render(); } return true;
    case 'ibPickX': ui.pick=null; render(); return true;
    case 'ibPlayPick': if(ui.pick){ const p=ui.pick; act({type:'ibPlay',card:p.card,res:p.sel}).then(ok=>{ if(ok){ ui.pick=null; render(); } }); } return true;
  }
  return false;
}

export const RULES=[
  'The island has 19 land hexes: 🌲 Forest (timber), 🧱 Clay pits (clay), 🐑 Pasture (wool), 🌾 Fields (grain), 🪨 Mountains (stone) and the 🏜️ Dunes (nothing). Each has a number.',
  '<b>Setup:</b> each player places a village on a corner and a road next to it, in order – then again in reverse order. Your second village gives you one of each resource around it. Villages must be at least 2 roads apart.',
  '<b>Your turn:</b> tap <b>Roll</b> on your phone. Every hex showing that number pays its resource to each village touching it (1 card) and each town (2 cards). Big numbers to look for: 6 and 8 (red) roll most often.',
  '<b>Build</b> on your phone, then tap the glowing spot on the tablet: 🛤️ Road = 🌲🧱 · 🏠 Village = 🌲🧱🐑🌾 (1 point) · 🏰 Town = upgrade a village for 🌾🌾🪨🪨🪨 (2 points) · 📜 Progress card = 🐑🌾🪨.',
  'Roads must join your own roads or buildings. New villages must touch your own road.',
  '<b>Trade:</b> with the bank 4 of one kind for 1 of anything. A village or town on a harbour improves that: 3:1 for any, or 2:1 for the pictured resource. Or offer a trade to everyone on your phone – the first player to tap Accept gets it.',
  '<b>Rolling 7:</b> nobody collects. Anyone holding more than 7 cards discards half (on their phone). Then the roller moves the 🥷 <b>bandit</b> to any other hex (tap it on the tablet) and steals a random card from a player with a building there. The bandit\'s hex produces nothing until it moves.',
  '<b>Progress cards</b> (one per turn, not on the turn you buy it): 🛡️ Guard – move the bandit and steal (can be played before you roll) · 🏛️ Monument – secret +1 point · 🛤️ Roadworks – 2 free roads · 🎁 Bumper Harvest – take 2 resources · 💰 Hoard – everyone gives you all of one resource.',
  '<b>Longest Road</b> (+2): first to a continuous road of 5+, taken by anyone who beats it. <b>Strongest Guard</b> (+2): first to play 3 Guards, taken by anyone who plays more.',
  'Limits: 15 roads, 5 villages, 4 towns each. First player to reach <b>10 points</b> on their own turn wins!'
];
