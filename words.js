// Lekker Letters – a crossword-style word-tile game for board.html.
// Tablet = the board (tap squares to place tiles), phone = your private rack of 7 letters.
// Own board layout, tile mix and name. Word lists live in words/ (en.txt, af.txt, common.txt).
export const META={name:'Lekker Letters',blurb:'Make crossword-style words with letter tiles. Your 7 letters stay hidden on your phone.',min:2,max:4};

const SZ=15, MID=112, RACK=7, BINGO=50;
const LET='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const VAL={A:1,B:3,C:3,D:2,E:1,F:4,G:2,H:3,I:1,J:8,K:4,L:1,M:3,N:1,O:1,P:3,Q:10,R:1,S:1,T:1,U:2,V:4,W:4,X:8,Y:4,Z:10};
const CNT={A:9,B:2,C:2,D:4,E:12,F:2,G:3,H:3,I:8,J:1,K:2,L:4,M:2,N:6,O:8,P:2,Q:1,R:7,S:4,T:6,U:4,V:2,W:2,X:1,Y:2,Z:1};
const BLANKS=2;
// bonus squares: one eighth of the board, mirrored into all eight directions
const OCT={'0,4':'tw','1,1':'dw','3,3':'dw','2,7':'dw','1,5':'tl','5,5':'tl','2,4':'dl','6,6':'dl','0,7':'dl','3,6':'dl','7,7':'st'};
export function prem(i){ let r=Math.floor(i/SZ), c=i%SZ; r=Math.min(r,14-r); c=Math.min(c,14-c); if(r>c){ const t=r; r=c; c=t; } return OCT[r+','+c]||''; }
const PREM_LABEL={tw:'3×<br>WORD',dw:'2×<br>WORD',tl:'3×<br>LETTER',dl:'2×<br>LETTER',st:'★'};

const arr=v=>Array.isArray(v)?v:v?Object.values(v):[];
const nameOf=(r,p)=>(r.players[p]&&r.players[p].name)||'?';
function addLog(r,m){ r.log=[...(r.log||[]),m].slice(-8); }
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const isBlank=id=>id[0]==='_';
const tileVal=id=>isBlank(id)?0:VAL[id[0]];
const rackVal=rack=>rack.reduce((a,id)=>a+tileVal(id),0);
const isBot=(r,p)=>!!(r.players[p]&&r.players[p].bot);
export const optOf=r=>({dict:(r.wopt&&r.wopt.dict)==='enaf'?'enaf':'en',vote:!(r.wopt&&r.wopt.vote===false)});

export function N(r){
  const s=r.s=r.s||{};
  s.b=s.b||'.'.repeat(SZ*SZ); s.bag=arr(s.bag); s.racks=s.racks||{}; s.score=s.score||{}; s.pend=s.pend||{}; s.bl=s.bl||{}; s.sel=s.sel||{};
  (r.order||[]).forEach(p=>{ s.racks[p]=arr(s.racks[p]); s.sel[p]=arr(s.sel[p]); if(s.score[p]==null) s.score[p]=0; });
  s.zeros=s.zeros||0; s.okw=s.okw||''; s.n=s.n||0;
  if(s.vote){ s.vote.yes=arr(s.vote.yes); s.vote.no=arr(s.vote.no); s.vote.who=arr(s.vote.who); s.vote.words=arr(s.vote.words); }
  if(s.last){ s.last.cells=arr(s.last.cells); }
  return s;
}
export function init(r){
  r.s={}; const s=N(r);
  const bag=[]; for(const L of LET) for(let k=0;k<CNT[L];k++) bag.push(L+k); for(let k=0;k<BLANKS;k++) bag.push('_'+k);
  s.bag=shuffle(bag);
  r.order.forEach(p=>{ s.racks[p]=[]; draw(s,p); s.score[p]=0; s.sel[p]=[]; });
}
function draw(s,p){ while(s.racks[p].length<RACK&&s.bag.length) s.racks[p].push(s.bag.pop()); }

/* ---------------- word list (a trie in flat arrays) ---------------- */
const D={kind:null,ready:false,loading:null,ch:null,fc:null,ns:null,term:null,n:0,common:null,commonLoading:null,err:null};
function trieReset(cap){ D.ch=new Uint8Array(cap); D.fc=new Int32Array(cap).fill(-1); D.ns=new Int32Array(cap).fill(-1); D.term=new Uint8Array(cap); D.n=1; }
function grow(){ const cap=D.ch.length*2; const ch=new Uint8Array(cap), fc=new Int32Array(cap).fill(-1), ns=new Int32Array(cap).fill(-1), t=new Uint8Array(cap);
  ch.set(D.ch); fc.set(D.fc); ns.set(D.ns); t.set(D.term); D.ch=ch; D.fc=fc; D.ns=ns; D.term=t; }
function child(node,c){ let k=D.fc[node]; while(k>=0&&D.ch[k]!==c) k=D.ns[k]; return k; }
function trieAdd(w){
  let node=0;
  for(let j=0;j<w.length;j++){ const c=w.charCodeAt(j)-97; if(c<0||c>25) return;
    let k=D.fc[node], prev=-1; while(k>=0&&D.ch[k]!==c){ prev=k; k=D.ns[k]; }
    if(k<0){ if(D.n>=D.ch.length) grow(); k=D.n++; D.ch[k]=c; if(prev<0) D.fc[node]=k; else D.ns[prev]=k; }
    node=k; }
  D.term[node]=1;
}
export function isWord(w){ if(!D.ready) return false; w=w.toLowerCase(); let node=0; for(let j=0;j<w.length;j++){ node=child(node,w.charCodeAt(j)-97); if(node<0) return false; } return !!D.term[node]; }
/** load word lists from text (used by the browser loader and by tests) */
export function setWords(kind,texts,commonText){
  trieReset(1<<20);
  for(const t of texts) for(const w of t.split('\n')){ const x=w.trim(); if(x.length>=2&&x.length<=SZ) trieAdd(x); }
  D.kind=kind; D.ready=true;
  if(commonText!=null) setCommon(commonText);
}
function setCommon(text){ const m=new Map(); let lv=1; for(const w of text.split('\n')){ const x=w.trim(); if(x==='#'){ lv=2; continue; } if(x) m.set(x.toUpperCase(),lv); } D.common=m; }
export const dictReady=r=>D.ready&&D.kind===optOf(r).dict;
const fetchText=f=>fetch(new URL('words/'+f+'?v=1',import.meta.url)).then(x=>{ if(!x.ok) throw new Error('word list '+f+' not found'); return x.text(); });
/** start loading what this room needs; calls done() when something new is ready */
export function ensure(r,done){
  const kind=optOf(r).dict;
  if(!(D.ready&&D.kind===kind)&&D.loading!==kind){
    D.loading=kind; D.ready=false;
    Promise.all(kind==='enaf'?[fetchText('en.txt'),fetchText('af.txt')]:[fetchText('en.txt')])
      .then(t=>{ if(D.loading!==kind) return; setWords(kind,t); D.loading=null; done&&done(); })
      .catch(e=>{ D.loading=null; D.err=e.message; console.warn(e); setTimeout(()=>ensure(r,done),5000); });
  }
  const needCommon=r.order.some(p=>{ const b=r.players[p]&&r.players[p].bot; return b==='easy'||b==='medium'; });
  if(needCommon&&!D.common&&!D.commonLoading){
    D.commonLoading=true;
    fetchText('common.txt').then(t=>{ setCommon(t); done&&done(); }).catch(e=>{ D.commonLoading=false; console.warn(e); });
  }
}

/* ---------------- checking and scoring a play ---------------- */
function nbrs(i){ const r=Math.floor(i/SZ), c=i%SZ, o=[]; if(r>0) o.push(i-SZ); if(r<SZ-1) o.push(i+SZ); if(c>0) o.push(i-1); if(c<SZ-1) o.push(i+1); return o; }
/** tiles: [{i, L (A–Z), bl}] new tiles. Returns {err} or {words:[{w,pts,cells}], pts, bingo} */
export function evalPlay(b,tiles){
  if(!tiles.length) return {err:'Put some letters on the board first'};
  const nb=b.split(''), isNew=new Set();
  for(const t of tiles){ if(nb[t.i]!=='.'||isNew.has(t.i)) return {err:'That square is already taken'}; if(!t.L||t.L==='?') return {err:'Choose a letter for the blank tile'}; nb[t.i]=t.bl?t.L.toLowerCase():t.L; isNew.add(t.i); }
  const first=!/[^.]/.test(b);
  const rows=new Set(tiles.map(t=>Math.floor(t.i/SZ))), cols=new Set(tiles.map(t=>t.i%SZ));
  if(rows.size>1&&cols.size>1) return {err:'All your letters must be in one line – across or down'};
  let dir;
  if(tiles.length>1) dir=rows.size===1?1:SZ;
  else { const i=tiles[0].i, c=i%SZ; dir=((c>0&&nb[i-1]!=='.')||(c<SZ-1&&nb[i+1]!=='.'))?1:SZ; }
  const line=(i,d)=>{ const row=Math.floor(i/SZ), ok=k=>k>=0&&k<SZ*SZ&&(d!==1||Math.floor(k/SZ)===row)&&nb[k]!=='.';
    let a=i; while(ok(a-d)) a-=d; const cells=[]; for(let k=a;ok(k);k+=d) cells.push(k); return cells; };
  const sorted=tiles.map(t=>t.i).sort((a,b2)=>a-b2), main=line(sorted[0],dir);
  if(!sorted.every(i=>main.includes(i))) return {err:'Your letters must join up with no gaps'};
  if(first){ if(!main.includes(MID)) return {err:'The first word must cover the ★ in the middle'}; if(main.length<2) return {err:'Words need at least 2 letters'}; }
  else if(!(main.some(i=>!isNew.has(i))||sorted.some(i=>nbrs(i).some(n=>b[n]!=='.')))) return {err:'Your word must join onto letters already on the board'};
  const wordsCells=[]; if(main.length>=2) wordsCells.push(main);
  const cross=dir===1?SZ:1; for(const i of sorted){ const w=line(i,cross); if(w.length>=2) wordsCells.push(w); }
  if(!wordsCells.length) return {err:'Words need at least 2 letters'};
  let total=0;
  const words=wordsCells.map(cells=>{ let sum=0, mul=1;
    for(const i of cells){ const ch=nb[i]; let v=ch===ch.toLowerCase()?0:VAL[ch];
      if(isNew.has(i)){ const p=prem(i); if(p==='dl') v*=2; else if(p==='tl') v*=3; else if(p==='dw'||p==='st') mul*=2; else if(p==='tw') mul*=3; }
      sum+=v; }
    const pts=sum*mul; total+=pts; return {w:cells.map(i=>nb[i].toUpperCase()).join(''),pts,cells}; });
  const bingo=tiles.length===RACK; if(bingo) total+=BINGO;
  return {words,pts:total,bingo};
}
function pendTiles(s){ return Object.entries(s.pend).map(([k,id])=>({i:+k.slice(1),id,bl:isBlank(id),L:isBlank(id)?(s.bl[id]||'?'):id[0]})); }
const okWords=s=>new Set(String(s.okw||'').split(',').filter(Boolean));
function unknown(r,res){ const s=r.s, ok=okWords(s); return [...new Set(res.words.map(x=>x.w))].filter(w=>!ok.has(w)&&!isWord(w)); }
function voters(r){ const cur=r.order[r.turn]; return r.order.filter(p=>p!==cur&&!isBot(r,p)); }
/** what the tablet shows about the letters placed so far */
export function preview(r){
  const s=N(r), t=pendTiles(s); if(!t.length) return null;
  const res=evalPlay(s.b,t); if(res.err) return res;
  res.unknown=dictReady(r)?unknown(r,res):null; return res;
}

/* ---------------- moves ---------------- */
function nextTurn(r){ r.turn=(r.turn+1)%r.order.length; r.s.n=(r.s.n||0)+1; }
function clearPend(s){ s.pend={}; s.bl={}; s.ask=null; }
function scoreless(r,msg){ const s=r.s; clearPend(s); s.zeros++; addLog(r,msg);
  if(s.zeros>=2*r.order.length){ addLog(r,'Nobody has scored for two rounds – game over.'); return endGame(r,null); }
  nextTurn(r); return r; }
function endGame(r,outP){
  const s=r.s; let bonus=0;
  r.order.forEach(p=>{ if(p===outP) return; const v=rackVal(s.racks[p]); s.score[p]-=v; bonus+=v; s.fin=s.fin||{}; s.fin[p]=-v; });
  if(outP){ s.score[outP]+=bonus; s.fin=s.fin||{}; s.fin[outP]=bonus; addLog(r,`${nameOf(r,outP)} used every tile and gets +${bonus} from the others' leftovers.`); }
  const best=Math.max(...r.order.map(p=>s.score[p])), top=r.order.filter(p=>s.score[p]===best);
  r.status='over'; r.winner=top.length===1?top[0]:null;
  if(r.winner){ r.players[r.winner].wins=(r.players[r.winner].wins||0)+1; addLog(r,`🏆 ${nameOf(r,r.winner)} wins with ${best} points!`); }
  else addLog(r,`It's a tie on ${best} points!`);
  return r;
}
function commit(r,p,tiles,res){
  const s=r.s, b=s.b.split('');
  for(const t of tiles){ b[t.i]=t.bl?t.L.toLowerCase():t.L; const k=s.racks[p].indexOf(t.id); if(k>=0) s.racks[p].splice(k,1); }
  s.b=b.join(''); s.score[p]+=res.pts; s.zeros=0;
  const main=res.words[0], extra=res.words.slice(1);
  addLog(r,`${nameOf(r,p)} played ${main.w} (${main.pts})${extra.length?' + '+extra.map(x=>`${x.w} (${x.pts})`).join(' + '):''}${res.bingo?` + ${BINGO} full-rack bonus!`:''} = ${res.pts}`);
  s.last={p,cells:tiles.map(t=>t.i),pts:res.pts,w:main.w};
  clearPend(s); s.sel[p]=[]; s.vote=null;
  draw(s,p);
  if(!s.racks[p].length&&!s.bag.length) return endGame(r,p);
  nextTurn(r); return r;
}
function needDict(r){ if(!dictReady(r)) throw new Error('The word list is still loading on the tablet – try again in a moment'); }

export function apply(r,pid,a){
  if(a.type==='wdOpt'){ if(r.status==='playing') throw new Error('Finish this game first'); const o=optOf(r);
    if(a.dict) o.dict=a.dict==='enaf'?'enaf':'en'; if(a.vote!=null) o.vote=!!a.vote; r.wopt=o; return r; }
  if(r.status!=='playing') throw new Error('No game in progress');
  const s=N(r), cur=r.order[r.turn];
  if(!r.players[pid]) throw new Error("You're not in this game");
  if(a.type==='wdShuffle'){ shuffle(s.racks[pid]); return r; }
  if(a.type==='wdVote'){
    const v=s.vote; if(!v) throw new Error('There is nothing to vote on');
    if(!v.who.includes(pid)) throw new Error("You don't vote on your own word");
    if(v.yes.includes(pid)||v.no.includes(pid)) throw new Error('You already voted');
    (a.yes?v.yes:v.no).push(pid);
    const n=v.who.length, need=Math.ceil(n/2);
    if(v.yes.length>=need){ addLog(r,`🗳 The table says yes to ${v.words.join(', ')}!`); s.okw=[...okWords(s),...v.words].join(',');
      const t=pendTiles(s), res=evalPlay(s.b,t); s.vote=null; if(res.err){ clearPend(s); nextTurn(r); return r; } return commit(r,v.p,t,res); }
    if(v.no.length>n-need){ s.vote=null; return scoreless(r,`🗳 The table says no to ${v.words.join(', ')} – ${nameOf(r,v.p)}'s letters go back and the turn is lost.`); }
    return r;
  }
  if(s.vote) throw new Error('Wait for the vote to finish');
  if(cur!==pid) throw new Error(`It's ${nameOf(r,cur)}'s turn`);
  const rack=s.racks[pid], used=new Set(Object.values(s.pend));
  switch(a.type){
    case 'wdPlace':{
      const i=+a.cell; if(!(i>=0&&i<SZ*SZ)) throw new Error('Not a square');
      if(s.b[i]!=='.'||s.pend['c'+i]) throw new Error('That square is taken');
      const sel=s.sel[pid].filter(id=>rack.includes(id)&&!used.has(id));
      const id=a.id||sel[0]; if(!id) throw new Error(`${nameOf(r,pid)}: pick a letter on your phone first`);
      if(!rack.includes(id)||used.has(id)) throw new Error("That letter isn't on your rack");
      s.pend['c'+i]=id; s.sel[pid]=sel.filter(x=>x!==id);
      if(isBlank(id)){ if(a.L) s.bl[id]=String(a.L).toUpperCase(); else s.ask=id; }
      return r; }
    case 'wdTake':{ const k='c'+(+a.cell), id=s.pend[k]; if(!id) return r; delete s.pend[k]; delete s.bl[id]; if(s.ask===id) s.ask=null; return r; }
    case 'wdRecall': clearPend(s); return r;
    case 'wdBlank':{ const id=a.id||s.ask, L=String(a.L||'').toUpperCase(); if(!id||!used.has(id)) throw new Error('No blank tile waiting'); if(!LET.includes(L)||L.length!==1) throw new Error('Pick a letter A–Z'); s.bl[id]=L; if(s.ask===id) s.ask=null; return r; }
    case 'wdPlay': case 'wdAsk':{
      const t=pendTiles(s), res=evalPlay(s.b,t); if(res.err) throw new Error(res.err);
      needDict(r); const unk=unknown(r,res);
      if(a.type==='wdPlay'){
        if(unk.length) throw new Error(`${unk.join(', ')} ${unk.length>1?"aren't":"isn't"} in the word list${optOf(r).vote&&voters(r).length?' – tap "Ask the table" to vote on it':''}`);
        return commit(r,pid,t,res); }
      if(!unk.length) return commit(r,pid,t,res);
      if(!optOf(r).vote) throw new Error('Voting on words is switched off for this game');
      const who=voters(r); if(!who.length) throw new Error('There are no other people to vote – computers only accept words from the list');
      s.vote={p:pid,words:unk,who,yes:[],no:[]}; s.ask=null;
      addLog(r,`🗳 ${nameOf(r,pid)} asks the table: is ${unk.join(', ')} a word?`); return r; }
    case 'wdSwap':{
      const ids=[...new Set(arr(a.ids))]; if(!ids.length) throw new Error('Pick the letters you want to swap');
      if(s.bag.length<RACK) throw new Error(`You can only swap while there are at least ${RACK} tiles in the bag`);
      if(!ids.every(id=>rack.includes(id))) throw new Error("Those letters aren't on your rack");
      clearPend(s); s.racks[pid]=rack.filter(id=>!ids.includes(id)); draw(s,pid); s.bag.push(...ids); shuffle(s.bag); s.sel[pid]=[];
      return scoreless(r,`${nameOf(r,pid)} swapped ${ids.length} tile${ids.length>1?'s':''}.`); }
    case 'wdPass': return scoreless(r,`${nameOf(r,pid)} passed.`);
    case 'wdMove':{ // computer players: place and play in one go
      clearPend(s); const t=arr(a.tiles).map(([i,id,L])=>({i:+i,id,bl:isBlank(id),L:isBlank(id)?L:id[0]}));
      if(new Set(t.map(x=>x.id)).size!==t.length||!t.every(x=>rack.includes(x.id))) throw new Error("Those letters aren't on the rack");
      const res=evalPlay(s.b,t); if(res.err) throw new Error(res.err);
      needDict(r); const unk=unknown(r,res); if(unk.length) throw new Error('Not in the word list: '+unk.join(', '));
      return commit(r,pid,t,res); }
  }
  throw new Error('Unknown move');
}

/* ---------------- computer players ---------------- */
const BLOCK=new Set('ARSE ARSES ASS ASSES BASTARD BASTARDS BITCH BITCHES BOLLOCKS COCK COCKS CRAP CUNT CUNTS DAMN DICK DICKS DYKE DYKES FAG FAGS FAGGOT FAGGOTS FUCK FUCKS FUCKED FUCKER FUCKING HOMO HOMOS JIZZ KAFFIR KAFFIRS KAK NIGGER NIGGERS NIGGA PISS PISSED POOF POOFS PORN PRICK PRICKS PUSSY SHIT SHITS SHAT SLUT SLUTS SPAZ TIT TITS TWAT TWATS WANK WANKER WHORE WHORES POES DOOS NAAI GAT HOER'.split(' '));
const ALL=(1<<26)-1;
/** every legal placement of rack tiles on board b (words checked against the loaded word list) */
export function genMoves(b,rack,cap=40000){
  const cnt=new Array(27).fill(0); for(const id of rack) cnt[isBlank(id)?26:id.charCodeAt(0)-65]++;
  const out=[], first=!/[^.]/.test(b);
  for(const horiz of [true,false]) for(let L=0;L<SZ;L++){
    const idx=k=>horiz?L*SZ+k:k*SZ+L, perp=horiz?SZ:1;
    const line=[], cc=new Array(SZ).fill(ALL), anchor=new Array(SZ).fill(false);
    for(let k=0;k<SZ;k++){ const ch=b[idx(k)]; line.push(ch==='.'?-1:ch.toUpperCase().charCodeAt(0)-65); }
    let any=false;
    for(let k=0;k<SZ;k++){ if(line[k]>=0){ cc[k]=0; continue; }
      const i=idx(k), inL=j=>j>=0&&j<SZ*SZ&&(perp!==1||Math.floor(j/SZ)===Math.floor(i/SZ))&&b[j]!=='.';
      let pre='', suf=''; for(let j=i-perp;inL(j);j-=perp) pre=b[j]+pre; for(let j=i+perp;inL(j);j+=perp) suf+=b[j];
      if(pre||suf){ let m=0; let node=0; for(const ch of pre.toLowerCase()){ node=child(node,ch.charCodeAt(0)-97); if(node<0) break; }
        if(node>=0) for(let c=D.fc[node];c>=0;c=D.ns[c]){ let n2=c; for(const ch of suf.toLowerCase()){ n2=child(n2,ch.charCodeAt(0)-97); if(n2<0) break; } if(n2>=0&&D.term[n2]) m|=1<<D.ch[c]; }
        cc[k]=m; }
      anchor[k]=first?i===MID:!!(pre||suf||(k>0&&line[k-1]>=0)||(k<SZ-1&&line[k+1]>=0));
      if(anchor[k]) any=true; }
    if(!any) continue;
    const record=placed=>{ if(out.length<cap) out.push(placed.map(([k,c,bl])=>({i:idx(k),L:LET[c],bl}))); };
    const extend=(k,node,placed,ak)=>{
      if(out.length>=cap) return;
      if(k>=SZ||line[k]<0){
        if(k>ak&&D.term[node]&&placed.length) record(placed);
        if(k>=SZ) return;
        for(let c=D.fc[node];c>=0;c=D.ns[c]){ const l=D.ch[c]; if(!(cc[k]>>l&1)) continue;
          if(cnt[l]){ cnt[l]--; placed.push([k,l,false]); extend(k+1,c,placed,ak); placed.pop(); cnt[l]++; }
          if(cnt[26]){ cnt[26]--; placed.push([k,l,true]); extend(k+1,c,placed,ak); placed.pop(); cnt[26]++; } }
      } else { const c=child(node,line[k]); if(c>=0) extend(k+1,c,placed,ak); }
    };
    const left=(ak,node,part,limit)=>{
      extend(ak,node,part.map((p,j)=>[ak-part.length+j,p[0],p[1]]),ak);
      if(limit<=0) return;
      for(let c=D.fc[node];c>=0;c=D.ns[c]){ const l=D.ch[c];
        if(cnt[l]){ cnt[l]--; part.push([l,false]); left(ak,c,part,limit-1); part.pop(); cnt[l]++; }
        if(cnt[26]){ cnt[26]--; part.push([l,true]); left(ak,c,part,limit-1); part.pop(); cnt[26]++; } }
    };
    for(let k=0;k<SZ;k++){ if(!anchor[k]) continue;
      if(k>0&&line[k-1]>=0){ let s0=k; while(s0>0&&line[s0-1]>=0) s0--; let node=0; for(let j=s0;j<k&&node>=0;j++) node=child(node,line[j]); if(node>=0) extend(k,node,[],k); }
      else { let limit=0; for(let j=k-1;j>=0&&line[j]<0&&!anchor[j];j--) limit++; left(k,0,[],Math.min(limit,rack.length-1)); }
    }
  }
  return out;
}
function leaveVal(rest,bagLeft){
  if(!bagLeft) return -rackVal(rest)*1.5;
  const ls=rest.map(id=>id[0]); let v=0; const c={}; ls.forEach(l=>c[l]=(c[l]||0)+1);
  v+=(c._||0)*8+Math.min(c.S||0,1)*4; for(const l in c) if(l!=='_'&&c[l]>1) v-=(c[l]-1)*3;
  if(c.Q&&!c.U) v-=7; const vw=ls.filter(l=>'AEIOU'.includes(l)).length, cons=ls.filter(l=>l!=='_'&&!'AEIOU'.includes(l)).length;
  v-=2*Math.abs(vw-Math.round((vw+cons)*0.42)); ls.forEach(l=>{ if('VWQJXZK'.includes(l)) v-=1.5; });
  return v;
}
const rnd=n=>Math.floor(Math.random()*n);
export function botWho(r){
  if(!r||r.status!=='playing'||!dictReady(r)) return null;
  const s=N(r); if(s.vote) return null;
  const cur=r.order[r.turn], lv=r.players[cur]&&r.players[cur].bot; if(!lv) return null;
  if(lv!=='hard'&&!D.common) return null;
  return cur;
}
function botSwap(r,bp,level){
  const s=r.s, rack=s.racks[bp];
  if(s.bag.length<RACK) return {type:'wdPass'};
  if(level==='easy') return {type:'wdSwap',ids:[...rack]};
  const keep=new Set(), seen=new Set(); for(const id of rack){ const l=id[0]; if('AEIRSTNL_'.includes(l)&&!seen.has(l)){ seen.add(l); keep.add(id); } }
  let ids=rack.filter(id=>!keep.has(id)); if(!ids.length) ids=[...rack];
  return {type:'wdSwap',ids};
}
export function botMove(r,bp,level){
  const s=N(r), rack=s.racks[bp];
  if(Object.keys(s.pend).length) return {type:'wdRecall'};
  const moves=genMoves(s.b,rack), lim=level==='easy'?1:level==='medium'?2:9;
  const cand=[];
  for(const m of moves){ const res=evalPlay(s.b,m); if(res.err) continue;
    if(res.words.some(x=>BLOCK.has(x.w))) continue;
    if(lim<9&&res.words.some(x=>!(D.common&&(D.common.get(x.w)||9)<=lim))) continue;
    if(level==='easy'&&m.length>5) continue;
    cand.push({m,res}); }
  if(!cand.length) return botSwap(r,bp,level);
  let pick;
  if(level==='hard'){
    let best=-1e9; for(const c of cand){ const ids=assign(rack,c.m), rest=rack.filter(id=>!ids.includes(id)); const v=c.res.pts+leaveVal(rest,s.bag.length);
      if(v>best){ best=v; pick=c; } }
    if(s.bag.length>=RACK&&pick.res.pts<6&&leaveVal(rack,1)<-8) return botSwap(r,bp,level);
  } else {
    cand.sort((a,b)=>b.res.pts-a.res.pts);
    pick=level==='medium'?cand[Math.random()<0.6?0:rnd(Math.min(4,cand.length))]:cand[Math.floor(cand.length*0.15)+rnd(Math.max(1,Math.ceil(cand.length*0.35)))]||cand[cand.length-1];
  }
  const ids=assign(rack,pick.m);
  return {type:'wdMove',tiles:pick.m.map((t,j)=>[t.i,ids[j],t.L])};
}
function assign(rack,m){ const pool=[...rack]; return m.map(t=>{ const k=pool.findIndex(id=>t.bl?isBlank(id):id[0]===t.L); return pool.splice(k,1)[0]; }); }
export function botFallback(r,bp){ const s=N(r); if(Object.keys(s.pend).length) return {type:'wdRecall'}; return {type:'wdPass'}; }
export function botDelay(r,a){ return a&&a.type==='wdMove'?1800:1100; }

/* ---------------- tablet ---------------- */
export function hint(r){ const s=N(r);
  if(s.vote) return `Vote on your phones: is ${s.vote.words.join(', ')} a word?`;
  if(s.ask) return 'Pick a letter for the blank tile';
  return Object.keys(s.pend).length?'Tap more squares, or ✓ Play word. Tap a new letter to take it back.':'Pick letters on your phone (in order), then tap squares on the board'; }
export function chip(r,p){ const s=r.s||{}; if(r.status==='lobby'||!s.score) return `${r.players[p].wins||0} win${r.players[p].wins===1?'':'s'}`;
  return `${s.score[p]||0} pts · ${r.players[p].wins||0} win${r.players[p].wins===1?'':'s'}`; }
export function lobby(r){ const o=optOf(r);
  return `<div class="panel" style="text-align:center"><h2>🔤 Word list</h2><div class="row">
    <button class="${o.dict==='en'?'':'ghost'}" data-act="wdOpt" data-dict="en">English<br><small>incl. SA words like braai &amp; bakkie</small></button>
    <button class="${o.dict==='enaf'?'':'ghost'}" data-act="wdOpt" data-dict="enaf">English + Afrikaans<br><small>both languages count</small></button></div>
    <div class="row" style="margin-top:10px"><button class="${o.vote?'':'ghost'}" data-act="wdOpt" data-vote="${o.vote?0:1}">🗳 Ask the table for missing words: <b>${o.vote?'ON':'OFF'}</b></button></div>
    <p class="muted">With voting on, a word that isn't in the list can still count if the other players say yes on their phones.</p></div>`; }

function tileHTML(L,{bl=false,cls='',attrs='',val=true}={}){
  return `<div class="wdtile ${bl?'bl':''} ${cls}" ${attrs}>${L&&L!=='?'?L:bl?'<s>?</s>':''}${val&&!bl&&L&&VAL[L]?`<i>${VAL[L]}</i>`:''}</div>`;
}
export function view(r,bsArg){
  const s=N(r), cur=r.order[r.turn], playing=r.status==='playing';
  const bs=Math.floor(Math.min(bsArg,760)/SZ)*SZ, cs=bs/SZ;
  const last=new Set(s.last?s.last.cells:[]);
  const pend={}; for(const [k,id] of Object.entries(s.pend)) pend[+k.slice(1)]=id;
  let cells='';
  for(let i=0;i<SZ*SZ;i++){ const ch=s.b[i];
    if(ch!=='.'){ const bl=ch===ch.toLowerCase(); cells+=`<div class="wdsq">${tileHTML(ch.toUpperCase(),{bl,cls:last.has(i)?'last':''})}</div>`; continue; }
    if(pend[i]){ const id=pend[i], bl=isBlank(id), L=bl?(s.bl[id]||'?'):id[0]; cells+=`<div class="wdsq" data-act="wdSq" data-i="${i}">${tileHTML(L,{bl,cls:'new'})}</div>`; continue; }
    const p=prem(i); cells+=`<div class="wdsq ${p}" ${playing?`data-act="wdSq" data-i="${i}"`:''}>${p?`<span>${PREM_LABEL[p]}</span>`:''}</div>`; }
  const board=`<div class="wdboard" style="--cs:${cs}px;width:${bs+8}px;height:${bs+8}px">${cells}</div>`;
  let side='';
  if(playing){
    const pv=preview(r), nPend=Object.keys(s.pend).length, ready=dictReady(r);
    const sel=s.sel[cur].filter(id=>s.racks[cur].includes(id)&&!Object.values(s.pend).includes(id));
    let info='';
    if(s.vote){ const v=s.vote; info=`<div class="wdbox vote"><h3>🗳 Is ${v.words.map(esc).join(', ')} a word?</h3><div>${v.who.map(p=>`${esc(nameOf(r,p))}: ${v.yes.includes(p)?'👍':v.no.includes(p)?'👎':'…'}`).join('<br>')}</div><div class="muted">Vote on your phones. Half or more saying yes lets it count.</div></div>`; }
    else if(pv&&pv.err){ if(!s.ask) info=`<div class="wdbox bad">${esc(pv.err)}</div>`; }
    else if(pv){ info=`<div class="wdbox">${pv.words.map(x=>`<div class="wdw ${pv.unknown&&pv.unknown.includes(x.w)?'unk':''}"><b>${esc(x.w)}</b><span>${x.pts}</span></div>`).join('')}${pv.bingo?`<div class="wdw"><b>Full rack bonus</b><span>${BINGO}</span></div>`:''}<div class="wdw tot"><b>Total</b><span>${pv.pts}</span></div>
      ${pv.unknown&&pv.unknown.length?`<div class="muted" style="margin-top:4px">❓ ${pv.unknown.map(esc).join(', ')} ${pv.unknown.length>1?"aren't":"isn't"} in the word list</div>`:''}</div>`; }
    else info=`<div class="wdbox muted">${sel.length?`Next letter${sel.length>1?'s':''}: <b style="color:#fff;letter-spacing:2px">${sel.map(id=>isBlank(id)?'□':id[0]).join(' ')}</b> – tap a square`:`${esc(nameOf(r,cur))}: pick letters on your phone, then tap squares here.`}</div>`;
    if(!s.vote&&pv&&!pv.err&&sel.length) info+=`<div class="muted">Next: ${sel.map(id=>isBlank(id)?'□':id[0]).join(' ')}</div>`;
    const canAsk=pv&&!pv.err&&pv.unknown&&pv.unknown.length&&optOf(r).vote&&voters(r).length;
    const btns=s.vote?'':`<div class="row">
      <button data-act="wdPlay" data-t="1" class="${pv&&!pv.err&&pv.unknown&&!pv.unknown.length?'glow':''}" ${nPend&&!s.ask?'':'disabled'} style="background:#2fae4e;color:#fff">✓ Play word</button>
      <button class="ghost" data-act="wdRecall" data-t="1" ${nPend?'':'disabled'}>↩ Take back</button></div>
      ${canAsk?`<button class="ghost big" data-act="wdAsk" data-t="1">🗳 Ask the table</button>`:''}`;
    const picker=s.ask?`<div class="wdbox"><h3>Blank tile – which letter?</h3><div class="wdpick">${[...LET].map(l=>`<button data-act="wdBlank" data-t="1" data-l="${l}">${l}</button>`).join('')}</div></div>`:'';
    side=`${picker}${info}${btns}<div class="muted">🎒 ${s.bag.length} tiles in the bag${ready?'':' · ⏳ loading word list…'}</div>`;
  } else if(r.status==='over'){
    side=`<div class="wdbox"><h3>Final scores</h3>${[...r.order].sort((a,b)=>s.score[b]-s.score[a]).map(p=>`<div class="wdw"><b>${esc(nameOf(r,p))}</b><span>${s.score[p]}${s.fin&&s.fin[p]?` <small>(${s.fin[p]>0?'+':''}${s.fin[p]})</small>`:''}</span></div>`).join('')}</div>`;
  }
  const scores=`<div class="wdbox">${r.order.map(p=>`<div class="wdw ${playing&&p===cur?'cur':''}"><b>${esc(nameOf(r,p))}</b><span>${s.score[p]}</span></div>`).join('')}</div>`;
  return `<div class="wdstage">${board}<div class="wdside">${side}${scores}${s.last?`<div class="muted">Last: ${esc(nameOf(r,s.last.p))} – ${esc(s.last.w)} for ${s.last.pts}</div>`:''}</div></div>`;
}

/* ---------------- phone ---------------- */
const ui={swap:false,pick:[],key:'',passArmed:0};
export function phone(r,pid,myTurn){
  const s=N(r), playing=r.status==='playing', rack=s.racks[pid]||[];
  const key=r.turn+'|'+s.n; if(ui.key!==key){ ui.key=key; ui.swap=false; ui.pick=[]; }
  const used=new Set(Object.values(s.pend)), sel=s.sel[pid].filter(id=>rack.includes(id)&&!used.has(id));
  const tw=Math.min(Math.floor((window.innerWidth-92)/7),62);
  let small='', h='';
  if(playing&&s.vote&&s.vote.who.includes(pid)){ const v=s.vote, done=v.yes.includes(pid)||v.no.includes(pid);
    h+=`<div class="wdbox vote" style="text-align:center"><h3>🗳 ${esc(nameOf(r,v.p))} asks: is <span style="color:var(--gold);font-size:22px">${v.words.map(esc).join(', ')}</span> a real word?</h3>
      ${done?'<div class="muted">Thanks – waiting for the others…</div>':`<div class="row"><button data-act="wdVote" data-y="1">👍 Yes, it counts</button><button class="ghost" data-act="wdVote" data-y="0">👎 No</button></div>`}</div>`;
    small=done?'':'Vote on the word!'; }
  const tiles=rack.map(id=>{ const bl=isBlank(id), inPlay=used.has(id), order=ui.swap?ui.pick.indexOf(id):sel.indexOf(id);
    const L=bl?(inPlay&&s.bl[id]?s.bl[id]:''):id[0];
    return `<div class="wdslot">${tileHTML(L,{bl,cls:`${order>=0?'sel':''} ${inPlay?'gone':''}`,attrs:inPlay?'':`data-act="wdSel" data-id="${id}"`})}${order>=0?`<b class="wdnum">${ui.swap?'⇄':order+1}</b>`:''}</div>`; }).join('');
  h+=`<div class="wdrack" style="--cs:${tw}px">${tiles||'<span class="muted">No letters left</span>'}</div>`;
  if(playing){
    if(ui.swap){
      h+=`<div class="muted" style="text-align:center">Tap the letters to swap, then confirm. Swapping uses up your turn.</div><div class="row"><button data-act="wdSwap" ${ui.pick.length?'':'disabled'}>⇄ Swap ${ui.pick.length||''} letter${ui.pick.length===1?'':'s'}</button><button class="ghost" data-act="wdSwapMode">Cancel</button></div>`;
    } else {
      h+=`<div class="row"><button class="ghost" data-act="wdShuffle">🔀 Shuffle</button><button class="ghost" data-act="wdClear" ${sel.length?'':'disabled'}>Clear picks</button></div>`;
      if(myTurn&&!s.vote) h+=`<div class="row">${s.bag.length>=RACK?'<button class="ghost" data-act="wdSwapMode">⇄ Swap letters</button>':''}<button class="ghost" data-act="wdPass">Pass</button></div>`;
    }
    if(myTurn&&s.ask) h+=`<div class="wdbox"><h3>Blank tile – which letter?</h3><div class="wdpick">${[...LET].map(l=>`<button data-act="wdBlank" data-l="${l}">${l}</button>`).join('')}</div></div>`;
    if(myTurn&&!small) small=s.vote?'Waiting for the vote…':s.ask?'Choose the blank\'s letter':sel.length?`Now tap a square on the board for ${sel.length>1?'each letter':'it'}`:Object.keys(s.pend).length?'Tap ✓ Play word on the tablet – or pick more letters':'Tap letters in order, then tap squares on the board';
    else if(!small) small='Plan your next word while you wait';
  }
  h+=`<div class="muted" style="text-align:center">Your score: <b>${s.score[pid]||0}</b> · 🎒 ${s.bag.length} in the bag${s.last?` · last: ${esc(s.last.w)} (${s.last.pts})`:''}</div>`;
  return {small,controls:h};
}
export function click(el,{act,render,room,pid,toast,setSel}){
  const a=el.dataset.act; if(!a.startsWith('wd')) return false;
  const T=!!el.dataset.t;
  switch(a){
    case 'wdOpt': act(el.dataset.dict?{type:'wdOpt',dict:el.dataset.dict}:{type:'wdOpt',vote:el.dataset.vote==='1'}); return true;
    case 'wdSq':{ const i=+el.dataset.i, s=room.s||{}; act(s.pend&&s.pend['c'+i]?{type:'wdTake',cell:i}:{type:'wdPlace',cell:i},true); return true; }
    case 'wdPlay': case 'wdRecall': case 'wdAsk': act({type:a},T); return true;
    case 'wdBlank': act({type:'wdBlank',L:el.dataset.l},T); return true;
    case 'wdVote': act({type:'wdVote',yes:el.dataset.y==='1'}); return true;
    case 'wdShuffle': act({type:'wdShuffle'}); return true;
    case 'wdSel':{ const id=el.dataset.id;
      if(ui.swap){ const k=ui.pick.indexOf(id); k>=0?ui.pick.splice(k,1):ui.pick.push(id); render(); return true; }
      const s=N(structuredClone(room)), rack=s.racks[pid]||[], used=new Set(Object.values(s.pend));
      const cur=s.sel[pid].filter(x=>rack.includes(x)&&!used.has(x)), k=cur.indexOf(id); k>=0?cur.splice(k,1):cur.push(id);
      if(navigator.vibrate) try{navigator.vibrate(25);}catch{}
      setSel(cur.length?cur:null); return true; }
    case 'wdClear': setSel(null); return true;
    case 'wdSwapMode': ui.swap=!ui.swap; ui.pick=[]; render(); return true;
    case 'wdSwap': act({type:'wdSwap',ids:ui.pick}).then(ok=>{ if(ok){ ui.swap=false; ui.pick=[]; } }); return true;
    case 'wdPass': if(Date.now()-ui.passArmed>3000){ ui.passArmed=Date.now(); toast&&toast('Tap Pass again to skip your turn'); return true; } act({type:'wdPass'}); return true;
  }
  return false;
}

export const RULES=[
  'Make crossword-style words on the board. Everyone has <b>7 letter tiles</b>, hidden on their own phone. The small number on a tile is its points.',
  '<b>How to place letters:</b> on your phone tap your letters <b>in the order you want them</b> (they get numbers 1, 2, 3…). Then tap squares on the tablet – each tap puts down your next letter. Tap a new letter on the board to take it back.',
  'Then tap <b>✓ Play word</b> on the tablet. The tablet shows every word you make and the points before you play.',
  'All the letters you put down in one turn must be in <b>one line</b> (across or down) with no gaps, and must join onto letters already on the board. Every new word formed – including short ones going the other way – must be a real word.',
  'The <b>first word</b> must cover the ★ in the middle (it counts double).',
  '<b>Bonus squares</b> (only when you cover them with a new tile): 2× LETTER, 3× LETTER, 2× WORD, 3× WORD. Use all 7 letters in one turn for a <b>+50 full-rack bonus</b>.',
  'The two <b>blank tiles</b> can be any letter (you choose when you place one) but are worth 0.',
  'After playing you draw back up to 7 from the bag. Instead of playing you can <b>swap</b> letters (on your phone, while 7+ tiles are left in the bag) or <b>pass</b>.',
  '<b>Word list:</b> choose English (with South African words like braai, bakkie, lekker) or English + Afrikaans in the lobby. Names and abbreviations don\'t count.',
  '<b>Ask the table:</b> if a word isn\'t in the list, tap 🗳 Ask the table. The other people vote on their phones – if half or more say yes it counts. If they say no, your letters go back and you lose your turn.',
  '<b>End:</b> when the bag is empty and someone uses their last letter, they get the points left on everyone else\'s racks and the others lose theirs. The game also ends if nobody scores for two whole rounds. Highest score wins.'
];

/* ---------------- styles ---------------- */
if(typeof document!=='undefined'&&!document.getElementById('wdcss')){ const st=document.createElement('style'); st.id='wdcss'; st.textContent=`
.wdstage{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.wdboard{display:grid;grid-template-columns:repeat(15,var(--cs));grid-template-rows:repeat(15,var(--cs));background:#1f5a4a;padding:4px;border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.45);box-sizing:border-box}
.wdsq{position:relative;background:#e9dfc4;border:1px solid #1f5a4a;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden}
.wdsq span{font-size:calc(var(--cs)*.19);font-weight:800;line-height:1.05;text-align:center;color:rgba(0,0,0,.6);pointer-events:none;font-family:Nunito,system-ui,sans-serif}
.wdsq.dl{background:#9fd8cb}.wdsq.tl{background:#3f8fd2}.wdsq.tl span{color:#fff}
.wdsq.dw{background:#f6b26b}.wdsq.tw{background:#d9534f}.wdsq.tw span{color:#fff}
.wdsq.st{background:#f6b26b}.wdsq.st span{font-size:calc(var(--cs)*.6);color:#9a3d00}
.wdtile{position:relative;width:calc(var(--cs) - 2px);height:calc(var(--cs) - 2px);background:linear-gradient(#fff6dc,#f2dfae);border-radius:calc(var(--cs)*.14);box-shadow:inset 0 -2px 0 #c9a96a,0 1px 2px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;color:#2b1d05;font-weight:900;font-size:calc(var(--cs)*.6);font-family:Fredoka,Nunito,system-ui,sans-serif;line-height:1;user-select:none}
.wdtile i{position:absolute;right:calc(var(--cs)*.07);bottom:calc(var(--cs)*.04);font-size:calc(var(--cs)*.24);font-style:normal;font-weight:800}
.wdtile.bl{color:#b0187a}
.wdtile s{text-decoration:none;opacity:.25;color:#2b1d05}
.wdtile.new{box-shadow:0 0 0 3px var(--gold),inset 0 -2px 0 #c9a96a;background:linear-gradient(#fffbe9,#ffe9a8)}
.wdtile.last{background:linear-gradient(#fff3c2,#f7d77c)}
.wdside{display:flex;flex-direction:column;gap:8px;width:270px;max-width:100%}
.wdbox{background:rgba(0,0,0,.25);border-radius:14px;padding:10px 12px;font-size:15px}
.wdbox h3{margin:0 0 6px;font-size:16px}
.wdbox.bad{border:2px solid #ff6b6b}
.wdbox.vote{border:2px solid var(--gold)}
.wdw{display:flex;justify-content:space-between;gap:8px;padding:2px 0}
.wdw.unk b{color:#ff9b9b}
.wdw.tot{border-top:1px solid rgba(255,255,255,.25);margin-top:4px;padding-top:4px;color:var(--gold);font-size:18px}
.wdw.cur{color:var(--gold)}
.wdpick{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.wdpick button{padding:8px 0;font-size:17px}
.wdrack{display:flex;gap:6px;justify-content:center;padding:14px 8px;background:#6b4a2b;border-radius:14px;box-shadow:inset 0 -6px 0 #4b331d;flex-wrap:wrap}
.wdslot{position:relative}
.wdrack .wdtile{width:var(--cs);height:var(--cs);cursor:pointer;transition:transform .1s}
.wdrack .wdtile.sel{transform:translateY(-8px);box-shadow:0 0 0 3px var(--gold),0 6px 10px rgba(0,0,0,.5)}
.wdrack .wdtile.gone{opacity:.3}
.wdnum{position:absolute;top:-16px;left:50%;transform:translateX(-50%);background:var(--gold);color:#2a2000;border-radius:10px;font-size:13px;padding:0 6px}
`; document.head.appendChild(st); }
