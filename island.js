// Island Builders – a hex-island trading & building game for board.html
// Tablet = the island board, phones = each player's hand / controller.
// State lives in room.s (Firebase rooms/b_<code>). All moves go through apply().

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
      need('roll'); if(checkWin(r,pid)) return r; const d1=roll6(), d2=roll6(), t=d1+d2; s.dice=[d1,d2];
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
.ibstage{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.ibsvg{display:block;touch-action:manipulation}
.ibsvg .spot{fill:#fff;stroke:#f5c542;stroke-width:.08;animation:ibp 1s infinite;pointer-events:none}
.ibsvg .hit{fill:transparent;cursor:pointer}
.ibsvg .hexsel{stroke:#fff;stroke-width:.12;animation:ibs 1s infinite;cursor:pointer}
@keyframes ibs{50%{stroke-opacity:.15}}
@keyframes ibp{50%{opacity:.4}}
.ibside{display:flex;flex-direction:column;gap:8px;width:300px;max-width:100%}
.ibbox{background:rgba(0,0,0,.25);border-radius:14px;padding:10px 12px;font-size:15px}
.ibbox h3{margin:0 0 6px;font-size:15px;opacity:.85}
.ibscore{width:100%;border-collapse:collapse;font-size:15px}
.ibscore td{padding:4px 3px;text-align:center}.ibscore td:nth-child(2){text-align:left;font-weight:700}
.ibscore tr.cur{background:rgba(245,197,66,.18)}
.ibdice{display:flex;gap:8px;justify-content:center}
.ibdie{font-size:64px;line-height:1;background:#fff;color:#222;border-radius:12px;width:72px;height:72px;display:flex;align-items:center;justify-content:center}
.ibcost div{display:flex;justify-content:space-between;padding:2px 0}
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
const DIE=['','⚀','⚁','⚂','⚃','⚄','⚅'];
function house(x,y,t,col){ const k=t===2?.3:.22;
  if(t===1) return `<path d="M${x-k} ${y+k*.8}V${y-k*.15}L${x} ${y-k}L${x+k} ${y-k*.15}V${y+k*.8}Z" fill="${col}" stroke="#1a1a1a" stroke-width=".05"/>`;
  return `<path d="M${x-k} ${y+k*.7}V${y-k*.2}H${x-k*.1}V${y-k*.55}L${x+k*.4} ${y-k}L${x+k} ${y-k*.55}V${y+k*.7}Z" fill="${col}" stroke="#1a1a1a" stroke-width=".05"/><rect x="${x-k*.65}" y="${y+k*.05}" width="${k*.35}" height="${k*.4}" fill="#1a1a1a" opacity=".55"/>`; }
export function view(r,bs){
  const s=N(r), sp=spots(r), cur=r.order[r.turn], playing=r.status==='playing';
  let g='';
  // sea + ports
  g+=`<polygon points="${[0,1,2,3,4,5].map(k=>{const a=Math.PI/180*(60*k);return `${Math.cos(a)*5.25},${Math.sin(a)*5.25}`;}).join(' ')}" fill="#1f63ad" stroke="#174b85" stroke-width=".12"/>`;
  PORT_EDGES.forEach((e,i)=>{ const E=EDGE[e], A=VERT[E.a], B=VERT[E.b], mx=(A.x+B.x)/2, my=(A.y+B.y)/2, L=Math.hypot(mx,my), px=mx+mx/L*.62, py=my+my/L*.62, t=s.ports[i];
    g+=`<line x1="${A.x}" y1="${A.y}" x2="${px}" y2="${py}" stroke="#c9a36b" stroke-width=".09"/><line x1="${B.x}" y1="${B.y}" x2="${px}" y2="${py}" stroke="#c9a36b" stroke-width=".09"/>
      <circle cx="${px}" cy="${py}" r=".36" fill="#fff" stroke="#c9a36b" stroke-width=".05"/>
      ${t==='3'?`<text x="${px}" y="${py+.11}" font-size=".3" text-anchor="middle" font-weight="900" fill="#1f63ad">3:1</text>`
        :`<text x="${px}" y="${py-.02}" font-size=".26" text-anchor="middle">${RINFO[t].i}</text><text x="${px}" y="${py+.25}" font-size=".2" text-anchor="middle" font-weight="900" fill="#1f63ad">2:1</text>`}`; });
  // hexes
  HEX.forEach((h,i)=>{ const H=s.hex[i]; if(!H) return; const pts=h.v.map(v=>`${h.x+(VERT[v].x-h.x)*.96},${h.y+(VERT[v].y-h.y)*.96}`).join(' ');
    const sel=sp.h.includes(i);
    g+=`<polygon points="${pts}" fill="${RINFO[H.t].c}" stroke="${sel?'#f5c542':'#f3e3b5'}" stroke-width="${sel?'.09':'.05'}" ${sel?`class="hexsel" data-act="ibHex" data-h="${i}"`:''}/>`;
    g+=`<text x="${h.x}" y="${h.y-.28}" font-size=".52" text-anchor="middle" pointer-events="none">${RINFO[H.t].i}</text>`;
    if(H.n){ const red=H.n===6||H.n===8, pips=6-Math.abs(7-H.n);
      g+=`<circle cx="${h.x}" cy="${h.y+.3}" r=".33" fill="#f7ecd0" stroke="#5b4a2a" stroke-width=".03" pointer-events="none"/><text x="${h.x}" y="${h.y+.39}" font-size="${red?.32:.28}" text-anchor="middle" font-weight="900" fill="${red?'#c4161c':'#222'}" pointer-events="none">${H.n}</text>`;
      for(let k=0;k<pips;k++) g+=`<circle cx="${h.x+(k-(pips-1)/2)*.075}" cy="${h.y+.52}" r=".025" fill="${red?'#c4161c':'#222'}" pointer-events="none"/>`; }
    if(sel) g+=`<polygon points="${pts}" fill="transparent" data-act="ibHex" data-h="${i}" style="cursor:pointer"/>`;
  });
  // bandit
  { const h=HEX[s.bandit]; if(h){ const x=h.x+.48, y=h.y+.1; g+=`<g pointer-events="none"><ellipse cx="${x}" cy="${y+.3}" rx=".2" ry=".07" fill="rgba(0,0,0,.35)"/><path d="M${x-.17} ${y+.3}Q${x-.17} ${y-.05} ${x} ${y-.08}Q${x+.17} ${y-.05} ${x+.17} ${y+.3}Z" fill="#222" stroke="#fff" stroke-width=".03"/><circle cx="${x}" cy="${y-.2}" r=".13" fill="#222" stroke="#fff" stroke-width=".03"/></g>`; } }
  // roads
  Object.entries(s.e).forEach(([k,p])=>{ const E=EDGE[+k.slice(1)], A=VERT[E.a], B=VERT[E.b], c=colorOf(r,p);
    const x1=A.x+(B.x-A.x)*.17, y1=A.y+(B.y-A.y)*.17, x2=B.x+(A.x-B.x)*.17, y2=B.y+(A.y-B.y)*.17;
    g+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1a1a1a" stroke-width=".2" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width=".12" stroke-linecap="round"/>`; });
  // buildings
  Object.entries(s.v).forEach(([k,b])=>{ const V=VERT[+k.slice(1)]; g+=house(V.x,V.y,b.t,colorOf(r,b.p)); });
  // tap spots
  sp.e.forEach(e=>{ const E=EDGE[e], A=VERT[E.a], B=VERT[E.b], x=(A.x+B.x)/2, y=(A.y+B.y)/2;
    g+=`<circle class="spot" cx="${x}" cy="${y}" r=".17"/><circle class="hit" cx="${x}" cy="${y}" r=".32" data-act="ibEdge" data-e="${e}"/>`; });
  sp.v.forEach(v=>{ const V=VERT[v]; g+=`<circle class="spot" cx="${V.x}" cy="${V.y}" r="${s.mode==='town'?.3:.16}" ${s.mode==='town'?'fill-opacity=".35"':''}/><circle class="hit" cx="${V.x}" cy="${V.y}" r=".36" data-act="ibVert" data-v="${v}"/>`; });
  const size=Math.round(bs*1.05);
  const svg=`<svg class="ibsvg" viewBox="-5.4 -4.75 10.8 9.5" width="${size}" height="${Math.round(size*9.5/10.8)}">${g}</svg>`;

  // side panel
  let side='';
  if(s.dice) side+=`<div class="ibdice">${s.dice.map(d=>`<div class="ibdie">${DIE[d]}</div>`).join('')}</div>`;
  if(playing&&s.phase==='main'&&s.mode) side+=`<div class="ibbox" style="text-align:center"><b>${s.freeRoads?`Free roads: ${s.freeRoads}`:`Building: ${s.mode}`}</b><br><button class="ghost" style="margin-top:6px" data-act="ibCancel">Cancel</button></div>`;
  if(playing&&s.phase==='steal') side+=`<div class="ibbox" style="text-align:center"><h3>${esc(nameOf(r,cur))}, steal from:</h3><div class="row">${(s.victims||[]).map(p=>`<button data-act="ibSteal" data-p="${p}" style="background:${colorOf(r,p)};color:#fff">${esc(nameOf(r,p))}</button>`).join('')}</div></div>`;
  if(playing&&s.phase==='discard') side+=`<div class="ibbox"><h3>Discarding…</h3>${Object.keys(s.disc).map(p=>`${esc(nameOf(r,p))}: ${s.disc[p]}`).join('<br>')}</div>`;
  if(playing&&s.offer) side+=`<div class="ibbox" style="border:2px solid var(--gold)"><h3>🤝 Trade offer</h3><b>${esc(nameOf(r,cur))}</b> gives ${fmt(s.offer.give)}<br>wants ${fmt(s.offer.get)}<div class="muted">Accept on your phone${(s.offer.no||[]).length?` · No: ${s.offer.no.map(p=>esc(nameOf(r,p))).join(', ')}`:''}</div></div>`;
  const rl=s.roadLen||{};
  side+=`<div class="ibbox"><table class="ibscore"><tr class="muted"><td></td><td></td><td title="points">⭐</td><td title="cards">🃏</td><td title="progress cards">📜</td><td title="longest road">🛤️</td><td title="guards">🛡️</td></tr>
    ${r.order.map((p,i)=>`<tr class="${playing&&i===r.turn?'cur':''}"><td><span class="dot" style="display:inline-block;background:${colorOf(r,p)}"></span></td><td>${esc(nameOf(r,p))}</td><td><b>${r.status==='over'?vp(r,p):pubVP(r,p)}</b></td><td>${tot(s.hand[p])}</td><td>${s.dev[p].length}</td><td style="${s.longest===p?'color:var(--gold);font-weight:900':''}">${rl[p]||0}</td><td style="${s.army===p?'color:var(--gold);font-weight:900':''}">${s.knights[p]}</td></tr>`).join('')}</table>
    <div class="muted" style="margin-top:4px">Gold = holds Longest Road / Strongest Guard (+2 each). 10 points wins.</div></div>`;
  side+=`<div class="ibbox ibcost"><h3>Building costs</h3><div><span>🛤️ Road (0 pts)</span><span>${fmt(COST.road)}</span></div><div><span>🏠 Village (1)</span><span>${fmt(COST.village)}</span></div><div><span>🏰 Town (2)</span><span>${fmt(COST.town)}</span></div><div><span>📜 Progress card</span><span>${fmt(COST.card)}</span></div></div>`;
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
