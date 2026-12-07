/* Rummy Night – Mahjong tile faces, drawn in code (original SVG).
   Used by board.html (Mahjong) and solitaire.html (Mahjong Solitaire).
   Tile kinds: b1-b9 bamboo, c1-c9 characters, d1-d9 dots, we ws ww wn winds, zr zg zw dragons.
   MJT.html(kind,{cls,attrs}) -> <span class="mjt ..."> with the face as a cached background image. */
(function(){
const INK='#1d3a7a', RED='#c4161c', GRN='#13804a';
const NUM=['','一','二','三','四','五','六','七','八','九'];
const WIND={we:['東','E'],ws:['南','S'],ww:['西','W'],wn:['北','N']};
const FONT='font-family="Noto Serif CJK SC,Noto Sans CJK SC,PingFang SC,Hiragino Sans GB,Microsoft YaHei,SimSun,serif"';
const t=(x,y,s,c,str,extra)=>`<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="middle" font-weight="700" ${extra||FONT}>${str}</text>`;
const corner=(n,c)=>`<text x="7" y="13" font-size="11" fill="${c||INK}" font-weight="900" font-family="Arial,sans-serif">${n}</text>`;

function dot(x,y,r,c){
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r*.62}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r*.42}" fill="${c}"/><circle cx="${x-r*.15}" cy="${y-r*.15}" r="${r*.12}" fill="#fff"/>`;
}
const DOTPOS={
  1:[[30,42,'B',17]],
  2:[[30,25,'G'],[30,59,'B']],
  3:[[16,20,'B'],[30,42,'R'],[44,64,'G']],
  4:[[18,26,'B'],[42,26,'G'],[18,58,'G'],[42,58,'B']],
  5:[[17,24,'B'],[43,24,'G'],[30,42,'R'],[17,60,'G'],[43,60,'B']],
  6:[[19,20,'G'],[41,20,'G'],[19,44,'R'],[41,44,'R'],[19,64,'R'],[41,64,'R']],
  7:[[14,16,'G'],[30,24,'G'],[46,32,'G'],[19,50,'R'],[41,50,'R'],[19,67,'R'],[41,67,'R']],
  8:[[19,14,'B'],[41,14,'B'],[19,32,'B'],[41,32,'B'],[19,51,'B'],[41,51,'B'],[19,69,'B'],[41,69,'B']],
  9:[[14,19,'B'],[30,19,'B'],[46,19,'B'],[14,42,'R'],[30,42,'R'],[46,42,'R'],[14,65,'G'],[30,65,'G'],[46,65,'G']]
};
const DC={B:'#1f5fbf',G:GRN,R:RED};
function stick(x,y,c,h){
  h=h||17;
  return `<g transform="translate(${x} ${y})"><rect x="-3.6" y="${-h/2}" width="7.2" height="${h}" rx="3.2" fill="${c}"/><rect x="-1.2" y="${-h/2+2}" width="2.4" height="${h-4}" rx="1.2" fill="#fff" opacity=".35"/>
    <rect x="-4.4" y="-1.2" width="8.8" height="2.4" rx="1.2" fill="${c}" stroke="#fff" stroke-width=".7"/></g>`;
}
const STICKPOS={
  2:[[30,25,'G'],[30,59,'G']],
  3:[[30,25,'G'],[19,59,'G'],[41,59,'G']],
  4:[[19,25,'G'],[41,25,'G'],[19,59,'B'],[41,59,'B']],
  5:[[17,25,'G'],[43,25,'G'],[30,42,'R'],[17,59,'B'],[43,59,'B']],
  6:[[16,25,'G'],[30,25,'G'],[44,25,'G'],[16,59,'B'],[30,59,'B'],[44,59,'B']],
  7:[[30,17,'R'],[16,42,'G'],[30,42,'G'],[44,42,'G'],[16,65,'G'],[30,65,'G'],[44,65,'G']],
  8:[[12,25,'G'],[24,25,'G'],[36,25,'G'],[48,25,'G'],[12,59,'B'],[24,59,'B'],[36,59,'B'],[48,59,'B']],
  9:[[16,19,'R'],[30,19,'R'],[44,19,'R'],[16,42,'B'],[30,42,'B'],[44,42,'B'],[16,65,'G'],[30,65,'G'],[44,65,'G']]
};
function bird(){ // our own little bamboo bird for the 1 of bamboo
  return `<g transform="translate(30 44)">
    <path d="M-4 6 L-16 22 L-8 20 L-10 28 L0 14Z" fill="${RED}"/>
    <ellipse cx="0" cy="4" rx="13" ry="11" fill="${GRN}"/>
    <path d="M-8 2 Q0 12 10 4" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>
    <circle cx="8" cy="-10" r="8" fill="${GRN}"/><circle cx="10" cy="-12" r="2.2" fill="#fff"/><circle cx="10.5" cy="-12" r="1.1" fill="#111"/>
    <path d="M15 -10 L22 -8 L15 -6Z" fill="#e8a317"/><path d="M4 -17 Q6 -24 12 -22" fill="none" stroke="${RED}" stroke-width="2"/>
    <path d="M-2 14 L-2 20 M3 14 L3 20" stroke="#8a5a1a" stroke-width="2"/></g>`;
}
function face(k){
  const s=k[0], n=+k[1];
  if(s==='d') return DOTPOS[n].map(([x,y,c,r])=>dot(x,y,r||(n>6?7:n>4?8.5:n>2?9:11),DC[c])).join('')+corner(n);
  if(s==='b') return (n===1?bird():STICKPOS[n].map(([x,y,c])=>stick(x,y,DC[c],n>6?16:19)).join(''))+corner(n,GRN);
  if(s==='c') return t(30,38,26,INK,NUM[n])+t(30,70,26,RED,'萬')+corner(n,RED);
  if(s==='w'){ const [ch,l]=WIND[k]; return t(30,56,36,INK,ch)+`<text x="50" y="74" font-size="11" fill="${INK}" font-weight="900" font-family="Arial,sans-serif" text-anchor="middle">${l}</text>`; }
  if(k==='zr') return t(30,56,38,RED,'中');
  if(k==='zg') return t(30,56,38,GRN,'發');
  if(k==='zw') return `<rect x="12" y="14" width="36" height="54" rx="3" fill="none" stroke="#1f5fbf" stroke-width="4"/><rect x="18" y="20" width="24" height="42" rx="2" fill="none" stroke="#1f5fbf" stroke-width="2"/>`;
  return '';
}
function svg(k){
  if(k==='back') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80"><rect width="60" height="80" rx="7" fill="#1f8a5c"/><rect x="5" y="5" width="50" height="70" rx="5" fill="none" stroke="#bfe8d2" stroke-width="2" opacity=".7"/><path d="M30 22 L42 40 L30 58 L18 40Z" fill="#bfe8d2" opacity=".55"/></svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80"><rect width="60" height="80" rx="7" fill="#fffaf0"/>${face(k)}</svg>`;
}
const cache={};
function url(k){ return cache[k]||(cache[k]=`url('data:image/svg+xml,${encodeURIComponent(svg(k)).replace(/'/g,'%27')}')`); }
function html(k,o){ o=o||{}; return `<span class="mjt ${k==='back'?'back ':''}${o.cls||''}" ${o.attrs||''} style="background-image:${url(k)}"></span>`; }
const NAMES={b:'Bamboo',c:'Characters',d:'Dots'};
function name(k){ if(!k) return ''; if(WIND[k]) return {we:'East',ws:'South',ww:'West',wn:'North'}[k]+' wind'; if(k[0]==='z') return {zr:'Red',zg:'Green',zw:'White'}[k]+' dragon'; return k[1]+' '+NAMES[k[0]]; }
if(typeof document!=='undefined'&&!document.getElementById('mjtcss')){ const st=document.createElement('style'); st.id='mjtcss'; st.textContent=`
.mjt{display:inline-block;flex:0 0 auto;width:var(--mw,40px);height:calc(var(--mw,40px)*4/3);background-size:100% 100%;border-radius:calc(var(--mw,40px)*.12);
  box-shadow:0 calc(var(--mw,40px)*.08) 0 #2d9b6a,0 calc(var(--mw,40px)*.08 + 2px) 4px rgba(0,0,0,.45);vertical-align:top;position:relative}
.mjt.back{box-shadow:0 calc(var(--mw,40px)*.08) 0 #f3ead2,0 calc(var(--mw,40px)*.08 + 2px) 4px rgba(0,0,0,.45)}
.mjt.sel{transform:translateY(calc(var(--mw,40px)*-.28));box-shadow:0 0 0 3px #f5c542,0 calc(var(--mw,40px)*.08) 0 #2d9b6a}
.mjt.new{outline:3px solid #6bd0ff;outline-offset:1px}
.mjt.hot{box-shadow:0 0 0 3px #f5c542,0 0 14px 4px rgba(245,197,66,.8)}
.mjt.dim{filter:brightness(.55)}
`; document.head.appendChild(st); }
const api={svg,url,html,name};
if(typeof window!=='undefined') window.MJT=api;
if(typeof module!=='undefined') module.exports=api;
})();
