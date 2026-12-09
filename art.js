/* Rummy Night – cartoon game pictures (original inline SVG, drawn in code).
   Usage: gameArt('ludo') returns an <svg> string. Unknown keys get a generic picture.
   Shared by index.html, board.html, solitaire.html and party.html. */
(function(){
const O='#1f2440';               // outline colour
const SW='stroke="'+O+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const SUIT={S:['♠',O],H:['♥','#e2364b'],D:['♦','#e2364b'],C:['♣',O]};

function bg(a,b,deco){
  return `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <rect width="160" height="100" fill="url(#g)"/>
  <circle cx="135" cy="18" r="34" fill="#fff" opacity=".12"/><circle cx="18" cy="92" r="26" fill="#fff" opacity=".1"/>${deco||''}`;
}
function card(x,y,rot,rank,suit,w){
  w=w||34; const h=w*1.4, [sym,col]=SUIT[suit]||SUIT.S;
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${w*.14}" fill="#fff" ${SW}/>
    <text x="${-w/2+w*.12}" y="${-h/2+w*.36}" font-size="${w*.32}" font-weight="900" fill="${col}" font-family="Arial,sans-serif">${rank}</text>
    <text x="0" y="${h*.22}" font-size="${w*.62}" text-anchor="middle" fill="${col}" font-family="Arial,sans-serif">${sym}</text></g>`;
}
function back(x,y,rot,w,c){
  w=w||34; const h=w*1.4; c=c||'#d8344a';
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${w*.14}" fill="${c}" ${SW}/>
    <rect x="${-w/2+4}" y="${-h/2+4}" width="${w-8}" height="${h-8}" rx="${w*.08}" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
    <path d="M0 ${-h*.2} L${w*.2} 0 L0 ${h*.2} L${-w*.2} 0Z" fill="#fff" opacity=".85"/></g>`;
}
function die(x,y,s,n,c,rot){
  c=c||'#fff'; const p=s*.22, r=s*.09, P={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]}[n];
  return `<g transform="translate(${x} ${y}) rotate(${rot||0})"><rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.2}" fill="${c}" ${SW}/>
    ${P.map(([a,b])=>`<circle cx="${a*p*1.25}" cy="${b*p*1.25}" r="${r}" fill="${O}"/>`).join('')}</g>`;
}
function pawn(x,y,c,s){
  s=s||1;
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 10 Q-9 2 -4 -2 Q-8 -6 -6 -11 Q0 -17 6 -11 Q8 -6 4 -2 Q9 2 9 10Z" fill="${c}" ${SW}/>
    <ellipse cx="-2.5" cy="-9" rx="1.8" ry="2.6" fill="#fff" opacity=".7"/></g>`;
}
function eyes(x,y,s){ s=s||1; return `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-5" cy="0" r="4.5" fill="#fff" ${SW} stroke-width="2"/><circle cx="5" cy="0" r="4.5" fill="#fff" ${SW} stroke-width="2"/><circle cx="-4" cy="1" r="2" fill="${O}"/><circle cx="6" cy="1" r="2" fill="${O}"/></g>`; }
function smile(x,y,w){ w=w||8; return `<path d="M${x-w/2} ${y} Q${x} ${y+w*.6} ${x+w/2} ${y}" fill="none" ${SW} stroke-width="2.5"/>`; }
function star(x,y,r,c){ let d=''; for(let i=0;i<10;i++){const a=Math.PI/5*i-Math.PI/2, rr=i%2?r*.45:r; d+=(i?'L':'M')+(x+rr*Math.cos(a)).toFixed(1)+' '+(y+rr*Math.sin(a)).toFixed(1);} return `<path d="${d}Z" fill="${c||'#ffd23f'}" ${SW} stroke-width="2"/>`; }
function spark(x,y,s,c){ return `<path d="M${x} ${y-s} Q${x} ${y} ${x+s} ${y} Q${x} ${y} ${x} ${y+s} Q${x} ${y} ${x-s} ${y} Q${x} ${y} ${x} ${y-s}Z" fill="${c||'#fff'}"/>`; }
function tile(x,y,n,c){ return `<g transform="translate(${x} ${y})"><rect x="-11" y="-14" width="22" height="28" rx="4" fill="#fff8e8" ${SW}/><text x="0" y="6" font-size="17" font-weight="900" text-anchor="middle" fill="${c}" font-family="Arial,sans-serif">${n}</text></g>`; }
function bubble(x,y,txt,w){ w=w||46; return `<g transform="translate(${x} ${y})"><path d="M${-w/2} -12 h${w} a6 6 0 0 1 6 6 v12 a6 6 0 0 1 -6 6 h${-w+14} l-8 8 l1 -8 h-7 a6 6 0 0 1 -6 -6 v-12 a6 6 0 0 1 6 -6z" fill="#fff" ${SW}/><text x="3" y="5" font-size="12" font-weight="900" text-anchor="middle" fill="${O}" font-family="Arial,sans-serif">${txt}</text></g>`; }
function txt(x,y,t,s,c,extra){ return `<text x="${x}" y="${y}" font-size="${s}" font-weight="900" text-anchor="middle" fill="${c}" font-family="Arial Black,Arial,sans-serif" ${extra||''}>${t}</text>`; }

function mjtile(x,y,rot,face,w){
  w=w||26; const h=w*1.33;
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w/2}" y="${-h/2+4}" width="${w}" height="${h}" rx="${w*.16}" fill="#2d9b6a" ${SW}/>
    <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${w*.16}" fill="#fffaf0" ${SW}/>${face}</g>`;
}
const MJF={
  red:`<text x="0" y="8" font-size="22" font-weight="900" text-anchor="middle" fill="#c4161c" font-family="serif">中</text>`,
  green:`<text x="0" y="8" font-size="20" font-weight="900" text-anchor="middle" fill="#13804a" font-family="serif">發</text>`,
  dots:[[-6,-9,'#1f5fbf'],[6,-9,'#13804a'],[0,0,'#c4161c'],[-6,9,'#13804a'],[6,9,'#1f5fbf']].map(([a,b,c])=>`<circle cx="${a}" cy="${b}" r="4.2" fill="${c}"/><circle cx="${a}" cy="${b}" r="1.8" fill="#fff"/>`).join(''),
  bam:[[-6,-8],[6,-8],[-6,8],[6,8]].map(([a,b])=>`<rect x="${a-2.2}" y="${b-6}" width="4.4" height="12" rx="2" fill="#13804a"/><rect x="${a-2.8}" y="${b-.8}" width="5.6" height="1.6" fill="#13804a"/>`).join(''),
  east:`<text x="0" y="8" font-size="20" font-weight="900" text-anchor="middle" fill="#1d3a7a" font-family="serif">東</text>`
};
const A={
  /* ---------- card games ---------- */
  standard:()=>bg('#2fb36b','#137a46')+card(52,56,-16,'7','H')+card(76,50,-4,'8','H')+card(100,52,9,'9','H')+card(124,58,20,'10','H',32)+star(30,26,9),
  r500:()=>bg('#ffb547','#e0731f')+card(42,58,-14,'A','S')+card(64,54,-2,'K','H')+
    `<g transform="translate(112 52)"><path d="M-20 -26 h40 v10 a20 20 0 0 1 -40 0z" fill="#ffd23f" ${SW}/><path d="M-20 -22 h-8 a8 8 0 0 0 10 12 M20 -22 h8 a8 8 0 0 1 -10 12" fill="none" ${SW}/>
    <path d="M-5 4 h10 l3 12 h-16z" fill="#ffd23f" ${SW}/><rect x="-16" y="16" width="32" height="9" rx="3" fill="#8a4b1f" ${SW}/>${txt(0,-10,'500',11,O)}</g>`+spark(140,22,6)+spark(84,20,4),
  gin:()=>bg('#5b8def','#2f57c4')+card(46,60,-12,'5','C')+card(68,56,0,'5','D')+card(90,60,12,'5','S')+bubble(122,30,'Knock!',48)+spark(20,22,5),
  kalooki:()=>bg('#b06ad9','#6e33a8')+back(40,56,-14)+back(52,54,-6)+card(82,54,4,'Q','D')+
    `<g transform="translate(120 56) rotate(12)"><rect x="-17" y="-24" width="34" height="48" rx="5" fill="#fff" ${SW}/>
    <path d="M-12 -2 L-10 -16 L-3 -6 L0 -19 L3 -6 L10 -16 L12 -2Z" fill="#ffd23f" ${SW} stroke-width="2"/><circle cx="-10" cy="-17" r="2.5" fill="#e2364b"/><circle cx="0" cy="-20" r="2.5" fill="#2fb36b"/><circle cx="10" cy="-17" r="2.5" fill="#5b8def"/>
    ${eyes(0,5,.6)}${smile(0,12,10)}</g>`,
  contract:()=>bg('#3fc1c9','#1d8790')+
    `<g transform="translate(62 52) rotate(-6)"><rect x="-30" y="-34" width="60" height="68" rx="5" fill="#fff8e8" ${SW}/>
    ${[0,1,2].map(i=>`<path d="M-20 ${-18+i*16} l4 4 l8 -9" fill="none" stroke="#2fb36b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="-2" y="${-19+i*16}" width="22" height="4" rx="2" fill="#c9c2b0"/>`).join('')}</g>`+
    card(116,58,14,'J','C')+`<path d="M96 22 l18 -10 l4 6 l-18 10z" fill="#ffd23f" ${SW}/><path d="M96 22 l-5 8 l9 -2z" fill="${O}"/>`,
  eights:()=>bg('#ff6f91','#d63a6a')+card(48,58,-16,'8','S',30)+card(112,58,16,'8','D',30)+
    `<g transform="translate(80 52)"><rect x="-22" y="-31" width="44" height="62" rx="7" fill="#fff" ${SW}/>${txt(0,14,'8',44,'#7b4dff','stroke="'+O+'" stroke-width="2.5"')}</g>`+star(30,22,8,'#ffd23f')+star(132,20,7,'#6be3ff')+spark(80,12,5),
  fish:()=>bg('#5fd0ff','#1f8fd6')+`<path d="M0 82 Q20 74 40 82 T80 82 T120 82 T160 82 V100 H0Z" fill="#1673b8" opacity=".6"/>`+
    `<g transform="translate(72 52)"><path d="M28 0 L48 -16 L46 16Z" fill="#ff9f43" ${SW}/><ellipse cx="0" cy="0" rx="34" ry="24" fill="#ffb547" ${SW}/>
    <path d="M-6 -22 Q4 -34 16 -20" fill="#ff9f43" ${SW}/><circle cx="-16" cy="-6" r="7" fill="#fff" ${SW} stroke-width="2"/><circle cx="-15" cy="-5" r="3" fill="${O}"/>
    <path d="M-32 6 Q-26 12 -20 8" fill="none" ${SW} stroke-width="2.5"/></g>`+card(30,60,-20,'K','H',26)+
    `<circle cx="120" cy="26" r="5" fill="#fff" opacity=".8"/><circle cx="130" cy="14" r="3.5" fill="#fff" opacity=".8"/><circle cx="112" cy="12" r="2.5" fill="#fff" opacity=".8"/>`,
  clash:()=>bg('#ffd23f','#f29f05')+
    [['#e2364b',-18,40,'7'],['#2f74e0',-6,62,'3'],['#2fae4e',6,84,'⟲'],['#7b4dff',18,106,'9']].map(([c,r,x,t])=>`<g transform="translate(${x} 56) rotate(${r})"><rect x="-16" y="-24" width="32" height="48" rx="6" fill="${c}" ${SW}/><ellipse cx="0" cy="0" rx="12" ry="18" fill="#fff" transform="rotate(25)"/>${txt(0,7,t,18,c)}</g>`).join('')+spark(140,22,7)+spark(22,22,5),

  /* ---------- board games ---------- */
  snakes:()=>bg('#8bd450','#4c9a2a')+
    `<g ${SW}><path d="M108 92 L124 10 M132 92 L148 10" fill="none" stroke="#a0612b" stroke-width="5"/>${[0,1,2,3,4].map(i=>`<path d="M${111+i*3.3} ${78-i*16} h24" fill="none" stroke="#a0612b" stroke-width="4"/>`).join('')}</g>`+
    `<path d="M20 86 C10 66 54 66 46 48 C40 34 18 40 22 26 C26 14 52 14 64 20" fill="none" stroke="${O}" stroke-width="15" stroke-linecap="round"/>
    <path d="M20 86 C10 66 54 66 46 48 C40 34 18 40 22 26 C26 14 52 14 64 20" fill="none" stroke="#ffcf3f" stroke-width="10" stroke-linecap="round"/>
    <path d="M20 86 C10 66 54 66 46 48 C40 34 18 40 22 26 C26 14 52 14 64 20" fill="none" stroke="#e2364b" stroke-width="10" stroke-linecap="round" stroke-dasharray="5 9"/>
    <ellipse cx="72" cy="22" rx="13" ry="10" fill="#ffcf3f" ${SW}/>${eyes(72,18,.7)}<path d="M84 24 l7 1 l-4 3 m4 -3 l-3 -3" fill="none" stroke="#e2364b" stroke-width="2"/>`+die(88,72,20,5,'#fff',-12),
  ludo:()=>bg('#7a6cf0','#4636b8')+
    `<g transform="translate(80 50)"><rect x="-40" y="-40" width="80" height="80" rx="6" fill="#fff" ${SW}/>
    <rect x="-40" y="-40" width="30" height="30" rx="5" fill="#e23b3b" ${SW} stroke-width="2"/><rect x="10" y="-40" width="30" height="30" rx="5" fill="#2fae4e" ${SW} stroke-width="2"/>
    <rect x="-40" y="10" width="30" height="30" rx="5" fill="#2f74e0" ${SW} stroke-width="2"/><rect x="10" y="10" width="30" height="30" rx="5" fill="#f2c230" ${SW} stroke-width="2"/>
    <path d="M-10 -10 L10 -10 L0 0Z" fill="#2fae4e"/><path d="M10 -10 L10 10 L0 0Z" fill="#f2c230"/><path d="M10 10 L-10 10 L0 0Z" fill="#2f74e0"/><path d="M-10 10 L-10 -10 L0 0Z" fill="#e23b3b"/></g>`+
    pawn(22,40,'#e23b3b')+pawn(138,62,'#2fae4e')+pawn(28,74,'#f2c230',.85)+die(136,28,20,6,'#fff',14),
  connect4:()=>bg('#ffb3c7','#f07aa0')+
    `<g transform="translate(80 58)"><rect x="-50" y="-34" width="100" height="62" rx="8" fill="#2f74e0" ${SW}/>
    ${[0,1,2,3,4].map(c=>[0,1,2].map(r=>{const k=[[0,0,1,0,0],[0,2,1,2,0],[2,1,2,1,1]][r][c];return `<circle cx="${-36+c*18}" cy="${-18+r*18}" r="6.5" fill="${['#16449a','#e2364b','#ffd23f'][k]}" ${k?SW+' stroke-width="2"':''}/>`;}).join('')).join('')}
    <rect x="-56" y="28" width="12" height="8" rx="2" fill="#2f74e0" ${SW} stroke-width="2"/><rect x="44" y="28" width="12" height="8" rx="2" fill="#2f74e0" ${SW} stroke-width="2"/></g>`+
    `<circle cx="98" cy="16" r="7" fill="#e2364b" ${SW}/><path d="M88 7 v7 M108 7 v7" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,
  draughts:()=>bg('#c98b52','#8a5426')+
    `<g transform="translate(80 54) scale(1 .62) rotate(45)">${[...Array(16)].map((_,i)=>`<rect x="${-40+(i%4)*20}" y="${-40+Math.floor(i/4)*20}" width="20" height="20" fill="${(i+Math.floor(i/4))%2?'#3b2a1a':'#f3dfb8'}"/>`).join('')}<rect x="-40" y="-40" width="80" height="80" fill="none" ${SW}/></g>`+
    `<g ${SW}><ellipse cx="46" cy="58" rx="13" ry="6" fill="#e2364b"/><path d="M33 52 v6 a13 6 0 0 0 26 0 v-6" fill="#b81f33"/><ellipse cx="46" cy="52" rx="13" ry="6" fill="#e2364b"/></g>`+
    `<g ${SW}><path d="M101 60 v6 a13 6 0 0 0 26 0 v-6" fill="#222"/><ellipse cx="114" cy="60" rx="13" ry="6" fill="#444"/><path d="M101 52 v8 a13 6 0 0 0 26 0 v-8" fill="#222"/><ellipse cx="114" cy="52" rx="13" ry="6" fill="#444"/>
    <path d="M105 40 l3 7 l6 -9 l6 9 l3 -7 l-2 12 h-14z" fill="#ffd23f" stroke-width="2"/></g>`,
  battleships:()=>bg('#7fd3ff','#2a8ed8')+
    `<path d="M0 66 Q12 60 24 66 T48 66 T72 66 T96 66 T120 66 T144 66 T168 66 V100 H0Z" fill="#1a6fb8" ${SW} stroke-width="2"/>`+
    `<g transform="translate(58 60)"><path d="M-40 -4 h76 l-10 16 h-58z" fill="#8b95a8" ${SW}/><rect x="-22" y="-16" width="26" height="12" rx="2" fill="#c3cad6" ${SW}/><rect x="-14" y="-28" width="8" height="12" fill="#e2364b" ${SW}/>
    <path d="M6 -10 h20" ${SW}/><circle cx="-30" cy="4" r="2.5" fill="#fff"/><circle cx="-20" cy="4" r="2.5" fill="#fff"/><circle cx="-10" cy="4" r="2.5" fill="#fff"/></g>`+
    `<g transform="translate(126 44)"><circle r="16" fill="#fff" ${SW}/><circle r="10" fill="#e2364b" ${SW} stroke-width="2"/><circle r="4" fill="#fff"/><path d="M0 -22 v8 M0 14 v8 M-22 0 h8 M14 0 h8" ${SW}/></g>`+
    `<path d="M120 76 q-6 -14 0 -20 q2 10 6 4 q2 8 0 16z" fill="#fff" opacity=".9"/>`,
  tiles:()=>bg('#ff8a5c','#d4502a')+
    `<rect x="14" y="62" width="132" height="18" rx="4" fill="#8a4b1f" ${SW}/>`+tile(36,54,'4','#e23b3b')+tile(62,54,'5','#e23b3b')+tile(88,54,'6','#e23b3b')+
    `<g transform="translate(120 50) rotate(10)"><rect x="-11" y="-14" width="22" height="28" rx="4" fill="#fff8e8" ${SW}/>${eyes(0,-3,.55)}${smile(0,5,8)}</g>`+tile(54,24,'9','#2f74e0')+tile(80,24,'9','#2fae4e')+tile(106,24,'9','#f2a900'),

  /* ---------- solitaire ---------- */
  klondike:()=>bg('#2fb36b','#137a46')+[0,1,2,3].map(c=>[...Array(c+1)].map((_,i)=>i<c?back(32+c*32,24+i*10,0,26):card(32+c*32,24+i*10+8,0,['K','Q','J','10'][c],['S','H','C','D'][c],26)).join('')).join('')+star(146,82,7),
  spider:()=>bg('#5f6b8a','#2c3450')+card(40,60,-10,'K','S',30)+card(64,60,0,'Q','S',30)+card(88,60,10,'J','S',30)+
    `<path d="M124 0 V38" stroke="#fff" stroke-width="1.5" opacity=".8"/><g transform="translate(124 48)">
    ${[-1,1].map(s=>[[-6,-10,-14],[-2,-6,-18],[2,4,-18],[6,12,-12]].map(([y,y2,x2])=>`<path d="M0 ${y} Q${s*10} ${y2-6} ${s*-x2} ${y2}" fill="none" ${SW} stroke-width="2.5"/>`).join('')).join('')}
    <circle r="12" fill="#2b2b3a" ${SW}/>${eyes(0,-2,.6)}${smile(0,5,6).replace(O,'#fff')}</g>`,
  freecell:()=>bg('#3fc1c9','#1d8790')+[0,1,2,3].map(i=>`<rect x="${18+i*32}" y="10" width="26" height="36" rx="4" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 4" opacity=".8"/>`).join('')+
    card(31,28,0,'A','H',26)+card(95,28,0,'2','C',26)+card(60,72,-6,'7','D',30)+card(90,74,6,'8','S',30)+
    `<g transform="translate(140 70) rotate(-30)"><circle r="9" fill="#ffd23f" ${SW}/><circle r="3" fill="#1d8790"/><path d="M9 0 h18 v6 m-6 -6 v5" fill="none" ${SW}/></g>`,
  codebreaker:()=>bg('#3a3f6b','#1c1f40')+
    [0,1,2].map(r=>`<rect x="18" y="${12+r*26}" width="96" height="20" rx="10" fill="#000" opacity=".25"/>`+['#e53935','#1e88e5','#43a047','#fdd835'].map((c,i)=>`<circle cx="${30+i*22}" cy="${22+r*26}" r="7" fill="${[c,'#fb8c00','#8e24aa','#1e88e5'][(i+r)%4]}" ${SW} stroke-width="2"/>`).join('')).join('')+
    `<g transform="translate(130 58)"><circle r="17" fill="#bfe9ff" opacity=".7" ${SW}/><path d="M12 12 l12 12" ${SW} stroke-width="6"/>${txt(0,7,'?',20,O)}</g>`,

  /* ---------- hub tiles ---------- */
  hub_cards:()=>bg('#2fb36b','#137a46')+card(54,58,-18,'A','S',36)+card(80,52,0,'A','H',36)+card(106,58,18,'A','D',36)+
    `<g transform="translate(26 78)"><ellipse cx="0" cy="4" rx="13" ry="5" fill="#b81f33" ${SW} stroke-width="2"/><ellipse cx="0" cy="0" rx="13" ry="5" fill="#e2364b" ${SW} stroke-width="2"/></g>`+
    `<g transform="translate(136 80)"><ellipse cx="0" cy="0" rx="13" ry="5" fill="#2f74e0" ${SW} stroke-width="2"/><ellipse cx="0" cy="-6" rx="13" ry="5" fill="#2f74e0" ${SW} stroke-width="2"/></g>`+star(28,24,8),
  hub_board:()=>bg('#7a6cf0','#4636b8')+die(50,56,32,5,'#fff',-14)+die(90,62,28,3,'#ffd23f',12)+pawn(126,54,'#e23b3b',1.4)+pawn(26,30,'#2fae4e',.9)+spark(130,18,6),
  hub_solo:()=>bg('#ffb547','#e0731f')+card(70,56,-8,'K','H',38)+card(96,58,8,'Q','S',38)+
    `<g transform="translate(30 32)"><circle r="14" fill="#ffd23f" ${SW}/>${eyes(0,-2,.6)}${smile(0,5,8)}</g>`+star(140,24,8,'#fff'),
  hub_party:()=>bg('#ff6f91','#d63a6a')+
    [['#ffd23f',50,40],['#6be3ff',80,30],['#8bd450',110,42]].map(([c,x,y])=>`<path d="M${x} ${y+22} q-4 14 4 30" fill="none" stroke="#fff" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="15" ry="19" fill="${c}" ${SW}/><path d="M${x-3} ${y+18} h6 l-3 5z" fill="${c}" ${SW} stroke-width="2"/><ellipse cx="${x-5}" cy="${y-7}" rx="3" ry="5" fill="#fff" opacity=".6"/>`).join('')+txt(80,36,'?',20,O)+spark(22,20,6)+spark(140,80,5),

  /* ---------- games being added ---------- */
  chess:()=>bg('#9aa7c7','#56628a')+
    `<g transform="translate(80 56)" ${SW}><rect x="-26" y="26" width="52" height="10" rx="3" fill="#f3e6c8"/>
    <path d="M-18 26 L-14 6 Q-26 0 -20 -18 Q-12 -36 8 -34 Q22 -30 22 -12 L20 26Z" fill="#f3e6c8"/><path d="M-20 -18 L-28 -10 L-22 -4 L-12 -8" fill="#f3e6c8"/>
    <path d="M-4 -34 L0 -44 L6 -34" fill="#f3e6c8"/><circle cx="2" cy="-20" r="2.5" fill="${O}" stroke="none"/><path d="M8 -30 Q16 -24 14 -4" fill="none" stroke-width="2"/></g>`+pawn(30,70,'#2b2b3a',1.1)+pawn(132,70,'#f3e6c8',1.1),
  yatzy:()=>bg('#ff6f61','#c93a2e')+die(30,62,26,6,'#fff',-12)+die(58,52,26,6,'#fff',8)+die(86,64,26,6,'#fff',-4)+die(114,50,26,6,'#fff',14)+die(138,70,22,6,'#ffd23f',-10)+txt(80,22,'5 OF A KIND!',13,'#fff','stroke="'+O+'" stroke-width="1"'),
  island:()=>bg('#6bd0ff','#2a8ed8')+
    `<path d="M0 70 Q20 66 40 70 T80 70 T120 70 T160 70 V100 H0Z" fill="#1a6fb8" opacity=".5"/>
    <ellipse cx="80" cy="74" rx="56" ry="14" fill="#f3d98b" ${SW}/>
    ${[[56,62,'#4c9a2a'],[80,58,'#b0b0b0'],[104,62,'#c96a2b']].map(([x,y,c])=>`<path d="M${x-12} ${y} l6 -10 h12 l6 10 l-6 10 h-12z" fill="${c}" ${SW} stroke-width="2"/>`).join('')}
    <path d="M118 66 Q120 40 112 22" fill="none" stroke="#8a4b1f" stroke-width="5" stroke-linecap="round"/><path d="M112 22 q-18 -4 -24 8 M112 22 q-4 -14 -16 -16 M112 22 q14 -10 26 -4 M112 22 q18 4 18 18" fill="none" stroke="#2fae4e" stroke-width="6" stroke-linecap="round"/>
    <path d="M26 30 l8 -2 l-2 8" fill="none" stroke="#fff" stroke-width="2"/>`+star(30,22,6,'#ffd23f'),
  word:()=>bg('#e8c27a','#b98a3a')+['W','O','R','D'].map((l,i)=>`<g transform="translate(${34+i*30} 52) rotate(${[-6,3,-3,6][i]})"><rect x="-13" y="-14" width="26" height="28" rx="4" fill="#fff8e8" ${SW}/>${txt(0,7,l,18,O)}<text x="8" y="10" font-size="7" font-weight="700" fill="${O}" font-family="Arial">${[4,1,1,2][i]}</text></g>`).join('')+star(140,22,7),
  property:()=>bg('#8bd450','#4c9a2a')+
    [[44,'#e2364b'],[84,'#2f74e0'],[124,'#ffd23f']].map(([x,c])=>`<g transform="translate(${x} 64)"><rect x="-14" y="-14" width="28" height="24" fill="#fff8e8" ${SW}/><path d="M-18 -12 L0 -30 L18 -12Z" fill="${c}" ${SW}/><rect x="-4" y="-2" width="8" height="12" fill="${c}" ${SW} stroke-width="2"/></g>`).join('')+
    `<g transform="translate(24 26) rotate(-12)"><rect x="-14" y="-8" width="28" height="16" rx="2" fill="#bde8a8" ${SW} stroke-width="2"/>${txt(0,4,'$',11,O)}</g>`,
  quiz:()=>bg('#3a3f9e','#1b1d5a')+(()=>{ const C=['#2f7fe0','#e0479e','#f2b630','#2fae4e','#f07a24','#8a4fd8']; let g='<circle cx="62" cy="54" r="40" fill="#d9a72b" '+SW+'/>';
      for(let k=0;k<6;k++){ const a1=(-90+k*60)*Math.PI/180, a2=(-30+k*60)*Math.PI/180; g+=`<path d="M62 54 L${(62+35*Math.cos(a1)).toFixed(1)} ${(54+35*Math.sin(a1)).toFixed(1)} A35 35 0 0 1 ${(62+35*Math.cos(a2)).toFixed(1)} ${(54+35*Math.sin(a2)).toFixed(1)}Z" fill="${C[k]}" ${SW} stroke-width="2"/>`; }
      g+=`<circle cx="62" cy="54" r="12" fill="#fff3c4" ${SW} stroke-width="2"/>`+txt(62,59,'?',14,O);
      g+=`<g transform="translate(126 62)"><circle r="17" fill="#fff" ${SW}/>`; for(let k=0;k<6;k++){ const a1=(-90+k*60)*Math.PI/180, a2=(-30+k*60)*Math.PI/180; g+=`<path d="M0 0 L${(13*Math.cos(a1)).toFixed(1)} ${(13*Math.sin(a1)).toFixed(1)} A13 13 0 0 1 ${(13*Math.cos(a2)).toFixed(1)} ${(13*Math.sin(a2)).toFixed(1)}Z" fill="${k%2?C[k]:'#2a2440'}" stroke="${O}" stroke-width="1.5"/>`; } g+='</g>';
      return g+bubble(128,24,'A? B?',40)+star(20,22,9)+spark(146,90,5); })(),
  conquest:()=>bg('#c9a66b','#8a6a36')+
    `<path d="M20 30 Q40 14 64 24 Q80 14 96 26 Q120 18 140 34 Q146 56 126 72 Q100 86 76 76 Q50 88 30 72 Q14 54 20 30Z" fill="#a8d08d" ${SW}/>
    <path d="M64 24 Q62 50 76 76 M96 26 Q90 54 126 72 M30 52 Q60 48 140 50" fill="none" stroke="${O}" stroke-width="2" stroke-dasharray="4 3"/>`+pawn(46,46,'#e2364b',.8)+pawn(108,40,'#2f74e0',.8)+pawn(98,66,'#ffd23f',.8)+
    `<path d="M70 52 v-20" ${SW}/><path d="M70 32 h16 l-4 5 l4 5 h-16z" fill="#e2364b" ${SW} stroke-width="2"/>`,
  /* ---------- party games (party.html) ---------- */
  halfmin:()=>bg('#ffb547','#e0731f')+
    `<g transform="translate(56 56)"><rect x="-6" y="-40" width="12" height="9" rx="2" fill="#e2364b" ${SW}/><circle r="30" fill="#fff" ${SW}/><path d="M0 0 V-21" ${SW} stroke-width="4"/><path d="M0 0 L13 8" ${SW} stroke-width="3"/><path d="M0 -30 A30 30 0 0 1 0 30 Z" fill="#ffd23f" opacity=".55"/><circle r="3.5" fill="${O}"/></g>`+
    `<g transform="translate(118 54) rotate(8)"><rect x="-24" y="-32" width="48" height="64" rx="6" fill="#fff8e8" ${SW}/>${[0,1,2,3,4].map(i=>`<rect x="-16" y="${-23+i*11}" width="${[30,22,26,18,28][i]}" height="5" rx="2.5" fill="${i<2?'#2fae4e':'#c9c2b0'}"/>`).join('')}</g>`+spark(22,20,6),
  draw:()=>bg('#3fc1c9','#1d8790')+
    `<rect x="18" y="16" width="86" height="66" rx="6" fill="#fff" ${SW}/><path d="M30 62 Q42 30 56 52 T84 40" fill="none" stroke="#e2364b" stroke-width="4" stroke-linecap="round"/><circle cx="78" cy="28" r="7" fill="none" stroke="#2f74e0" stroke-width="3"/>`+
    `<g transform="translate(118 50) rotate(35)"><rect x="-6" y="-34" width="12" height="52" fill="#ffd23f" ${SW}/><path d="M-6 18 L0 32 L6 18Z" fill="#f3d9b0" ${SW}/><path d="M-2 27 L0 32 L2 27Z" fill="${O}"/><rect x="-6" y="-40" width="12" height="7" rx="2" fill="#ff8fa8" ${SW}/></g>`+bubble(132,18,'?!',30),
  act:()=>bg('#b06ad9','#6e33a8')+
    `<g transform="translate(60 52) rotate(-12)"><path d="M-24 -26 h48 v22 a24 28 0 0 1 -48 0z" fill="#ffd23f" ${SW}/><path d="M-13 -12 q5 -5 10 0 M3 -12 q5 -5 10 0" fill="none" ${SW}/>${smile(0,4,20)}</g>`+
    `<g transform="translate(104 58) rotate(12)"><path d="M-24 -26 h48 v22 a24 28 0 0 1 -48 0z" fill="#6be3ff" ${SW}/><path d="M-13 -10 q5 -5 10 0 M3 -10 q5 -5 10 0" fill="none" ${SW}/><path d="M-9 12 Q0 4 9 12" fill="none" ${SW} stroke-width="2.5"/></g>`+star(140,20,7)+spark(22,82,5),
  trivia:()=>bg('#5b8def','#2f57c4')+
    `<g transform="translate(52 50)"><circle r="24" fill="#ffd23f" ${SW}/><rect x="-10" y="22" width="20" height="12" rx="3" fill="#c3cad6" ${SW}/><path d="M-6 6 q6 -14 12 0" fill="none" ${SW} stroke-width="2.5"/><path d="M-30 -26 l-6 -6 M30 -26 l6 -6 M0 -32 v-8" ${SW} stroke="#fff"/></g>`+
    [['A','#e2364b',106,26],['B','#2f74e0',134,26],['C','#ffd23f',106,58],['D','#2fae4e',134,58]].map(([l,c,x,y])=>`<rect x="${x-12}" y="${y-12}" width="24" height="24" rx="5" fill="${c}" ${SW} stroke-width="2.5"/>${txt(x,y+6,l,15,'#fff')}`).join('')+spark(22,84,5),
  wolves:()=>bg('#3a3f8f','#11143a')+`<circle cx="112" cy="34" r="22" fill="#fff3c4" ${SW}/><circle cx="104" cy="28" r="4" fill="#e8dca8"/><circle cx="120" cy="42" r="3" fill="#e8dca8"/>`+
    `<g transform="translate(60 62)"><path d="M-26 30 L-22 -6 L-30 -30 L-10 -16 L10 -16 L30 -30 L22 -6 L26 30Z" fill="#7a8199" ${SW}/><path d="M-10 6 L0 22 L10 6Z" fill="#c3cad6" ${SW} stroke-width="2"/><circle cx="0" cy="20" r="4" fill="${O}"/>
    <path d="M-16 -2 l9 3 M16 -2 l-9 3" ${SW}/><circle cx="-11" cy="2" r="2.6" fill="#ffd23f"/><circle cx="11" cy="2" r="2.6" fill="#ffd23f"/></g>`+star(24,20,5,'#fff')+star(146,76,4,'#fff')+star(36,50,3,'#fff'),
  poker:()=>bg('#2fb36b','#137a46')+card(58,52,-12,'A','S',36)+card(84,50,8,'A','H',36)+
    [[124,'#e2364b',4],[140,'#2f74e0',3],[24,'#111',3]].map(([x,c,n])=>[...Array(n)].map((_,i)=>`<ellipse cx="${x}" cy="${84-i*6}" rx="12" ry="5" fill="${c}" ${SW} stroke-width="2"/>`).join('')).join('')+spark(136,20,6),
  blackjack:()=>bg('#1f8f5a','#0b5a35')+card(54,58,-10,'A','C',38)+card(86,56,10,'K','H',38)+
    `<g transform="translate(130 32)"><circle r="20" fill="#ffd23f" ${SW}/>${txt(0,7,'21',18,O)}</g>`+spark(22,22,6),
  liars:()=>bg('#e2364b','#9e1d2e')+`<g transform="translate(58 50)"><path d="M-24 -30 h48 l8 58 h-64z" fill="#8a4b1f" ${SW}/><path d="M-20 -18 h40" stroke="#c98b52" stroke-width="4"/><ellipse cx="0" cy="28" rx="32" ry="6" fill="#5b3216" ${SW}/></g>`+
    die(112,40,24,5,'#fff',-10)+die(136,66,24,1,'#ffd23f',12)+die(102,72,20,3,'#fff',6)+bubble(30,20,'?',22),
  housie:()=>bg('#ffd23f','#f29f05')+[[42,'7','#e2364b'],[74,'42','#2f74e0'],[106,'88','#2fae4e']].map(([x,n,c])=>`<circle cx="${x}" cy="30" r="15" fill="#fff" ${SW}/><circle cx="${x}" cy="30" r="10" fill="${c}"/>${txt(x,35,n,12,'#fff')}`).join('')+
    `<g transform="translate(80 72)"><rect x="-58" y="-16" width="116" height="32" rx="5" fill="#fff8e8" ${SW}/>${[...Array(9)].map((_,i)=>`<rect x="${-54+i*12.2}" y="-12" width="10" height="24" rx="2" fill="${[0,2,4,7].includes(i)?'#e2364b':'#f3e6c8'}"/>`).join('')}</g>`,
  hangman:()=>bg('#6bd0ff','#2a8ed8')+`<g ${SW} fill="none" stroke="#fff" stroke-width="4"><path d="M18 86 h40 M30 86 V14 h34 v12"/><circle cx="64" cy="34" r="8"/><path d="M64 42 v20 M64 48 l-8 8 M64 48 l8 8"/></g>`+
    ['W','_','R','D'].map((l,i)=>`<g transform="translate(${92+i*18} 60)"><rect x="-8" y="-11" width="16" height="22" rx="3" fill="${l==='_'?'#c3e8ff':'#fff8e8'}" ${SW} stroke-width="2"/>${l==='_'?'':txt(0,6,l,13,O)}</g>`).join('')+spark(130,24,6),
  dots:()=>bg('#f6f1e4','#d8cfb6')+`<rect x="44" y="20" width="30" height="30" fill="#e2364b" opacity=".85"/><rect x="74" y="50" width="30" height="30" fill="#2f74e0" opacity=".85"/>`+
    `<path d="M44 20 h60 M44 50 h60 M44 20 v30 M74 20 v60 M104 50 v30 M74 80 h30 M104 20 v30" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`+
    [0,1,2,3].map(r=>[0,1,2,3].map(c=>`<circle cx="${44+c*30}" cy="${20+r*30}" r="4.5" fill="${O}"/>`).join('')).join(''),
  cats:()=>bg('#ff9a4d','#e0533a')+
    `<g transform="translate(62 54) rotate(-6)"><rect x="-30" y="-38" width="60" height="78" rx="7" fill="#fff8e8" ${SW}/><rect x="-12" y="-44" width="24" height="12" rx="4" fill="#c3cad6" ${SW} stroke-width="2.5"/>`+
    [0,1,2,3].map(i=>`<path d="M-21 ${-20+i*16} l4 4 l7 -8" fill="none" stroke="${i===2?'#e2364b':'#2fae4e'}" stroke-width="3" stroke-linecap="round"/><rect x="-6" y="${-20+i*16}" width="${[26,20,24,16][i]}" height="5" rx="2.5" fill="#c9c2b0"/>`).join('')+`</g>`+
    `<g transform="translate(122 40) rotate(10)"><rect x="-20" y="-20" width="40" height="40" rx="8" fill="#ffd23f" ${SW}/>${txt(0,12,'S',32,O)}</g>`+
    `<g transform="translate(126 78) rotate(40)"><rect x="-4" y="-18" width="8" height="30" fill="#2f74e0" ${SW} stroke-width="2.5"/><path d="M-4 12 L0 20 L4 12Z" fill="#f3d9b0" ${SW} stroke-width="2"/></g>`,
  mahjong:()=>bg('#e2364b','#9e1d2e')+mjtile(36,60,-12,MJF.bam)+mjtile(62,54,-4,MJF.red)+mjtile(88,54,4,MJF.green)+mjtile(114,60,12,MJF.dots)+spark(132,20,6)+spark(24,24,5),
  mahjongsolo:()=>bg('#ffb547','#e0731f')+mjtile(56,66,0,MJF.dots,24)+mjtile(82,66,0,MJF.bam,24)+mjtile(108,66,0,MJF.dots,24)+mjtile(69,40,0,MJF.east,24)+mjtile(95,40,0,MJF.red,24)+`<path d="M30 30 l8 -8 M30 22 l8 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  blanks:()=>bg('#4a2a5e','#160f1e')+
    `<g transform="translate(60 52) rotate(-9)"><rect x="-27" y="-36" width="54" height="72" rx="6" fill="#141414" stroke="#fff" stroke-width="3"/><rect x="-19" y="-24" width="34" height="4" rx="2" fill="#fff"/><rect x="-19" y="-14" width="24" height="4" rx="2" fill="#fff"/><rect x="-19" y="0" width="28" height="4" rx="2" fill="#ffd23f"/><rect x="-19" y="10" width="18" height="4" rx="2" fill="#fff"/></g>`+
    `<g transform="translate(104 58) rotate(9)"><rect x="-25" y="-34" width="50" height="68" rx="6" fill="#fff" ${SW}/><rect x="-17" y="-22" width="32" height="4" rx="2" fill="${O}"/><rect x="-17" y="-12" width="22" height="4" rx="2" fill="${O}"/><rect x="-17" y="-2" width="28" height="4" rx="2" fill="${O}"/></g>`+
    `<g transform="translate(136 24)"><path d="M-12 -8 L-14 -20 L-5 -12 M12 -8 L14 -20 L5 -12" fill="#e2364b" ${SW} stroke-width="2"/><circle r="13" fill="#e2364b" ${SW} stroke-width="2.5"/><path d="M-7 -3 l4 2 M7 -3 l-4 2" ${SW} stroke-width="2"/><path d="M-6 4 Q0 10 6 4" fill="none" ${SW} stroke-width="2"/></g>`+spark(22,22,5),
  three:()=>bg('#ffb547','#e0731f')+
    `<g transform="translate(56 52)"><path d="M-20 -36 h40 M-20 36 h40" ${SW} stroke-width="5"/><path d="M-16 -34 Q-16 -10 0 0 Q-16 10 -16 34 H16 Q16 10 0 0 Q16 -10 16 -34Z" fill="#e8f6ff" ${SW}/><path d="M-10 -20 Q0 -8 10 -20Z M-12 30 Q0 14 12 30Z" fill="#ffd23f"/><path d="M0 -4 V22" stroke="#ffd23f" stroke-width="2" stroke-dasharray="2 3"/></g>`+
    `<g transform="translate(116 52) rotate(8)"><circle r="30" fill="#fff" ${SW}/>${txt(0,15,'3',44,'#e2364b')}</g>`+spark(140,16,6)+spark(22,84,4),
  straight:()=>bg('#5fd0ff','#1f8fd6')+
    `<g transform="translate(62 52)"><circle r="32" fill="#ffd23f" ${SW}/><circle cx="-11" cy="-8" r="4" fill="${O}"/><circle cx="11" cy="-8" r="4" fill="${O}"/><path d="M-13 14 H13" ${SW} stroke-width="4"/></g>`+
    `<g transform="translate(122 40) rotate(12)"><circle r="20" fill="#ffd23f" ${SW}/><path d="M-11 -6 q4 -5 8 0 M3 -6 q4 -5 8 0" fill="none" ${SW} stroke-width="2.5"/><path d="M-11 3 Q0 18 11 3Z" fill="#8a1d2e" ${SW} stroke-width="2.5"/><path d="M-18 -2 q-4 8 -1 12" fill="none" stroke="#6be3ff" stroke-width="4" stroke-linecap="round"/></g>`+
    `<g transform="translate(126 80)">${txt(0,0,'HA!',14,'#fff','stroke="'+O+'" stroke-width="1"')}</g>`,
  know:()=>bg('#8bd450','#4c9a2a')+
    `<g transform="translate(64 48)"><path d="M-22 -4 a22 22 0 1 1 44 0 q0 12 -10 20 v8 h-24 v-8 q-10 -8 -10 -20Z" fill="#fff3a0" ${SW}/><rect x="-12" y="24" width="24" height="12" rx="3" fill="#c3cad6" ${SW} stroke-width="2.5"/><path d="M-6 10 l6 -10 l6 10" fill="none" ${SW} stroke-width="2.5"/><path d="M-36 -26 l-7 -6 M36 -26 l7 -6 M0 -36 v-8 M-40 0 h-8 M40 0 h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`+
    `<g transform="translate(124 60)"><ellipse cx="0" cy="6" rx="18" ry="20" fill="#9e7b5a" ${SW}/><circle cx="-7" cy="0" r="7" fill="#fff" ${SW} stroke-width="2"/><circle cx="7" cy="0" r="7" fill="#fff" ${SW} stroke-width="2"/><circle cx="-7" cy="0" r="3" fill="${O}"/><circle cx="7" cy="0" r="3" fill="${O}"/><path d="M-3 7 L0 12 L3 7Z" fill="#ffb547" ${SW} stroke-width="1.5"/><path d="M-14 -12 l-4 -8 l9 4 M14 -12 l4 -8 l-9 4" fill="#9e7b5a" ${SW} stroke-width="2"/></g>`,
  roadtrip:()=>bg('#ffcf73','#f29f05')+
    `<path d="M0 100 L62 46 H98 L160 100Z" fill="#5b5f73"/><path d="M80 52 V60 M80 68 V78 M80 86 V100" stroke="#fff" stroke-width="3"/>`+
    `<g transform="translate(78 74)"><rect x="-28" y="-12" width="56" height="20" rx="6" fill="#e2364b" ${SW}/><path d="M-18 -12 l6 -12 h24 l6 12Z" fill="#c3e8ff" ${SW} stroke-width="2.5"/><rect x="-20" y="-34" width="40" height="8" rx="2" fill="#9e7b5a" ${SW} stroke-width="2"/><circle cx="-16" cy="10" r="6" fill="${O}"/><circle cx="16" cy="10" r="6" fill="${O}"/></g>`+
    `<g transform="translate(130 28)"><rect x="-2" y="0" width="4" height="30" fill="#8a5426"/><rect x="-24" y="-14" width="48" height="18" rx="3" fill="#2fae4e" ${SW} stroke-width="2"/>${txt(0,0,'N1',11,'#fff')}</g>`+
    `<circle cx="28" cy="24" r="12" fill="#fff3a0" ${SW} stroke-width="2"/>`,
  _cards:()=>bg('#2fb36b','#137a46')+card(64,54,-10,'Q','H')+card(96,54,10,'K','S'),
  _board:()=>bg('#7a6cf0','#4636b8')+die(64,54,30,4,'#fff',-10)+pawn(104,56,'#ffd23f',1.3)
};
// a few likely alternative keys for games that other sessions add
const ALIAS={islands:'island',settlers:'island',builders:'island',yahtzee:'yatzy',dice:'yatzy',colourclash:'clash',colorclash:'clash',uno:'clash',
  words:'word',wordtiles:'word',scrabble:'word',property:'property',trading:'property',conquer:'conquest',world:'conquest',risk:'conquest',mastermind:'codebreaker',rummikub:'tiles',categories:'cats',mahjongg:'mahjong',majong:'mahjong',tilematch:'mahjongsolo',mjsolo:'mahjongsolo',fillblanks:'blanks',namethree:'three',everyday:'know',straightface:'straight',slimkop:'quiz',wheel:'quiz'};
let n=0;
window.gameArt=function(key,fallback){
  const k=A[key]?key:ALIAS[key]&&A[ALIAS[key]]?ALIAS[key]:(fallback||'_cards');
  const id='ga'+(++n);
  return `<svg class="gameart" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${A[k]().replace('id="g"','id="'+id+'"').replace('url(#g)','url(#'+id+')')}</svg>`;
};
/* Rummy Night logo: night-sky badge with a crescent moon, a fanned hand of cards,
   a die and a pawn. rnLogo() = badge only (also used for the app icon),
   rnWordmark() = badge + "RUMMY NIGHT" lettering for the home screen. */
let L=0;
function badge(id,icon){
  const sky=`<radialGradient id="${id}s" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#5a46d6"/><stop offset=".6" stop-color="#2e2486"/><stop offset="1" stop-color="#17134d"/></radialGradient>`;
  const moonMask=`<mask id="${id}m"><rect width="120" height="120" fill="#fff"/><circle cx="91" cy="27" r="11.5" fill="#000"/></mask>`;
  const glow=`<radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe680" stop-opacity=".55"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient>`;
  const stars=[[24,40,2.2],[33,24,1.5],[58,17,1.8],[103,52,1.6],[18,62,1.3],[48,30,1.1]].map(([x,y,r])=>spark(x,y,r*2.2,'#fff')).join('');
  return `<defs>${sky}${moonMask}${glow}<clipPath id="${id}c"><circle cx="60" cy="60" r="49"/></clipPath></defs>
  ${icon?`<rect width="120" height="120" fill="#17134d"/>`:''}
  <circle cx="60" cy="61" r="56" fill="#1f2440" opacity=".25"/>
  <circle cx="60" cy="60" r="55" fill="#ffd23f" stroke="#1f2440" stroke-width="3.5"/>
  <circle cx="60" cy="60" r="55" fill="none" stroke="#fff6c9" stroke-width="2" stroke-dasharray="1 7" opacity=".9"/>
  <circle cx="60" cy="60" r="49" fill="url(#${id}s)" stroke="#1f2440" stroke-width="3"/>
  <g clip-path="url(#${id}c)">
    <circle cx="60" cy="118" r="44" fill="#0f5a3c"/><circle cx="60" cy="118" r="44" fill="none" stroke="#1d8a5c" stroke-width="3"/>
    ${stars}
    <circle cx="84" cy="32" r="22" fill="url(#${id}g)"/>
    <circle cx="84" cy="32" r="13" fill="#ffd23f" mask="url(#${id}m)"/>
  </g>
  ${star(29,49,5.5,'#ffd23f')}
  ${back(38,64,-26,28,'#e2364b')}${card(56,57,-8,'A','S',30)}${card(76,61,12,'K','H',30)}
  ${die(85,88,21,5,'#ff5a5f',16)}${pawn(33,90,'#2ec4b6',1.05)}`;
}
window.rnLogo=function(icon){
  const id='rnl'+(++L);
  return `<svg class="logo" viewBox="0 0 120 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${badge(id,icon)}</svg>`;
};
window.rnWordmark=function(){
  const id='rnl'+(++L), F='font-family="Fredoka,Nunito,Arial Rounded MT Bold,Arial,sans-serif" font-weight="700" paint-order="stroke" stroke="#1f2440" stroke-linejoin="round"';
  return `<svg class="wordmark" viewBox="0 0 400 138" role="img" aria-label="Rummy Night" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff9f1c"/></linearGradient></defs>
    <g transform="translate(4 6)">${badge(id)}</g>
    <g transform="rotate(-4 280 60)">
      <text x="134" y="68" font-size="64" ${F} stroke-width="11" fill="#1f2440" transform="translate(3 4)">RUMMY</text>
      <text x="134" y="68" font-size="64" ${F} stroke-width="9" fill="url(#${id}t)">RUMMY</text>
      <text x="150" y="118" font-size="46" ${F} stroke-width="10" fill="#1f2440" letter-spacing="6" transform="translate(3 4)">NIGHT</text>
      <text x="150" y="118" font-size="46" ${F} stroke-width="8" fill="#7ef0e2" letter-spacing="6">NIGHT</text>
      ${star(352,104,9,'#ffd23f')}${spark(388,30,6,'#fff')}${spark(370,72,4,'#fff')}
    </g></svg>`;
};
})();
