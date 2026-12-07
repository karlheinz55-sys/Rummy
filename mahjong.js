// Mahjong for board.html – 4-player Chinese tile game (simple Hong Kong-style rules).
// Tablet = the table (discards, exposed sets, scores). Phones = each player's hidden tiles,
// discard, and claim buttons (Pung / Kong / Chow / Win). State lives in room.s; all moves go through apply().
// Tile kinds: b1-b9 bamboo, c1-c9 characters, d1-d9 dots, we ws ww wn winds, zr zg zw dragons.
// Computer players (Easy/Medium/Hard) live here too: botWho / botMove / botFallback (called from bots.js).

export const META={name:'Mahjong',blurb:'The Chinese tile game. Your tiles are hidden on your phone – claim discards for pung, chow or kong and make 4 sets + a pair.',min:2,max:4};

/* ================= tiles ================= */
export const KINDS=[]; for(const s of 'bcd') for(let n=1;n<=9;n++) KINDS.push(s+n); KINDS.push('we','ws','ww','wn','zr','zg','zw');
const IDX=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
const SEATW=['we','ws','ww','wn'];
const WCH={we:'東',ws:'南',ww:'西',wn:'北'}, WNAME={we:'East',ws:'South',ww:'West',wn:'North'};
const isSuit=i=>i<27;
const sortT=a=>a.sort((x,y)=>IDX[x]-IDX[y]);
export function cnt(tiles){ const c=new Array(34).fill(0); for(const t of tiles) c[IDX[t]]++; return c; }
function tname(k){ if(!k) return ''; if(WNAME[k]) return WNAME[k]+' wind'; if(k[0]==='z') return {zr:'Red',zg:'Green',zw:'White'}[k]+' dragon'; return k[1]+' '+{b:'Bamboo',c:'Characters',d:'Dots'}[k[0]]; }
function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
const nameOf=(r,p)=>(r.players[p]&&r.players[p].name)||'?';
function addLog(r,m){ r.log=[...(r.log||[]),m].slice(-8); }
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function rm(arr,k,n=1){ for(let j=0;j<n;j++){ const i=arr.indexOf(k); if(i<0) throw new Error("You don't have that tile"); arr.splice(i,1); } }

/* ================= hand analysis ================= */
// all ways to split counts c into `need` sets + 1 pair
export function decomps(c,need){
  const out=[], sets=[];
  (function rec(i,left,pair){
    while(i<34&&!c[i]) i++;
    if(i===34){ if(left===0&&pair>=0) out.push({sets:sets.slice(),pair}); return; }
    if(pair<0&&c[i]>=2){ c[i]-=2; rec(i,left,i); c[i]+=2; }
    if(left>0&&c[i]>=3){ c[i]-=3; sets.push(['pung',i]); rec(i,left-1,pair); sets.pop(); c[i]+=3; }
    if(left>0&&isSuit(i)&&i%9<=6&&c[i+1]&&c[i+2]){ c[i]--;c[i+1]--;c[i+2]--; sets.push(['chow',i]); rec(i,left-1,pair); sets.pop(); c[i]++;c[i+1]++;c[i+2]++; }
  })(0,need,-1);
  return out;
}
const ORPH=[0,8,9,17,18,26,27,28,29,30,31,32,33];
function special(c){
  if(c.reduce((a,b)=>a+b,0)!==14) return null;
  if(c.every(x=>x===0||x===2)) return 'pairs';
  if(ORPH.every(i=>c[i]>=1)&&c.every((x,i)=>x===0||ORPH.includes(i))) return 'orphans';
  return null;
}
export function isWin(tiles,m){
  if(tiles.length!==3*(4-m)+2) return false;
  const c=cnt(tiles); if(m===0&&special(c)) return true;
  return decomps(c,4-m).length>0;
}
// shanten: how many tile swaps away from ready (0 = waiting for one tile, -1 = complete)
const SHC=new Map();
function shStd(c,m){
  const need=4-m; let best=8;
  (function rec(i,sets,part,pair){
    while(i<34&&!c[i]) i++;
    if(i===34){ const v=2*(need-sets)-Math.min(part,need-sets)-pair; if(v<best) best=v; return; }
    if(2*(need-sets)-(need-sets)-1>=best) return; // can't beat best from here
    if(sets<need&&c[i]>=3){ c[i]-=3; rec(i,sets+1,part,pair); c[i]+=3; }
    if(sets<need&&isSuit(i)&&i%9<=6&&c[i+1]&&c[i+2]){ c[i]--;c[i+1]--;c[i+2]--; rec(i,sets+1,part,pair); c[i]++;c[i+1]++;c[i+2]++; }
    if(c[i]>=2){ c[i]-=2; if(!pair) rec(i,sets,part,1); if(sets+part<need) rec(i,sets,part+1,pair); c[i]+=2; }
    if(sets+part<need&&isSuit(i)){
      if(i%9<=7&&c[i+1]){ c[i]--;c[i+1]--; rec(i,sets,part+1,pair); c[i]++;c[i+1]++; }
      if(i%9<=6&&c[i+2]){ c[i]--;c[i+2]--; rec(i,sets,part+1,pair); c[i]++;c[i+2]++; }
    }
    c[i]--; rec(i,sets,part,pair); c[i]++;
  })(0,0,0,0);
  return best;
}
export function shanten(c,m){
  const key=c.join('')+m; let v=SHC.get(key); if(v!=null) return v;
  v=shStd(c,m);
  if(m===0){ let pairs=0,kinds=0; c.forEach(x=>{ if(x>=2) pairs++; if(x) kinds++; }); v=Math.min(v,6-pairs+Math.max(0,7-kinds)); }
  if(SHC.size>60000) SHC.clear(); SHC.set(key,v); return v;
}

/* ================= scoring ================= */
export const MAXPTS=13;
export function seatWind(r,p){ const n=r.order.length; return SEATW[(r.order.indexOf(p)-r.s.dealer+n)%n]; }
export function scoreHand(r,p,{self,flag}){
  const s=r.s, melds=s.melds[p]||[], conc=s.hand[p], c=cnt(conc), m=melds.length;
  const all=cnt([...conc,...melds.flatMap(x=>x.k)]);
  const suits=new Set(), hon=all.slice(27).some(x=>x);
  for(let i=0;i<27;i++) if(all[i]) suits.add(Math.floor(i/9));
  const common=[];
  if(self) common.push(['Self-drawn',1]);
  if(!melds.some(x=>!x.x)) common.push(['Concealed hand',1]);
  if(flag&&flag.includes('last')) common.push(['Last tile from the wall',1]);
  if(flag&&flag.includes('kong')&&self) common.push(['Win on a kong replacement',1]);
  if(!suits.size) common.push(['All honours',6]);
  else if(suits.size===1) common.push(hon?['Mixed one suit',3]:['Pure one suit',6]);
  const cands=[];
  if(m===0){ const sp=special(c);
    if(sp==='orphans') cands.push([['Thirteen orphans',MAXPTS]]);
    if(sp==='pairs') cands.push([['Mahjong',1],['Seven pairs',4],...common]); }
  const sw=seatWind(r,p);
  for(const d of decomps(c,4-m)){
    const sets=[...d.sets.map(([t,i])=>({t,i})),...melds.map(x=>({t:x.t==='chow'?'chow':'pung',i:IDX[x.k[0]],kong:x.t==='kong'}))];
    const f=[['Mahjong',1],...common];
    if(sets.every(x=>x.t==='chow')) f.push(['All chows',1]);
    if(sets.every(x=>x.t==='pung')) f.push(['All pungs',3]);
    for(const x of sets){
      if(x.kong) f.push(['Kong',1]);
      if(x.t!=='pung') continue; const k=KINDS[x.i];
      if(k[0]==='z') f.push([tname(k)+' pung',1]);
      if(k===sw) f.push(['Own seat wind pung',1]);
      if(k==='we') f.push(['Round wind (East) pung',1]);
    }
    cands.push(f);
  }
  let best=null, bv=-1;
  for(const f of cands){ const v=Math.min(MAXPTS,f.reduce((a,x)=>a+x[1],0)); if(v>bv){bv=v;best=f;} }
  return {pts:bv,fans:best||[]};
}

/* ================= game flow ================= */
function N(r){ const s=r.s=r.s||{};
  s.wall=s.wall||[]; s.hand=s.hand||{}; s.melds=s.melds||{}; s.disc=s.disc||{}; s.score=s.score||{}; s.claims=s.claims||{}; s.elig=s.elig||[];
  r.order.forEach(p=>{ s.hand[p]=s.hand[p]||[]; s.melds[p]=(s.melds[p]||[]).map(x=>({...x,k:x.k||[]})); s.disc[p]=s.disc[p]||[]; s.score[p]=s.score[p]||0; });
  return s; }
export function init(r){
  r.s={hno:0,hands:r.order.length,dealer:0,score:{}};
  N(r); deal(r);
}
function deal(r){
  const s=N(r), n=r.order.length;
  const wall=[]; KINDS.forEach(k=>{ for(let j=0;j<4;j++) wall.push(k); }); shuffle(wall);
  r.order.forEach((p,i)=>{ s.hand[p]=sortT(wall.splice(0,i===s.dealer?14:13)); s.melds[p]=[]; s.disc[p]=[]; });
  s.wall=wall; r.turn=s.dealer; s.phase='discard'; s.drawn=''; s.flag=''; s.last=null; s.lastBy=''; s.claims={}; s.elig=[]; s.res=null;
  addLog(r,`Hand ${s.hno+1} of ${s.hands}: ${nameOf(r,r.order[s.dealer])} is East and starts.`);
}
function washout(r){ const s=r.s; s.phase='done'; s.res={draw:1}; s.elig=[]; s.claims={}; s.last=null; addLog(r,'The wall is empty – nobody wins this hand.'); }
function drawFor(r,i,fromEnd){
  const s=r.s; if(!s.wall.length){ r.turn=i; washout(r); return false; }
  const t=fromEnd?s.wall.pop():s.wall.shift(), p=r.order[i];
  s.hand[p].push(t); sortT(s.hand[p]);
  r.turn=i; s.phase='discard'; s.drawn=t; s.flag=(fromEnd?'kong':'')+(s.wall.length?'':'last'); s.last=null; s.claims={}; s.elig=[];
  return true;
}
function advance(r){ drawFor(r,(r.turn+1)%r.order.length,false); return r; }
function chowStarts(h,k){
  const ki=IDX[k]; if(!isSuit(ki)) return [];
  const out=[];
  for(let st=ki-2;st<=ki;st++){ if(st<0||Math.floor(st/9)!==Math.floor(ki/9)||st%9>6) continue;
    if([st,st+1,st+2].every(j=>j===ki||h.includes(KINDS[j]))) out.push(st); }
  return out;
}
// what player q may do with the tile just discarded
export function claimOpts(r,q){
  const s=N(r); if(s.phase!=='claim'||!s.last||q===s.last.p) return [];
  const k=s.last.k, h=s.hand[q], m=s.melds[q].length, o=[], n=h.filter(x=>x===k).length;
  if(isWin([...h,k],m)) o.push({c:'win'});
  if(n>=2) o.push({c:'pung'});
  if(n>=3&&s.wall.length) o.push({c:'kong'});
  const L=r.order.length;
  if(r.order.indexOf(q)===(r.order.indexOf(s.last.p)+1)%L) chowStarts(h,k).forEach(st=>o.push({c:'chow',st}));
  return o;
}
// kongs the current player can declare from their own hand
export function kongOpts(r,p){
  const s=N(r); if(!s.wall.length) return [];
  const h=s.hand[p], c=cnt(h), out=[];
  c.forEach((x,i)=>{ if(x===4) out.push(KINDS[i]); });
  s.melds[p].forEach(x=>{ if(x.t==='pung'&&h.includes(x.k[0])) out.push(x.k[0]); });
  return out;
}
function finishWin(r,w,self,from){
  const s=r.s, n=r.order.length, {pts,fans}=scoreHand(r,w,{self,flag:self?s.flag:''}), pay={};
  r.order.forEach(q=>pay[q]=0);
  if(self) r.order.forEach(q=>{ if(q!==w){ pay[q]-=pts; pay[w]+=pts; } });
  else { pay[from]-=pts*(n-1); pay[w]+=pts*(n-1); }
  r.order.forEach(q=>s.score[q]+=pay[q]);
  s.res={w,self:self?1:0,from:from||'',pts,fans,hand:[...s.hand[w]],melds:s.melds[w].map(x=>({...x})),pay,tile:self?s.drawn:s.last.k};
  s.phase='done'; s.elig=[]; s.claims={};
  addLog(r,`🀄 ${nameOf(r,w)} wins${self?' (self-drawn)':` on ${nameOf(r,from)}'s discard`} – ${pts} point${pts===1?'':'s'}!`);
}
function resolve(r){
  const s=r.s, L=r.order.length, d=r.order.indexOf(s.last.p);
  const near=[...s.elig].sort((a,b)=>((r.order.indexOf(a)-d+L)%L)-((r.order.indexOf(b)-d+L)%L));
  const w=near.find(q=>s.claims[q]==='win');
  if(w){ s.hand[w].push(s.last.k); sortT(s.hand[w]); s.disc[s.last.p].pop(); r.turn=r.order.indexOf(w); finishWin(r,w,false,s.last.p); return r; }
  const pk=near.find(q=>s.claims[q]==='pung'||s.claims[q]==='kong');
  const ch=near.find(q=>(s.claims[q]||'').startsWith('chow'));
  const q=pk||ch; if(!q) return advance(r);
  const type=pk?s.claims[pk]:'chow', k=s.last.k, h=s.hand[q];
  s.disc[s.last.p].pop();
  let tiles;
  if(type==='chow'){ const st=+s.claims[q].slice(4); tiles=[st,st+1,st+2].map(j=>KINDS[j]); tiles.forEach(t=>{ if(t!==k) rm(h,t); }); }
  else { tiles=Array(type==='kong'?4:3).fill(k); rm(h,k,tiles.length-1); }
  s.melds[q].push({t:type,k:tiles,f:s.last.p});
  addLog(r,`${nameOf(r,q)} claims ${tname(k)} – ${type.toUpperCase()}!`);
  if(type==='kong') drawFor(r,r.order.indexOf(q),true);
  else { r.turn=r.order.indexOf(q); s.phase='discard'; s.drawn=''; s.flag=''; s.last=null; s.claims={}; s.elig=[]; }
  return r;
}
function endMatch(r){
  const s=r.s; let best=null;
  r.order.forEach(p=>{ if(best==null||s.score[p]>s.score[best]) best=p; });
  r.status='over'; r.winner=best; r.players[best].wins=(r.players[best].wins||0)+1;
  addLog(r,`🏆 ${nameOf(r,best)} wins the match with ${s.score[best]} points!`);
}

export function apply(r,pid,a){
  const s=N(r), me=nameOf(r,pid), cur=r.order[r.turn];
  const mine=()=>{ if(cur!==pid) throw new Error(`It's ${nameOf(r,cur)}'s turn`); if(s.phase!=='discard') throw new Error(s.phase==='claim'?'Waiting for claims on the last discard':'Not now'); };
  switch(a.type){
    case 'mjDiscard':{ mine(); const h=s.hand[pid]; rm(h,a.k);
      s.disc[pid].push(a.k); s.last={k:a.k,p:pid}; s.lastBy=pid; s.drawn=''; s.flag='';
      addLog(r,`${me} discards ${tname(a.k)}.`);
      s.phase='claim'; s.claims={};
      s.elig=r.order.filter(q=>q!==pid&&claimOpts(r,q).length);
      if(!s.elig.length) return advance(r);
      return r; }
    case 'mjClaim':{
      if(s.phase!=='claim') throw new Error('Nothing to claim right now');
      if(!s.elig.includes(pid)) throw new Error("You can't claim this tile");
      if(s.claims[pid]) throw new Error('You already answered');
      if(a.c==='pass') s.claims[pid]='pass';
      else { const ok=claimOpts(r,pid).find(o=>o.c===a.c&&(a.c!=='chow'||o.st===a.st)); if(!ok) throw new Error("You can't do that with this tile");
        s.claims[pid]=a.c==='chow'?'chow'+a.st:a.c; }
      if(s.elig.every(q=>s.claims[q])) return resolve(r);
      return r; }
    case 'mjKong':{ mine(); if(!kongOpts(r,pid).includes(a.k)) throw new Error("You can't make a kong with that");
      const h=s.hand[pid], n=h.filter(x=>x===a.k).length;
      if(n===4){ rm(h,a.k,4); s.melds[pid].push({t:'kong',k:[a.k,a.k,a.k,a.k],x:1}); }
      else { rm(h,a.k); const mi=s.melds[pid].findIndex(x=>x.t==='pung'&&x.k[0]===a.k); s.melds[pid][mi]={t:'kong',k:[a.k,a.k,a.k,a.k]}; }
      addLog(r,`${me} declares a KONG of ${tname(a.k)} and draws a replacement.`);
      drawFor(r,r.turn,true); return r; }
    case 'mjWin':{ mine(); if(!isWin(s.hand[pid],s.melds[pid].length)) throw new Error("That's not a winning hand yet");
      finishWin(r,pid,true,null); return r; }
    case 'mjNext':{ if(s.phase!=='done') throw new Error('The hand is still being played');
      s.hno++; if(s.hno>=s.hands){ endMatch(r); return r; }
      s.dealer=(s.dealer+1)%r.order.length; deal(r); return r; }
  }
  throw new Error('Unknown move');
}

/* ================= computer players ================= */
const lvl=(r,p)=>(r.players[p]&&r.players[p].bot)||null;
export function botWho(r){
  if(!r||r.status!=='playing') return null; const s=r.s||{};
  if(s.phase==='claim') return (s.elig||[]).find(p=>lvl(r,p)&&!(s.claims||{})[p])||null;
  if(s.phase==='discard'){ const cur=r.order[r.turn]; return lvl(r,cur)?cur:null; }
  return null;
}
function minus(h,ks){ const a=[...h]; ks.forEach(k=>{ const i=a.indexOf(k); if(i>=0) a.splice(i,1); }); return a; }
function bestAfter(tiles,m){ let b=9; for(const k of new Set(tiles)){ const v=shanten(cnt(minus(tiles,[k])),m); if(v<b) b=v; } return b; }
function visible(r){ const s=r.s, c=new Array(34).fill(0);
  r.order.forEach(p=>{ s.disc[p].forEach(t=>c[IDX[t]]++); s.melds[p].forEach(x=>x.k.forEach(t=>c[IDX[t]]++)); }); return c; }
function valueHonour(r,p,k){ return k[0]==='z'||k===seatWind(r,p)||k==='we'; }
function keepVal(r,p,k,c){ // how much a tile is worth keeping (higher = keep)
  const i=IDX[k];
  if(!isSuit(i)) return (c[i]>=2?6:0)+(valueHonour(r,p,k)?1.5:0);
  const n=i%9; let v=c[i]>=2?4:0;
  for(const d of [-2,-1,1,2]){ const j=i+d; if(j<0||Math.floor(j/9)!==Math.floor(i/9)) continue; if(c[j]) v+=Math.abs(d)===1?2.2:1.2; }
  return v+(n===0||n===8?0:n===1||n===7?.5:1);
}
function chooseDiscard(r,bp,level){
  const s=r.s, h=s.hand[bp], m=s.melds[bp].length, kinds=[...new Set(h)], c=cnt(h);
  const sc=kinds.map(k=>({k,sh:shanten(cnt(minus(h,[k])),m)}));
  const min=Math.min(...sc.map(x=>x.sh));
  let cand=sc.filter(x=>x.sh===min).map(x=>x.k);
  if(level==='easy'){
    if(Math.random()<.3) cand=kinds;
    return cand[Math.floor(Math.random()*cand.length)];
  }
  if(level==='hard'){
    const vis=visible(r), danger=r.order.some(q=>q!==bp&&s.melds[q].length>=3);
    if(danger&&min>=2){ // play safe: throw tiles others have already thrown
      const thrown=new Set(r.order.flatMap(q=>s.disc[q]));
      const safe=sc.filter(x=>thrown.has(x.k)&&x.sh<=min+1).sort((a,b)=>a.sh-b.sh);
      if(safe.length) return safe[0].k; }
    let best=cand[0], bv=-1;
    for(const k of cand){ const rest=minus(h,[k]), rc=cnt(rest); let u=0;
      for(let i=0;i<34;i++){ const left=4-c[i]+(KINDS[i]===k?1:0)-vis[i]; if(left<=0) continue;
        rc[i]++; if(shanten(rc,m)<min) u+=left; rc[i]--; }
      const v=u*10-keepVal(r,bp,k,c);
      if(v>bv){bv=v;best=k;} }
    return best;
  }
  let best=cand[0], bv=1e9;
  for(const k of cand){ const v=keepVal(r,bp,k,c)+Math.random()*.5; if(v<bv){bv=v;best=k;} }
  return best;
}
export function botMove(r,bp,level){
  const s=N(r), h=s.hand[bp], m=s.melds[bp].length;
  level=level||lvl(r,bp)||'medium';
  if(s.phase==='claim'){
    const opts=claimOpts(r,bp); if(!opts.length) return {type:'mjClaim',c:'pass'};
    if(opts.some(o=>o.c==='win')) return {type:'mjClaim',c:'win'};
    const k=s.last.k, now=shanten(cnt(h),m), roll=Math.random();
    const pk=opts.find(o=>o.c==='kong')||opts.find(o=>o.c==='pung');
    if(pk){ const after=bestAfter(minus(h,[k,k]),m+1);
      const want=after<now||(valueHonour(r,bp,k)&&level!=='easy')||(level==='easy'&&after<=now&&roll<.4);
      if(want&&!(level==='easy'&&roll<.3)) return {type:'mjClaim',c:pk.c}; }
    const chows=opts.filter(o=>o.c==='chow');
    if(chows.length){ let best=null,bv=now;
      for(const o of chows){ const used=[o.st,o.st+1,o.st+2].map(j=>KINDS[j]).filter(t=>t!==k); const v=bestAfter(minus(h,used),m+1); if(v<bv){bv=v;best=o;} }
      const go=best&&(level==='easy'?roll<.45:true);
      if(go) return {type:'mjClaim',c:'chow',st:best.st}; }
    return {type:'mjClaim',c:'pass'};
  }
  if(s.phase==='discard'&&r.order[r.turn]===bp){
    if(isWin(h,m)) return {type:'mjWin'};
    const kg=kongOpts(r,bp);
    if(kg.length) return {type:'mjKong',k:kg[0]}; // a kong is a free extra tile and a point
    return {type:'mjDiscard',k:chooseDiscard(r,bp,level)};
  }
  return null;
}
export function botFallback(r,bp){
  const s=N(r);
  if(s.phase==='claim') return {type:'mjClaim',c:'pass'};
  if(s.phase==='discard'){ const h=s.hand[bp]; return {type:'mjDiscard',k:h.includes(s.drawn)?s.drawn:h[h.length-1]}; }
  return null;
}
export function botDelay(r,a){ if(!a) return 900; if(a.type==='mjClaim') return a.c==='pass'?450:1300; return 1000; }

/* ================= screens ================= */
if(typeof document!=='undefined'&&!document.getElementById('mjcss')){ const st=document.createElement('style'); st.id='mjcss'; st.textContent=`
.mjtable{display:grid;grid-template-columns:minmax(150px,1fr) minmax(300px,2.2fr) minmax(150px,1fr);grid-template-areas:"top top top" "left mid right" "bot bot bot";gap:8px;
  background:radial-gradient(ellipse at center,#1f7a52,#0f4a31);border-radius:18px;padding:10px;width:min(1200px,100%);box-shadow:inset 0 0 0 6px #6b3f1d,0 6px 20px rgba(0,0,0,.4)}
.mjseat{background:rgba(0,0,0,.18);border-radius:12px;padding:6px 8px;display:flex;flex-direction:column;gap:5px;min-width:0}
.mjseat.cur{box-shadow:0 0 0 3px var(--gold,#f5c542)}
.mjseat.s0{grid-area:bot}.mjseat.s1{grid-area:right}.mjseat.s2{grid-area:top}.mjseat.s3{grid-area:left}
.mjhead{display:flex;align-items:center;gap:6px;font-weight:800;font-size:15px;flex-wrap:wrap}
.mjwind{background:#fffaf0;color:#1d3a7a;border-radius:7px;padding:0 6px;font-size:15px;line-height:24px;font-weight:900}
.mjwind.east{background:#f5c542;color:#2a2000}
.mjrow{display:flex;flex-wrap:wrap;gap:3px 2px;align-items:flex-end}
.mjmeld{display:flex;gap:1px;margin-right:7px;padding-bottom:3px}
.mjdisc{display:flex;flex-wrap:wrap;gap:4px 2px;min-height:24px;background:rgba(0,0,0,.14);border-radius:8px;padding:4px 4px 6px}
.mjmid{grid-area:mid;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:8px;min-height:160px}
.mjinfo{font-size:14px;opacity:.85}
.mjbig{font-size:18px;font-weight:800}
.mjres{background:rgba(0,0,0,.3);border-radius:14px;padding:10px 14px;max-width:560px}
.mjres table{width:100%;border-collapse:collapse;font-size:15px;margin-top:6px}.mjres td{padding:2px 6px;text-align:left}.mjres td:last-child{text-align:right;font-weight:800}
.mjhand{display:flex;flex-wrap:wrap;gap:8px 3px;justify-content:center;padding-top:12px}
.mjbtns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.mjbtns button{font-size:17px;padding:12px 16px}
.mjclaim{background:rgba(0,0,0,.28);border:2px solid var(--gold,#f5c542);border-radius:14px;padding:10px;text-align:center;display:flex;flex-direction:column;gap:8px;align-items:center}
.mjchow{display:inline-flex;gap:1px;align-items:center}
@media (max-width:900px){.mjtable{grid-template-columns:1fr 1fr;grid-template-areas:"top top" "mid mid" "left right" "bot bot"}}
`; document.head.appendChild(st); }
const T=(k,o)=>window.MJT?window.MJT.html(k,o):`<span>${k}</span>`;
const windBadge=(r,p)=>{ const w=seatWind(r,p); return `<span class="mjwind ${w==='we'?'east':''}" title="${WNAME[w]} seat">${WCH[w]} ${WNAME[w][0]}</span>`; };
function meldHTML(x,mw){ return `<span class="mjmeld" style="--mw:${mw}px">${x.k.map((t,j)=>T(x.x&&(j===0||j===3)?'back':t)).join('')}</span>`; }

export function hint(r){ const s=r.s||{};
  if(s.phase==='claim') return 'Anyone who wants that tile: claim it on your phone (or Pass)';
  if(s.phase==='done') return s.res&&s.res.draw?'No winner this hand – tap Next hand':'Hand over – tap Next hand';
  return 'Choose a tile to discard on your phone (tap it twice)';
}
export function chip(r,p){ const s=r.s||{}; if(r.status==='lobby'||!s.score) return `${r.players[p].wins||0} win${r.players[p].wins===1?'':'s'}`;
  return `${s.score[p]||0} pts · ${(s.hand&&s.hand[p]||[]).length} tiles`; }

export function view(r){
  const s=N(r), L=r.order.length, cur=r.order[r.turn], playing=r.status==='playing';
  const wide=typeof window!=='undefined'?window.innerWidth:1200, dw=wide>1100?30:wide>800?26:22, mw=dw+4;
  const lastIdx=p=>s.lastBy===p&&s.phase==='claim'?s.disc[p].length-1:-1;
  const seats=r.order.map((p,i)=>{
    const pos=L===2?[0,2][i]:L===3?[0,1,2][i]:i;
    const backs=Math.min(s.hand[p].length,14);
    return `<div class="mjseat s${pos} ${playing&&p===cur&&s.phase!=='done'?'cur':''}">
      <div class="mjhead">${windBadge(r,p)}<span style="color:${['#ff8a8a','#8be39f','#ffe27a','#8fb8ff'][i]}">${r.players[p].bot?'🤖 ':''}${esc(nameOf(r,p))}</span><span class="muted" style="font-weight:600">${s.score[p]} pts</span>
        <span class="mjrow" style="--mw:12px;gap:1px;margin-left:auto">${Array(backs).fill(T('back')).join('')}</span></div>
      ${s.melds[p].length?`<div class="mjrow">${s.melds[p].map(x=>meldHTML(x,mw)).join('')}</div>`:''}
      <div class="mjdisc" style="--mw:${dw}px">${s.disc[p].map((t,j)=>T(t,{cls:j===lastIdx(p)?'hot':''})).join('')}</div></div>`; }).join('');
  let mid=`<div class="mjinfo">Hand <b>${Math.min(s.hno+1,s.hands)}</b> of ${s.hands} · Round wind <b>東 East</b> · Wall: <b>${s.wall.length}</b> tiles</div>`;
  if(s.phase==='claim'&&s.last){
    const waiting=s.elig.filter(q=>!s.claims[q]).length;
    mid+=`<div class="mjbig">${esc(nameOf(r,s.last.p))} threw</div><div style="--mw:64px">${T(s.last.k,{cls:'hot'})}</div><div class="mjinfo">${tname(s.last.k)}${waiting?' · waiting for claims…':''}</div>`;
  } else if(s.phase==='discard'){
    mid+=`<div class="mjbig">${esc(nameOf(r,cur))} to discard</div><div class="mjinfo">${s.flag.includes('kong')?'Drew a replacement tile after a kong · ':''}Tap a tile twice on your phone to throw it</div>`;
  } else if(s.phase==='done'&&s.res){
    const R=s.res;
    if(R.draw) mid+=`<div class="mjres"><div class="mjbig">Wall empty – no winner</div><div class="mjinfo">Nobody pays. The next player becomes East.</div></div>`;
    else mid+=`<div class="mjres"><div class="mjbig">🀄 ${esc(nameOf(r,R.w))} wins! ${R.pts} point${R.pts===1?'':'s'}</div>
      <div class="mjrow" style="--mw:${mw}px;justify-content:center;margin-top:8px">${R.melds.map(x=>meldHTML({...x,x:0},mw)).join('')}<span class="mjmeld">${R.hand.map((t,j)=>T(t,{cls:j===R.hand.lastIndexOf(R.tile)?'hot':''})).join('')}</span></div>
      <table>${R.fans.map(([n,v])=>`<tr><td>${esc(n)}</td><td>+${v}</td></tr>`).join('')}<tr><td><b>Total${R.pts===MAXPTS?' (limit)':''}</b></td><td>${R.pts}</td></tr></table>
      <div class="mjinfo" style="margin-top:6px">${R.self?`Self-drawn: everyone pays ${R.pts}.`:`${esc(nameOf(r,R.from))} threw the winning tile and pays ${R.pts*(L-1)} for everyone.`}</div></div>`;
    if(playing) mid+=`<button style="font-size:19px;padding:13px 26px" data-act="mjNext">${s.hno+1>=s.hands?'🏆 Final scores':'Next hand ▶'}</button>`;
  }
  return `<div class="mjtable">${seats}<div class="mjmid">${mid}</div></div>`;
}

/* ---------- phone ---------- */
const ui={sel:-1,key:'',buzz:''};
export function phone(r,pid,myTurn){
  const s=N(r), h=s.hand[pid], playing=r.status==='playing', L=r.order.length;
  const key=h.join(',')+'|'+s.phase+'|'+r.turn; if(ui.key!==key){ ui.key=key; ui.sel=-1; }
  const W=typeof window!=='undefined'?window.innerWidth:400, tw=Math.max(30,Math.min(Math.floor((W-60)/7),56));
  const canDiscard=playing&&myTurn&&s.phase==='discard';
  let small='', c='';
  const newIdx=canDiscard&&s.drawn?h.lastIndexOf(s.drawn):-1;
  c+=`<div class="mjhead" style="justify-content:center">${windBadge(r,pid)}<span>${s.score[pid]} pts</span><span class="muted" style="font-weight:600">· Hand ${Math.min(s.hno+1,s.hands)}/${s.hands} · Wall ${s.wall.length}</span></div>`;
  if(s.melds[pid].length) c+=`<div class="mjrow" style="justify-content:center">${s.melds[pid].map(x=>meldHTML(x,Math.round(tw*.62))).join('')}</div>`;
  c+=`<div class="mjhand" style="--mw:${tw}px">${h.map((t,i)=>T(t,{cls:(i===ui.sel?'sel ':'')+(i===newIdx?'new':''),attrs:`data-act="mjTap" data-i="${i}"`})).join('')}</div>`;
  if(playing){
    if(canDiscard){
      small=ui.sel>=0?`Tap ${tname(h[ui.sel])} again to throw it`:'Your turn: tap a tile, then tap it again to throw it';
      const btn=[];
      if(isWin(h,s.melds[pid].length)) btn.push(`<button data-act="mjWin" style="background:#e2364b;color:#fff">🀄 Mahjong! (win)</button>`);
      kongOpts(r,pid).forEach(k=>btn.push(`<button data-act="mjKong" data-k="${k}">Kong ${tname(k)}</button>`));
      if(ui.sel>=0) btn.push(`<button data-act="mjThrow" style="background:#2fae4e;color:#fff">Throw ${tname(h[ui.sel])}</button>`);
      if(btn.length) c+=`<div class="mjbtns">${btn.join('')}</div>`;
    } else if(s.phase==='claim'&&s.last){
      const opts=claimOpts(r,pid), asked=s.elig.includes(pid), said=s.claims[pid];
      if(asked&&!said){
        if(ui.buzz!==key&&typeof navigator!=='undefined'&&navigator.vibrate) try{navigator.vibrate([90,60,90]);}catch{}
        ui.buzz=key;
        small='You can claim that tile!';
        const k=s.last.k, nextMe=r.order.indexOf(pid)===(r.order.indexOf(s.last.p)+1)%L;
        c+=`<div class="mjclaim"><div><b>${esc(nameOf(r,s.last.p))}</b> threw</div><div style="--mw:${Math.round(tw*1.1)}px">${T(k,{cls:'hot'})}</div><div class="mjbtns">
          ${opts.map(o=>o.c==='win'?`<button data-act="mjClaim" data-c="win" style="background:#e2364b;color:#fff">🀄 Mahjong! (win)</button>`
            :o.c==='chow'?`<button data-act="mjClaim" data-c="chow" data-st="${o.st}">Chow <span class="mjchow" style="--mw:22px">${[o.st,o.st+1,o.st+2].map(j=>T(KINDS[j])).join('')}</span></button>`
            :`<button data-act="mjClaim" data-c="${o.c}">${o.c==='pung'?'Pung (3 of a kind)':'Kong (4 of a kind)'}</button>`).join('')}
          <button class="ghost" data-act="mjClaim" data-c="pass">${nextMe?'Pass – draw instead':'Pass'}</button></div></div>`;
      } else small=said&&said!=='pass'?'Claimed – waiting for the others…':`${esc(nameOf(r,s.last.p))} threw ${tname(s.last.k)}`;
    } else if(s.phase==='done'){
      const R=s.res||{};
      small=R.draw?'No winner this hand':R.w===pid?`🀄 You won the hand! +${R.pay[pid]}`:`${esc(nameOf(r,R.w))} won the hand (${R.pay&&R.pay[pid]} for you)`;
      c+=`<div class="mjbtns"><button data-act="mjNext">${s.hno+1>=s.hands?'🏆 Final scores':'Next hand ▶'}</button></div>`;
    } else if(!myTurn) small='Plan ahead – tap tiles to look at them';
  }
  return {small,controls:c};
}

/* ---------- clicks (return true when handled) ---------- */
export function click(el,{act,render,room,pid}){
  const a=el.dataset.act; if(!room||room.game!=='mahjong') return false;
  const s=room.s||{}, h=(s.hand||{})[pid]||[];
  switch(a){
    case 'mjTap':{ const i=+el.dataset.i, myTurn=room.status==='playing'&&room.order[room.turn]===pid&&s.phase==='discard';
      if(myTurn&&ui.sel===i){ ui.sel=-1; act({type:'mjDiscard',k:h[i]}); return true; }
      ui.sel=ui.sel===i?-1:i; render(); return true; }
    case 'mjThrow': if(ui.sel>=0&&h[ui.sel]){ const k=h[ui.sel]; ui.sel=-1; act({type:'mjDiscard',k}); } return true;
    case 'mjWin': act({type:'mjWin'}); return true;
    case 'mjKong': act({type:'mjKong',k:el.dataset.k}); return true;
    case 'mjClaim': act({type:'mjClaim',c:el.dataset.c,st:el.dataset.st!=null?+el.dataset.st:undefined}); return true;
    case 'mjNext': act({type:'mjNext'}); return true;
  }
  return false;
}

export const RULES=[
  '<b>Tiles:</b> 136 tiles – three suits numbered 1–9 (🎋 Bamboo sticks, ⚪ Dots, 萬 Characters – the small number in the corner tells you the value), four of each; plus Winds 東 East, 南 South, 西 West, 北 North and Dragons 中 Red, 發 Green and the blue-framed White – also four of each.',
  '<b>Goal:</b> make <b>4 sets + 1 pair</b> (14 tiles). A set is a <b>pung</b> (3 the same), a <b>kong</b> (4 the same) or a <b>chow</b> (3 in a row in one suit, like 4-5-6 Dots). Winds and dragons can only make pungs/kongs.',
  'Your tiles are hidden on <b>your phone</b>. Everyone starts with 13; East (the dealer) gets 14 and throws first. Each hand East moves to the next player; a match is one hand per player.',
  '<b>Your turn:</b> you draw a tile automatically (it has a blue outline), then throw one: tap a tile and tap it again. Turns go round the table in order.',
  '<b>Claiming:</b> when someone throws a tile you can use, your phone buzzes and shows buttons. <b>Pung</b> or <b>Kong</b>: anyone with 2 (or 3) of that tile. <b>Chow</b>: only the next player in turn. <b>Mahjong!</b>: anyone it completes. Win beats Pung/Kong, which beat Chow. Claimed sets lie face up on the table, then you throw a tile (after a kong you draw an extra tile first).',
  '<b>Kong from your hand:</b> holding all 4 of a tile, or the 4th tile of a face-up pung, tap <b>Kong</b> on your turn and draw an extra tile.',
  '<b>Special hands:</b> Seven pairs, and Thirteen orphans (one each of every 1, 9, wind and dragon + a pair of any of them) also win.',
  '<b>Points:</b> Mahjong 1 · Self-drawn +1 · Concealed hand (nothing claimed) +1 · All chows +1 · All pungs +3 · Each pung of dragons +1 · Pung of your own seat wind +1 · Pung of East (round wind) +1 · Each kong +1 · Mixed one suit (one suit + honours) +3 · Pure one suit +6 · All honours +6 · Seven pairs +4 · Last tile of the wall +1 · Win on a kong replacement +1 · Thirteen orphans 13. Limit 13.',
  '<b>Paying:</b> self-drawn win – everyone pays the winner the points. Won on a thrown tile – the thrower pays for everyone (points × other players).',
  'If the wall runs out, nobody wins the hand. Highest total after the last hand wins the match.'
];
