// World Conquest – a dice-and-armies map game for board.html (own world, own names).
// Tablet = the world map (tap lands to place, attack, move), phones = each player's cards and controls.
// State lives in room.s (Firebase rooms/b_<code>). Every move goes through apply().

export const META={name:'World Conquest',blurb:'Six made-up continents, 35 lands. Place troops, attack with dice, capture whole continents for bonus troops. Last one standing wins.',min:2,max:4};
const COLORS=['#e23b3b','#2fae4e','#f2c230','#2f74e0'];
const TXT=['#fff','#fff','#2a2000','#fff'];

/* ---------- the world ---------- */
const GRID=[
'................................',
'..aaad.........fffjj............',
'.aaaaddd.....iifffjjjg...mpppp..',
'.eeedddbb...iiilljjjggg.qmpppnn.',
'..eeeddbb...iiillljjgggqqmmpnn..',
'..eecccb.....illlkkkggg.qrrrnnn.',
'...eccc.......hhhkkkkg...rrrnnn.',
'....cc.........hhkkkk....rooon..',
'...............hh.k......oooo...',
'...ss..........yy...............',
'..wwsss.......yyyyCC.....FFF....',
'.wwxxsuu.....ByyyCCCC....FF..GG.',
'.wwwxxuuu...BBBDDDCCCz......GGG.',
'..vvxxuuu...BBDDDEEEzzz.........',
'..vvvttu.....BDDDDEEEz..HHH.....',
'...vtttt......DDAAEEE...HHH.....',
'....ttt........AAAAE.........III',
'.....t..........AAA.........III.',
'................................'];
export const REGIONS=[
  {n:'Frostmark',b:3,c:'#d9ecf5',lx:4.5,ly:-0.4},
  {n:'Highcrown',b:5,c:'#c4ad8c',lx:17,ly:-0.4},
  {n:'Jadewind',b:4,c:'#9fd6a9',lx:27.5,ly:0.6},
  {n:'Verdania',b:3,c:'#78b862',lx:4.5,ly:18.4},
  {n:'Sunscorch',b:4,c:'#ecc97c',lx:17,ly:18.4},
  {n:'Coral Isles',b:2,c:'#f4b48e',lx:28,ly:18.4}];
// nudge a few crowded name labels [dx,dy]
const NUDGE={m:[-.7,0],p:[1,0],q:[-.3,0]};
// key letter in GRID, name, region
const TDEF=[
  ['a','Icefang',0],['b','Glacier Bay',0],['c','Rimeholt',0],['d','Whitepeak',0],['e','Snowmere',0],
  ['f',"Eagle's Rest",1],['g','Kingsreach',1],['h','Greycliff',1],['i','Stonegate',1],['j','Thundercrag',1],['k','Copperhill',1],['l','Ironhold',1],
  ['m','Dragonback',2],['n','Pearl Bay',2],['o','Jade Valley',2],['p','Lotus Coast',2],['q','Silk Pass',2],['r','Moonwell',2],
  ['s','Oakshade',3],['t','Thornwood',3],['u','Elmbrook',3],['v','Willow Marsh',3],['w','Mossy Fen',3],['x','Fernwood',3],
  ['y','Oasis Gate',4],['z','Mirage Flats',4],['A','Sun Temple',4],['B','Dune Sea',4],['C','Sandspire',4],['D','Scorpion Pass',4],['E','Redrock',4],
  ['F','Palm Key',5],['G','Lagoon',5],['H','Shellbeach',5],['I','Volcano Isle',5]];
// sea routes (dashed lines); 'a'-'n' wraps around the edge of the world
const LANES=[['b','i'],['c','s'],['u','B'],['o','F'],['z','H'],['F','G'],['F','H'],['G','I'],['H','I'],['a','n']];
const WRAP=['a','n'];

const S3=Math.sqrt(3);
const cx=(c,r)=>S3*(c+(r&1)*.5), cy=(c,r)=>1.5*r;
// neighbour of cell (c,r) in direction k (0=E,1=SE,2=SW,3=W,4=NW,5=NE) – matches hex edge k
const step=(c,r,k)=>{ const o=r&1;
  return [[c+1,r],[c+o,r+1],[c+o-1,r+1],[c-1,r],[c+o-1,r-1],[c+o,r-1]][k]; };
const corner=(x,y,k)=>{ const a=Math.PI/180*(60*k-30); return [x+Math.cos(a),y+Math.sin(a)]; };
const rd=v=>Math.round(v*100)/100;
export const T=TDEF.map(([k,n,reg])=>({k,n,reg,cells:[],adj:[]}));
export const NT=T.length;
const IDX={}; T.forEach((t,i)=>IDX[t.k]=i);
const at=(c,r)=>{ const ch=(GRID[r]||'')[c]; return ch&&ch!=='.'?IDX[ch]:undefined; };
GRID.forEach((row,r)=>[...row].forEach((ch,c)=>{ if(ch!=='.') T[IDX[ch]].cells.push([c,r]); }));
T.forEach((t,i)=>{
  const adj=new Set(); let inner='', coast='', fill='';
  t.cells.forEach(([c,r])=>{ const x=cx(c,r), y=cy(c,r);
    fill+='M'+[0,1,2,3,4,5].map(k=>corner(x,y,k).map(rd).join(' ')).join('L')+'Z';
    for(let k=0;k<6;k++){ const [nc,nr]=step(c,r,k), j=at(nc,nr); if(j===i) continue;
      const [x1,y1]=corner(x,y,k), [x2,y2]=corner(x,y,k+1), seg=`M${rd(x1)} ${rd(y1)}L${rd(x2)} ${rd(y2)}`;
      if(j===undefined||T[j].reg!==t.reg) coast+=seg; else inner+=seg;
      if(j!==undefined) adj.add(j); } });
  const mx=t.cells.reduce((a,[c,r])=>a+cx(c,r),0)/t.cells.length, my=t.cells.reduce((a,[c,r])=>a+cy(c,r),0)/t.cells.length;
  let best=t.cells[0], bd=1e9; t.cells.forEach(([c,r])=>{ const d=Math.hypot(cx(c,r)-mx,cy(c,r)-my); if(d<bd){bd=d;best=[c,r];} });
  Object.assign(t,{adjSet:adj,fill,inner,coast,x:cx(...best),y:cy(...best)}); });
LANES.forEach(([a,b])=>{ T[IDX[a]].adjSet.add(IDX[b]); T[IDX[b]].adjSet.add(IDX[a]); });
T.forEach(t=>{ t.adj=[...t.adjSet].sort((a,b)=>a-b); t.out=t.coast+t.inner; });
export const REG_T=REGIONS.map((_,g)=>T.map((t,i)=>t.reg===g?i:-1).filter(i=>i>=0));
// borders (outline of every territory) as full paths for highlighting
T.forEach((t,i)=>{ let p=''; t.cells.forEach(([c,r])=>{ const x=cx(c,r), y=cy(c,r); for(let k=0;k<6;k++){ const [nc,nr]=step(c,r,k); if(at(nc,nr)===i) continue; const [x1,y1]=corner(x,y,k), [x2,y2]=corner(x,y,k+1); p+=`M${rd(x1)} ${rd(y1)}L${rd(x2)} ${rd(y2)}`; } }); t.edge=p; });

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
export const QUICK=24;
const START={2:32,3:28,4:24};

export function N(r){ const s=r.s=r.s||{};
  s.own=s.own||[]; s.tr=s.tr||[]; s.hand=s.hand||{}; s.deck=s.deck||[]; s.used=s.used||[]; s.out=s.out||{};
  if(s.from==null) s.from=-1; if(s.to==null) s.to=-1; s.trades=s.trades||0; s.left=s.left||0; s.amt=s.amt==null?1:s.amt;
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
  // spread each player's remaining starting troops, mostly on lands that face an enemy
  r.order.forEach(p=>{ let left=START[n]-landsOf(r,p); const mine=T.map((_,i)=>i).filter(i=>s.own[i]===p);
    while(left>0){ const front=mine.filter(i=>enemyAdj(s,i).length), pool=front.length&&Math.random()<.8?front:mine;
      s.tr[pool[Math.floor(Math.random()*pool.length)]]++; left--; } });
  s.deck=shuffle(Array.from({length:NCARDS},(_,i)=>i)); s.used=[]; s.hand={}; s.out={}; s.trades=0; s.amt=1;
  N(r); r.turn=0; startTurn(r,true);
  addLog(r,`Lands dealt at random. Goal: ${goalOf(r)==='quick'?`hold ${QUICK} lands at the end of your turn`:'conquer the whole world'}.`);
}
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
function phaseMsg(s){ return {reinforce:'Place your new troops first',attack:'You are attacking now',move:'Choose how many troops move in first',fortify:'Make your end-of-turn move'}[s.phase]||'Not now'; }
const okT=t=>Number.isInteger(t)&&t>=0&&t<NT;

/* ---------- moves ---------- */
export function apply(r,pid,a){
  if(a.type==='cqGoal'){ if(r.status==='playing') throw new Error('Finish this game first'); r.cqGoal=a.goal==='quick'?'quick':'world'; return r; }
  if(r.status!=='playing') throw new Error('No game in progress');
  const s=N(r), cur=r.order[r.turn], me=nameOf(r,pid);
  if(pid!==cur) throw new Error(`It's ${nameOf(r,cur)}'s turn`);
  const need=ph=>{ if(s.phase!==ph) throw new Error(phaseMsg(s)); };
  const mine=t=>okT(t)&&s.own[t]===pid;
  switch(a.type){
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
      const def=s.own[t], stop=Math.max(1,Math.floor(+a.stop||1)), start=[s.tr[f],s.tr[t]];
      let lostA=0, lostD=0, rounds=0, used=0; const R=[];
      do{ const na=Math.min(3,s.tr[f]-1), nd=Math.min(2,s.tr[t]);
        const da=Array.from({length:na},roll6).sort((x,y)=>y-x), dd=Array.from({length:nd},roll6).sort((x,y)=>y-x);
        let la=0, ld=0; for(let k=0;k<Math.min(na,nd);k++){ if(da[k]>dd[k]){ s.tr[t]--; lostD++; ld++; } else { s.tr[f]--; lostA++; la++; } }
        R.push([da,dd,la,ld]);
        s.dice={a:da,d:dd,f,t}; used=na; rounds++;
      }while(a.blitz&&s.tr[t]>0&&s.tr[f]>Math.max(1,stop)&&rounds<200);
      s.natk=(s.natk||0)+1;
      const E=ev(s,{k:'at',p:pid,f,t,d:def,pre:start,R:R.length>40?[...R.slice(0,3),...R.slice(-37)]:R,cap:s.tr[t]>0?0:1});
      const head=`⚔️ ${me} ${T[f].n} → ${T[t].n} (${nameOf(r,def)})`;
      if(s.tr[t]>0){ addLog(r,a.blitz?`${head}: ${start[0]} vs ${start[1]}, lost ${lostA}, killed ${lostD}.`:`${head}: 🎲 ${s.dice.a.join(' ')} vs ${s.dice.d.join(' ')} – lost ${lostA}, killed ${lostD}.`);
        if(s.tr[f]<2){ s.from=-1; s.to=-1; } return r; }
      // captured
      s.own[t]=pid; s.conq=true; addLog(r,`🚩 ${me} captured ${T[t].n} from ${nameOf(r,def)}!${a.blitz?` (lost ${lostA})`:''}`);
      if(!landsOf(r,def)){ s.out[def]=true; E.out=1; const got=s.hand[def]||[]; s.hand[pid].push(...got); s.hand[def]=[];
        addLog(r,`💀 ${nameOf(r,def)} is out of the game!${got.length?` ${me} takes their ${got.length} card${got.length>1?'s':''}.`:''}`);
        if(r.order.every(p=>p===pid||s.out[p])){ s.tr[t]=s.tr[f]-1; s.tr[f]=1; win(r,pid); return r; } }
      const min=Math.min(used,s.tr[f]-1), max=s.tr[f]-1;
      if(max<=min){ s.tr[t]=max; s.tr[f]-=max; E.mv=max; afterMove(r,pid); }
      else { s.tr[t]=0; s.mv={f,t,min}; s.phase='move'; }
      return r; }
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
function afterMove(r,pid,f,t){ const s=r.s;
  if(f!=null){ s.from=s.tr[t]>=2&&enemyAdj(s,t).length?t:s.tr[f]>=2&&enemyAdj(s,f).length?f:-1; } else s.from=-1;
  s.to=-1;
  if(s.hand[pid].length>=6){ s.phase='reinforce'; s.back='attack'; s.left=0; addLog(r,`🃏 ${nameOf(r,pid)} has ${s.hand[pid].length} cards – trade now!`); } }

/* ---------- tablet / phone text ---------- */
export function hint(r){ const s=N(r), cur=r.order[r.turn];
  switch(s.phase){
    case 'reinforce': return s.hand[cur].length>=5?`${s.hand[cur].length} cards – trade a set on your phone first`:s.left?`Tap your lands to place ${s.left} troop${s.left>1?'s':''}`:'Trade cards on your phone';
    case 'attack': return s.from<0?'Tap your land to attack from – or End attacks':s.to<0?'Now tap an enemy land next to it (gold)':'Tap 🎲 Attack or ⚡ Blitz';
    case 'move': return `Captured! Choose how many troops move into ${T[s.mv.t].n}`;
    case 'fortify': return s.from<0?'End-of-turn move: tap a land to move troops from – or End turn':s.to<0?'Tap a gold land to move troops to':'Choose how many to move';
  } return ''; }
export function chip(r,p){ const s=N(r); if(r.status==='lobby'||!s.own.length) return `${r.players[p].wins||0} win${r.players[p].wins===1?'':'s'}`;
  if(s.out[p]) return '💀 out'; return `${landsOf(r,p)} lands · ${troopsOf(r,p)} troops · ${s.hand[p].length}🃏`; }
export function lobby(r){ const g=goalOf(r);
  return `<div class="panel" style="text-align:center"><h2>🌍 How long a game?</h2><div class="row">
    <button class="${g==='world'?'':'ghost'}" data-act="cqGoal" data-g="world">Whole world<br><small>conquer all 35 lands</small></button>
    <button class="${g==='quick'?'':'ghost'}" data-act="cqGoal" data-g="quick">Quick game<br><small>hold ${QUICK} lands at the end of your turn</small></button></div></div>`; }

/* ---------- styles ---------- */
if(typeof document!=='undefined'&&!document.getElementById('cqcss')){ const st=document.createElement('style'); st.id='cqcss'; st.textContent=`
.cqstage{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.cqsvg{display:block;touch-action:manipulation;border-radius:18px;box-shadow:0 0 0 5px #6b4a22,0 0 0 8px #3a260f,0 10px 26px rgba(0,0,0,.55);max-width:100%;height:auto}
.cqsvg .land{cursor:pointer}
.cqsvg .glowT{animation:cqp 1s infinite}
@keyframes cqp{50%{stroke-opacity:.35;stroke-width:.14}}
.cqsvg text{pointer-events:none;font-family:Nunito,system-ui,sans-serif}
.cqsvg .lane{stroke:#fff;stroke-width:.13;stroke-dasharray:.35 .3;opacity:.8;fill:none;animation:cqlane 4s linear infinite}
@keyframes cqlane{to{stroke-dashoffset:-2.6}}
.cqsvg .cqflow{stroke-dasharray:.6 .25;animation:cqflow 1s linear infinite}
@keyframes cqflow{to{stroke-dashoffset:-.85}}
.cqwave{animation:cqwave 5s ease-in-out infinite}
@keyframes cqwave{0%,100%{transform:translateX(-.25px);opacity:.25}50%{transform:translateX(.25px);opacity:.75}}
.cqship{animation:cqship 3.2s ease-in-out infinite}
@keyframes cqship{0%,100%{transform:translateY(-.06px) rotate(-4deg)}50%{transform:translateY(.1px) rotate(4deg)}}
.cqsmoke{animation:cqsmoke 3s ease-out infinite}
@keyframes cqsmoke{0%{transform:translateY(.1px);opacity:.3}50%{opacity:1}100%{transform:translateY(-.3px);opacity:0}}
.cqside{display:flex;flex-direction:column;gap:8px;width:250px;max-width:100%}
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
@media (prefers-reduced-motion:reduce){.cqwave,.cqship,.cqsmoke,.cqsvg .lane,.cqsvg .cqflow{animation:none}}
`; document.head.appendChild(st); }

/* ---------- tablet view ---------- */
const mix=(a,b,k)=>{ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); const A=p(a),B=p(b); return '#'+A.map((v,i)=>Math.round(v*(1-k)+B[i]*k).toString(16).padStart(2,'0')).join(''); };
const VB=(()=>{ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; T.forEach(t=>t.cells.forEach(([c,r])=>{ x0=Math.min(x0,cx(c,r)); x1=Math.max(x1,cx(c,r)); y0=Math.min(y0,cy(c,r)); y1=Math.max(y1,cy(c,r)); }));
  return [x0-3.4,y0-2.6,x1-x0+6.8,y1-y0+5.2]; })();
const hash=(i,k)=>{ let h=(i*374761393+k*668265263)>>>0; h=(h^(h>>>13))*1274126177>>>0; return (h&0xffff)/0xffff; };
// smooth coastlines: chain the sea-facing hex edges into loops and round them off (Chaikin)
const COAST=(()=>{ const key=(x,y)=>Math.round(x*100)+','+Math.round(y*100), segs=new Map();
  T.forEach(t=>t.cells.forEach(([c,r])=>{ const x=cx(c,r), y=cy(c,r);
    for(let k=0;k<6;k++){ const [nc,nr]=step(c,r,k); if(at(nc,nr)!==undefined) continue; const a=corner(x,y,k), b=corner(x,y,k+1); segs.set(key(...a),[a,b]); } }));
  const out=[];
  while(segs.size){ const [k0,[a,b]]=segs.entries().next().value; segs.delete(k0); const pts=[a]; let cur=b;
    for(let g=0;g<5000;g++){ const k=key(...cur); if(k===k0) break; const sg=segs.get(k); if(!sg) break; segs.delete(k); pts.push(cur); cur=sg[1]; }
    let p=pts; for(let i=0;i<3;i++){ const q=[]; p.forEach((u,j)=>{ const v=p[(j+1)%p.length]; q.push([u[0]*.75+v[0]*.25,u[1]*.75+v[1]*.25],[u[0]*.25+v[0]*.75,u[1]*.25+v[1]*.75]); }); p=q; }
    out.push('M'+p.map(([x,y])=>rd(x)+' '+rd(y)).join('L')+'Z'); }
  return out.join(''); })();
// borders between two continents that touch over land
T.forEach((t,i)=>{ let p=''; t.cells.forEach(([c,r])=>{ const x=cx(c,r), y=cy(c,r); for(let k=0;k<6;k++){ const [nc,nr]=step(c,r,k), j=at(nc,nr); if(j===undefined||T[j].reg===t.reg||j<i) continue; const [x1,y1]=corner(x,y,k), [x2,y2]=corner(x,y,k+1); p+=`M${rd(x1)} ${rd(y1)}L${rd(x2)} ${rd(y2)}`; } }); t.rb=p; });
// little terrain pictures (own drawings), one family per continent + a landmark on some lands
const SYMS={
  mount:'<path d="M-.6 .34L-.14 -.42L.08 -.1L.24 -.3L.6 .34Z" fill="#8b7559"/><path d="M-.14 -.42L.02 -.16L-.12 .34H-.6Z" fill="#a6916f"/><path d="M-.14 -.42L-.27 -.2L-.17 -.23L-.1 -.15L-.02 -.24Z" fill="#fff"/><path d="M.24 -.3L.33 -.14L.26 -.16L.2 -.12L.17 -.18Z" fill="#fff"/>',
  snow:'<path d="M-.6 .34L-.12 -.44L.1 -.12L.26 -.3L.6 .34Z" fill="#cfdde6"/><path d="M-.12 -.44L.04 -.18L-.1 .34H-.6Z" fill="#f4f9fc"/><path d="M-.12 -.44L.1 -.12L.26 -.3L.6 .34H.1Z" fill="#a9bfcc" opacity=".6"/>',
  pine:'<rect x="-.05" y=".22" width=".1" height=".16" fill="#6b4a2a"/><path d="M0 -.52L.26 -.12H.13L.34 .24H-.34L-.13 -.12H-.26Z" fill="#2e6a3c"/><path d="M0 -.52L-.26 -.12H-.13L-.34 .24H0Z" fill="#3d8450"/>',
  snowpine:'<rect x="-.05" y=".22" width=".1" height=".16" fill="#6b4a2a"/><path d="M0 -.52L.26 -.12H.13L.34 .24H-.34L-.13 -.12H-.26Z" fill="#3c6f5a"/><path d="M0 -.52L.12 -.33L0 -.37L-.12 -.33Z M-.13 -.12L.13 -.12L.2 -.02L0 -.06L-.2 -.02Z" fill="#fff"/>',
  tree:'<rect x="-.05" y=".05" width=".1" height=".32" fill="#6b4a2a"/><circle cy="-.1" r=".3" fill="#3f8f45"/><circle cx="-.1" cy="-.2" r=".13" fill="#68b665"/>',
  hill:'<path d="M-.6 .3Q-.22 -.32 .14 .3Z" fill="#5f9e5c"/><path d="M-.12 .3Q.24 -.14 .6 .3Z" fill="#78b46a"/><path d="M-.38 .02Q-.24 -.1 -.12 0" stroke="#8fcb80" stroke-width=".05" fill="none"/>',
  bamboo:'<g stroke="#4e9a52" stroke-width=".08"><path d="M-.18 .36V-.4M0 .36V-.5M.18 .36V-.34"/></g><g stroke="#2d6b34" stroke-width=".03"><path d="M-.22 0h.08M-.04 -.2h.08M.14 .05h.08M-.04 .15h.08"/></g><path d="M0 -.3l.25 -.12M-.18 -.15l-.22 -.1M.18 -.2l.2 -.15" stroke="#6cba5f" stroke-width=".06"/>',
  dune:'<path d="M-.6 .28Q-.18 -.2 .26 .28Z" fill="#d6a24a"/><path d="M-.18 -.04Q-.02 .1 .02 .28H.26Q-.04 -.12 -.18 -.04Z" fill="#b9853a"/><path d="M0 .3Q.3 .02 .6 .3Z" fill="#c89340"/>',
  cactus:'<path d="M-.07 .36V-.34a.07 .07 0 0 1 .14 0V.36Z M.07 -.02h.12V-.2a.05 .05 0 0 1 .1 0V.02q0 .08-.08 .08H.07Z M-.07 .1h-.12q-.08 0-.08-.08V-.12a.05 .05 0 0 1 .1 0V0h.1Z" fill="#3e8a48"/>',
  palm:'<path d="M.04 .38Q-.04 .04 .1 -.2" stroke="#7a5530" stroke-width=".09" fill="none"/><path d="M.1 -.2Q-.14 -.36 -.38 -.12Q-.12 -.2 .1 -.2Q-.02 -.46 .24 -.48Q.14 -.3 .1 -.2Q.36 -.32 .48 -.06Q.3 -.18 .1 -.2Z" fill="#2f8f4a"/><circle cx=".1" cy="-.16" r=".05" fill="#6b4a2a"/>',
  hut:'<rect x="-.26" y="-.02" width=".52" height=".34" fill="#d9b27a"/><path d="M-.36 0L0 -.36L.36 0Z" fill="#8a5a2b"/><rect x="-.06" y=".12" width=".12" height=".2" fill="#5a3a1a"/>',
  castle:'<path d="M-.4 .36V-.12h.1v.08h.1v-.08h.1v.08h.1v-.08h.1v.08h.1v-.08h.1V.36Z" fill="#a39d90"/><path d="M-.12 .36V.16a.12 .12 0 0 1 .24 0V.36Z" fill="#4a3a2a"/><path d="M-.4 -.12h.8" stroke="#7e786c" stroke-width=".04"/><path d="M0 -.12V-.5" stroke="#5a4a3a" stroke-width=".03"/><path d="M0 -.5L.18 -.44L0 -.38Z" fill="#d33"/>',
  pyramid:'<path d="M-.55 .32L0 -.42L.55 .32Z" fill="#e6be66"/><path d="M0 -.42L.55 .32H.1Z" fill="#b98b3b"/><path d="M-.3 0H.25M-.42 .16H.38" stroke="#c99a48" stroke-width=".03"/>',
  volcano:'<path d="M-.6 .36L-.16 -.24H.16L.6 .36Z" fill="#6d4c3b"/><path d="M-.16 -.24L-.06 -.02L.04 -.14L.1 0L.16 -.24Z" fill="#ff5a1f"/><g class="cqsmoke"><circle cx=".04" cy="-.42" r=".12" fill="#c9c9c9" opacity=".85"/><circle cx="-.1" cy="-.58" r=".09" fill="#ddd" opacity=".7"/></g>',
  pagoda:'<rect x="-.06" y=".05" width=".12" height=".3" fill="#7a2a1a"/><path d="M-.36 .1Q0 0 .36 .1L.22 -.04H-.22Z" fill="#c33"/><path d="M-.28 -.1Q0 -.2 .28 -.1L.16 -.22H-.16Z" fill="#c33"/><path d="M-.18 -.28Q0 -.36 .18 -.28L0 -.46Z" fill="#c33"/><rect x="-.15" y="-.04" width=".3" height=".1" fill="#e9c36a"/>',
  ice:'<path d="M-.42 .32L-.3 -.2L-.16 .32Z" fill="#bfe6f7"/><path d="M-.18 .32L0 -.48L.16 .32Z" fill="#e6f7ff"/><path d="M0 -.48L.16 .32H.04Z" fill="#9fd0ea"/><path d="M.12 .32L.3 -.1L.44 .32Z" fill="#cdefff"/>',
};
const REG_SYM=[['snowpine','snow','snowpine'],['mount','mount','pine'],['bamboo','hill','tree'],['tree','pine','tree'],['dune','cactus','dune'],['palm','hut','palm']];
const LANDMARK={a:'ice',b:'ice',d:'snow',j:'mount',l:'castle',g:'castle',p:'pagoda',m:'mount',A:'pyramid',C:'pyramid',y:'palm',I:'volcano'};
const TERRAIN=(()=>{ let g='';
  T.forEach((t,i)=>{ const bx=t.x, by=t.y+.15, half=t.n.length*.17+.5;
    let cand=t.cells.map(([c,r])=>[cx(c,r),cy(c,r)]).filter(([x,y])=>Math.hypot(x-bx,y-by)>=1.6&&!(Math.abs(y-(t.y-1.05))<.85&&Math.abs(x-bx)<half));
    const pick=[], want=t.cells.length>=6?3:t.cells.length>=4?2:1;
    while(pick.length<want&&cand.length){ let best=0, bd=-1; cand.forEach((p,k)=>{ const d=Math.min(Math.hypot(p[0]-bx,p[1]-by),...pick.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])))+hash(i,k)*.3; if(d>bd){ bd=d; best=k; } }); pick.push(cand[best]); cand.splice(best,1); }
    pick.forEach(([x,y],k)=>{ const fam=REG_SYM[t.reg], sym=k===0&&LANDMARK[t.k]?LANDMARK[t.k]:fam[Math.floor(hash(i,k+7)*fam.length)];
      const jx=(hash(i,k+1)-.5)*.3, jy=(hash(i,k+2)-.5)*.2, sc=1.05+hash(i,k+3)*.25;
      g+=`<g transform="translate(${rd(x+jx)} ${rd(y+jy)}) scale(${rd(sc)})"><ellipse cy=".36" rx=".42" ry=".09" fill="rgba(0,0,0,.18)"/>${SYMS[sym]}</g>`; }); });
  return g; })();
// open sea spots (for waves, ships and the compass)
const SEA=(()=>{ const pts=[];
  for(let y=VB[1]+1.2;y<VB[1]+VB[3]-1;y+=.9) for(let x=VB[0]+1.2;x<VB[0]+VB[2]-1;x+=.9){ let d=1e9; T.forEach(t=>t.cells.forEach(([c,r])=>{ d=Math.min(d,Math.hypot(cx(c,r)-x,cy(c,r)-y)); })); pts.push([x,y,d]); }
  return pts; })();
const SPOTS=(()=>{ const out=[], s=[...SEA].sort((a,b)=>b[2]-a[2]);
  for(const p of s){ if(p[1]<VB[1]+2.2||p[1]>VB[1]+VB[3]-2.2) continue; if(out.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>4)) out.push(p); if(out.length>=4) break; }
  return out; })();
const WAVES=(()=>{ const out=[]; SEA.forEach(([x,y,d],k)=>{ if(d>1.9&&hash(k,3)<.16&&out.every(q=>Math.hypot(x-q[0],y-q[1])>2.2)&&!SPOTS.slice(0,3).some(q=>Math.hypot(x-q[0],y-q[1])<2.4)) out.push([x+(hash(k,4)-.5)*.5,y]); }); return out; })();
function lanePts(a,b){ let best=null, bd=1e9;
  T[a].cells.forEach(([c1,r1])=>T[b].cells.forEach(([c2,r2])=>{ const d=Math.hypot(cx(c1,r1)-cx(c2,r2),cy(c1,r1)-cy(c2,r2)); if(d<bd){bd=d;best=[cx(c1,r1),cy(c1,r1),cx(c2,r2),cy(c2,r2)];} }));
  return best; }
const LANE_SVG=(()=>{ let g='';
  LANES.forEach(([ka,kb])=>{ const a=IDX[ka], b=IDX[kb];
    if(ka===WRAP[0]&&kb===WRAP[1]){ const A=T[a].cells.reduce((m,c)=>cx(...c)<cx(...m)?c:m), B=T[b].cells.reduce((m,c)=>cx(...c)>cx(...m)?c:m);
      g+=`<path d="M${rd(cx(...A))} ${rd(cy(...A))}H${rd(VB[0]+.5)}M${rd(cx(...B))} ${rd(cy(...B))}H${rd(VB[0]+VB[2]-.5)}" class="lane"/>`;
      const lab=(x,y,t,anc)=>`<text x="${rd(x)}" y="${rd(y)}" font-size=".5" fill="#fff" opacity=".9" text-anchor="${anc}" font-weight="800" stroke="#0d3358" stroke-width=".12" paint-order="stroke">${t}</text>`;
      g+=lab(VB[0]+.6,cy(...A)-.5,'◀ sail to','start')+lab(VB[0]+.6,cy(...A)+1.1,T[b].n,'start')+lab(VB[0]+VB[2]-.6,cy(...B)-.5,'sail to ▶','end')+lab(VB[0]+VB[2]-.6,cy(...B)+1.1,T[a].n,'end'); return; }
    const [x1,y1,x2,y2]=lanePts(a,b), mx=(x1+x2)/2, my=(y1+y2)/2, nx=-(y2-y1)*.12, ny=(x2-x1)*.12;
    g+=`<path d="M${rd(x1)} ${rd(y1)}Q${rd(mx+nx)} ${rd(my+ny)} ${rd(x2)} ${rd(y2)}" class="lane"/>`; });
  return g; })();
const SHIP='<path d="M-.7 0H.7L.45 .32H-.45Z" fill="#6b4220"/><path d="M-.7 0H.7" stroke="#3a220e" stroke-width=".06"/><path d="M0 0V-1.05" stroke="#3a220e" stroke-width=".06"/><path d="M.04 -1Q.55 -.6 .04 -.12Z" fill="#f5ecd6"/><path d="M-.04 -.85Q-.42 -.5 -.04 -.18Z" fill="#e8dcbf"/><path d="M0 -1.05L.3 -.98L0 -.9Z" fill="#d33"/>';
const COMPASS=r=>`<g opacity=".8"><circle r="${r}" fill="rgba(255,255,255,.08)" stroke="#e8d9a8" stroke-width=".06"/><circle r="${r*.82}" fill="none" stroke="#e8d9a8" stroke-width=".03"/>
  <path d="M0 ${-r*1.05}L${r*.16} 0L0 ${r*1.05}L${-r*.16} 0Z" fill="#f3e6bb"/><path d="M${-r*1.05} 0L0 ${r*.16}L${r*1.05} 0L0 ${-r*.16}Z" fill="#f3e6bb"/>
  <path d="M0 ${-r*1.05}L${r*.16} 0H${-r*.16}Z" fill="#d94a3a"/><text y="${-r*1.18}" font-size="${r*.36}" text-anchor="middle" fill="#f3e6bb" font-weight="900">N</text></g>`;
// a little soldier figure (army size marker)
const MAN=(x,y,c)=>`<g transform="translate(${rd(x)} ${rd(y)})"><path d="M-.13 .28V.02Q-.13 -.1 0 -.1Q.13 -.1 .13 .02V.28Z" fill="${c}" stroke="#1a1208" stroke-width=".035"/><circle cy="-.2" r=".1" fill="#f1d3b0" stroke="#1a1208" stroke-width=".03"/><path d="M-.12 -.24Q0 -.4 .12 -.24Z" fill="${mix(c,'#000000',.3)}"/><path d="M.18 .3V-.42" stroke="#5a4028" stroke-width=".04"/><path d="M.18 -.42l-.04 .1h.08Z" fill="#ccc"/></g>`;
const DIE_PIPS={1:[[.5,.5]],2:[[.27,.27],[.73,.73]],3:[[.27,.27],[.5,.5],[.73,.73]],4:[[.27,.27],[.73,.27],[.27,.73],[.73,.73]],5:[[.27,.27],[.73,.27],[.5,.5],[.27,.73],[.73,.73]],6:[[.27,.25],[.73,.25],[.27,.5],[.73,.5],[.27,.75],[.73,.75]]};
const flatDie=(v,a)=>`<svg class="cqmini ${a?'a':'d'}" viewBox="0 0 1 1">${DIE_PIPS[v].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".1"/>`).join('')}</svg>`;
const ui={n:null,key:'',sel:[],amt:null};
function targets(r){ const s=r.s, cur=r.order[r.turn], out=new Set();
  if(r.status!=='playing') return out;
  if(s.phase==='reinforce'&&s.left>0&&s.hand[cur].length<5) s.own.forEach((o,i)=>{ if(o===cur) out.add(i); });
  if(s.phase==='attack'){ if(s.from>=0&&s.to<0) enemyAdj(s,s.from).forEach(i=>out.add(i)); if(s.from<0) s.own.forEach((o,i)=>{ if(o===cur&&s.tr[i]>=2&&enemyAdj(s,i).length) out.add(i); }); }
  if(s.phase==='fortify'){ if(s.from>=0&&s.to<0) linked(s,s.from).forEach(i=>out.add(i)); if(s.from<0) s.own.forEach((o,i)=>{ if(o===cur&&s.tr[i]>=2&&linked(s,i).size) out.add(i); }); }
  return out; }
// keeps looping CSS animations smooth across re-renders
const clk=ms=>`animation-delay:-${(typeof performance!=='undefined'?performance.now():0)%ms|0}ms`;
const badgeR=n=>.74+Math.min(.28,Math.log10(Math.max(1,n))*.2);
function arrowPath(A,B,bend=.18){ const dx=B.x-A.x, dy=B.y-A.y, L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L;
  const x1=A.x+ux*.95, y1=A.y+uy*.95, x2=B.x-ux*1.05, y2=B.y-uy*1.05, mx=(x1+x2)/2-uy*L*bend, my=(y1+y2)/2+ux*L*bend;
  return `M${rd(x1)} ${rd(y1)}Q${rd(mx)} ${rd(my)} ${rd(x2)} ${rd(y2)}`; }
export function view(r,bs){
  const s=N(r), cur=r.order[r.turn], playing=r.status==='playing', glow=targets(r);
  animWatch(r);
  const own=s.own.map((o,i)=>AN.hold[i]?AN.hold[i].o:o), tr=s.tr.map((n,i)=>AN.hold[i]?AN.hold[i].tr:n);
  const P=r.order;
  let g=`<defs><radialGradient id="cqsea" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#2f8bcf"/><stop offset=".65" stop-color="#1d63a6"/><stop offset="1" stop-color="#123e72"/></radialGradient>
    <pattern id="cqwv" width="3" height="2" patternUnits="userSpaceOnUse"><path d="M.2 .6q.3 -.25 .6 0t.6 0M1.7 1.6q.3 -.25 .6 0" stroke="#9fd0f2" stroke-width=".05" fill="none" opacity=".35"/></pattern>
    <pattern id="cqsnow" width="1.4" height="1.2" patternUnits="userSpaceOnUse"><circle cx=".3" cy=".3" r=".05" fill="#fff" opacity=".8"/><circle cx="1" cy=".9" r=".04" fill="#fff" opacity=".7"/></pattern>
    <pattern id="cqrock" width="1.2" height="1.2" patternUnits="userSpaceOnUse"><path d="M.2 .3l.15 -.1l.1 .12M.8 .9l.12 -.08l.08 .1" stroke="#5a4630" stroke-width=".04" fill="none" opacity=".45"/></pattern>
    <pattern id="cqgrass" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M.2 .5l.05 -.15l.05 .15M.7 .9l.05 -.15l.05 .15" stroke="#24602c" stroke-width=".035" fill="none" opacity=".45"/></pattern>
    <pattern id="cqsand" width="1.3" height="1" patternUnits="userSpaceOnUse"><path d="M.1 .4q.25 -.12 .5 0M.7 .85q.25 -.12 .5 0" stroke="#9a6a2a" stroke-width=".035" fill="none" opacity=".4"/><circle cx="1.1" cy=".3" r=".03" fill="#8a5a20" opacity=".4"/></pattern>
    <clipPath id="cqland"><path d="${COAST}"/></clipPath>
    <marker id="cqarr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker>
    ${['#888888',...P.map(p=>colorOf(r,p))].map((c,k)=>`<radialGradient id="cqb${k}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${mix(c,'#ffffff',.5)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${mix(c,'#000000',.4)}"/></radialGradient>`).join('')}</defs>
    <rect x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}" fill="url(#cqsea)"/><rect x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}" fill="url(#cqwv)"/>`;
  // shallow water rings, beach, land shadow
  g+=`<path d="${COAST}" fill="none" stroke="#2a78b8" stroke-width="2.6" stroke-linejoin="round" opacity=".55"/><path d="${COAST}" fill="none" stroke="#3f98cf" stroke-width="1.5" stroke-linejoin="round" opacity=".7"/><path d="${COAST}" fill="none" stroke="#7fcbe6" stroke-width=".8" stroke-linejoin="round" opacity=".85"/>`;
  g+=`<g class="cqwaves">${WAVES.map(([x,y],k)=>`<path class="cqwave" style="${clk(5000)};animation-duration:${4+(k%3)}s" d="M${rd(x-.7)} ${rd(y)}q.35 -.3 .7 0t.7 0" stroke="#bfe3ff" stroke-width=".09" fill="none" stroke-linecap="round"/>`).join('')}</g>`;
  if(SPOTS[0]) g+=`<g transform="translate(${rd(SPOTS[0][0])} ${rd(SPOTS[0][1])})">${COMPASS(Math.max(1,Math.min(1.7,SPOTS[0][2]-1.6)))}</g>`;
  SPOTS.slice(1,3).forEach(([x,y],k)=>{ g+=`<g transform="translate(${rd(x)} ${rd(y)})"><g transform="scale(1.4)"><g class="cqship" style="${clk(3200)}">${SHIP}</g></g></g>`; });
  g+=LANE_SVG.replace(/class="lane"/g,`class="lane" style="${clk(4000)}"`);
  g+=`<path d="${COAST}" fill="rgba(10,30,50,.35)" stroke="rgba(10,30,50,.35)" stroke-width=".5" transform="translate(.12 .2)"/>`;
  g+=`<path d="${COAST}" fill="#f0dc9e" stroke="#f0dc9e" stroke-width=".5" stroke-linejoin="round"/>`;
  // the land itself, clipped to the smooth coast
  g+=`<g clip-path="url(#cqland)">`;
  const fillOf=i=>{ const o=own[i], base=REGIONS[T[i].reg].c; return o?mix(base,colorOf(r,o),.5):base; };
  T.forEach((t,i)=>{ g+=`<path d="${t.fill}" fill="${fillOf(i)}" stroke="${fillOf(i)}" stroke-width=".9" stroke-linejoin="round"/>`; });
  T.forEach((t,i)=>{ g+=`<path class="land" d="${t.fill}" fill="${fillOf(i)}" data-act="cqT" data-t="${i}"/>`; });
  const PAT=['cqsnow','cqrock','cqgrass','cqgrass','cqsand','cqsand'];
  REGIONS.forEach((R,gi)=>{ g+=`<path d="${REG_T[gi].map(i=>T[i].fill).join('')}" fill="url(#${PAT[gi]})" pointer-events="none"/>`; });
  g+=`<path d="${COAST}" fill="none" stroke="rgba(40,25,5,.28)" stroke-width=".7" pointer-events="none"/><path d="${COAST}" fill="none" stroke="rgba(255,250,220,.35)" stroke-width=".22" transform="translate(-.05 -.06)" pointer-events="none"/>`;
  T.forEach(t=>{ g+=`<path d="${t.inner}" stroke="rgba(50,30,10,.5)" stroke-width=".07" stroke-dasharray=".22 .12" fill="none" pointer-events="none"/>`; });
  T.forEach(t=>{ if(t.rb) g+=`<path d="${t.rb}" stroke="#3a2812" stroke-width=".18" stroke-linecap="round" fill="none" pointer-events="none"/>`; });
  // highlights
  glow.forEach(i=>{ g+=`<path d="${T[i].fill}" fill="#fff5c0" opacity=".22" pointer-events="none"/><path class="glowT" style="${clk(1000)}" d="${T[i].edge}" stroke="#ffd447" stroke-width=".3" stroke-linecap="round" fill="none" pointer-events="none"/>`; });
  [[s.from,'#fff'],[s.to,s.phase==='fortify'?'#f5c542':'#ff3b3b']].forEach(([i,c])=>{ if(playing&&i>=0) g+=`<path d="${T[i].fill}" fill="${c}" opacity=".2" pointer-events="none"/><path d="${T[i].edge}" stroke="${c}" stroke-width=".38" stroke-linecap="round" fill="none" pointer-events="none"/>`; });
  g+=`</g><g pointer-events="none">${TERRAIN}</g>`;
  g+=`<path d="${COAST}" fill="none" stroke="#5b3d1c" stroke-width=".1" stroke-linejoin="round" pointer-events="none"/>`;
  if(playing&&s.from>=0&&s.to>=0){ const fort=s.phase==='fortify';
    g+=`<path d="${arrowPath(T[s.from],T[s.to])}" stroke="#fff" stroke-width=".5" fill="none" stroke-linecap="round" opacity=".9" pointer-events="none"/><path class="cqflow" style="${clk(1000)}" d="${arrowPath(T[s.from],T[s.to])}" stroke="${fort?'#2fae4e':'#e02424'}" stroke-width=".3" fill="none" stroke-linecap="round" marker-end="url(#cqarr)" pointer-events="none"/>`; }
  // continent banners
  REGIONS.forEach((R,gi)=>{ const held=r.order.find(p=>REG_T[gi].every(i=>own[i]===p)), x=cx(R.lx,0), y=Math.max(VB[1]+1.05,Math.min(VB[1]+VB[3]-.5,R.ly*1.5)), w=R.n.length*.62+2.6;
    g+=`<g pointer-events="none"><rect x="${rd(x-w/2)}" y="${rd(y-.72)}" width="${rd(w)}" height="1.02" rx=".5" fill="${held?colorOf(r,held):'rgba(10,30,60,.55)'}" stroke="${held?'#fff':'#e8d9a8'}" stroke-width=".07"/>
      <text x="${rd(x)}" y="${rd(y+.04)}" font-size=".68" text-anchor="middle" font-weight="900" fill="${held?txtOf(r,held):'#fff4d0'}" letter-spacing=".06">${held?'👑 ':''}${R.n.toUpperCase()} +${R.b}</text></g>`; });
  // names, army figures and troop badges
  T.forEach((t,i)=>{ const o=own[i], col=o?colorOf(r,o):'#888', tc=o?txtOf(r,o):'#fff', n=tr[i]??'', R=badgeR(+n||1), k=o?P.indexOf(o)+1:0;
    const [nx,ny]=NUDGE[t.k]||[0,0], bx=t.x, by=t.y+.15;
    g+=`<text x="${rd(t.x+nx)}" y="${rd(t.y-1.12+ny)}" font-size=".56" text-anchor="middle" font-weight="800" fill="#fff" stroke="rgba(20,12,4,.85)" stroke-width=".17" paint-order="stroke" pointer-events="none">${esc(t.n)}</text>`;
    const men=n>=20?3:n>=10?2:n>=5?1:0; for(let m=0;m<men;m++) g+=MAN(bx-R-.22-m*.3,by+.2+(m%2)*.12,col);
    g+=`<g pointer-events="none"><ellipse cx="${rd(bx+.06)}" cy="${rd(by+R*.78)}" rx="${rd(R*.95)}" ry="${rd(R*.32)}" fill="rgba(0,0,0,.35)"/><circle cx="${rd(bx)}" cy="${rd(by)}" r="${rd(R)}" fill="url(#cqb${k})" stroke="#fff" stroke-width=".12"/><circle cx="${rd(bx)}" cy="${rd(by)}" r="${rd(R-.17)}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width=".05"/>
      <text x="${rd(bx)}" y="${rd(by+(String(n).length>2?.25:.31))}" font-size="${String(n).length>2?.72:.9}" text-anchor="middle" font-weight="900" fill="${tc}" ${tc==='#fff'?'stroke="rgba(0,0,0,.35)" stroke-width=".06" paint-order="stroke"':''}>${n}</text></g>`; });
  g+=`<rect x="${rd(VB[0]+.15)}" y="${rd(VB[1]+.15)}" width="${rd(VB[2]-.3)}" height="${rd(VB[3]-.3)}" rx=".7" fill="none" stroke="#d9b56a" stroke-width=".12" pointer-events="none"/>`;
  const vw=typeof innerWidth==='number'?innerWidth:1200, W=Math.round(Math.max(300,vw-(vw>1000?300:32)));
  const svg=`<svg class="cqsvg" viewBox="${VB.map(rd).join(' ')}" width="${W}" height="${Math.round(W*VB[3]/VB[2])}">${g}</svg>`;

  // side panel
  let side='';
  const key=r.turn+'|'+s.phase+'|'+s.from+'|'+s.to; if(ui.key!==key){ ui.key=key; ui.n=null; }
  if(playing&&!(r.players[cur]&&r.players[cur].bot)) side+=controls(r,cur,true);
  else if(playing) side+=`<div class="cqbox" style="text-align:center">🤖 <b>${esc(nameOf(r,cur))}</b> is playing…</div>`;
  if(s.dice&&!AN.cur&&!AN.q.length){ const A=T[s.dice.f], B=T[s.dice.t]; side+=`<div class="cqbox"><h3>Last battle: ${esc(A.n)} → ${esc(B.n)}</h3><div class="cqdice">${s.dice.a.map(d=>flatDie(d,1)).join('')}<b style="margin:0 4px">vs</b>${s.dice.d.map(d=>flatDie(d,0)).join('')}</div></div>`; }
  side+=`<div class="cqbox"><table class="cqtbl"><tr class="muted"><td></td><td></td><td>🗺️</td><td>⚔️</td><td>🃏</td><td>+/turn</td></tr>
    ${r.order.map((p,i)=>`<tr class="${playing&&i===r.turn?'cur':''} ${s.out[p]?'out':''}"><td><span class="dot" style="display:inline-block;background:${colorOf(r,p)}"></span></td><td>${esc(nameOf(r,p))}</td><td>${landsOf(r,p)}</td><td>${troopsOf(r,p)}</td><td>${s.hand[p].length}</td><td>${s.out[p]?'':income(r,p).total}</td></tr>`).join('')}</table>
    <div class="muted" style="margin-top:4px">Next card trade: <b>${tradeValue(s.trades)}</b> troops · ${goalOf(r)==='quick'?`Goal: ${QUICK} lands`:'Goal: the whole world'}</div></div>`;
  side+=`<div class="cqbox"><h3>Continent bonuses</h3>${REGIONS.map((R,gi)=>{ const held=r.order.find(p=>REG_T[gi].every(i=>s.own[i]===p));
    return `<div class="cqreg"><span><span class="dot" style="display:inline-block;width:12px;height:12px;background:${R.c}"></span> ${R.n} (${REG_T[gi].length})</span><b style="${held?`color:${colorOf(r,held)}`:''}">+${R.b}${held?' ✓':''}</b></div>`; }).join('')}</div>`;
  return `<div class="cqstage">${svg}<div class="cqside">${side}</div></div>`;
}

/* ---------- tablet animations (dice battles, marching troops, banners) + sounds ---------- */
// Every move stores s.ev (numbered). The tablet plays them one after another in a layer on top of the map;
// while a move plays, the lands it touches keep showing their old owner/troops (AN.hold) so the map
// changes in step with the dice and the marching. Bots wait (FX.addBusy) until the queue is empty.
const AN={q:[],cur:null,seen:null,room:null,turn:null,hold:{},r:null,busy:()=>!!AN.cur||AN.q.length>0};
const FXg=()=>globalThis.FX;
const sfx=n=>{ const F=FXg(); if(F&&F.play) F.play(n); };
const redraw=()=>{ const F=FXg(); if(F&&F.rerender) F.rerender(0); };
const wait=ms=>new Promise(res=>setTimeout(res,ms*(AN.q.length>2?.45:AN.q.length>0?.75:1)));
function animWatch(r){
  if(typeof document==='undefined') return;
  const F=FXg(); if(F&&!AN.reg){ AN.reg=1; if(F.addBusy) F.addBusy(AN.busy); if(F.dice){ F.dice('cqa','-',[1]); F.dice('cqd','-',[1]); } }
  AN.r=r; const s=r.s, e=s.ev, n=e?e.n:0;
  if(AN.room!==r.created||AN.seen==null||n<AN.seen){ AN.room=r.created; AN.seen=n; AN.q=[]; AN.hold={}; AN.turn=r.turn; requestAnimationFrame(sync); return; }
  if(n>AN.seen){ AN.seen=n; push(JSON.parse(JSON.stringify(e))); }
  if(r.status==='playing'&&r.turn!==AN.turn){ AN.turn=r.turn; push({k:'turn',p:r.order[r.turn]}); }
  if(r.status==='over'&&AN.over!==r.created+':'+n){ AN.over=r.created+':'+n; push({k:'win',p:r.winner}); }
  requestAnimationFrame(sync);
}
function lands(e){ return e.k==='pl'?[e.t]:e.k==='at'||e.k==='mv'||e.k==='ft'?[e.f,e.t]:[]; }
function push(e){
  // freeze the lands this move touches at their state before it
  const pre={};
  if(e.k==='pl') pre[e.t]={o:e.p,tr:AN.r.s.tr[e.t]-e.m};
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
  const col=colP(p), k=Math.min(5,Math.max(1,Math.ceil(n/3))), off=[[0,0],[-.6,.3],[.6,.3],[-.32,-.42],[.32,-.42]];
  const g=add(`<g>${off.slice(0,k).map(([x,y])=>`<g class="cqm" transform="translate(${x} ${y}) scale(3.2)">${MAN(0,0,col)}</g>`).join('')}<g transform="translate(0 1.45)"><rect x="-.8" y="-.45" width="1.6" height=".84" rx=".42" fill="${col}" stroke="#fff" stroke-width=".09"/><text y=".18" font-size=".6" text-anchor="middle" font-weight="900" fill="${txtOf(AN.r,p)}">×${n}</text></g></g>`), body=g.firstChild, men=[...g.querySelectorAll('.cqm')];
  const put=(x,y,k)=>{ body.setAttribute('transform',`translate(${x} ${y-Math.sin(k*Math.PI)*.5})`); men.forEach((m,j)=>{ const [ox,oy]=off[j]; m.setAttribute('transform',`translate(${ox} ${oy}) rotate(${Math.sin((k*4+j)*Math.PI)*8}) scale(3.2)`); }); };
  put(T[path[0]].x,T[path[0]].y,0);
  setTr(path[0],AN.hold[path[0]].tr-n); sfx('march');
  for(let h=1;h<path.length;h++){ const A=T[path[h-1]], B=T[path[h]];
    await tween(hop,k=>{ const e=ease(k); put(A.x+(B.x-A.x)*e,A.y+(B.y-A.y)*e,k); }); sfx('step'); }
  g.remove(); const t=path[path.length-1]; setTr(t,AN.hold[t].tr+n); ring(t,col);
}
function diceTray(e,i,first){ const A=T[e.f], B=T[e.t], x=Math.max(VB[0]+5.5,Math.min(VB[0]+VB[2]-5.5,(A.x+B.x)/2)), y=Math.min(A.y,B.y)-1.4, R=e.R[i];
  const F=FXg(), sz=Math.round(Math.max(30,Math.min(56,(document.querySelector('.cqsvg')?.getBoundingClientRect().width||900)/22)));
  const dice=(v,c,id)=>F&&F.dice?F.dice('cq'+id,e.n+'_'+i,v,sz,{color:c}):v.map(d=>flatDie(d,c!=='#fff')).join('');
  const el=addH(`<div class="cqtray"><div class="cqts a">${dice(R[0],'#ffb3b3','a')}</div><div class="cqvs">⚔️</div><div class="cqts d">${dice(R[1],'#ffffff','d')}</div></div>`,x,Math.max(VB[1]+3,y),'cqtraywrap');
  return el; }
const PLAY={
  async pl(e){ await wait(120); setTr(e.t,AN.hold[e.t].tr+e.m); sfx('place'); floatText(e.t,'+'+e.m,'#fff'); await ring(e.t,colP(e.p)); },
  async tr(e){ sfx('card'); const cards=e.c.map(c=>`<span class="cqbc">${SYM[cardSym(c)].i}</span>`).join('');
    await banner(`${cards}<div><b>${esc(nameOf(AN.r,e.p))}</b> traded cards for <b>+${e.val}</b> troops</div>`,colP(e.p),1500); },
  async turn(e){ if(AN.r.status!=='playing') return; const s=AN.r.s; sfx('turn');
    await banner(`<div style="font-size:1.25em"><b>${esc(nameOf(AN.r,e.p))}</b>'s turn</div>${s.left&&s.phase==='reinforce'?`<div>+${s.left} new troops</div>`:''}`,colP(e.p),1100); },
  async win(e){ sfx('win'); const g=add(''); const cols=AN.r.order.map(p=>colP(p));
    for(let b=0;b<6;b++){ const x=VB[0]+VB[2]*(.15+.7*Math.random()), y=VB[1]+VB[3]*(.2+.4*Math.random()); sparks(x,y,cols[b%cols.length]); sfx(b%2?'boom':'bell'); await wait(380); }
    g.remove(); },
  async at(e){
    const A=T[e.f], B=T[e.t], col=colP(e.p), d=add(`<path d="${arrowPath(A,B)}" stroke="${col}" stroke-width=".42" fill="none" stroke-linecap="round" stroke-dasharray="40" stroke-dashoffset="40" marker-end="url(#cqarr2)"/><defs><marker id="cqarr2" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.4" markerHeight="2.4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${col}" stroke="#fff" stroke-width="1"/></marker></defs>`), p=d.firstChild;
    await tween(380,k=>p.setAttribute('stroke-dashoffset',40-40*ease(k)*.999));
    const R=e.R, many=R.length>2, dur=k=>k===0||k===R.length-1;
    let fa=e.pre[0], ta=e.pre[1];
    for(let i=0;i<R.length;i++){
      const [, ,la,ld]=R[i];
      if(dur(i)||!many){ const tray=diceTray(e,i); await wait(1180); 
        tray.querySelector('.cqtray').classList.add('done'); }
      else await wait(Math.max(120,420-i*40));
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
  if(playing&&myTurn&&!s.out[pid]) c+=controls(r,pid,false);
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
  if(s.phase==='reinforce'){
    const h=s.hand[p];
    if(h.length>=5||(level!=='easy'&&h.length>=3&&findSet(h))){ const set=level==='easy'?findSet(h):bestSet(r,p); if(set) return {type:'cqTrade',cards:set}; }
    if(!s.left) return null;
    const t=placeTarget(r,p,level), n=level==='easy'?Math.max(1,Math.ceil(s.left/2)):(s.left>4?Math.ceil(s.left*.7):s.left);
    return {type:'cqPlace',t,n}; }
  if(s.phase==='attack'){ const atk=pickAttack(r,p,level); return atk||{type:'cqEndAttack'}; }
  if(s.phase==='move'){ const {f,t,min}=s.mv, max=s.tr[f]-1;
    if(level==='easy') return {type:'cqMove',n:max};
    const fe=threat(s,f), te=threat(s,t);
    const n=!fe?max:!te?min:Math.max(min,Math.min(max,Math.round(max*(te.sum+1)/(te.sum+fe.sum+2))));
    return {type:'cqMove',n}; }
  if(s.phase==='fortify'){ if(level==='easy') return {type:'cqEnd'}; return fortifyMove(r,p,level)||{type:'cqEnd'}; }
  return null;
}
export function botFallback(r,p){ const s=N(r);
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
  'The world has <b>6 continents</b> and <b>35 lands</b>. At the start every land is dealt out at random and everyone\'s troops are spread over their lands. The <b>tablet</b> is the map; your <b>phone</b> holds your cards and buttons.',
  '<b>1. Place troops.</b> At the start of your turn you get troops: your lands ÷ 3 (at least 3), plus a bonus for every whole continent you hold (shown on the map, e.g. <b>Highcrown +5</b>). Tap your lands on the tablet to place them – choose 1, 3 or All per tap.',
  '<b>2. Attack</b> (as often as you like). Tap your land (2+ troops), then a gold enemy land next to it – dashed lines across the sea count as neighbours, and the far left and right edges join up. Tap <b>🎲 Attack</b>.',
  '<b>Dice:</b> you roll up to 3 dice (one less than your troops there), the defender rolls up to 2. Highest die against highest, second against second: the higher die wins, <b>ties go to the defender</b>. Each loss removes one troop. <b>⚡ Blitz</b> keeps rolling until you win the land or have 1 troop left.',
  'Win the land and you move troops in (at least as many as dice you rolled). You can keep attacking from there.',
  '<b>3. End-of-turn move</b> (optional): move troops once from one of your lands to another that\'s joined to it through your own lands. Then the next player goes.',
  '<b>Cards:</b> capture at least one land in your turn and you get a card (⚔️ Soldier, 🐎 Rider, 🏰 Tower or ⭐ Wild). At the start of your turn you can trade 3 – all the same, one of each, or any two plus a wild – for troops: 4, 6, 8, 10, 12, 15, then 5 more each time. If a card shows a land you own you get +2 troops there. With 5 or more cards you must trade.',
  'Knock a player out by taking their last land and you get all their cards (with 6 or more you trade straight away).',
  '<b>Winning:</b> conquer the whole world – or, in a <b>Quick game</b> (chosen in the lobby), hold <b>24 lands</b> at the end of your turn.'
];
