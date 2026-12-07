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
      return r; }
    case 'cqPlace': case 'cqTap':{
      const t=a.t; if(!okT(t)) throw new Error('Tap a land');
      if(s.phase==='reinforce'){
        if(!mine(t)) throw new Error('Place troops on one of your own lands');
        if(s.hand[pid].length>=5) throw new Error(`${me} has ${s.hand[pid].length} cards – trade a set on your phone first`);
        if(s.left<=0) throw new Error('No troops left to place');
        const want=a.type==='cqPlace'?Math.floor(+a.n||0):(s.amt||s.left), n=Math.max(1,Math.min(want||s.left,s.left));
        s.tr[t]+=n; s.left-=n;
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
      let lostA=0, lostD=0, rounds=0, used=0;
      do{ const na=Math.min(3,s.tr[f]-1), nd=Math.min(2,s.tr[t]);
        const da=Array.from({length:na},roll6).sort((x,y)=>y-x), dd=Array.from({length:nd},roll6).sort((x,y)=>y-x);
        for(let k=0;k<Math.min(na,nd);k++){ if(da[k]>dd[k]){ s.tr[t]--; lostD++; } else { s.tr[f]--; lostA++; } }
        s.dice={a:da,d:dd,f,t}; used=na; rounds++;
      }while(a.blitz&&s.tr[t]>0&&s.tr[f]>Math.max(1,stop)&&rounds<200);
      s.natk=(s.natk||0)+1;
      const head=`⚔️ ${me} ${T[f].n} → ${T[t].n} (${nameOf(r,def)})`;
      if(s.tr[t]>0){ addLog(r,a.blitz?`${head}: ${start[0]} vs ${start[1]}, lost ${lostA}, killed ${lostD}.`:`${head}: 🎲 ${s.dice.a.join(' ')} vs ${s.dice.d.join(' ')} – lost ${lostA}, killed ${lostD}.`);
        if(s.tr[f]<2){ s.from=-1; s.to=-1; } return r; }
      // captured
      s.own[t]=pid; s.conq=true; addLog(r,`🚩 ${me} captured ${T[t].n} from ${nameOf(r,def)}!${a.blitz?` (lost ${lostA})`:''}`);
      if(!landsOf(r,def)){ s.out[def]=true; const got=s.hand[def]||[]; s.hand[pid].push(...got); s.hand[def]=[];
        addLog(r,`💀 ${nameOf(r,def)} is out of the game!${got.length?` ${me} takes their ${got.length} card${got.length>1?'s':''}.`:''}`);
        if(r.order.every(p=>p===pid||s.out[p])){ s.tr[t]=s.tr[f]-1; s.tr[f]=1; win(r,pid); return r; } }
      const min=Math.min(used,s.tr[f]-1), max=s.tr[f]-1;
      if(max<=min){ s.tr[t]=max; s.tr[f]-=max; afterMove(r,pid); }
      else { s.tr[t]=0; s.mv={f,t,min}; s.phase='move'; }
      return r; }
    case 'cqMove':{
      need('move'); const {f,t,min}=s.mv, max=s.tr[f]-1, n=Math.max(min,Math.min(max,Math.floor(+a.n||0)));
      s.tr[f]-=n; s.tr[t]+=n; s.mv=null; s.phase='attack'; afterMove(r,pid,f,t); return r; }
    case 'cqEndAttack': need('attack'); s.phase='fortify'; s.from=-1; s.to=-1; return r;
    case 'cqFort':{
      need('fortify'); if(a.from!=null){ s.from=a.from; s.to=a.to; }
      const f=s.from, t=s.to;
      if(!mine(f)||!mine(t)||!linked(s,f).has(t)) throw new Error('Tap two of your lands that are joined by your own lands');
      const n=Math.floor(+a.n||0); if(n<1||n>s.tr[f]-1) throw new Error(`Move 1 to ${s.tr[f]-1} troops`);
      s.tr[f]-=n; s.tr[t]+=n; addLog(r,`🚶 ${me} moved ${n} from ${T[f].n} to ${T[t].n}.`);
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
.cqstage{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.cqsvg{display:block;touch-action:manipulation;border-radius:18px;box-shadow:0 6px 18px rgba(0,0,0,.4)}
.cqsvg .land{cursor:pointer}
.cqsvg .glowT{animation:cqp 1s infinite}
@keyframes cqp{50%{stroke-opacity:.45;stroke-width:.16}}
.cqsvg text{pointer-events:none;font-family:Nunito,system-ui,sans-serif}
.cqside{display:flex;flex-direction:column;gap:8px;width:290px;max-width:100%}
.cqbox{background:rgba(0,0,0,.25);border-radius:14px;padding:10px 12px;font-size:15px}
.cqbox h3{margin:0 0 6px;font-size:15px;opacity:.85}
.cqbox button{padding:9px 12px}
.cqtbl{width:100%;border-collapse:collapse;font-size:14px}
.cqtbl td{padding:3px;text-align:center}.cqtbl td:nth-child(2){text-align:left;font-weight:700}
.cqtbl tr.cur{background:rgba(245,197,66,.18)} .cqtbl tr.out{opacity:.4;text-decoration:line-through}
.cqdice{display:flex;gap:6px;justify-content:center;align-items:center;flex-wrap:wrap}
.cqdie{font-size:40px;line-height:1;width:46px;height:46px;border-radius:9px;display:flex;align-items:center;justify-content:center}
.cqdie.a{background:#e23b3b;color:#fff}.cqdie.d{background:#fff;color:#222}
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
`; document.head.appendChild(st); }

/* ---------- tablet view ---------- */
const DIE=['','⚀','⚁','⚂','⚃','⚄','⚅'];
const mix=(a,b,k)=>{ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); const A=p(a),B=p(b); return '#'+A.map((v,i)=>Math.round(v*(1-k)+B[i]*k).toString(16).padStart(2,'0')).join(''); };
const VB=(()=>{ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; T.forEach(t=>t.cells.forEach(([c,r])=>{ x0=Math.min(x0,cx(c,r)); x1=Math.max(x1,cx(c,r)); y0=Math.min(y0,cy(c,r)); y1=Math.max(y1,cy(c,r)); }));
  return [x0-3.4,y0-2.6,x1-x0+6.8,y1-y0+5.2]; })();
function lanePts(a,b){ let best=null, bd=1e9;
  T[a].cells.forEach(([c1,r1])=>T[b].cells.forEach(([c2,r2])=>{ const d=Math.hypot(cx(c1,r1)-cx(c2,r2),cy(c1,r1)-cy(c2,r2)); if(d<bd){bd=d;best=[cx(c1,r1),cy(c1,r1),cx(c2,r2),cy(c2,r2)];} }));
  return best; }
const LANE_SVG=(()=>{ let g='';
  LANES.forEach(([ka,kb])=>{ const a=IDX[ka], b=IDX[kb];
    if(ka===WRAP[0]&&kb===WRAP[1]){ const A=T[a].cells.reduce((m,c)=>cx(...c)<cx(...m)?c:m), B=T[b].cells.reduce((m,c)=>cx(...c)>cx(...m)?c:m);
      g+=`<path d="M${rd(cx(...A))} ${rd(cy(...A))}H${rd(VB[0]+.3)}M${rd(cx(...B))} ${rd(cy(...B))}H${rd(VB[0]+VB[2]-.3)}" class="lane"/>`;
      const lab=(x,y,t,anc)=>`<text x="${rd(x)}" y="${rd(y)}" font-size=".5" fill="#fff" opacity=".85" text-anchor="${anc}" font-weight="700">${t}</text>`;
      g+=lab(VB[0]+.3,cy(...A)-.5,'◀ to','start')+lab(VB[0]+.3,cy(...A)+1.1,T[b].n,'start')+lab(VB[0]+VB[2]-.3,cy(...B)-.5,'to ▶','end')+lab(VB[0]+VB[2]-.3,cy(...B)+1.1,T[a].n,'end'); return; }
    const [x1,y1,x2,y2]=lanePts(a,b); g+=`<line x1="${rd(x1)}" y1="${rd(y1)}" x2="${rd(x2)}" y2="${rd(y2)}" class="lane"/>`; });
  return g; })();
const ui={n:null,key:'',sel:[],amt:null};
function targets(r){ const s=r.s, cur=r.order[r.turn], out=new Set();
  if(r.status!=='playing') return out;
  if(s.phase==='reinforce'&&s.left>0&&s.hand[cur].length<5) s.own.forEach((o,i)=>{ if(o===cur) out.add(i); });
  if(s.phase==='attack'){ if(s.from>=0&&s.to<0) enemyAdj(s,s.from).forEach(i=>out.add(i)); if(s.from<0) s.own.forEach((o,i)=>{ if(o===cur&&s.tr[i]>=2&&enemyAdj(s,i).length) out.add(i); }); }
  if(s.phase==='fortify'){ if(s.from>=0&&s.to<0) linked(s,s.from).forEach(i=>out.add(i)); if(s.from<0) s.own.forEach((o,i)=>{ if(o===cur&&s.tr[i]>=2&&linked(s,i).size) out.add(i); }); }
  return out; }
export function view(r,bs){
  const s=N(r), cur=r.order[r.turn], playing=r.status==='playing', glow=targets(r);
  let g=`<defs><linearGradient id="cqsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a73b8"/><stop offset="1" stop-color="#174d86"/></linearGradient></defs>
    <rect x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}" fill="url(#cqsea)"/>
    <style>.lane{stroke:#fff;stroke-width:.14;stroke-dasharray:.4 .3;opacity:.75;fill:none}</style>`;
  // waves
  [[3,9],[11,1],[23,8],[10,16],[25,18],[30,13]].forEach(([c,rr])=>{ const x=cx(c,rr), y=cy(c,rr); g+=`<path d="M${x-.8} ${y}q.4 -.4 .8 0t.8 0" stroke="#7fb3e3" stroke-width=".1" fill="none" opacity=".7"/>`; });
  g+=LANE_SVG;
  // coast glow
  T.forEach(t=>{ g+=`<path d="${t.coast}" stroke="#bfe0ff" stroke-width=".55" stroke-linecap="round" opacity=".35" fill="none"/>`; });
  T.forEach((t,i)=>{ const o=s.own[i], base=REGIONS[t.reg].c, fill=o?mix(base,colorOf(r,o),.42):base;
    g+=`<path class="land" d="${t.fill}" fill="${fill}" stroke="${fill}" stroke-width=".06" data-act="cqT" data-t="${i}"/>`; });
  T.forEach(t=>{ g+=`<path d="${t.inner}" stroke="rgba(40,25,10,.45)" stroke-width=".08" fill="none" pointer-events="none"/>`; });
  T.forEach(t=>{ g+=`<path d="${t.coast}" stroke="#3a2812" stroke-width=".16" stroke-linecap="round" fill="none" pointer-events="none"/>`; });
  // highlights
  glow.forEach(i=>{ g+=`<path class="glowT" d="${T[i].edge}" stroke="#f5c542" stroke-width=".26" stroke-linecap="round" fill="none" pointer-events="none"/>`; });
  [[s.from,'#fff'],[s.to,s.phase==='fortify'?'#f5c542':'#ff3b3b']].forEach(([i,c])=>{ if(playing&&i>=0) g+=`<path d="${T[i].edge}" stroke="${c}" stroke-width=".34" stroke-linecap="round" fill="none" pointer-events="none"/>`; });
  if(playing&&s.from>=0&&s.to>=0){ const A=T[s.from], B=T[s.to]; g+=`<line x1="${rd(A.x)}" y1="${rd(A.y)}" x2="${rd(B.x)}" y2="${rd(B.y)}" stroke="${s.phase==='fortify'?'#fff':'#ff3b3b'}" stroke-width=".22" stroke-dasharray=".5 .25" pointer-events="none"/>`; }
  // region labels
  REGIONS.forEach((R,gi)=>{ const held=r.order.find(p=>REG_T[gi].every(i=>s.own[i]===p));
    g+=`<text x="${cx(R.lx,0)}" y="${R.ly*1.5}" font-size=".78" text-anchor="middle" font-weight="900" fill="${held?colorOf(r,held):'#fff'}" stroke="#123" stroke-width=".18" paint-order="stroke" letter-spacing=".08">${R.n.toUpperCase()} +${R.b}</text>`; });
  // names + troop badges
  T.forEach((t,i)=>{ const o=s.own[i], col=o?colorOf(r,o):'#888', tc=o?txtOf(r,o):'#fff', n=s.tr[i]??'';
    const [nx,ny]=NUDGE[t.k]||[0,0];
    g+=`<text x="${rd(t.x+nx)}" y="${rd(t.y-1.05+ny)}" font-size=".56" text-anchor="middle" font-weight="800" fill="#fff" stroke="rgba(20,12,4,.85)" stroke-width=".16" paint-order="stroke">${esc(t.n)}</text>`;
    g+=`<circle cx="${rd(t.x)}" cy="${rd(t.y+.15)}" r=".78" fill="${col}" stroke="#fff" stroke-width=".13" pointer-events="none"/><text x="${rd(t.x)}" y="${rd(t.y+.47)}" font-size="${String(n).length>2?.7:.88}" text-anchor="middle" font-weight="900" fill="${tc}">${n}</text>`; });
  const vw=typeof innerWidth==='number'?innerWidth:1200, W=Math.round(Math.max(300,Math.min(bs*1.6,vw-(vw>1000?340:40)))), svg=`<svg class="cqsvg" viewBox="${VB.map(rd).join(' ')}" width="${W}" height="${Math.round(W*VB[3]/VB[2])}">${g}</svg>`;

  // side panel
  let side='';
  const key=r.turn+'|'+s.phase+'|'+s.from+'|'+s.to; if(ui.key!==key){ ui.key=key; ui.n=null; }
  if(playing&&!(r.players[cur]&&r.players[cur].bot)) side+=controls(r,cur,true);
  if(s.dice){ const A=T[s.dice.f], B=T[s.dice.t]; side+=`<div class="cqbox"><h3>Last battle: ${esc(A.n)} → ${esc(B.n)}</h3><div class="cqdice">${s.dice.a.map(d=>`<div class="cqdie a">${DIE[d]}</div>`).join('')}<b style="margin:0 6px">vs</b>${s.dice.d.map(d=>`<div class="cqdie d">${DIE[d]}</div>`).join('')}</div></div>`; }
  side+=`<div class="cqbox"><table class="cqtbl"><tr class="muted"><td></td><td></td><td>🗺️</td><td>⚔️</td><td>🃏</td><td>+/turn</td></tr>
    ${r.order.map((p,i)=>`<tr class="${playing&&i===r.turn?'cur':''} ${s.out[p]?'out':''}"><td><span class="dot" style="display:inline-block;background:${colorOf(r,p)}"></span></td><td>${esc(nameOf(r,p))}</td><td>${landsOf(r,p)}</td><td>${troopsOf(r,p)}</td><td>${s.hand[p].length}</td><td>${s.out[p]?'':income(r,p).total}</td></tr>`).join('')}</table>
    <div class="muted" style="margin-top:4px">Next card trade: <b>${tradeValue(s.trades)}</b> troops · ${goalOf(r)==='quick'?`Goal: ${QUICK} lands`:'Goal: the whole world'}</div></div>`;
  side+=`<div class="cqbox"><h3>Continent bonuses</h3>${REGIONS.map((R,gi)=>{ const held=r.order.find(p=>REG_T[gi].every(i=>s.own[i]===p));
    return `<div class="cqreg"><span><span class="dot" style="display:inline-block;width:12px;height:12px;background:${R.c}"></span> ${R.n} (${REG_T[gi].length})</span><b style="${held?`color:${colorOf(r,held)}`:''}">+${R.b}${held?' ✓':''}</b></div>`; }).join('')}</div>`;
  return `<div class="cqstage">${svg}<div class="cqside">${side}</div></div>`;
}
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
