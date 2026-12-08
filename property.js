// Mzansi Moguls – a property-trading board game for board.html (our own board, streets and cards).
// Tablet = the board, phones = each player's money, title deeds and buttons.
// State lives in room.s (Firebase rooms/b_<code>). Every move goes through apply().

export const META={name:'Mzansi Moguls',blurb:'Buy South African streets, build houses and towers, charge rent, trade deals. Last one standing – or richest – wins.',min:2,max:4};
const COLORS=['#e23b3b','#2fae4e','#f2c230','#2f74e0'];
const TOKENS=['🚗','🛻','🦏','⚽'];
export const START_CASH=15000, PAYDAY=2000, FINE=500, HOUSES=32, TOWERS=12;
export const GROUPS={
  brown:{c:'#8b5a2b',n:'Brown'}, sky:{c:'#7cc7ef',n:'Sky blue'}, pink:{c:'#d94f9c',n:'Pink'}, orange:{c:'#f08a24',n:'Orange'},
  red:{c:'#d8282f',n:'Red'}, yellow:{c:'#f3d23a',n:'Yellow'}, green:{c:'#2a9d4b',n:'Green'}, navy:{c:'#2a3f9d',n:'Navy'}};
// t: go | st(reet) | tr(ansport) | ut(ility) | luck | stok | tax | cell | braai | busted
const sq=(t,n,o={})=>({t,n,...o});
const st=(n,g,p,city)=>sq('st',n,{g,p,city});
export const SQ=[
  sq('go','Payday',{i:'💰'}), st('Kerk Street','brown',600,'Polokwane'), sq('luck','Lucky Draw',{i:'🎲'}), st('Voortrekker Road','brown',600,'Bellville'), sq('tax','Tax Bill',{i:'🧾',amt:2000}),
  sq('tr','Taxi Rank',{p:2000,i:'🚐'}), st('Main Road','sky',1000,'Muizenberg'), st('Beach Road','sky',1000,'Strand'), sq('stok','Stokvel',{i:'🤝'}), st('Marine Parade','sky',1200,'Durban'),
  sq('cell','Holding Cell',{i:'🚔'}), st('Florida Road','pink',1400,'Durban'), st('Musgrave Road','pink',1400,'Durban'), sq('ut','Power Station',{p:1500,i:'⚡'}), st('Umhlanga Rocks Drive','pink',1600,'Umhlanga'),
  sq('tr','Train Station',{p:2000,i:'🚆'}), st('Vilakazi Street','orange',1800,'Soweto'), sq('luck','Lucky Draw',{i:'🎲'}), st('Bree Street','orange',1800,'Cape Town'), st('Long Street','orange',2000,'Cape Town'),
  sq('braai','Braai Spot',{i:'🍖'}), st('Rivonia Road','red',2200,'Rivonia'), st('Oxford Road','red',2200,'Rosebank'), sq('stok','Stokvel',{i:'🤝'}), st('Jan Smuts Avenue','red',2400,'Parktown'),
  sq('tr','Airport',{p:2000,i:'✈️'}), st('Kloof Street','yellow',2600,'Cape Town'), sq('ut','Water Works',{p:1500,i:'💧'}), st('Victoria Road','yellow',2600,'Bakoven'), st("Chapman's Peak Drive",'yellow',2800,'Hout Bay'),
  sq('busted','Busted!',{i:'👮'}), st('Camps Bay Drive','green',3000,'Camps Bay'), sq('luck','Lucky Draw',{i:'🎲'}), st('Houghton Drive','green',3000,'Houghton'), st('Waterfront Way','green',3200,'Cape Town'),
  sq('tr','Harbour',{p:2000,i:'⚓'}), sq('stok','Stokvel',{i:'🤝'}), st('Sandton Drive','navy',3500,'Sandton'), sq('tax','Toll Gate',{i:'🚧',amt:1000}), st('Clifton Beach Road','navy',4000,'Clifton')];
const R10=x=>Math.round(x/10)*10, R50=x=>Math.round(x/50)*50;
SQ.forEach((s,i)=>{ if(s.t!=='st') return; const b=R10(s.p*.07); s.hc=[500,1000,1500,2000][Math.floor(i/10)];
  s.rent=[b,R50(b*5),R50(b*15),R50(b*40),R50(b*52),R50(b*65)]; });
export const BUYABLE=SQ.map((s,i)=>i).filter(i=>SQ[i].p);
export const GROUP_SQ={}; SQ.forEach((s,i)=>{ if(s.t==='st') (GROUP_SQ[s.g]=GROUP_SQ[s.g]||[]).push(i); });
const TR_SQ=SQ.map((s,i)=>i).filter(i=>SQ[i].t==='tr'), UT_SQ=SQ.map((s,i)=>i).filter(i=>SQ[i].t==='ut');
const CELL=10;

// cards. t: move(to) back(n) cash(amt) each(amt: + = everyone pays you, − = you pay everyone) repair(h,tw) cell free near
export const LUCK=[
  {x:'Advance to Payday. Collect R2 000.',t:'move',to:0},
  {x:'Treat yourself! Advance to Clifton Beach Road.',t:'move',to:39},
  {x:'Jol on Long Street. Advance there – if you pass Payday, collect R2 000.',t:'move',to:19},
  {x:'Catch a flight: advance to the Airport.',t:'move',to:25},
  {x:'Hop in a taxi to the nearest transport square.',t:'near'},
  {x:'Wrong turn at the robot! Go back 3 squares.',t:'back',n:3},
  {x:'Speeding fine on the N1. Pay R300.',t:'cash',amt:-300},
  {x:'Load-shedding spoilt the freezer. Pay R500.',t:'cash',amt:-500},
  {x:'You win the Lotto! Collect R1 500.',t:'cash',amt:1500},
  {x:'You sell your old bakkie. Collect R1 000.',t:'cash',amt:1000},
  {x:'You are voted braai master. Pay every player R200 for the meat.',t:'each',amt:-200},
  {x:'Potholes on all your streets! Pay R250 per house and R1 000 per tower.',t:'repair',h:250,tw:1000},
  {x:'Busted! Go straight to the Holding Cell. Do not pass Payday.',t:'cell'},
  {x:'Get out of the Holding Cell free. Keep this card until you need it.',t:'free'}];
export const STOK=[
  {x:'Stokvel payout! Collect R2 000.',t:'cash',amt:2000},
  {x:'Tax refund. Collect R200.',t:'cash',amt:200},
  {x:'It\'s your birthday! Every player gives you R100.',t:'each',amt:100},
  {x:'Granny left you something in her will. Collect R1 000.',t:'cash',amt:1000},
  {x:'Your holiday savings mature. Collect R1 000.',t:'cash',amt:1000},
  {x:'You win the potjiekos competition. Collect R500.',t:'cash',amt:500},
  {x:'Doctor\'s visit. Pay R500.',t:'cash',amt:-500},
  {x:'School fees are due. Pay R1 000.',t:'cash',amt:-1000},
  {x:'Rugby final tickets. Pay R500.',t:'cash',amt:-500},
  {x:'Advance to Payday. Collect R2 000.',t:'move',to:0},
  {x:'Street repairs. Pay R400 per house and R1 150 per tower.',t:'repair',h:400,tw:1150},
  {x:'Caught jumping the queue at Home Affairs! Go to the Holding Cell.',t:'cell'},
  {x:'Get out of the Holding Cell free. Keep this card until you need it.',t:'free'}];

/* ---------- helpers ---------- */
const roll6=()=>1+Math.floor(Math.random()*6);
function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
const nameOf=(r,p)=>(r.players[p]&&r.players[p].name)||'?';
function addLog(r,m){ r.log=[...(r.log||[]),m].slice(-8); }
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const money=n=>(n<0?'−':'')+'R'+Math.abs(Math.round(n)).toLocaleString('en-ZA').replace(/,/g,' ');
export const colorOf=(r,p)=>COLORS[r.order.indexOf(p)]||'#999';
export const tokenOf=(r,p)=>TOKENS[r.order.indexOf(p)]||'●';
const K=i=>'q'+i;

export function N(r){ const s=r.s=r.s||{};
  s.own=s.own||{}; s.hs=s.hs||{}; s.mort=s.mort||{}; s.pos=s.pos||{}; s.cash=s.cash||{}; s.jail=s.jail||{}; s.out=s.out||{}; s.free=s.free||{}; s.owe=s.owe||{};
  s.deckL=s.deckL||[]; s.deckS=s.deckS||[]; s.dice=s.dice||null; s.dbl=s.dbl||0; s.n=s.n||0;
  if(s.trade){ s.trade.give=s.trade.give||[]; s.trade.get=s.trade.get||[]; s.trade.cash=s.trade.cash||0; }
  (r.order||[]).forEach(p=>{ if(s.pos[p]==null) s.pos[p]=0; if(s.cash[p]==null) s.cash[p]=0; s.free[p]=s.free[p]||[]; });
  return s; }
export const owner=(s,i)=>s.own[K(i)]||null;
export const houses=(s,i)=>s.hs[K(i)]||0;
export const isMort=(s,i)=>!!s.mort[K(i)];
export const ownedBy=(s,p)=>BUYABLE.filter(i=>owner(s,i)===p);
export const fullSet=(s,g,p)=>GROUP_SQ[g].every(i=>owner(s,i)===p);
const groupHouses=(s,g)=>GROUP_SQ[g].reduce((a,i)=>a+houses(s,i),0);
export function supply(s){ let h=0,t=0; Object.values(s.hs).forEach(n=>{ if(n===5) t++; else h+=n; }); return {h:HOUSES-h,t:TOWERS-t}; }
export const alive=(r)=>r.order.filter(p=>!r.s.out[p]);
export function rentOf(r,i,diceSum){ const s=r.s, o=owner(s,i), q=SQ[i]; if(!o||isMort(s,i)) return 0;
  if(q.t==='st'){ const h=houses(s,i); return h?q.rent[h]:q.rent[0]*(fullSet(s,q.g,o)?2:1); }
  if(q.t==='tr'){ const n=TR_SQ.filter(j=>owner(s,j)===o).length; return 250*2**(n-1); }
  if(q.t==='ut'){ const n=UT_SQ.filter(j=>owner(s,j)===o).length; return (diceSum||7)*(n===2?100:40); }
  return 0; }
export function netWorth(r,p){ const s=r.s; let n=s.cash[p]||0;
  ownedBy(s,p).forEach(i=>{ n+=isMort(s,i)?SQ[i].p/2:SQ[i].p; const h=houses(s,i); if(h) n+=h*SQ[i].hc; }); return n; }
// money a player could raise by selling all buildings and mortgaging everything
export function raisable(r,p){ const s=r.s; let n=0; ownedBy(s,p).forEach(i=>{ n+=houses(s,i)*SQ[i].hc/2; if(!isMort(s,i)) n+=SQ[i].p/2; }); return n; }
export const unmortCost=i=>R10(SQ[i].p/2*1.1);
export const cur=r=>r.order[r.turn];

/* ---------- money ---------- */
function pay(r,from,to,amt,why){ const s=r.s; if(amt<=0) return;
  s.cash[from]-=amt; if(to&&to!=='bank') s.cash[to]+=amt;
  if(s.cash[from]<0){ s.owe[from]=to||'bank'; addLog(r,`⚠️ ${nameOf(r,from)} is ${money(-s.cash[from])} short – sell or mortgage to pay${why?` (${why})`:''}.`); } }
function gain(r,p,amt){ r.s.cash[p]+=amt; }

/* ---------- setup ---------- */
export function init(r){
  r.s={}; const s=N(r);
  r.order.forEach(p=>{ s.pos[p]=0; s.cash[p]=START_CASH; s.free[p]=[]; });
  s.deckL=shuffle(LUCK.map((_,i)=>i)); s.deckS=shuffle(STOK.map((_,i)=>i));
  s.phase='roll'; s.dbl=0; s.n=0;
}

/* ---------- moving & landing ---------- */
function moveTo(r,p,to,passGo=true){ const s=r.s, from=s.pos[p];
  if(passGo&&to<from&&to!==0){ gain(r,p,PAYDAY); addLog(r,`💰 ${nameOf(r,p)} passes Payday: +${money(PAYDAY)}`); }
  if(passGo&&to===0&&from!==0){ gain(r,p,PAYDAY); addLog(r,`💰 ${nameOf(r,p)} lands on Payday: +${money(PAYDAY)}`); }
  s.pos[p]=to; }
function toCell(r,p){ const s=r.s; s.pos[p]=CELL; s.jail[p]=1; s.again=false; s.dbl=0; addLog(r,`🚔 ${nameOf(r,p)} goes to the Holding Cell!`); }
function land(r,p){ const s=r.s, i=s.pos[p], q=SQ[i];
  if(q.p){ const o=owner(s,i);
    if(!o){ s.phase='buy'; return; }
    if(o!==p){ if(isMort(s,i)) addLog(r,`${q.n} is mortgaged – no rent.`);
      else { const amt=rentOf(r,i,s.dice?s.dice[0]+s.dice[1]:7); pay(r,p,o,amt); addLog(r,`🏠 ${nameOf(r,p)} pays ${money(amt)} rent to ${nameOf(r,o)} for ${q.n}.`); } }
  } else if(q.t==='tax'){ pay(r,p,'bank',q.amt); addLog(r,`${q.i} ${nameOf(r,p)} pays ${money(q.amt)} – ${q.n}.`); }
  else if(q.t==='busted'){ toCell(r,p); }
  else if(q.t==='luck'||q.t==='stok'){ drawCard(r,p,q.t==='luck'?'L':'S'); return; }
}
function drawCard(r,p,d){ const s=r.s, deck=d==='L'?s.deckL:s.deckS, list=d==='L'?LUCK:STOK;
  const ci=deck.shift(); const c=list[ci]; s.card={d,i:ci,p}; s.cardN=(s.cardN||0)+1;
  addLog(r,`${d==='L'?'🎲 Lucky Draw':'🤝 Stokvel'} – ${nameOf(r,p)}: ${c.x}`);
  if(c.t==='free'){ s.free[p]=[...s.free[p],d+ci]; } else deck.push(ci);
  switch(c.t){
    case 'move': moveTo(r,p,c.to); land(r,p); return;
    case 'near': { const at=s.pos[p], to=TR_SQ.find(j=>j>at)??TR_SQ[0]; moveTo(r,p,to); land(r,p); return; }
    case 'back': s.pos[p]=(s.pos[p]+40-c.n)%40; land(r,p); return;
    case 'cash': if(c.amt>0) gain(r,p,c.amt); else pay(r,p,'bank',-c.amt); return;
    case 'each': alive(r).forEach(q=>{ if(q===p) return; if(c.amt>0) pay(r,q,p,c.amt); else pay(r,p,q,-c.amt); }); return;
    case 'repair': { let n=0; ownedBy(s,p).forEach(i=>{ const h=houses(s,i); n+=h===5?c.tw:h*c.h; }); if(n) pay(r,p,'bank',n); addLog(r,`${nameOf(r,p)} pays ${money(n)} for repairs.`); return; }
    case 'cell': toCell(r,p); return;
  } }
function afterMove(r){ const s=r.s; if(s.phase==='buy') return; s.phase=s.again?'roll':'end'; }

function nextTurn(r){ const s=r.s; let t=r.turn;
  for(let k=0;k<r.order.length;k++){ t=(t+1)%r.order.length; if(!s.out[r.order[t]]) break; }
  r.turn=t; s.phase='roll'; s.dbl=0; s.again=false; s.dice=null; s.card=null; s.trade=null; s.n++; }
function finish(r,p,msg){ r.status='over'; r.winner=p; if(p) r.players[p].wins=(r.players[p].wins||0)+1; addLog(r,msg); }
function checkLast(r){ const a=alive(r); if(a.length===1) finish(r,a[0],`🏆 ${nameOf(r,a[0])} is the last mogul standing and wins!`); }

function bankrupt(r,p){ const s=r.s, to=s.owe[p]&&s.owe[p]!=='bank'&&!s.out[s.owe[p]]?s.owe[p]:null;
  ownedBy(s,p).forEach(i=>{ const k=K(i); delete s.hs[k]; if(to){ s.own[k]=to; } else { delete s.own[k]; delete s.mort[k]; } });
  if(to&&s.cash[p]>0) s.cash[to]+=s.cash[p];
  (s.free[p]||[]).forEach(c=>{ if(to) s.free[to]=[...(s.free[to]||[]),c]; else (c[0]==='L'?s.deckL:s.deckS).push(+c.slice(1)); });
  s.free[p]=[]; s.cash[p]=0; s.out[p]=1; delete s.owe[p]; delete s.jail[p];
  if(s.trade&&(s.trade.from===p||s.trade.to===p)) s.trade=null;
  addLog(r,`💸 ${nameOf(r,p)} is bankrupt!${to?` Everything goes to ${nameOf(r,to)}.`:' Their streets go back to the bank.'}`);
  checkLast(r);
  if(r.status==='playing'&&cur(r)===p) nextTurn(r); }

export function resign(r,p){ const s=N(r); if(s.out[p]) throw new Error('You are already out'); addLog(r,`${nameOf(r,p)} resigned.`); s.owe[p]='bank'; s.cash[p]=Math.min(s.cash[p],0); bankrupt(r,p); return r; }

/* ---------- building rules ---------- */
export function canBuild(r,p,i){ const s=r.s, q=SQ[i]; if(q.t!=='st'||owner(s,i)!==p||!fullSet(s,q.g,p)) return false;
  if(GROUP_SQ[q.g].some(j=>isMort(s,j))) return false; const h=houses(s,i); if(h>=5) return false;
  if(GROUP_SQ[q.g].some(j=>houses(s,j)<h)) return false; const sp=supply(s); if(h===4?sp.t<1:sp.h<1) return false;
  return s.cash[p]>=q.hc; }
export function canSell(r,p,i){ const s=r.s, q=SQ[i]; if(q.t!=='st'||owner(s,i)!==p) return false; const h=houses(s,i); if(!h) return false;
  if(GROUP_SQ[q.g].some(j=>houses(s,j)>h)) return false; if(h===5&&supply(s).h<4) return false; return true; }
export function canMort(r,p,i){ const s=r.s, q=SQ[i]; if(owner(s,i)!==p||isMort(s,i)) return false; if(q.t==='st'&&groupHouses(s,q.g)) return false; return true; }
export const tradable=(s,i)=>!(SQ[i].t==='st'&&groupHouses(s,SQ[i].g));

/* ---------- actions ---------- */
export function apply(r,pid,a){
  const s=N(r), me=nameOf(r,pid), c=cur(r), mine=c===pid;
  if(s.out[pid]) throw new Error('You are out of the game');
  switch(a.type){
    // money management – any time (to pay debts off-turn)
    case 'ptSell':{ const i=+a.sq; if(!canSell(r,pid,i)) throw new Error("Can't sell there – sell evenly across the colour set");
      const k=K(i), h=houses(s,i); s.hs[k]=h-1; if(!s.hs[k]) delete s.hs[k]; gain(r,pid,SQ[i].hc/2); fixDebt(r,pid);
      addLog(r,`${me} sells a ${h===5?'tower':'house'} on ${SQ[i].n} for ${money(SQ[i].hc/2)}.`); return r; }
    case 'ptMort':{ const i=+a.sq; if(!canMort(r,pid,i)) throw new Error('Sell the houses in that colour set first');
      s.mort[K(i)]=1; gain(r,pid,SQ[i].p/2); fixDebt(r,pid); addLog(r,`${me} mortgages ${SQ[i].n} for ${money(SQ[i].p/2)}.`); return r; }
    case 'ptBankrupt':{ if(s.cash[pid]>=0) throw new Error("You're not in debt"); bankrupt(r,pid); return r; }
    case 'ptTradeYes': case 'ptTradeNo':{ const t=s.trade; if(!t||t.to!==pid) throw new Error('No deal waiting for you');
      if(a.type==='ptTradeNo'){ s.trade=null; addLog(r,`❌ ${me} turns down ${nameOf(r,t.from)}'s deal.`); return r; }
      doTrade(r,t); return r; }
    case 'ptEndGame':{ const a2=alive(r), best=a2.reduce((b,p)=>netWorth(r,p)>netWorth(r,b)?p:b,a2[0]);
      addLog(r,'Game ended early – richest player wins: '+a2.map(p=>`${nameOf(r,p)} ${money(netWorth(r,p))}`).join(', '));
      finish(r,best,`🏆 ${nameOf(r,best)} is the richest with ${money(netWorth(r,best))} and wins!`); return r; }
  }
  if(!mine) throw new Error(`It's ${nameOf(r,c)}'s turn`);
  switch(a.type){
    case 'ptRoll':{
      if(s.phase!=='roll') throw new Error(s.phase==='buy'?'Buy or pass first':'You already rolled – tap End turn');
      if(s.cash[pid]<0) throw new Error('Pay your debt first – sell or mortgage');
      if(s.trade) throw new Error('Wait for your deal to be answered (or cancel it)');
      const d=[roll6(),roll6()], dbl=d[0]===d[1], sum=d[0]+d[1]; s.dice=d; s.card=null; s.rollN=(s.rollN||0)+1;
      if(s.jail[pid]){
        if(dbl){ delete s.jail[pid]; addLog(r,`🎲 ${me} rolls a double ${d[0]} and walks out of the cell!`); s.again=false; moveTo(r,pid,(s.pos[pid]+sum)%40); land(r,pid); afterMove(r); return r; }
        if(s.jail[pid]>=3){ delete s.jail[pid]; pay(r,pid,'bank',FINE); addLog(r,`🎲 ${me} rolls ${sum} – no double after 3 tries, pays ${money(FINE)} and moves.`); s.again=false; moveTo(r,pid,(s.pos[pid]+sum)%40); land(r,pid); afterMove(r); return r; }
        s.jail[pid]++; addLog(r,`🎲 ${me} rolls ${d[0]}+${d[1]} – no double, still in the cell.`); s.phase='end'; return r; }
      if(dbl){ s.dbl++; if(s.dbl>=3){ addLog(r,`🎲 ${me} rolls a third double in a row – speeding!`); toCell(r,pid); s.phase='end'; return r; } }
      s.again=dbl; addLog(r,`🎲 ${me} rolls ${d[0]}+${d[1]}=${sum}${dbl?' – double, roll again after this!':''}`);
      moveTo(r,pid,(s.pos[pid]+sum)%40); land(r,pid); afterMove(r); return r; }
    case 'ptFine':{ if(s.phase!=='roll'||!s.jail[pid]) throw new Error("You're not in the cell");
      if(s.cash[pid]<FINE) throw new Error(`You need ${money(FINE)}`); s.cash[pid]-=FINE; delete s.jail[pid]; addLog(r,`${me} pays ${money(FINE)} bail and leaves the cell.`); return r; }
    case 'ptFree':{ if(s.phase!=='roll'||!s.jail[pid]) throw new Error("You're not in the cell"); const card=s.free[pid][0]; if(!card) throw new Error('No get-out card');
      s.free[pid]=s.free[pid].slice(1); (card[0]==='L'?s.deckL:s.deckS).push(+card.slice(1)); delete s.jail[pid]; addLog(r,`${me} uses a get-out-free card.`); return r; }
    case 'ptBuy':{ if(s.phase!=='buy') throw new Error('Nothing to buy'); const i=s.pos[pid], q=SQ[i];
      if(s.cash[pid]<q.p) throw new Error(`You need ${money(q.p)} – mortgage something first, or pass`);
      s.cash[pid]-=q.p; s.own[K(i)]=pid; addLog(r,`🔑 ${me} buys ${q.n} for ${money(q.p)}.`); s.phase=s.again?'roll':'end'; return r; }
    case 'ptPass':{ if(s.phase!=='buy') throw new Error('Nothing to pass on'); addLog(r,`${me} passes on ${SQ[s.pos[pid]].n}.`); s.phase=s.again?'roll':'end'; return r; }
    case 'ptBuild':{ const i=+a.sq; if(s.phase==='buy') throw new Error('Buy or pass first'); if(!canBuild(r,pid,i)) throw new Error('You need the whole colour set, build evenly, and have the cash');
      const k=K(i); s.hs[k]=houses(s,i)+1; s.cash[pid]-=SQ[i].hc; addLog(r,`${s.hs[k]===5?'🏢':'🏠'} ${me} builds a ${s.hs[k]===5?'tower':'house'} on ${SQ[i].n} (${money(SQ[i].hc)}).`); return r; }
    case 'ptUnmort':{ const i=+a.sq; if(owner(s,i)!==pid||!isMort(s,i)) throw new Error('Not mortgaged'); const cst=unmortCost(i);
      if(s.cash[pid]<cst) throw new Error(`You need ${money(cst)}`); s.cash[pid]-=cst; delete s.mort[K(i)]; addLog(r,`${me} pays off the mortgage on ${SQ[i].n} (${money(cst)}).`); return r; }
    case 'ptTrade':{ if(s.phase==='buy') throw new Error('Buy or pass first'); if(s.trade) throw new Error('You already have a deal on the table');
      const to=a.to; if(!r.players[to]||to===pid||s.out[to]) throw new Error('Pick a player to trade with');
      const give=(a.give||[]).map(Number), get=(a.get||[]).map(Number), cash=Math.round(+a.cash||0);
      if(!give.length&&!get.length&&!cash) throw new Error('Put something in the deal');
      if(give.some(i=>owner(s,i)!==pid)||get.some(i=>owner(s,i)!==to)) throw new Error('Those streets changed hands');
      if([...give,...get].some(i=>!tradable(s,i))) throw new Error('Sell the houses in a colour set before trading its streets');
      if(cash>0&&s.cash[pid]<cash) throw new Error("You don't have that much cash"); if(cash<0&&s.cash[to]<-cash) throw new Error(`${nameOf(r,to)} doesn't have that much cash`);
      s.trade={from:pid,to,give,get,cash}; if(r.players[pid].bot) s.bAsk={...(s.bAsk||{}),[pid]:s.n}; addLog(r,`🤝 ${me} offers ${nameOf(r,to)} a deal.`); return r; }
    case 'ptTradeCancel':{ if(!s.trade) throw new Error('No deal'); s.trade=null; return r; }
    case 'ptEnd':{ if(s.phase==='buy') throw new Error('Buy or pass first'); if(s.phase==='roll') throw new Error(s.again?'You rolled a double – roll again':'Roll first');
      if(s.cash[pid]<0) throw new Error('Pay your debt first – sell, mortgage, or declare bankruptcy');
      if(s.trade) s.trade=null; nextTurn(r); return r; }
  }
  throw new Error('Unknown move');
}
function fixDebt(r,p){ const s=r.s; if(s.cash[p]>=0&&s.owe[p]){ delete s.owe[p]; addLog(r,`✅ ${nameOf(r,p)} has paid their debt.`); } }
function doTrade(r,t){ const s=r.s;
  if(t.give.some(i=>owner(s,i)!==t.from)||t.get.some(i=>owner(s,i)!==t.to)||[...t.give,...t.get].some(i=>!tradable(s,i))){ s.trade=null; throw new Error('The deal is out of date'); }
  if(t.cash>0&&s.cash[t.from]<t.cash||t.cash<0&&s.cash[t.to]<-t.cash){ s.trade=null; throw new Error('Not enough cash for that deal any more'); }
  t.give.forEach(i=>s.own[K(i)]=t.to); t.get.forEach(i=>s.own[K(i)]=t.from); s.cash[t.from]-=t.cash; s.cash[t.to]+=t.cash; s.trade=null;
  addLog(r,`✅ Deal done: ${nameOf(r,t.from)} ↔ ${nameOf(r,t.to)}. ${dealText(r,t)}`); }
export function dealText(r,t){ const nm=l=>l.map(i=>SQ[i].n).join(', ');
  const a=[...(t.give.length?[nm(t.give)]:[]),...(t.cash>0?[money(t.cash)]:[])].join(' + ')||'nothing';
  const b=[...(t.get.length?[nm(t.get)]:[]),...(t.cash<0?[money(-t.cash)]:[])].join(' + ')||'nothing';
  return `${nameOf(r,t.from)} gives ${a}; ${nameOf(r,t.to)} gives ${b}.`; }

/* ---------- table text ---------- */
export function hint(r){ const s=N(r), p=cur(r);
  if(s.trade) return `🤝 Deal offered to ${esc(nameOf(r,s.trade.to))} – they answer on their phone`;
  const debt=alive(r).filter(q=>s.cash[q]<0); if(debt.length) return `${debt.map(q=>esc(nameOf(r,q))).join(', ')} must raise money on their phone`;
  if(s.phase==='buy') return `Buy ${esc(SQ[s.pos[p]].n)} for ${money(SQ[s.pos[p]].p)}? Decide on your phone`;
  if(s.phase==='roll') return s.jail[p]?'In the Holding Cell: roll for a double, pay bail or use a card':s.again?'Double! Roll again on your phone':'Roll the dice on your phone';
  return 'Build, trade or mortgage on your phone – then End turn'; }
export function chip(r,p){ const s=N(r); if(r.status==='lobby'||!s.cash||s.cash[p]==null) return `${r.players[p].wins||0} win${r.players[p].wins===1?'':'s'}`;
  if(s.out[p]) return 'Bankrupt'; return `${money(s.cash[p])} · ${ownedBy(s,p).length} deeds`; }

/* ---------- styles ---------- */
if(typeof document!=='undefined'&&!document.getElementById('ptcss')){ const st=document.createElement('style'); st.id='ptcss'; st.textContent=`
.ptstage{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.ptb{display:grid;grid-template-columns:1.3fr repeat(9,1fr) 1.3fr;grid-template-rows:1.3fr repeat(9,1fr) 1.3fr;width:var(--bs);height:var(--bs);background:#cfe8cf;border:4px solid #1d3b22;border-radius:8px;gap:1px;font-size:calc(var(--bs)/78);color:#1a1a1a;position:relative}
.ptq{background:#f4f1e4;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;overflow:hidden;cursor:pointer;line-height:1.05;padding:1px}
.ptq.corner{justify-content:center;font-weight:800;font-size:1.25em}
.ptq .band{width:100%;height:22%;flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:1px}
.ptq .nm{font-weight:800;padding:0 1px;overflow-wrap:normal;word-break:normal;letter-spacing:-.02em}
.ptq:not(.side):not(.corner) .nm{font-size:.92em}
.ptq:not(.side):not(.corner){padding-bottom:calc(var(--bs)/110)}.ptq.top{padding-bottom:1px;padding-top:calc(var(--bs)/110)}
.ptq .pr{font-weight:700;opacity:.75}
.ptq .pr.rent{opacity:1;color:#0b6b2a}.ptq .pr.rent::before{content:'Rent ';font-weight:600;opacity:.8}
.ptq .ct{font-weight:500;font-size:.78em;opacity:.65;letter-spacing:0}
.ptq .ic{font-size:1.9em;line-height:1}
.ptq.side .band{height:100%;width:22%;position:absolute;left:0;top:0;flex-direction:column}
.ptq.side.r .band{left:auto;right:0}
.ptq.side{padding-left:24%;padding-right:calc(var(--bs)/110)}.ptq.side.r{padding-left:calc(var(--bs)/110);padding-right:24%}
.ptq.top{flex-direction:column-reverse}.ptq.top .own{bottom:auto;top:0}
.ptq.mort{background:repeating-linear-gradient(45deg,#ddd,#ddd 4px,#ccc 4px,#ccc 8px)}
.ptq .own{position:absolute;bottom:0;left:0;right:0;height:calc(var(--bs)/95)}
.ptq.side .own{top:0;bottom:0;left:auto;right:0;width:calc(var(--bs)/95);height:auto}.ptq.side.r .own{right:auto;left:0}
.ptq.sel{outline:3px solid #f5c542;z-index:2}
.pthouse{width:22%;max-width:9px;aspect-ratio:1;background:#2fae4e;border:1px solid #0b3d18;border-radius:1px}
.pttower{font-size:1.2em;line-height:1}
.pttoks{position:absolute;inset:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;pointer-events:none;gap:1px}
.pttok{width:calc(var(--bs)/26);height:calc(var(--bs)/26);border-radius:50%;border:2px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font-size:calc(var(--bs)/48)}
.ptmid{grid-column:2/11;grid-row:2/11;background:radial-gradient(circle,#e9f6e4,#b9dcb2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--bs)/80);padding:4%;color:#1d3b22}
.ptlogo{font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:calc(var(--bs)/13);line-height:1;transform:rotate(-8deg);color:#c4161c;text-shadow:3px 3px 0 #f5c542}
.ptdice{display:flex;gap:8px}.ptdie{font-size:calc(var(--bs)/11);line-height:1;background:#fff;color:#222;border-radius:10px;padding:0 4px}
.ptcard{background:#fff;border-radius:12px;padding:10px 14px;max-width:80%;box-shadow:0 4px 12px rgba(0,0,0,.3);font-size:calc(var(--bs)/44);text-align:center}
.ptcard b{display:block;margin-bottom:4px}
.ptside{display:flex;flex-direction:column;gap:8px;width:310px;max-width:100%}
.ptbox{background:rgba(0,0,0,.25);border-radius:14px;padding:10px 12px;font-size:15px}
.ptbox h3{margin:0 0 6px;font-size:15px;opacity:.85}
.ptsc{width:100%;border-collapse:collapse;font-size:15px}.ptsc td{padding:4px 3px}.ptsc tr.cur{background:rgba(245,197,66,.18)}.ptsc tr.out{opacity:.4;text-decoration:line-through}
.phone .ptdeed{margin-right:26px}
.ptdeed{background:#fff;color:#1a1a1a;border-radius:12px;overflow:hidden;font-size:14px}
.ptdeed .hd{padding:8px;text-align:center;font-weight:800;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.ptdeed table{width:100%;border-collapse:collapse}.ptdeed td{padding:2px 10px}.ptdeed td:last-child{text-align:right;font-weight:700}
.ptcash{font-size:34px;font-weight:900;text-align:center;color:var(--gold)}
.ptcash.neg{color:#ff6b6b}
.ptsec{background:rgba(0,0,0,.25);border-radius:14px;padding:10px}
.ptsec h3{margin:0 0 8px;font-size:15px}
.ptprop{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.08);border-radius:10px;padding:6px;margin:4px 0;font-size:14px;flex-wrap:wrap}
.ptprop .sw{width:14px;height:34px;border-radius:4px;flex:0 0 auto}
.ptprop .tx{flex:1;min-width:120px}.ptprop .tx b{display:block;font-size:15px}
.ptprop button{padding:7px 9px;font-size:13px}
.ptpick{display:flex;flex-wrap:wrap;gap:5px}
.ptpick button{padding:6px 8px;font-size:13px;background:rgba(255,255,255,.12);color:#fff;border-left:6px solid var(--sw)}
.ptpick button.sel{background:var(--gold);color:#2a2000}
.ptstep{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap}
.ptstep button{padding:8px 10px;background:rgba(255,255,255,.18);color:#fff}
`; document.head.appendChild(st); }

/* ---------- tablet view ---------- */
const DIE=['','⚀','⚁','⚂','⚃','⚄','⚅'];
// grid cell for square i on an 11×11 grid (Payday bottom-right, going clockwise like a clock face seen from above)
function cell(i){ if(i<=10) return [11-i,11]; if(i<=20) return [1,11-(i-10)]; if(i<=30) return [1+(i-20),1]; return [11,1+(i-30)]; }
let infoSq=-1;
export function deed(r,i){ const s=r.s, q=SQ[i], o=owner(s,i);
  const col=q.t==='st'?GROUPS[q.g].c:'#444';
  let rows='';
  if(q.t==='st') rows=`<tr><td>Rent</td><td>${money(q.rent[0])}</td></tr><tr><td>…whole colour set</td><td>${money(q.rent[0]*2)}</td></tr>${[1,2,3,4].map(h=>`<tr><td>With ${h} house${h>1?'s':''}</td><td>${money(q.rent[h])}</td></tr>`).join('')}<tr><td>With a tower 🏢</td><td>${money(q.rent[5])}</td></tr><tr><td>House / tower costs</td><td>${money(q.hc)}</td></tr>`;
  if(q.t==='tr') rows=[1,2,3,4].map(n=>`<tr><td>Own ${n} transport</td><td>${money(250*2**(n-1))}</td></tr>`).join('');
  if(q.t==='ut') rows=`<tr><td>Own 1: dice ×</td><td>R40</td></tr><tr><td>Own both: dice ×</td><td>R100</td></tr>`;
  if(q.p) rows+=`<tr><td>Price · mortgage</td><td>${money(q.p)} · ${money(q.p/2)}</td></tr>`;
  return `<div class="ptdeed"><div class="hd" style="background:${col}">${q.i||''} ${esc(q.n)}${q.city?`<div style="font-weight:600;font-size:12px">${esc(q.city)}</div>`:''}</div>${rows?`<table>${rows}</table>`:''}
    ${o?`<div style="padding:4px 10px 8px;font-weight:700">Owner: <span style="color:${colorOf(r,o)}">●</span> ${esc(nameOf(r,o))}${isMort(s,i)?' · MORTGAGED':''}${houses(s,i)?` · ${houses(s,i)===5?'tower':houses(s,i)+' house'+(houses(s,i)>1?'s':'')}`:''}</div>`:q.p?'<div style="padding:4px 10px 8px" class="muted">For sale</div>':''}</div>`; }
export function view(r,bs){
  const s=N(r), playing=r.status==='playing', c=cur(r), big=bs>=640;
  let cells='';
  SQ.forEach((q,i)=>{ const [x,y]=cell(i), corner=i%10===0, side=!corner&&(x===1||x===11), o=owner(s,i), h=houses(s,i);
    const band=q.t==='st'?`<div class="band" style="background:${GROUPS[q.g].c}">${h===5?'<span class="pttower">🏢</span>':Array.from({length:h},()=>'<span class="pthouse"></span>').join('')}</div>`:'';
    const toks=alive(r).filter(p=>s.pos[p]===i).map(p=>`<span class="pttok" style="background:${colorOf(r,p)}">${tokenOf(r,p)}</span>`).join('');
    const top=y===1;
    const short=q.n.replace(' Street',' St').replace(' Road',' Rd').replace(' Avenue',' Ave').replace(' Drive',' Dr');
    const inner=corner?`<div class="ic">${q.i}</div><div>${esc(q.n)}</div>${i===0?`<div class="pr">+${money(PAYDAY)}</div>`:''}`
      :`${band}${q.t!=='st'?`<div class="ic">${q.i}</div>`:''}<div class="nm">${esc(short)}${big&&q.city?`<div class="ct">${esc(q.city)}</div>`:''}</div>${o&&!isMort(s,i)?`<div class="pr rent">${q.t==='ut'?'Dice×'+rentOf(r,i,1):money(rentOf(r,i,7))}</div>`:`<div class="pr">${isMort(s,i)?'Mortgaged':q.p?money(q.p):q.amt?money(q.amt):''}</div>`}`;
    cells+=`<div class="ptq ${corner?'corner':''} ${side?'side':''} ${x===1?'r':''} ${top?'top':''} ${isMort(s,i)?'mort':''} ${infoSq===i?'sel':''}" style="grid-column:${x};grid-row:${y}" data-act="ptInfo" data-sq="${i}">${inner}${o?`<div class="own" style="background:${colorOf(r,o)}"></div>`:''}<div class="pttoks">${toks}</div></div>`; });
  const card=s.card?(s.card.d==='L'?LUCK:STOK)[s.card.i]:null;
  const mid=`<div class="ptmid"><div class="ptlogo">Mzansi<br>Moguls</div>
    ${s.dice?`<div class="ptdice">${s.dice.map(d=>`<span class="ptdie">${DIE[d]}</span>`).join('')}</div>`:''}
    ${card?`<div class="ptcard"><b>${s.card.d==='L'?'🎲 Lucky Draw':'🤝 Stokvel'}</b>${esc(card.x)}</div>`:''}
    ${playing&&s.trade?`<div class="ptcard" style="border:3px solid #f5c542"><b>🤝 Deal on the table</b>${esc(dealText(r,s.trade))}<div style="opacity:.7;margin-top:4px">${esc(nameOf(r,s.trade.to))}: accept or decline on your phone</div></div>`:''}</div>`;
  const board=`<div class="ptb" style="--bs:${bs}px">${cells}${mid}</div>`;
  let side='';
  side+=`<div class="ptbox"><table class="ptsc">${r.order.map((p,k)=>`<tr class="${playing&&k===r.turn?'cur':''} ${s.out[p]?'out':''}"><td><span class="pttok" style="display:inline-flex;--bs:520px;background:${colorOf(r,p)}">${tokenOf(r,p)}</span></td><td><b>${esc(nameOf(r,p))}</b>${s.jail[p]?' 🚔':''}${(s.free[p]||[]).length?' 🗝️':''}</td><td style="text-align:right;font-weight:800;${s.cash[p]<0?'color:#ff6b6b':''}">${money(s.cash[p])}</td><td class="muted" style="text-align:right">${ownedBy(s,p).length}🔑</td></tr>`).join('')}</table>
    <div class="muted" style="margin-top:4px">Houses left ${supply(s).h} · Towers left ${supply(s).t}</div></div>`;
  if(infoSq>=0) side+=`${deed(r,infoSq)}<button class="ghost" data-act="ptInfo" data-sq="-1">Close card</button>`;
  else side+=`<div class="muted" style="text-align:center">Tap any square to see its rents.</div>`;
  if(playing) side+=`<button class="ghost" data-act="ptEndGame">⏱️ End game now – richest wins</button>`;
  return `<div class="ptstage">${board}<div class="ptside">${side}</div></div>`;
}

/* ---------- phone ---------- */
const ui={tab:'deal',to:null,give:[],get:[],cash:0,key:''};
const sw=i=>SQ[i].t==='st'?GROUPS[SQ[i].g].c:SQ[i].t==='tr'?'#555':'#9aa';
function sortProps(l){ return [...l].sort((a,b)=>a-b); }
export function phone(r,pid,myTurn){
  const s=N(r), c=cur(r), playing=r.status==='playing', cash=s.cash[pid]||0;
  const key=r.turn+'|'+(s.n||0); if(ui.key!==key){ ui.key=key; ui.to=null; ui.give=[]; ui.get=[]; ui.cash=0; }
  let small='', h='';
  if(s.out[pid]){ return {small:'You are bankrupt – watch the others battle it out', controls:`<div class="ptcash">${money(0)}</div>`}; }
  h+=`<div class="ptcash ${cash<0?'neg':''}">${money(cash)}</div><div class="muted" style="text-align:center">${tokenOf(r,pid)} on <b>${esc(SQ[s.pos[pid]].n)}</b>${s.jail[pid]?' (in the cell)':''} · worth ${money(netWorth(r,pid))}</div>`;
  if(!playing) return {small:'',controls:h};
  if(cash<0){ small='You owe money!'; h+=`<div class="ptsec" style="border:2px solid #ff6b6b"><h3>⚠️ You are ${money(-cash)} short</h3><div class="muted">Sell houses or mortgage streets below until your cash is R0 or more.${raisable(r,pid)+cash<0?' Even selling everything won\'t cover it.':''}</div>
    <button class="big ghost" data-act="ptBankrupt" style="margin-top:8px">💸 Declare bankruptcy</button></div>`; }
  // a deal waiting for me
  if(s.trade&&s.trade.to===pid){ h+=`<div class="ptsec" style="border:2px solid var(--gold)"><h3>🤝 ${esc(nameOf(r,s.trade.from))} offers you a deal</h3><div>${esc(dealText(r,s.trade))}</div>
    <div class="row" style="margin-top:8px"><button data-act="ptTradeYes">Accept</button><button class="ghost" data-act="ptTradeNo">No thanks</button></div></div>`; small=small||'You have a deal to answer'; }
  if(myTurn){
    if(s.phase==='roll'){ small=small||(s.jail[pid]?'You are in the Holding Cell':s.again?'Double – roll again!':'Roll the dice!');
      h+=`<button class="rollbtn" data-act="ptRoll" ${cash<0||s.trade?'disabled':''}>🎲 Roll${s.jail[pid]?' for a double':''}</button>`;
      if(s.jail[pid]) h+=`<div class="row"><button class="ghost" data-act="ptFine" ${cash>=FINE?'':'disabled'}>Pay ${money(FINE)} bail</button>${s.free[pid].length?'<button class="ghost" data-act="ptFree">🗝️ Use get-out card</button>':''}</div><div class="muted" style="text-align:center">Try ${s.jail[pid]} of 3</div>`; }
    if(s.phase==='buy'){ const i=s.pos[pid], q=SQ[i]; small='For sale!';
      h+=`${deed(r,i)}<div class="row"><button class="big" style="flex:1" data-act="ptBuy" ${cash>=q.p?'':'disabled'}>🔑 Buy for ${money(q.p)}</button><button class="big ghost" style="flex:1" data-act="ptPass">Pass</button></div>${cash<q.p?'<div class="muted" style="text-align:center">Not enough cash – mortgage something below, or pass.</div>':''}`; }
    if(s.phase==='end'){ small=small||'Build, trade or mortgage – then End turn'; }
  } else if(!small) small=`${tokenOf(r,c)} ${esc(nameOf(r,c))} is playing`;
  // my properties
  const mine=sortProps(ownedBy(s,pid));
  h+=`<div class="ptsec"><h3>Your title deeds (${mine.length})</h3>${mine.length?mine.map(i=>{ const q=SQ[i], hh=houses(s,i), m=isMort(s,i);
    const btn=[]; if(myTurn&&q.t==='st'&&s.phase!=='buy'&&fullSet(s,q.g,pid)&&hh<5) btn.push(`<button data-act="ptBuild" data-sq="${i}" ${canBuild(r,pid,i)?'':'disabled'}>＋${hh===4?'🏢':'🏠'} ${money(q.hc)}</button>`);
    if(hh) btn.push(`<button class="ghost" data-act="ptSell" data-sq="${i}" ${canSell(r,pid,i)?'':'disabled'}>−${hh===5?'🏢':'🏠'} +${money(q.hc/2)}</button>`);
    if(!m&&!hh) btn.push(`<button class="ghost" data-act="ptMort" data-sq="${i}" ${canMort(r,pid,i)?'':'disabled'}>Mortgage +${money(q.p/2)}</button>`);
    if(m&&myTurn) btn.push(`<button class="ghost" data-act="ptUnmort" data-sq="${i}" ${cash>=unmortCost(i)?'':'disabled'}>Pay off ${money(unmortCost(i))}</button>`);
    return `<div class="ptprop" style="${m?'opacity:.6':''}"><span class="sw" style="background:${sw(i)}"></span><div class="tx"><b>${q.i?q.i+' ':''}${esc(q.n)}</b>${m?'MORTGAGED':`Rent ${q.t==='ut'?'dice ×'+(UT_SQ.every(j=>owner(s,j)===pid)?100:40):money(rentOf(r,i,7))}`}${hh?` · ${hh===5?'🏢 tower':'🏠'.repeat(hh)}`:''}${q.t==='st'&&fullSet(s,q.g,pid)?' · full set ✓':''}</div>${btn.join('')}</div>`; }).join(''):'<div class="muted">None yet – land on a street to buy it.</div>'}</div>`;
  // deal builder
  if(myTurn&&s.phase!=='buy'&&!s.trade&&cash>=0){
    const others=alive(r).filter(p=>p!==pid);
    h+=`<div class="ptsec"><h3>🤝 Make a deal with</h3><div class="row">${others.map(p=>`<button class="${ui.to===p?'':'ghost'}" style="${ui.to===p?`background:${colorOf(r,p)};color:#fff`:''}" data-act="ptTo" data-p="${p}">${tokenOf(r,p)} ${esc(nameOf(r,p))}</button>`).join('')}</div>`;
    if(ui.to&&others.includes(ui.to)){
      const pick=(list,sel,act)=>list.length?`<div class="ptpick">${sortProps(list).map(i=>`<button class="${sel.includes(i)?'sel':''}" style="--sw:${sw(i)}" data-act="${act}" data-sq="${i}" ${tradable(s,i)?'':'disabled'}>${esc(SQ[i].n)}${isMort(s,i)?' (M)':''}</button>`).join('')}</div>`:'<div class="muted">No deeds</div>';
      h+=`<h3 style="margin-top:10px">You give:</h3>${pick(ownedBy(s,pid),ui.give,'ptG')}
        <h3 style="margin-top:10px">You get from ${esc(nameOf(r,ui.to))}:</h3>${pick(ownedBy(s,ui.to),ui.get,'ptW')}
        <h3 style="margin-top:10px">Cash: ${ui.cash>0?`you pay ${money(ui.cash)}`:ui.cash<0?`they pay you ${money(-ui.cash)}`:'none'}</h3>
        <div class="ptstep">${[-1000,-100].map(d=>`<button data-act="ptC" data-d="${d}">${d>0?'+':'−'}${money(Math.abs(d))}</button>`).join('')}<button data-act="ptC" data-d="0">R0</button>${[100,1000].map(d=>`<button data-act="ptC" data-d="${d}">+${money(d)}</button>`).join('')}</div>
        <div class="muted" style="text-align:center">+ = you pay them, − = they pay you</div>
        <button class="big" data-act="ptOffer" style="margin-top:8px" ${ui.give.length||ui.get.length||ui.cash?'':'disabled'}>Offer this deal</button>`; }
    h+=`</div>`; }
  if(myTurn&&s.trade&&s.trade.from===pid) h+=`<div class="ptsec" style="border:2px solid var(--gold)"><h3>Your deal: waiting for ${esc(nameOf(r,s.trade.to))}…</h3><div>${esc(dealText(r,s.trade))}</div><button class="ghost" data-act="ptTradeCancel" style="margin-top:6px">Cancel deal</button></div>`;
  if(myTurn&&s.phase==='end') h+=`<button class="big" data-act="ptEnd" style="background:#2fae4e;color:#fff" ${cash<0?'disabled':''}>✓ End turn</button>`;
  return {small,controls:h};
}

/* ---------- clicks (return true when handled) ---------- */
let endArmed=0;
export function click(el,{act,render,room,pid,toast}){
  const a=el.dataset.act, i=+el.dataset.sq;
  const tog=(l,x)=>{ const k=l.indexOf(x); if(k>=0) l.splice(k,1); else l.push(x); render(); };
  switch(a){
    case 'ptInfo': infoSq=infoSq===i?-1:i; render(); return true;
    case 'ptEndGame': if(Date.now()-endArmed>3000){ endArmed=Date.now(); if(toast) toast('Tap again to end the game – the richest player wins'); return true; } act({type:'ptEndGame'}); return true;
    case 'ptRoll': if(navigator.vibrate) try{navigator.vibrate(60);}catch{} act({type:'ptRoll'}); return true;
    case 'ptTo': ui.to=el.dataset.p; ui.give=[]; ui.get=[]; ui.cash=0; render(); return true;
    case 'ptG': tog(ui.give,i); return true;
    case 'ptW': tog(ui.get,i); return true;
    case 'ptC': { const d=+el.dataset.d; ui.cash=d?ui.cash+d:0; render(); return true; }
    case 'ptOffer': act({type:'ptTrade',to:ui.to,give:ui.give,get:ui.get,cash:ui.cash}).then(ok=>{ if(ok){ ui.give=[]; ui.get=[]; ui.cash=0; ui.to=null; render(); } }); return true;
    case 'ptBuild': case 'ptSell': case 'ptMort': case 'ptUnmort': act({type:a,sq:i}); return true;
    case 'ptFine': case 'ptFree': case 'ptBuy': case 'ptPass': case 'ptEnd': case 'ptTradeYes': case 'ptTradeNo': case 'ptTradeCancel': act({type:a}); return true;
    case 'ptBankrupt': if(Date.now()-endArmed>3000){ endArmed=Date.now(); if(toast) toast('Tap again to declare bankruptcy – you will be out'); return true; } act({type:'ptBankrupt'}); return true;
  }
  return false;
}

export const RULES=[
  'Everyone starts with <b>R15 000</b> and a token on <b>Payday</b>. Passing or landing on Payday pays <b>R2 000</b>.',
  '<b>Your turn:</b> tap <b>Roll</b> on your phone and your token moves on the tablet. Roll a <b>double</b> and you go again – three doubles in a row and you\'re caught speeding (off to the Holding Cell).',
  '<b>Land on a street, transport square or works nobody owns:</b> buy it on your phone or pass (it stays with the bank).',
  '<b>Land on someone else\'s:</b> rent is paid automatically. Own a whole colour set and the rent doubles on empty streets. Transport: R250 / R500 / R1 000 / R2 000 for 1–4 owned. Power Station & Water Works: dice × R40, or × R100 if you own both. Tap any square on the tablet to see its rents.',
  '<b>Build:</b> with a whole colour set (none mortgaged) build 🏠 houses on your phone during your turn – evenly across the set – up to 4, then a 🏢 <b>tower</b>. Rents shoot up. The bank has 32 houses and 12 towers.',
  '🎲 <b>Lucky Draw</b> and 🤝 <b>Stokvel</b> squares draw a card – it shows in the middle of the board. 🧾 Tax Bill R2 000, 🚧 Toll Gate R1 000, 🍖 Braai Spot: just relax.',
  '🚔 <b>Holding Cell:</b> landing there you\'re just visiting. Sent there (👮 Busted!, a card, 3 doubles) you can pay <b>R500 bail</b>, use a get-out card, or try to roll a double (3 tries, then you pay R500 and move).',
  '<b>Short of cash?</b> Sell houses back for half price or <b>mortgage</b> a street for half its price (no rent while mortgaged; pay off for half + 10%). If you still can\'t pay you\'re <b>bankrupt</b> – your deeds go to whoever you owed.',
  '<b>Deals:</b> on your turn pick a player on your phone, choose streets and cash both ways and tap Offer – they accept or decline on their phone. Streets in a set with houses can\'t be traded.',
  'Last player standing wins. Short on time? Tap <b>End game now</b> on the tablet (twice) – the richest player (cash + deeds + buildings) wins.'
];
