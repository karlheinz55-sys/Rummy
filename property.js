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
        if(dbl){ delete s.jail[pid]; addLog(r,`🎲 ${me} rolls a double ${d[0]} and walks out of the cell!`); s.again=false; s.mv={p:pid,to:(s.pos[pid]+sum)%40,k:s.rollN}; moveTo(r,pid,s.mv.to); land(r,pid); afterMove(r); return r; }
        if(s.jail[pid]>=3){ delete s.jail[pid]; pay(r,pid,'bank',FINE); addLog(r,`🎲 ${me} rolls ${sum} – no double after 3 tries, pays ${money(FINE)} and moves.`); s.again=false; s.mv={p:pid,to:(s.pos[pid]+sum)%40,k:s.rollN}; moveTo(r,pid,s.mv.to); land(r,pid); afterMove(r); return r; }
        s.jail[pid]++; addLog(r,`🎲 ${me} rolls ${d[0]}+${d[1]} – no double, still in the cell.`); s.phase='end'; return r; }
      if(dbl){ s.dbl++; if(s.dbl>=3){ addLog(r,`🎲 ${me} rolls a third double in a row – speeding!`); toCell(r,pid); s.phase='end'; return r; } }
      s.again=dbl; addLog(r,`🎲 ${me} rolls ${d[0]}+${d[1]}=${sum}${dbl?' – double, roll again after this!':''}`);
      s.mv={p:pid,to:(s.pos[pid]+sum)%40,k:s.rollN}; moveTo(r,pid,s.mv.to); land(r,pid); afterMove(r); return r; }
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
if(typeof document!=='undefined'&&!document.getElementById('ptcss2')){ const st=document.createElement('style'); st.id='ptcss2'; st.textContent=`
.table.g-property .players,.table.g-property .turnbar,.table.g-property .stage>.side{display:none}
.table.g-property{gap:8px;padding-top:8px}
.ptstage{display:flex;gap:16px;flex-wrap:wrap;justify-content:center;align-items:flex-start;width:100%}
.ptb{position:relative;width:var(--bs);height:var(--bs);flex:0 0 auto;border-radius:calc(var(--bs)/90);background:#14361d;
  box-shadow:0 0 0 calc(var(--bs)/120) #0d2414,0 0 0 calc(var(--bs)/75) #c9a24a,0 calc(var(--bs)/40) calc(var(--bs)/16) rgba(0,0,0,.6);color:#1c1c1c;font-family:Nunito,system-ui,sans-serif;user-select:none}
.ptq{position:absolute;cursor:pointer;background:linear-gradient(#fbf7ea,#efe6cc);outline:1px solid #3e3a2c;overflow:hidden}
.ptq .in{position:absolute;left:50%;top:50%;display:flex;flex-direction:column;align-items:center;text-align:center;line-height:1.02}
.ptq .band{width:100%;height:23%;flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:4%;border-bottom:1px solid #3e3a2c;
  box-shadow:inset 0 calc(var(--bs)/300) 0 rgba(255,255,255,.45),inset 0 calc(var(--bs)/-250) 0 rgba(0,0,0,.18)}
.ptq .nm{font-weight:900;font-size:calc(var(--bs)/72);letter-spacing:-.03em;padding:6% 3% 0;color:#262318;overflow-wrap:anywhere}
.ptq .pic{font-size:calc(var(--bs)/30);line-height:1.15;flex:1;display:flex;align-items:center;filter:drop-shadow(0 1px 1px rgba(0,0,0,.3))}
.ptq .big{font-size:calc(var(--bs)/24)}
.ptcorner .big{font-size:calc(var(--bs)/26);flex:0 0 auto;line-height:1}
.ptq .pr{font-weight:800;font-size:calc(var(--bs)/74);background:#262318;color:#f7e7b0;border-radius:99px;padding:1px 6%;margin-bottom:9%}
.ptq .ownr{position:absolute;left:0;right:0;bottom:0;height:7%}
.ptq.mort .in::after{content:"MORTGAGED";position:absolute;left:50%;top:55%;transform:translate(-50%,-50%) rotate(-30deg);font-weight:900;font-size:calc(var(--bs)/80);color:#b3121a;border:2px solid #b3121a;border-radius:4px;padding:1px 3px;background:rgba(255,255,255,.75)}
.ptq.mort .pic,.ptq.mort .nm{opacity:.45}
.ptq.sel{box-shadow:inset 0 0 0 calc(var(--bs)/220) #f5c542;z-index:3}
.ptq.land{z-index:2;animation:ptland 1.4s ease-in-out infinite}
@keyframes ptland{50%{background:linear-gradient(#fff6c8,#ffe27a)}}
.pths{width:16%;height:72%;filter:drop-shadow(0 1px 1px rgba(0,0,0,.5))}.pttw{width:26%;height:88%;filter:drop-shadow(0 1px 1px rgba(0,0,0,.5))}
.ptcorner .in{justify-content:center;gap:2%;font-weight:900;padding-top:4%}
.ptcorner .t1{font-family:Fredoka,system-ui,sans-serif;font-size:calc(var(--bs)/52);letter-spacing:.02em;text-transform:uppercase}
.ptcorner .t2{font-size:calc(var(--bs)/92);font-weight:800;opacity:.75;max-width:72%}
.ptgo .t1{color:#c4161c}.ptgo .arrow{color:#c4161c;font-weight:900}
.ptjail{background:linear-gradient(#fbf7ea,#efe6cc)}
.ptjail .cell{position:absolute;right:0;top:0;width:72%;height:72%;background:linear-gradient(#f39a2b,#e0731a);border-left:2px solid #3e3a2c;border-bottom:2px solid #3e3a2c;display:flex;flex-direction:column;align-items:center;justify-content:center;
  font-family:Fredoka,system-ui,sans-serif;font-weight:700;color:#2a1600;font-size:calc(var(--bs)/62);text-transform:uppercase;line-height:1}
.ptjail .bars{position:absolute;inset:14% 12%;background:repeating-linear-gradient(90deg,transparent 0 13%,#333 13% 17%);border:2px solid #333;border-radius:3px;opacity:.85}
.ptjail .jv{position:absolute;font-weight:900;font-size:calc(var(--bs)/70);letter-spacing:.12em;color:#3e3a2c}
.ptmid{position:absolute;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#f7f1d8 0%,#d8ecc9 55%,#a9d3a0 100%);box-shadow:inset 0 0 calc(var(--bs)/25) rgba(0,0,0,.25);outline:1px solid #3e3a2c}
.ptland{position:absolute;left:0;right:0;bottom:0;height:42%;opacity:.55;pointer-events:none}
.ptmidin{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--bs)/90)}
.ptlogo{font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:calc(var(--bs)/11.5);line-height:.88;transform:rotate(-7deg);color:#d42027;text-align:center;letter-spacing:.01em;
  text-shadow:0 calc(var(--bs)/400) 0 #fff,calc(var(--bs)/220) calc(var(--bs)/180) 0 #f5c542,calc(var(--bs)/130) calc(var(--bs)/100) 0 #1d3b22}
.ptlogo small{display:block;font-size:.24em;color:#1d3b22;text-shadow:none;letter-spacing:.25em;margin-top:.5em}
.ptpile{position:absolute;width:24%;height:15%;border-radius:calc(var(--bs)/90);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Fredoka,system-ui,sans-serif;font-weight:700;color:#fff;
  font-size:calc(var(--bs)/50);box-shadow:3px 3px 0 #fff,5px 5px 0 rgba(0,0,0,.25),8px 8px 0 #fff,10px 10px 0 rgba(0,0,0,.2),0 10px 18px rgba(0,0,0,.35);border:2px dashed rgba(255,255,255,.6);text-shadow:0 2px 2px rgba(0,0,0,.4)}
.ptpile .ico{font-size:1.9em;line-height:1.1}
.ptpile.L{left:7%;top:9%;transform:rotate(-16deg);background:linear-gradient(135deg,#7b3fc4,#4c1d95)}
.ptpile.S{right:7%;bottom:30%;transform:rotate(16deg);background:linear-gradient(135deg,#14a39a,#0b6b65)}
.ptstat{background:rgba(255,255,255,.88);border-radius:99px;padding:calc(var(--bs)/160) calc(var(--bs)/45);font-weight:800;font-size:calc(var(--bs)/48);color:#1d3b22;box-shadow:0 4px 12px rgba(0,0,0,.2);display:flex;align-items:center;gap:.5em;max-width:88%;text-align:center;z-index:2}
.ptstat .tk{width:1.6em;height:1.6em;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;border:2px solid #fff;flex:0 0 auto}
.ptstat small{display:block;font-weight:700;font-size:.72em;opacity:.8}
.ptpop{position:absolute;left:50%;top:50%;width:46%;z-index:5;transform:translate(-50%,-50%);perspective:800px}
.ptpop .cd{border-radius:calc(var(--bs)/60);background:#fff;padding:calc(var(--bs)/60);box-shadow:0 18px 40px rgba(0,0,0,.45);text-align:center;font-size:calc(var(--bs)/42);font-weight:700;line-height:1.25;animation:ptflip .7s cubic-bezier(.2,.8,.3,1.2) both;border:calc(var(--bs)/150) solid var(--cc)}
.ptpop .cd b{display:block;margin:-.2em -.2em .5em;padding:.35em;border-radius:calc(var(--bs)/90);background:var(--cc);color:#fff;font-family:Fredoka,system-ui,sans-serif;font-size:1.05em}
@keyframes ptflip{0%{transform:rotateY(90deg) scale(.6) translateY(30%);opacity:0}100%{transform:none;opacity:1}}
.pttoks{position:absolute;inset:0;pointer-events:none;z-index:4}
.pttok{position:absolute;width:var(--ts);height:var(--ts);margin:calc(var(--ts)/-2) 0 0 calc(var(--ts)/-2);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:calc(var(--ts)*.58);
  background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.85),var(--tc) 38%,color-mix(in srgb,var(--tc) 60%,#000) 100%);border:calc(var(--ts)/14) solid #fff;box-shadow:0 calc(var(--ts)/8) calc(var(--ts)/5) rgba(0,0,0,.55)}
.pttok.cur::before{content:"";position:absolute;inset:calc(var(--ts)/-5);border-radius:50%;border:calc(var(--ts)/12) solid #f5c542;animation:ptpulse 1.2s ease-in-out infinite}
@keyframes ptpulse{50%{transform:scale(1.18);opacity:.35}}
.pttok.mv{animation:ptstep var(--md,240ms) cubic-bezier(.3,.7,.4,1) both}
@keyframes ptstep{0%{transform:translate(var(--dx),var(--dy))}50%{transform:translate(calc(var(--dx)/2),calc(var(--dy)/2 - var(--lift))) scale(1.18)}100%{transform:none}}
.ptside{display:flex;flex-direction:column;gap:10px;width:330px;max-width:100%}
.ptbox{background:rgba(0,0,0,.28);border-radius:14px;padding:10px 12px;font-size:15px}
.ptpl{display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:12px;position:relative}
.ptpl.cur{background:rgba(245,197,66,.2);box-shadow:inset 0 0 0 2px rgba(245,197,66,.6)}.ptpl.out{opacity:.4;text-decoration:line-through}
.ptpl .tk{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:21px;border:3px solid #fff;flex:0 0 auto;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.ptpl .nmw{flex:1;min-width:0}.ptpl .nmw b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ptpl .sets{display:flex;gap:2px;margin-top:3px;flex-wrap:wrap}.ptpl .sets i{width:9px;height:12px;border-radius:2px;display:block;box-shadow:0 0 0 1px rgba(0,0,0,.3)}
.ptpl .cash{font-weight:900;font-size:18px;text-align:right;position:relative}
.ptdelta{position:absolute;right:0;top:-14px;font-weight:900;font-size:16px;padding:1px 6px;border-radius:8px;white-space:nowrap}
.ptdelta.up{background:#2fae4e;color:#fff}.ptdelta.dn{background:#d8282f;color:#fff}
.ptlog{font-size:14px;line-height:1.35;max-height:170px;overflow:auto}.ptlog div{padding:2px 0;border-bottom:1px solid rgba(255,255,255,.07)}.ptlog div:last-child{font-weight:800}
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
.ptphdice{display:flex;justify-content:center}
`; document.head.appendChild(st); }

/* ---------- tablet view ---------- */
const DIE=['','⚀','⚁','⚂','⚃','⚄','⚅'];
export function deed(r,i){ const s=r.s, q=SQ[i], o=owner(s,i);
  const col=q.t==='st'?GROUPS[q.g].c:'#444';
  let rows='';
  if(q.t==='st') rows=`<tr><td>Rent</td><td>${money(q.rent[0])}</td></tr><tr><td>…whole colour set</td><td>${money(q.rent[0]*2)}</td></tr>${[1,2,3,4].map(h=>`<tr><td>With ${h} house${h>1?'s':''}</td><td>${money(q.rent[h])}</td></tr>`).join('')}<tr><td>With a tower 🏢</td><td>${money(q.rent[5])}</td></tr><tr><td>House / tower costs</td><td>${money(q.hc)}</td></tr>`;
  if(q.t==='tr') rows=[1,2,3,4].map(n=>`<tr><td>Own ${n} transport</td><td>${money(250*2**(n-1))}</td></tr>`).join('');
  if(q.t==='ut') rows=`<tr><td>Own 1: dice ×</td><td>R40</td></tr><tr><td>Own both: dice ×</td><td>R100</td></tr>`;
  if(q.p) rows+=`<tr><td>Price · mortgage</td><td>${money(q.p)} · ${money(q.p/2)}</td></tr>`;
  return `<div class="ptdeed"><div class="hd" style="background:${col}">${q.i||''} ${esc(q.n)}${q.city?`<div style="font-weight:600;font-size:12px">${esc(q.city)}</div>`:''}</div>${rows?`<table>${rows}</table>`:''}
    ${o?`<div style="padding:4px 10px 8px;font-weight:700">Owner: <span style="color:${colorOf(r,o)}">●</span> ${esc(nameOf(r,o))}${isMort(s,i)?' · MORTGAGED':''}${houses(s,i)?` · ${houses(s,i)===5?'tower':houses(s,i)+' house'+(houses(s,i)>1?'s':'')}`:''}</div>`:q.p?'<div style="padding:4px 10px 8px" class="muted">For sale</div>':''}</div>`; }
const FXg=()=>globalThis.FX;
// little pictures for each street
const PIC={1:'⛪',3:'🚌',6:'🏄',7:'🏖️',9:'🎡',11:'🍸',12:'🛍️',14:'🐬',16:'🏘️',18:'🍻',19:'🎶',21:'🏬',22:'☕',24:'🌳',26:'🍕',28:'🌅',29:'🏔️',31:'🌴',33:'🏡',34:'⛵',37:'💎',39:'🏝️'};
const SHORT={14:'Umhlanga Rocks',29:"Chapman's Peak",39:'Clifton Beach',24:'Jan Smuts Ave',3:'Voortrekker',34:'Waterfront',33:'Houghton'};
const shortName=i=>SHORT[i]||SQ[i].n.replace(' Street',' St').replace(' Road',' Rd').replace(' Avenue',' Ave').replace(' Drive',' Dr');
const HOUSE='<svg class="pths" viewBox="0 0 10 12"><path d="M1 6 5 1.5 9 6v5H1z" fill="#3bc45e" stroke="#0b3d18" stroke-width=".9"/><path d="M1 6 5 1.5 9 6" fill="none" stroke="#7af09a" stroke-width=".7"/></svg>';
const TOWER='<svg class="pttw" viewBox="0 0 12 16"><path d="M2 15V3l4-2 4 2v12z" fill="#e2333b" stroke="#5a0a0e" stroke-width=".9"/><path d="M4 5h1.5M6.5 5H8M4 8h1.5M6.5 8H8M4 11h1.5M6.5 11H8" stroke="#ffe27a" stroke-width="1.1"/></svg>';
const LAND=`<svg class="ptland" viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice"><circle cx="300" cy="62" r="26" fill="#ffd36b"/>
<path d="M0 160V112l40-8 30-40 18-6h110l14 6 26 42 22-18 14-26 10 0 16 30 30 22 70 8v58z" fill="#5f7d8c"/>
<path d="M0 160v-30l60-6 60 4 80-6 70 4 60-4 70 6v32z" fill="#2c8bc0"/>
<g fill="#3c4b57"><rect x="150" y="118" width="10" height="22"/><rect x="163" y="110" width="12" height="30"/><rect x="178" y="122" width="8" height="18"/><rect x="190" y="104" width="7" height="36"/><rect x="200" y="116" width="12" height="24"/></g>
<path d="M0 160v-14q100-12 200 0t200 0v14z" fill="#e8d19a"/></svg>`;
let lastDice=null, infoSq=-1, cardSeen={n:-1,t:0}, lastTurnKey=null, shownCash={};
const now=()=>typeof performance!=='undefined'?performance.now():0;
export function boardSize(){ if(typeof window==='undefined') return 700; const W=window.innerWidth, H=window.innerHeight;
  const bs=W>=H*1.08?Math.min(H-92,W-380):Math.min(W-28,H-430); return Math.max(300,Math.min(1200,Math.floor(bs))); }
// rectangles: corners are C×C, other squares W wide and C deep; Payday bottom-right, play runs clockwise
function geo(bs){ const C=Math.round(bs*.135), W=(bs-2*C)/9; return {C,W,bs}; }
function rect(i,{C,W,bs}){
  if(i===0) return {x:bs-C,y:bs-C,w:C,h:C,rot:0};
  if(i<10) return {x:bs-C-i*W,y:bs-C,w:W,h:C,rot:0};
  if(i===10) return {x:0,y:bs-C,w:C,h:C,rot:0};
  if(i<20) return {x:0,y:bs-C-(i-10)*W,w:C,h:W,rot:90};
  if(i===20) return {x:0,y:0,w:C,h:C,rot:180};
  if(i<30) return {x:C+(i-21)*W,y:0,w:W,h:C,rot:180};
  if(i===30) return {x:bs-C,y:0,w:C,h:C,rot:180};
  return {x:bs-C,y:C+(i-31)*W,w:C,h:W,rot:270}; }
function tokenXY(r,p,at,g){ const s=r.s, R=rect(at,g), cx=R.x+R.w/2, cy=R.y+R.h/2;
  const here=alive(r).filter(q=>(shownAt[q]??s.pos[q])===at), k=here.indexOf(p), m=here.length, o=g.W*.2;
  if(at===CELL){ if(s.jail[p]&&!FXg()?.walking('pt'+p)) return [R.x+R.w*.64+(k%2?o*.5:-o*.5)*(m>1),R.y+R.h*.36+(k>1?o*.6:0)];
    return [R.x+R.w*.2,R.y+R.h*.2+k*g.W*.2]; }
  if(m<2) return [cx,cy]; const dx=k%2?o:-o, dy=m>2?(k>1?o:-o):0; return [cx+dx,cy+dy]; }
let shownAt={};
function sqHTML(r,i,g){ const s=r.s, q=SQ[i], R=rect(i,g), o=owner(s,i), h=houses(s,i);
  const box=`left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px`;
  const cls=`ptq ${isMort(s,i)?'mort':''} ${infoSq===i?'sel':''} ${landSq===i?'land':''}`;
  const tap=`data-act="ptInfo" data-sq="${i}"`;
  if(i%10===0){ const rot={0:-45,10:45,20:135,30:-135}[i], inn=`width:${R.w}px;height:${R.h}px;transform:translate(-50%,-50%) rotate(${i===10?0:rot}deg)`;
    if(i===10) return `<div class="${cls} ptjail" style="${box}" ${tap}><div class="cell"><div class="bars"></div><span style="position:relative;background:rgba(243,154,43,.92);padding:2px 3px;border-radius:3px">Holding<br>Cell</span></div>
      <div class="jv" style="left:6%;top:12%;writing-mode:vertical-rl;transform:rotate(180deg)">JUST</div><div class="jv" style="left:30%;bottom:6%">VISITING</div></div>`;
    const c={0:['ptgo','PAYDAY','💰',`Collect ${money(PAYDAY)} as you pass`],20:['','Braai Spot','🍖','Free parking – relax'],30:['','Busted!','👮','Go to the Holding Cell']}[i];
    return `<div class="${cls} ptcorner ${c[0]}" style="${box}" ${tap}><div class="in" style="${inn}"><div class="pic big">${c[2]}</div><div class="t1">${i===0?'<span class="arrow">⟵</span> ':''}${c[1]}</div><div class="t2">${c[3]}</div></div></div>`; }
  const inn=`width:${g.W}px;height:${g.C}px;transform:translate(-50%,-50%) rotate(${R.rot}deg)`;
  const band=q.t==='st'?`<div class="band" style="background:linear-gradient(${GROUPS[q.g].c},color-mix(in srgb,${GROUPS[q.g].c} 75%,#000))">${h===5?TOWER:HOUSE.repeat(h)}</div>`:'';
  const pic=q.t==='st'?PIC[i]||'🏠':q.i, price=q.p?money(q.p):q.amt?money(q.amt):'';
  return `<div class="${cls}" style="${box}" ${tap}><div class="in" style="${inn}">${band}<div class="nm">${esc(q.t==='st'?shortName(i):q.n)}</div><div class="pic ${q.t==='st'?'':'big'}">${pic}</div>${price?`<div class="pr">${price}</div>`:''}${o?`<div class="ownr" style="background:${colorOf(r,o)}"></div>`:''}</div></div>`; }
let landSq=-1;
function sounds(r){ const FX=FXg(); if(!FX||!FX.on) return; const s=r.s;
  for(const l of FX.lines('pt',r.log)){
    if(l.includes('🏆')) FX.later('win');
    else if(l.includes('💸')) FX.later('lose');
    else if(l.includes('🔑')) FX.play('buy');
    else if(l.includes('🚔')) FX.later('jail');
    else if(l.includes('Lucky Draw –')||l.includes('Stokvel –')) FX.later('card');
    else if(l.includes('💰')) FX.later('coins');
    else if(/ rent to /.test(l)) FX.later('cash');
    else if(/ builds a /.test(l)) FX.play('build');
    else if(/ sells a | mortgages /.test(l)) FX.play('cash');
    else if(l.includes('🧾')||l.includes('🚧')||/ pays .* repairs| pays .* bail/.test(l)) FX.later('pay');
    else if(l.includes('🤝')||l.includes('✅ Deal')) FX.play('trade');
    else if(l.includes('⚠️')) FX.later('error'); }
  const tk=r.status==='playing'?r.turn+'|'+(s.n||0):null; if(lastTurnKey!==null&&tk&&tk!==lastTurnKey) FX.later('turn'); lastTurnKey=tk; }
export function view(r){
  const s=N(r), playing=r.status==='playing', c=cur(r), FX=FXg(), bs=boardSize(), g=geo(bs), t=now();
  sounds(r); if(s.dice) lastDice=s.dice; if(!s.n&&!s.rollN) lastDice=null; const dice=s.dice||lastDice;
  // where to draw each token (walks one square at a time on the tablet)
  shownAt={}; let walking=false;
  alive(r).forEach(p=>{ const via=s.mv&&s.mv.p===p&&s.mv.to!==s.pos[p]?[s.mv.to,s.pos[p]]:[s.pos[p]];
    shownAt[p]=FX?FX.pos('pt'+p,via,{n:40,max:12,back:4,key:(s.mv&&s.mv.p===p?s.mv.k:'')+':'+s.pos[p]}):s.pos[p];
    if(FX&&FX.walking('pt'+p)) walking=true; });
  landSq=playing&&!walking&&s.mv&&s.mv.p===c&&!s.jail[c]?s.pos[c]:-1;
  let cells=''; SQ.forEach((q,i)=>cells+=sqHTML(r,i,g));
  const ts=Math.round(g.W*.56);
  const toks=alive(r).map(p=>{ const at=shownAt[p], [x,y]=tokenXY(r,p,at,g); let anim='';
    const mv=FX&&FX.moved('pt'+p);
    if(mv&&mv.to===at&&mv.from!=null&&mv.from!==at){ const age=t-mv.at, near=Math.abs(mv.from-at)%38<=1, dur=near?240:650;
      if(age<dur){ const [fx,fy]=tokenXY(r,p,mv.from,g); anim={dx:fx-x,dy:fy-y,dur,age,lift:near?g.W*.35:g.C*1.4}; } else anim=''; }
    const sty=`left:${x}px;top:${y}px;--tc:${colorOf(r,p)}`+(anim?`;--dx:${anim.dx}px;--dy:${anim.dy}px;--md:${anim.dur}ms;--lift:${anim.lift}px;animation-delay:${-anim.age}ms`:'');
    return `<div class="pttok ${anim?'mv':''} ${playing&&p===c?'cur':''}" style="${sty}">${tokenOf(r,p)}</div>`; }).join('');
  // centre
  const card=s.card&&!walking?(s.card.d==='L'?LUCK:STOK)[s.card.i]:null;
  if(card&&cardSeen.n!==s.cardN){ cardSeen={n:s.cardN,t}; }
  const cardAge=card?t-cardSeen.t:0;
  let stat='';
  if(playing){ const bot=r.players[c]&&r.players[c].bot, debt=alive(r).some(q=>s.cash[q]<0);
    stat=`<div class="ptstat"><span class="tk" style="background:${colorOf(r,c)}">${tokenOf(r,c)}</span><div>${esc(nameOf(r,c))}'s turn<small>${walking?'Moving…':bot&&!s.trade&&!debt?'🤖 Thinking…':hint(r)}</small></div></div>`; }
  const mid=`<div class="ptmid" style="left:${g.C}px;top:${g.C}px;width:${bs-2*g.C}px;height:${bs-2*g.C}px">${LAND}
    <div class="ptpile L"><span class="ico">🎲</span>Lucky Draw</div><div class="ptpile S"><span class="ico">🤝</span>Stokvel</div>
    <div class="ptmidin"><div class="ptlogo">Mzansi<br>Moguls<small>BUY · BUILD · BRAAI</small></div>
      ${dice?(FX?FX.dice('ptd',s.rollN||0,dice,Math.round(bs/10)):`<div style="font-size:${bs/10}px">${dice.map(d=>DIE[d]).join(' ')}</div>`):`<div style="height:${Math.round(bs/10)+12}px"></div>`}
      ${stat}</div>
    ${card?`<div class="ptpop"><div class="cd" style="--cc:${s.card.d==='L'?'#6a2fb8':'#0f8a82'};animation-delay:${-cardAge}ms"><b>${s.card.d==='L'?'🎲 Lucky Draw':'🤝 Stokvel'}</b>${esc(card.x)}<div style="font-size:.75em;opacity:.65;margin-top:.5em">${esc(nameOf(r,s.card.p))}</div></div></div>`:''}
    ${playing&&s.trade&&!card?`<div class="ptpop"><div class="cd" style="--cc:#d99a00"><b>🤝 Deal on the table</b>${esc(dealText(r,s.trade))}<div style="font-size:.75em;opacity:.7;margin-top:.5em">${esc(nameOf(r,s.trade.to))}: accept or decline on your phone</div></div></div>`:''}</div>`;
  const board=`<div class="ptb" style="--bs:${bs}px">${cells}${mid}<div class="pttoks" style="--ts:${ts}px">${toks}</div></div>`;
  // side: players, deed, log
  if(!walking) r.order.forEach(p=>shownCash[p]=s.cash[p]); else r.order.forEach(p=>{ if(shownCash[p]==null) shownCash[p]=s.cash[p]; });
  const rows=r.order.map((p,k)=>{ const cash=shownCash[p]??s.cash[p], rec=FX?FX.recent('ptcash'+p,cash,1700):null;
    const d=rec&&rec.value!==rec.prev?rec.value-rec.prev:0;
    const sets=Object.keys(GROUPS).filter(gk=>GROUP_SQ[gk].some(i=>owner(s,i)===p)).map(gk=>`<i style="background:${GROUPS[gk].c};${fullSet(s,gk,p)?'height:16px;box-shadow:0 0 0 2px #f5c542':''}"></i>`).join('');
    return `<div class="ptpl ${playing&&k===r.turn?'cur':''} ${s.out[p]?'out':''}"><span class="tk" style="background:${colorOf(r,p)}">${tokenOf(r,p)}</span>
      <div class="nmw"><b>${r.players[p].bot?'🤖 ':''}${esc(nameOf(r,p))}${s.jail[p]?' 🚔':''}${(s.free[p]||[]).length?' 🗝️':''}</b><div class="sets">${sets||'<span class="muted" style="font-size:12px">no deeds yet</span>'}</div></div>
      <div class="cash" style="${cash<0?'color:#ff6b6b':''}">${money(cash)}${d?`<span class="ptdelta fxpop ${d>0?'up':'dn'}" style="animation-delay:${-rec.age}ms">${d>0?'+':'−'}${money(Math.abs(d)).replace('−','')}</span>`:''}<div class="muted" style="font-size:12px;font-weight:700">${ownedBy(s,p).length} deeds</div></div></div>`; }).join('');
  let side=`<div class="ptbox">${rows}<div class="muted" style="margin-top:6px;font-size:13px">🏠 ${supply(s).h} houses · 🏢 ${supply(s).t} towers left in the bank</div></div>`;
  if(infoSq>=0) side+=`${deed(r,infoSq)}<button class="ghost" data-act="ptInfo" data-sq="-1">Close card</button>`;
  side+=`<div class="ptbox ptlog">${(r.log||[]).slice(-6).map(l=>`<div>${esc(l)}</div>`).join('')}</div>`;
  if(infoSq<0) side+=`<div class="muted" style="text-align:center;font-size:13px">Tap any square to see its rents.</div>`;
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
  if(s.dice&&globalThis.FX) h+=`<div class="ptphdice">${globalThis.FX.dice('ptdp',s.rollN||0,s.dice,46)}</div>`;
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
