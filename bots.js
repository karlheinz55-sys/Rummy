// Computer players for board.html. The tablet runs them: whenever it's a computer's turn
// (or a computer must answer off-turn), board.html asks who() which bot should act, then
// move() for the one action it takes. Every action goes through the normal apply(), so bots
// follow exactly the same rules as people.
// Bots are ordinary players with r.players[pid].bot = 'easy' | 'medium' | 'hard'.
import * as IB from './island.js?v=2';
import * as CQ from './conquest.js?v=4';
import * as MJ from './mahjong.js?v=1';
import * as PT from './property.js?v=2';
import * as QZ from './quiz.js?v=2';
import * as WD from './words.js?v=1';

export const LEVELS=['easy','medium','hard'];
export const LEVEL_NAME={easy:'Easy',medium:'Medium',hard:'Hard'};
export const BOT_NAMES=['Robo Rita','Captain Chip','Bleep','Byte Bert','Professor Pixel','Dial-up Dora'];
const rnd=n=>Math.floor(Math.random()*n);
const pick=a=>a[rnd(a.length)];
const lvl=(r,p)=>(r.players[p]&&r.players[p].bot)||null;
export const isBot=(r,p)=>!!lvl(r,p);

/* ---------- which bot (if any) should act now ---------- */
export function who(r){
  if(!r||r.status!=='playing') return null;
  if(r.game==='mahjong') return MJ.botWho(r);
  if(r.game==='words') return WD.botWho(r);
  if(r.game==='quiz') return QZ.botWho(r);
  const s=r.s||{}, cur=r.order[r.turn];
  if(r.game==='battleships'&&s.phase==='setup'){ return r.order.find(p=>isBot(r,p)&&!(s.ready||{})[p])||null; }
  if(r.game==='island'){
    if(s.phase==='discard'){ return Object.keys(s.disc||{}).find(p=>isBot(r,p))||null; }
    if(s.phase==='main'&&s.offer&&!isBot(r,cur)){ return r.order.find(p=>p!==cur&&isBot(r,p)&&!(s.offer.no||[]).includes(p))||null; }
  }
  if(r.game==='conquest'&&s.phase==='defend'){ const d=s.pend&&s.pend.d; return d&&(isBot(r,d)||CQ.defendDue(r))?d:null; }
  if(r.game==='property'){
    const debt=r.order.find(p=>isBot(r,p)&&!s.out?.[p]&&(s.cash||{})[p]<0); if(debt) return debt;
    if(s.trade){ return isBot(r,s.trade.to)?s.trade.to:null; }
  }
  return isBot(r,cur)?cur:null;
}
// how long to pause before this action (ms), so people can follow along
export function delay(r,a){
  if(r.game==='mahjong') return MJ.botDelay(r,a);
  if(r.game==='words') return WD.botDelay(r,a);
  if(r.game==='quiz') return QZ.botDelay(r,a);
  if(!a) return 900;
  if(a.type==='yhold') return 450;
  if(a.type==='ibMode') return 500;
  if(a.type==='ibDecline'||a.type==='ibAccept') return 1400;
  if(r.game==='tiles') return 1500;
  if(r.game==='conquest') return CQ.botDelay(r,a); // slow enough to follow (the tablet's animations add their own time)
  return 1000;
}

/* ---------- main entry ---------- */
export function move(r,bp,L){
  const level=lvl(r,bp)||'medium';
  switch(r.game){
    case 'snakes': return {type:'roll'};
    case 'ludo': return ludo(r,bp,level,L);
    case 'connect4': return {type:'drop',col:c4(r,level)};
    case 'draughts': return draughts(r,level,L);
    case 'chess': return chess(r,level,L);
    case 'battleships': return r.s.phase==='setup'?{type:'bsReady'}:{type:'fire',cell:bship(r,bp,level)};
    case 'yatzy': return yatzy(r,bp,level,L);
    case 'tiles': return tiles(r,bp,level,L);
    case 'island': return island(r,bp,level);
    case 'conquest': return CQ.botMove(r,bp,level);
    case 'mahjong': return MJ.botMove(r,bp,level);
    case 'property': return property(r,bp,level);
    case 'words': return WD.botMove(r,bp,level);
    case 'quiz': return QZ.botMove(r,bp,level);
  }
  return null;
}
// a safe action when the chosen one was refused, so a game can never get stuck on a bot
export function fallback(r,bp,L){
  const s=r.s;
  switch(r.game){
    case 'mahjong': return MJ.botFallback(r,bp);
    case 'words': return WD.botFallback(r,bp);
    case 'quiz': return QZ.botFallback(r,bp);
    case 'tiles': return {type:'draw'};
    case 'yatzy': { const open=L.YCATS.map(x=>x[0]).filter(k=>s.sc[bp][k]==null); return s.rolls?{type:'yscore',k:open[0]}:{type:'yroll'}; }
    case 'conquest': return CQ.botFallback(r,bp);
    case 'island':
      if(s.phase==='discard') return null;
      if(s.phase==='main') return s.mode?{type:'ibMode',mode:null}:{type:'ibEnd'};
      if(s.phase==='roll') return {type:'ibRoll'};
      return null;
    case 'property': { PT.N(r); if(s.cash[bp]<0) return {type:'ptBankrupt'}; if(s.trade&&s.trade.to===bp) return {type:'ptTradeNo'};
      return s.phase==='buy'?{type:'ptPass'}:s.phase==='roll'?{type:'ptRoll'}:{type:'ptEnd'}; }
    case 'chess': { const m=L.cLegal(s,r.turn===0?'w':'b'); return m.length?{type:'cmove',from:m[0][0],to:m[0][1]}:null; }
    case 'draughts': { const m=L.dMoves(s.b,r.turn===0?'r':'w',s.lock); return m.length?{type:'dmove',from:m[0][0],to:m[0][1]}:null; }
    case 'connect4': { for(let c=0;c<7;c++) if(s.g[c]==='.') return {type:'drop',col:c}; return null; }
  }
  return null;
}

/* ================= Ludo ================= */
function ludo(r,bp,level,L){
  const s=r.s;
  if(s.phase!=='move') return {type:'roll'};
  const d=s.dice, can=[0,1,2,3].filter(t=>L.ludoCan(r,bp,t,d));
  if(level==='easy') return {type:'ludo',t:pick(can)};
  const seat=L.seatOf(r,bp);
  // squares of other players' tokens on the shared loop (absolute index)
  const others=[]; r.order.forEach(q=>{ if(q===bp) return; const sq=L.seatOf(r,q); s.tok[q].forEach(x=>{ if(x>=0&&x<=50) others.push(L.ludoAbs(sq,x)); }); });
  const threat=abs=>L.SAFE.has(abs)?0:others.filter(o=>{ const dd=(abs-o+52)%52; return dd>=1&&dd<=6; }).length;
  let best=null,bs=-1e9;
  for(const t of can){
    const pos=s.tok[bp][t], np=pos===-1?0:pos+d; let sc=np/10;
    if(pos===-1) sc+=50;
    if(np===56) sc+=80; else if(np>50&&pos<=50) sc+=40;
    if(np<=50){ const abs=L.ludoAbs(seat,np);
      if(!L.SAFE.has(abs)&&others.includes(abs)) sc+=100;
      if(L.SAFE.has(abs)) sc+=12;
      if(level==='hard') sc-=18*threat(abs); }
    if(level==='hard'&&pos>=0&&pos<=50) sc+=15*threat(L.ludoAbs(seat,pos));
    sc+=Math.random();
    if(sc>bs){bs=sc;best=t;}
  }
  return {type:'ludo',t:best};
}

/* ================= Connect Four ================= */
function c4(r,level){
  const s=r.s, me=r.turn, g=[...s.g].map(ch=>ch==='.'?-1:+ch);
  const cols=[3,2,4,1,5,0,6].filter(c=>g[c]<0);
  const drop=(c)=>{ for(let rr=5;rr>=0;rr--) if(g[rr*7+c]<0) return rr*7+c; return -1; };
  const wins=(i,p)=>{ const r0=Math.floor(i/7),c0=i%7;
    for(const [dc,dr] of [[1,0],[0,1],[1,1],[1,-1]]){ let k=1;
      for(const sg of [1,-1]){ let c=c0+dc*sg,rr=r0+dr*sg; while(c>=0&&c<7&&rr>=0&&rr<6&&g[rr*7+c]===p){k++;c+=dc*sg;rr+=dr*sg;} }
      if(k>=4) return true; } return false; };
  // immediate win / block for every level
  for(const c of cols){ const i=drop(c); g[i]=me; const w=wins(i,me); g[i]=-1; if(w) return c; }
  if(level!=='easy'||Math.random()<.6) for(const c of cols){ const i=drop(c); g[i]=1-me; const w=wins(i,1-me); g[i]=-1; if(w) return c; }
  if(level==='easy') return Math.random()<.5?cols[0+rnd(Math.min(3,cols.length))]:pick(cols);
  const depth=level==='hard'?8:4;
  const evalPos=p=>{ let sc=0;
    for(let rr=0;rr<6;rr++) sc+=(g[rr*7+3]===p?3:g[rr*7+3]===1-p?-3:0);
    const W=(a,b,c,d)=>{ let m=0,o=0; for(const i of [a,b,c,d]){ if(g[i]===p)m++; else if(g[i]===1-p)o++; }
      if(m&&o) return 0; return m===3?5:m===2?2:o===3?-5:o===2?-2:0; };
    for(let rr=0;rr<6;rr++)for(let c=0;c<7;c++){ const i=rr*7+c;
      if(c<4) sc+=W(i,i+1,i+2,i+3);
      if(rr<3) sc+=W(i,i+7,i+14,i+21);
      if(rr<3&&c<4) sc+=W(i,i+8,i+16,i+24);
      if(rr<3&&c>2) sc+=W(i,i+6,i+12,i+18); }
    return sc; };
  const neg=(p,dep,a,b)=>{
    const cs=[3,2,4,1,5,0,6].filter(c=>g[c]<0); if(!cs.length) return 0;
    for(const c of cs){ const i=drop(c); g[i]=p; const w=wins(i,p); g[i]=-1; if(w) return 1000+dep; }
    if(dep===0) return evalPos(p);
    let best=-1e9;
    for(const c of cs){ const i=drop(c); g[i]=p; const v=-neg(1-p,dep-1,-b,-a); g[i]=-1;
      if(v>best) best=v; if(v>a) a=v; if(a>=b) break; }
    return best; };
  let bestC=cols[0], bv=-1e9;
  for(const c of cols){ const i=drop(c); g[i]=me; const v=-neg(1-me,depth-1,-1e9,1e9)+Math.random()*.5; g[i]=-1; if(v>bv){bv=v;bestC=c;} }
  return bestC;
}

/* ================= Draughts ================= */
function draughts(r,level,L){
  const s=r.s, side=r.turn===0?'r':'w';
  const moves=L.dMoves(s.b,side,s.lock);
  if(level==='easy'&&Math.random()<.5){ const m=pick(moves); return {type:'dmove',from:m[0],to:m[1]}; }
  const depth=level==='hard'?6:level==='medium'?3:1;
  const play=(b,sd,m)=>{ let ch=b[m[0]]; b=L.setCh(L.setCh(b,m[0],'.'),m[1],ch); if(m[2]>=0) b=L.setCh(b,m[2],'.');
    const row=Math.floor(m[1]/8); let king=false;
    if(ch==='r'&&row===0){ b=L.setCh(b,m[1],'R'); king=true; } if(ch==='w'&&row===7){ b=L.setCh(b,m[1],'W'); king=true; }
    const again=m[2]>=0&&!king&&L.dMoves(b,sd,m[1]).some(x=>x[2]>=0);
    return {b,side:again?sd:(sd==='r'?'w':'r'),lock:again?m[1]:-1}; };
  const ev=(b,sd)=>{ let v=0; for(let i=0;i<64;i++){ const ch=b[i]; if(ch==='.') continue; const row=Math.floor(i/8), c=i%8;
      let x=ch==='r'||ch==='w'?100+(ch==='r'?7-row:row)*4:165; if(c===0||c===7) x+=4;
      v+=ch.toLowerCase()===sd?x:-x; }
    if(v>150){ // ahead: close in on the remaining enemy pieces
      const mine=[],theirs=[]; for(let i=0;i<64;i++){ const ch=b[i]; if(ch==='.') continue; (ch.toLowerCase()===sd?mine:theirs).push(i); }
      let dist=0; for(const m of mine) for(const t of theirs) dist+=Math.max(Math.abs((m>>3)-(t>>3)),Math.abs((m&7)-(t&7)));
      v-=dist/Math.max(1,mine.length*theirs.length)*6; }
    return v; };
  const search=(st,dep,a,b,me)=>{
    const ms=L.dMoves(st.b,st.side,st.lock);
    if(!ms.length) return st.side===me?-10000-dep:10000+dep;
    if(dep<=0&&ms[0][2]<0) return ev(st.b,me);
    const maxi=st.side===me; let best=maxi?-1e9:1e9;
    for(const m of ms){ const n=play(st.b,st.side,m); const v=search(n,n.side===st.side?dep:dep-1,a,b,me);
      if(maxi){ if(v>best)best=v; if(v>a)a=v; } else { if(v<best)best=v; if(v<b)b=v; } if(a>=b) break; }
    return best; };
  let bm=moves[0], bv=-1e9;
  for(const m of moves){ const n=play(s.b,side,m); const v=search(n,n.side===side?depth:depth-1,-1e9,1e9,side)+Math.random()*(level==='easy'?60:3); if(v>bv){bv=v;bm=m;} }
  return {type:'dmove',from:bm[0],to:bm[1]};
}

/* ================= Chess ================= */
const CV={p:100,n:320,b:330,r:500,q:900,k:0};
function cEval(b){ // from White's point of view
  let v=0;
  for(let i=0;i<64;i++){ const ch=b[i]; if(ch==='.') continue; const t=ch.toLowerCase(), w=ch!==t, r=i>>3, c=i&7;
    let x=CV[t]; const cd=Math.abs(3.5-r)+Math.abs(3.5-c);
    if(t==='p') x+=(w?6-r:r-1)*8+(c>=2&&c<=5?6:0);
    else if(t==='n'||t==='b') x+=(7-cd)*5;
    else if(t==='q') x+=(7-cd)*2;
    else if(t==='k') x+=(w?r===7:r===0)?10:-10;
    v+=w?x:-x; }
  return v; }
function chess(r,level,L){
  const s0=r.s, side=r.turn===0?'w':'b', opp=x=>x==='w'?'b':'w';
  const root=L.cLegal(s0,side);
  if(level==='easy'&&Math.random()<.3){ const m=pick(root); return {type:'cmove',from:m[0],to:m[1]}; }
  const MATE=100000, t0=Date.now(), limit=level==='hard'?2500:900;
  const order=(b,ms)=>ms.map(m=>({m,k:(b[m[1]]!=='.'?10*CV[b[m[1]].toLowerCase()]-CV[b[m[0]].toLowerCase()]/10:0)+(m[2]==='p'?800:0)})).sort((x,y)=>y.k-x.k).map(x=>x.m);
  const sgn=sd=>sd==='w'?1:-1;
  const q=(st,sd,a,b,qd)=>{ const stand=sgn(sd)*cEval(st.b); if(qd===0||stand>=b) return stand; if(stand>a) a=stand;
    const caps=order(st.b,L.cLegal(st,sd).filter(m=>st.b[m[1]]!=='.'||m[2]==='e'));
    for(const m of caps){ const n=L.cMake(st,m); const v=-q(n,opp(sd),-b,-a,qd-1); if(v>=b) return v; if(v>a) a=v; }
    return a; };
  let nodes=0; const ABORT={};
  const neg=(st,sd,dep,a,b)=>{
    if(++nodes%256===0&&Date.now()-t0>limit*1.5) throw ABORT;
    const ms=L.cLegal(st,sd);
    if(!ms.length) return L.cInCheck(st,sd)?-MATE-dep:0;
    if(dep===0) return level==='hard'?q(st,sd,a,b,4):sgn(sd)*cEval(st.b);
    let best=-1e9;
    for(const m of order(st.b,ms)){ const v=-neg(L.cMake(st,m),opp(sd),dep-1,-b,-a);
      if(v>best) best=v; if(v>a) a=v; if(a>=b) break; }
    return best; };
  let ordered=order(s0.b,root), best=ordered[0];
  const maxD=level==='hard'?4:level==='medium'?2:1;
  for(let d=1; d<=maxD; d++){
    let bv=-1e9, bm=null;
    try{ for(const m of ordered){ const noise=level==='easy'?Math.random()*120:level==='medium'?Math.random()*15:Math.random()*2;
      const v=-neg(L.cMake(s0,m),opp(side),d-1,-1e9,1e9)+noise;
      if(v>bv){bv=v;bm=m;}
      if(d>1&&Date.now()-t0>limit) break; }
    }catch(e){ if(e!==ABORT) throw e; if(bm&&bv>-1e8) best=bm; break; }
    if(bm) best=bm;
    if(Date.now()-t0>limit) break;
    ordered=[best,...ordered.filter(m=>m!==best)];
  }
  return {type:'cmove',from:best[0],to:best[1]};
}

/* ================= Battleships ================= */
function bship(r,bp,level){
  const s=r.s, opp=r.order.find(p=>p!==bp), shots=s.shots[bp], ships=s.ships[opp]||[];
  const open=[]; for(let i=0;i<100;i++) if(shots[i]==='.') open.push(i);
  if(level==='easy') return pick(open);
  const sunkCells=new Set(); ships.filter(x=>x.sunk).forEach(x=>x.cells.forEach(c=>sunkCells.add(c)));
  const live=[]; for(let i=0;i<100;i++) if(shots[i]==='x'&&!sunkCells.has(i)) live.push(i);
  const nb=i=>[i-10,i+10,i%10?i-1:-1,i%10<9?i+1:-1].filter(j=>j>=0&&j<100);
  if(level==='medium'){
    if(live.length){ const c=[...new Set(live.flatMap(nb))].filter(j=>shots[j]==='.'); if(c.length){
        // prefer cells in line with two hits
        const lined=c.filter(j=>nb(j).some(h=>live.includes(h)&&live.includes(h+(h-j))));
        return pick(lined.length?lined:c); } }
    const chk=open.filter(i=>(Math.floor(i/10)+i%10)%2===0); return pick(chk.length?chk:open);
  }
  // hard: probability map of where the remaining ships can lie
  const lens=ships.filter(x=>!x.sunk).map(x=>x.cells.length), heat=new Array(100).fill(0);
  for(const len of lens) for(let rr=0;rr<10;rr++) for(let c=0;c<10;c++) for(const h of [true,false]){
    if(h&&c+len>10||!h&&rr+len>10) continue;
    const cells=Array.from({length:len},(_,k)=>h?rr*10+c+k:(rr+k)*10+c);
    if(cells.some(x=>shots[x]==='o'||sunkCells.has(x))) continue;
    const hits=cells.filter(x=>shots[x]==='x').length, w=live.length?(hits?1+hits*30:1):1;
    cells.forEach(x=>{ if(shots[x]==='.') heat[x]+=w; }); }
  let best=open[0],bv=-1; for(const i of open){ const v=heat[i]+Math.random()*.5; if(v>bv){bv=v;best=i;} }
  return best;
}

/* ================= Yatzy ================= */
const PAR={ones:2,twos:5,threes:8,fours:11,fives:14,sixes:17,pair:10,twopair:17,three:12,four:9,small:8,large:11,full:17,chance:22,yatzy:16};
const yPlan={}; // remembers which dice a bot decided to hold, so it doesn't change its mind mid-way
function yValue(k,v,sc,level){
  if(level==='easy') return v;
  const UP=['ones','twos','threes','fours','fives','sixes'], ki=UP.indexOf(k);
  let x=v-PAR[k];
  if(ki>=0&&level==='hard'){ const face=ki+1, up=UP.reduce((a,c)=>a+(sc[c]||0),0);
    if(up<63){ x+=(v-3*face)*1.2; if(up+v>=63) x+=20; } }
  return x; }
function yBest(d,sc,level,L){ let bk=null,bv=-1e9; for(const [k] of L.YCATS){ if(sc[k]!=null) continue; const v=yValue(k,L.yScore(k,d),sc,level); if(v>bv){bv=v;bk=k;} } return {k:bk,v:bv}; }
function yatzy(r,bp,level,L){
  const s=r.s, sc=s.sc[bp];
  if(!s.rolls) return {type:'yroll'};
  const key=bp+':'+s.rollN+':'+s.rolls+':'+s.yd.join('')+':'+Object.keys(sc).length;
  if(!yPlan[key]){
    let mask='00000';
    if(s.rolls<3){
      if(level==='easy'){ const cnt=[0,0,0,0,0,0,0]; s.yd.forEach(v=>cnt[v]++); let bv=6; for(let v=6;v>=1;v--) if(cnt[v]>cnt[bv]) bv=v;
        mask=s.yd.map(v=>v===bv?'1':'0').join(''); if(Math.random()<.25) mask='11111'; }
      else { const N=level==='hard'?120:40; let best=-1e9;
        for(let m=0;m<32;m++){ let tot=0;
          if(m===31) tot=yBest(s.yd,sc,level,L).v*N;
          else for(let k=0;k<N;k++){ const d=s.yd.map((v,i)=>m>>i&1?v:1+rnd(6)); tot+=yBest(d,sc,level,L).v; }
          const ev=tot/N+(m===31?.3:0); if(ev>best){best=ev;mask=Array.from({length:5},(_,i)=>m>>i&1?'1':'0').join('');} } }
    } else mask='11111';
    yPlan[key]=mask;
  }
  const want=yPlan[key];
  if(want==='11111'||s.rolls>=3) return {type:'yscore',k:yBest(s.yd,sc,level,L).k};
  for(let i=0;i<5;i++) if(s.held[i]!==want[i]) return {type:'yhold',i};
  return {type:'yroll'};
}

/* ================= Tile Rummy ================= */
// Finds sets in the rack (and for medium/hard, ways to add tiles to the table),
// then plays the whole turn in one go with a 'tbot' action.
function tiles(r,bp,level,L){
  const s=r.s, rack=[...s.racks[bp]], opened=!!s.opened[bp], useJ=level==='hard';
  const jok=rack.filter(L.tIsJ), plain=rack.filter(t=>!L.tIsJ(t));
  const cands=[];
  // groups
  for(let n=1;n<=13;n++){ const byC={}; plain.filter(t=>L.tNum(t)===n).forEach(t=>{ byC[L.tCol(t)]=byC[L.tCol(t)]||t; });
    const ts=Object.values(byC);
    if(ts.length>=3){ cands.push(ts); if(ts.length===4) ts.forEach((_,i)=>cands.push(ts.filter((__,j)=>j!==i))); }
    if(useJ&&jok.length&&ts.length===2) cands.push([...ts,jok[0]]); }
  // runs
  for(const c of L.TCOL){ const byN={}; plain.filter(t=>L.tCol(t)===c).forEach(t=>{ byN[L.tNum(t)]=byN[L.tNum(t)]||t; });
    for(let a=1;a<=11;a++) for(let b=a+2;b<=13;b++){ const need=[]; let miss=0;
      for(let v=a;v<=b;v++){ if(byN[v]) need.push(byN[v]); else miss++; }
      if(miss===0) cands.push(need);
      else if(useJ&&miss<=jok.length&&need.length>=2&&byN[a]&&byN[b]) cands.push([...need,...jok.slice(0,miss)]); } }
  const val=set=>{ const f=L.tFit(set); return f?f.vals.reduce((x,y)=>x+y,0):0; };
  const good=cands.filter(x=>L.tFit(x));
  // choose non-overlapping sets: greedy over a few random orders, keep the best
  let best=[],bestScore=-1;
  for(let it=0;it<(level==='easy'?3:40);it++){
    const order=it===0?[...good].sort((x,y)=>y.length-x.length||val(y)-val(x)):[...good].sort(()=>Math.random()-.5);
    const used=new Set(), chosen=[];
    for(const set of order){ if(set.some(t=>used.has(t))) continue; chosen.push(set); set.forEach(t=>used.add(t)); }
    const sc=opened?chosen.reduce((a,x)=>a+x.length,0)*100+chosen.reduce((a,x)=>a+val(x),0):chosen.reduce((a,x)=>a+val(x),0);
    if(sc>bestScore){bestScore=sc;best=chosen;} }
  let table=s.table.map(x=>[...x]); let left=[...rack];
  const take=ts=>{ left=left.filter(t=>!ts.includes(t)); };
  if(!opened){
    const pts=best.reduce((a,x)=>a+val(x),0);
    if(pts<30) return {type:'draw'};
    best.forEach(x=>{ table.push(L.tSort(x)); take(x); });
    return {type:'tbot',table,rack:left};
  }
  best.forEach(x=>{ table.push(L.tSort(x)); take(x); });
  if(level!=='easy'){
    let changed=true;
    while(changed){ changed=false;
      for(const t of [...left]){ if(L.tIsJ(t)&&level!=='hard') continue;
        for(let i=0;i<table.length;i++){ const nx=[...table[i],t];
          if(L.tFit(nx)){ table[i]=L.tSort(nx); take([t]); changed=true; break; } }
        if(changed) break;
        // hard: split a run in two around a duplicate number
        if(level==='hard'&&!L.tIsJ(t)) for(let i=0;i<table.length;i++){ const f=L.tFit(table[i]); if(!f||f.type!=='run') continue;
          const k=f.vals.indexOf(L.tNum(t)); if(k<0||L.tCol(f.tiles[k])!==L.tCol(t)) continue;
          const a=f.tiles.slice(0,k+1), b=[t,...f.tiles.slice(k+1)];
          if(L.tFit(a)&&L.tFit(b)){ table.splice(i,1,L.tSort(a),L.tSort(b)); take([t]); changed=true; break; } }
        if(changed) break; } }
  }
  if(left.length===rack.length) return {type:'draw'};
  return {type:'tbot',table,rack:left};
}

/* ================= Island Builders ================= */
const PIPS={2:1,3:2,4:3,5:4,6:5,8:5,9:4,10:3,11:2,12:1};
const tot=h=>IB.RES.reduce((a,k)=>a+(h[k]||0),0);
const has=(h,c)=>Object.entries(c).every(([k,n])=>(h[k]||0)>=n);
function vScore(s,v,mine){ // how good a corner is for a village
  let sc=0; const kinds=new Set();
  IB.VERT[v].h.forEach(h=>{ const x=s.hex[h]; if(!x||x.t==='D') return; sc+=PIPS[x.n]||0; if(!mine||!mine.has(x.t)) sc+=1.5; kinds.add(x.t); });
  return sc+kinds.size; }
function myKinds(s,p){ const k=new Set(); Object.entries(s.v).forEach(([key,b])=>{ if(b.p!==p) return; IB.VERT[+key.slice(1)].h.forEach(h=>{ const x=s.hex[h]; if(x&&x.t!=='D') k.add(x.t); }); }); return k; }
function spotsFor(r,mode){ const c=structuredClone(r); c.s.mode=mode; return IB.spots(c); }
function island(r,bp,level){
  const s=r.s, cur=r.order[r.turn], h=s.hand[bp];
  // off-turn answers
  if(s.phase==='discard'&&s.disc&&s.disc[bp]){
    let n=s.disc[bp]; const g={}, hh={...h};
    while(n>0){ const k=IB.RES.reduce((a,b)=>hh[b]>hh[a]?b:a); hh[k]--; g[k]=(g[k]||0)+1; n--; }
    return {type:'ibDiscard',give:g}; }
  if(cur!==bp){
    const o=s.offer; if(!o) return null;
    if(!has(h,o.get)||level==='easy'&&Math.random()<.5) return {type:'ibDecline'};
    const leader=Math.max(...r.order.map(p=>IB.vp(r,p)));
    if(IB.pubVP(r,cur)>=8||IB.pubVP(r,cur)===leader&&leader>=6) return {type:'ibDecline'};
    const gets=tot(o.give), gives=tot(o.get);
    return gets>=gives?{type:'ibAccept'}:{type:'ibDecline'}; }
  const mine=myKinds(s,bp);
  switch(s.phase){
    case 'setup':{
      const sp=IB.spots(r);
      if(s.sub==='village'){ let bv=-1,best=sp.v[0]; for(const v of sp.v){ const x=vScore(s,v,mine)+(level==='easy'?Math.random()*8:Math.random()); if(x>bv){bv=x;best=v;} } return {type:'ibVert',v:best}; }
      return {type:'ibEdge',e:bestEdge(s,sp.e,bp)}; }
    case 'roll':{
      if(level!=='easy'&&canPlay(r,bp,'guard')&&banditOnMe(s,bp)) return {type:'ibPlay',card:'guard'};
      return {type:'ibRoll'}; }
    case 'robber': return {type:'ibHex',h:robberHex(r,bp)};
    case 'steal': { const v=[...(s.victims||[])].sort((a,b)=>IB.vp(r,b)-IB.vp(r,a)||tot(s.hand[b])-tot(s.hand[a])); return {type:'ibSteal',p:v[0]}; }
    case 'main': return islandMain(r,bp,level,mine);
  }
  return null;
}
function banditOnMe(s,p){ return IB.HEX[s.bandit]&&IB.HEX[s.bandit].v.some(v=>{ const b=s.v['v'+v]; return b&&b.p===p; }); }
function canPlay(r,p,c){ const s=r.s; if(s.played||!(s.dev[p]||[]).includes(c)) return false; return s.dev[p].filter(x=>x===c).length-(s.fresh||[]).filter(x=>x===c).length>0; }
function robberHex(r,bp){
  const s=r.s; let best=-1, bv=-1e9;
  IB.HEX.forEach((hx,i)=>{ if(i===s.bandit) return; let sc=0; const x=s.hex[i];
    hx.v.forEach(v=>{ const b=s.v['v'+v]; if(!b) return; if(b.p===bp) sc-=100; else sc+=(PIPS[x.n]||0)*b.t*(1+IB.vp(r,b.p)/5)+(tot(s.hand[b.p])?1:0); });
    sc+=Math.random(); if(sc>bv){bv=sc;best=i;} });
  return best; }
function bestEdge(s,edges,bp){
  // head towards the best free corner reachable
  let best=edges[0], bv=-1e9;
  for(const e of edges){ const E=IB.EDGE[e]; let sc=Math.random();
    for(const v of [E.a,E.b]){ if(s.v['v'+v]) continue;
      const free=!IB.VERT[v].n.some(u=>s.v['v'+u]);
      if(free) sc=Math.max(sc,vScore(s,v)+2);
      IB.VERT[v].n.forEach(u=>{ if(!s.v['v'+u]&&!IB.VERT[u].n.some(w=>s.v['v'+w])) sc=Math.max(sc,vScore(s,u)); }); }
    if(sc>bv){bv=sc;best=e;} }
  return best; }
function islandMain(r,bp,level,mine){
  const s=r.s, h=s.hand[bp];
  if(s.mode==='road'){ const sp=IB.spots(r).e; if(!sp.length) return {type:'ibMode',mode:null}; return {type:'ibEdge',e:bestEdge(s,sp,bp)}; }
  if(s.mode==='village'){ const sp=IB.spots(r).v; if(!sp.length) return {type:'ibMode',mode:null}; let b=sp[0],bv=-1; sp.forEach(v=>{ const x=vScore(s,v,mine); if(x>bv){bv=x;b=v;} }); return {type:'ibVert',v:b}; }
  if(s.mode==='town'){ const sp=IB.spots(r).v; if(!sp.length) return {type:'ibMode',mode:null}; let b=sp[0],bv=-1; sp.forEach(v=>{ const x=vScore(s,v); if(x>bv){bv=x;b=v;} }); return {type:'ibVert',v:b}; }
  if(s.offer) return {type:'ibCancelOffer'};
  // progress cards
  if(level!=='easy'&&!s.played){
    if(canPlay(r,bp,'guard')&&(banditOnMe(s,bp)||(s.knights[bp]||0)>=2&&s.army!==bp)) return {type:'ibPlay',card:'guard'};
    if(canPlay(r,bp,'roads')&&spotsFor(r,'road').e.length) return {type:'ibPlay',card:'roads'};
    if(canPlay(r,bp,'plenty')){ const need=missing(h,IB.COST.town).concat(missing(h,IB.COST.village)); const res=[...need,'G','S'].slice(0,2); return {type:'ibPlay',card:'plenty',res}; }
    if(canPlay(r,bp,'hoard')){ const k=pick(['G','S','C','T']); return {type:'ibPlay',card:'hoard',res:[k]}; }
  }
  const vill=spotsFor(r,'village').v, n=k=>Object.values(s.v).filter(b=>b.p===bp&&b.t===k).length;
  const roads=Object.values(s.e).filter(x=>x===bp).length;
  // build in priority order
  if(has(h,IB.COST.town)&&n(1)>0&&n(2)<4) return {type:'ibMode',mode:'town'};
  if(has(h,IB.COST.village)&&vill.length&&n(1)<5) return {type:'ibMode',mode:'village'};
  if(has(h,IB.COST.road)&&roads<15&&spotsFor(r,'road').e.length&&(!vill.length||roads<4)&&(level!=='easy'||Math.random()<.7)) return {type:'ibMode',mode:'road'};
  if(has(h,IB.COST.card)&&s.deck.length&&(level==='hard'||Math.random()<.6)) return {type:'ibBuy'};
  // bank trades that complete a build (medium/hard)
  if(level!=='easy'){
    const targets=[n(1)>0&&n(2)<4?IB.COST.town:null, vill.length&&n(1)<5?IB.COST.village:null, roads<15?IB.COST.road:null, s.deck.length?IB.COST.card:null].filter(Boolean);
    for(const c of targets){ const miss=missing(h,c); if(miss.length!==1) continue;
      for(const k of IB.RES){ const rt=IB.rate(s,bp,k); if((h[k]||0)-(c[k]||0)>=rt) return {type:'ibBank',give:k,get:miss[0]}; } }
  }
  return {type:'ibEnd'};
}
function missing(h,c){ const out=[]; Object.entries(c).forEach(([k,n])=>{ for(let i=(h[k]||0);i<n;i++) out.push(k); }); return out; }

/* ================= Mzansi Moguls (property) ================= */
const RESERVE={easy:4000,medium:2500,hard:1500};
function groupBonus(g){ return PT.GROUP_SQ[g].reduce((a,i)=>a+PT.SQ[i].p,0); }
// does p own the whole group of square i if ownership is changed as given?
function completes(s,p,i,owns){ const q=PT.SQ[i]; if(q.t!=='st') return false; return PT.GROUP_SQ[q.g].every(j=>(owns[j]??PT.owner(s,j))===p); }
function property(r,bp,level){
  const s=PT.N(r), cash=s.cash[bp], reserve=RESERVE[level];
  // 1. in debt: sell buildings, then mortgage, else go bankrupt
  if(cash<0){
    const mine=PT.ownedBy(s,bp);
    const sell=mine.filter(i=>PT.canSell(r,bp,i)).sort((a,b)=>PT.houses(s,b)-PT.houses(s,a)||PT.SQ[a].hc-PT.SQ[b].hc)[0];
    const mort=mine.filter(i=>PT.canMort(r,bp,i)).sort((a,b)=>{ const fa=PT.SQ[a].t==='st'&&PT.fullSet(s,PT.SQ[a].g,bp), fb=PT.SQ[b].t==='st'&&PT.fullSet(s,PT.SQ[b].g,bp); return (fa-fb)||PT.SQ[a].p-PT.SQ[b].p; })[0];
    // prefer mortgaging a lone street over breaking up houses, unless that street is part of a built set
    if(mort!=null&&!(PT.SQ[mort].t==='st'&&PT.fullSet(s,PT.SQ[mort].g,bp))) return {type:'ptMort',sq:mort};
    if(sell!=null) return {type:'ptSell',sq:sell};
    if(mort!=null) return {type:'ptMort',sq:mort};
    return {type:'ptBankrupt'};
  }
  // 2. answer a deal offered to me
  if(s.trade&&s.trade.to===bp) return {type:judgeDeal(r,bp,level)?'ptTradeYes':'ptTradeNo'};
  if(PT.cur(r)!==bp) return null;
  // 3. my turn
  if(s.phase==='buy'){ const i=s.pos[bp], q=PT.SQ[i], left=cash-q.p;
    if(left<0) return {type:'ptPass'};
    const mineSet=q.t==='st'&&completes(s,bp,i,{[i]:bp});
    const block=q.t==='st'&&PT.GROUP_SQ[q.g].some(j=>j!==i&&PT.owner(s,j)&&PT.owner(s,j)!==bp)&&PT.GROUP_SQ[q.g].filter(j=>j!==i).every(j=>{ const o=PT.owner(s,j); return o&&o!==bp&&o===PT.owner(s,PT.GROUP_SQ[q.g].find(k=>k!==i)); });
    let buy;
    if(level==='easy') buy=left>=1000&&Math.random()<.75;
    else if(mineSet||(level==='hard'&&block)) buy=left>=0;
    else if(level==='medium') buy=left>=2500||(q.t==='tr'&&left>=1500);
    else buy=left>=(s.n<4*r.order.length?500:1500);
    return {type:buy?'ptBuy':'ptPass'}; }
  const m=manage(r,bp,level,reserve); if(m) return m;
  if(s.phase!=='buy'&&!s.trade&&!(s.jail[bp]&&s.phase==='roll')){ const d=propose(r,bp,level,reserve); if(d) return d; }
  if(s.phase==='roll'){
    if(s.jail[bp]){ const unowned=PT.BUYABLE.filter(i=>!PT.owner(s,i)).length;
      const wantOut=level==='easy'?false:level==='medium'?(cash>3000&&unowned>6):unowned>8;
      if(wantOut&&s.free[bp].length) return {type:'ptFree'};
      if(wantOut&&cash>=PT.FINE+reserve) return {type:'ptFine'}; }
    return {type:'ptRoll'}; }
  return {type:'ptEnd'};
}
function manage(r,bp,level,reserve){
  const s=r.s, cash=s.cash[bp], mine=PT.ownedBy(s,bp);
  if(level==='easy'&&Math.random()<.4) return null;
  // build: best rent jump per rand
  let best=null,bv=0;
  mine.forEach(i=>{ if(!PT.canBuild(r,bp,i)) return; const q=PT.SQ[i]; if(cash-q.hc<reserve) return; const h=PT.houses(s,i);
    const v=(q.rent[h+1]-(h?q.rent[h]:q.rent[0]*2))/q.hc+(level==='hard'&&h<3?1:0); if(v>bv){bv=v;best=i;} });
  if(best!=null) return {type:'ptBuild',sq:best};
  // pay off mortgages when comfortable (full-set streets first)
  const um=mine.filter(i=>PT.isMort(s,i)&&cash-PT.unmortCost(i)>=reserve*1.5).sort((a,b)=>{ const f=i=>PT.SQ[i].t==='st'&&PT.fullSet(s,PT.SQ[i].g,bp)?0:1; return f(a)-f(b)||PT.SQ[a].p-PT.SQ[b].p; })[0];
  if(um!=null) return {type:'ptUnmort',sq:um};
  return null;
}
// try to complete a colour set by trading: swap sets with someone, or buy the missing streets
function propose(r,bp,level,reserve){
  const s=r.s, last=(s.bAsk||{})[bp]; if(last!=null&&s.n-last<3*r.order.length) return null;
  if(level==='easy'&&Math.random()<.5) return null;
  const want={}; // other player -> groups where they hold every street I'm missing
  Object.entries(PT.GROUP_SQ).forEach(([g,list])=>{ if(list.some(i=>PT.houses(s,i))) return;
    const miss=list.filter(i=>PT.owner(s,i)!==bp); if(!miss.length||miss.length===list.length) return;
    const o=PT.owner(s,miss[0]); if(!o||s.out[o]||!miss.every(i=>PT.owner(s,i)===o)) return;
    (want[o]=want[o]||[]).push({g,miss}); });
  const val=i=>PT.isMort(s,i)?PT.SQ[i].p/2:PT.SQ[i].p;
  for(const [o,gs] of Object.entries(want)){
    // swap: something they need from me
    for(const {g:g2,miss:m2} of Object.entries(PT.GROUP_SQ).map(([g,list])=>({g,miss:list.filter(i=>PT.owner(s,i)!==o)}))){
      if(PT.GROUP_SQ[g2].some(i=>PT.houses(s,i))||!m2.length||m2.length===PT.GROUP_SQ[g2].length||!m2.every(i=>PT.owner(s,i)===bp)) continue;
      const {g,miss}=gs[0]; if(g===g2) continue;
      const diff=miss.reduce((a,i)=>a+val(i),0)-m2.reduce((a,i)=>a+val(i),0);
      const extra=Math.max(0,groupBonus(g)-groupBonus(g2)); let cash=Math.round((diff+extra*(level==='hard'?.6:.4))/100)*100;
      if(cash>0&&s.cash[bp]-cash<reserve) continue; if(cash<0&&(s.cash[o]||0)<-cash) cash=0;
      return {type:'ptTrade',to:o,give:m2,get:miss,cash}; }
    // buy outright
    const {g,miss}=gs[0]; const mult={easy:.8,medium:1.1,hard:1.3}[level];
    const cash=Math.round((miss.reduce((a,i)=>a+val(i),0)+groupBonus(g)*mult+500)/100)*100;
    if(s.cash[bp]-cash>=reserve+1000) return {type:'ptTrade',to:o,give:[],get:miss,cash};
  }
  return null;
}
function judgeDeal(r,bp,level){
  const s=r.s, t=r.s.trade, other=t.from, owns={};
  t.give.forEach(i=>owns[i]=bp); t.get.forEach(i=>owns[i]=other);
  const val=i=>PT.isMort(s,i)?PT.SQ[i].p/2:PT.SQ[i].p;
  let gain=t.give.reduce((a,i)=>a+val(i),0)-t.get.reduce((a,i)=>a+val(i),0)+t.cash;
  if(t.cash<0&&s.cash[bp]<-t.cash) return false;
  const factor={easy:.3,medium:.7,hard:1}[level];
  const groups=new Set([...t.give,...t.get].filter(i=>PT.SQ[i].t==='st').map(i=>PT.SQ[i].g));
  groups.forEach(g=>{ const i=PT.GROUP_SQ[g][0];
    const meBefore=PT.fullSet(s,g,bp), meAfter=completes(s,bp,i,owns), themBefore=PT.fullSet(s,g,other), themAfter=completes(s,other,i,owns);
    if(meAfter&&!meBefore) gain+=groupBonus(g)*(level==='easy'?.5:1);
    if(meBefore&&!meAfter) gain-=groupBonus(g)*1.5;
    if(themAfter&&!themBefore) gain-=groupBonus(g)*factor; });
  const need={easy:-300,medium:100,hard:600}[level];
  return gain>=need;
}
