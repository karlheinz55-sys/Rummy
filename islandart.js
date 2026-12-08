// Island Builders – board artwork (inline SVG, original drawings). Units: hex radius = 1.
const S3=Math.sqrt(3);
export function shade(hex,f){ // f<0 darker, f>0 lighter
  const n=parseInt(hex.slice(1),16); let r=n>>16,g=n>>8&255,b=n&255;
  const m=v=>Math.round(f<0?v*(1+f):v+(255-v)*f);
  return '#'+[m(r),m(g),m(b)].map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join(''); }
function rng(seed){ let a=seed>>>0||1; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const f2=v=>Math.round(v*1000)/1000;
export const hexPts=(x,y,k=1)=>[0,1,2,3,4,5].map(i=>{const a=Math.PI/180*(60*i-90); return `${f2(x+Math.cos(a)*k)},${f2(y+Math.sin(a)*k)}`;}).join(' ');
const inHex=(dx,dy,k)=>{ const ax=Math.abs(dx), ay=Math.abs(dy); return ax<=k*S3/2&&ay<=k-ax/S3; };

const TERR={
  T:{a:'#4f9a46',b:'#2d6a2f'}, C:{a:'#d98a5a',b:'#a5502e'}, W:{a:'#a9d872',b:'#6fae46'},
  G:{a:'#f6d872',b:'#d9a62e'}, S:{a:'#aab0bd',b:'#6d7383'}, D:{a:'#f4e2ad',b:'#d8bb76'}};

export function defs(){
  let d=`<radialGradient id="ibsea" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#2f8fd6"/><stop offset=".65" stop-color="#1c5fa8"/><stop offset="1" stop-color="#123f78"/></radialGradient>
  <radialGradient id="ibtok" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#f3e4c2"/><stop offset="1" stop-color="#d9c08f"/></radialGradient>
  <radialGradient id="ibglowg"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset=".6" stop-color="#ffd54a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd54a" stop-opacity="0"/></radialGradient>
  <linearGradient id="ibcloak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4a5a"/><stop offset="1" stop-color="#121218"/></linearGradient>
  <linearGradient id="ibwood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98450"/><stop offset="1" stop-color="#7a4f26"/></linearGradient>
  <filter id="ibsh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx=".03" dy=".06" stdDeviation=".04" flood-color="#000" flood-opacity=".45"/></filter>`;
  Object.entries(TERR).forEach(([k,c])=>{ d+=`<radialGradient id="ibg${k}" cx="45%" cy="35%" r="75%"><stop offset="0" stop-color="${shade(c.a,.12)}"/><stop offset=".7" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></radialGradient>`; });
  return `<defs>${d}</defs>`; }

/* ---------- sea, waves, beaches ---------- */
export function sea(HEX,vb){
  let g=`<rect x="${vb[0]-1}" y="${vb[1]-1}" width="${vb[2]+2}" height="${vb[3]+2}" fill="url(#ibsea)"/>`;
  const R=rng(7); let w='';
  for(let i=0;i<70;i++){ const x=vb[0]+R()*vb[2], y=vb[1]+R()*vb[3]; if(Math.hypot(x,y)<4.6) continue;
    w+=`<path class="ibwave" style="animation-delay:-${(R()*4).toFixed(2)}s" d="M${f2(x-.14)} ${f2(y)}q.07 -.07 .14 0t.14 0" fill="none" stroke="#cfe9ff" stroke-width=".025" stroke-linecap="round" opacity="${(.25+R()*.35).toFixed(2)}"/>`; }
  g+=w;
  g+=HEX.map(h=>`<polygon points="${hexPts(h.x,h.y,1.34)}" fill="#3d9bd8" opacity=".55"/>`).join('');
  g+=HEX.map(h=>`<polygon points="${hexPts(h.x,h.y,1.2)}" fill="#5bb6e0"/>`).join('');
  g+=HEX.map(h=>`<polygon points="${hexPts(h.x,h.y,1.1)}" fill="#ecd59b"/>`).join('');
  g+=HEX.map(h=>`<polygon points="${hexPts(h.x,h.y,1.04)}" fill="#c9ad6c"/>`).join('');
  return g; }

/* ---------- terrain illustrations ---------- */
function places(R,x,y,n,minD,avoid=.46,k=.8){ const out=[]; let tries=0;
  while(out.length<n&&tries++<600){ const dx=(R()*2-1)*k, dy=(R()*2-1)*k;
    if(!inHex(dx,dy,k)||Math.hypot(dx,dy*1.15)<avoid) continue;
    if(out.some(p=>Math.hypot(p[0]-dx,p[1]-dy)<minD)) continue; out.push([dx,dy]); }
  return out.sort((a,b)=>a[1]-b[1]).map(([dx,dy])=>[x+dx,y+dy]); }
const tree=(x,y,s,R)=>{ const c1=['#1f5e2a','#24692f','#1a5226'][Math.floor(R()*3)];
  return `<ellipse cx="${f2(x+.03*s)}" cy="${f2(y+.02)}" rx="${f2(.16*s)}" ry="${f2(.05*s)}" fill="#000" opacity=".25"/>
  <rect x="${f2(x-.025*s)}" y="${f2(y-.08*s)}" width="${f2(.05*s)}" height="${f2(.09*s)}" fill="#6b4423"/>
  <path d="M${f2(x)} ${f2(y-.5*s)}L${f2(x+.17*s)} ${f2(y-.07*s)}H${f2(x-.17*s)}Z" fill="${c1}"/>
  <path d="M${f2(x)} ${f2(y-.62*s)}L${f2(x+.13*s)} ${f2(y-.25*s)}H${f2(x-.13*s)}Z" fill="${shade(c1,.12)}"/>
  <path d="M${f2(x)} ${f2(y-.72*s)}L${f2(x+.09*s)} ${f2(y-.42*s)}H${f2(x-.09*s)}Z" fill="${shade(c1,.25)}"/>
  <path d="M${f2(x)} ${f2(y-.72*s)}L${f2(x-.17*s)} ${f2(y-.07*s)}H${f2(x)}Z" fill="#fff" opacity=".1"/>`; };
const sheep=(x,y,s,flip)=>{ const d=flip?-1:1;
  return `<g transform="translate(${f2(x)} ${f2(y)}) scale(${f2(s*d)} ${f2(s)})"><ellipse cx=".02" cy=".02" rx=".16" ry=".04" fill="#000" opacity=".22"/>
  <path d="M-.08 0v.0M-.06 -.01v.03M.06 -.01v.03" stroke="#333" stroke-width=".025"/>
  <circle cx="-.06" cy="-.07" r=".06" fill="#fbfbf6"/><circle cx=".0" cy="-.1" r=".07" fill="#fff"/><circle cx=".06" cy="-.07" r=".06" fill="#f2f2ea"/><circle cx="0" cy="-.05" r=".06" fill="#f6f6ef"/>
  <ellipse cx=".12" cy="-.1" rx=".04" ry=".05" fill="#2b2b2b"/><circle cx=".13" cy="-.115" r=".008" fill="#fff"/></g>`; };
const peak=(x,y,s,R)=>{ const h=.62*s, w=.42*s, snow=.38;
  return `<path d="M${f2(x-w)} ${f2(y)}L${f2(x)} ${f2(y-h)}L${f2(x+w)} ${f2(y)}Z" fill="#7c8292"/>
  <path d="M${f2(x)} ${f2(y-h)}L${f2(x+w)} ${f2(y)}H${f2(x+w*.1)}Z" fill="#5a5f6d"/>
  <path d="M${f2(x)} ${f2(y-h)}L${f2(x-w*snow)} ${f2(y-h*(1-snow))}L${f2(x-w*.12)} ${f2(y-h*(1-snow)+.04*s)}L${f2(x+w*.05)} ${f2(y-h*(1-snow)-.02*s)}L${f2(x+w*snow)} ${f2(y-h*(1-snow))}Z" fill="#f4f7fb"/>
  <path d="M${f2(x)} ${f2(y-h)}L${f2(x-w)} ${f2(y)}H${f2(x-w*.6)}Z" fill="#fff" opacity=".12"/>`; };

export function terrain(i,t,x,y){
  const R=rng(i*97+t.charCodeAt(0)*13+5), c=TERR[t]; let g='';
  g+=`<polygon points="${hexPts(x,y+.07,.97)}" fill="${shade(c.b,-.45)}"/>`;   // tile thickness
  g+=`<polygon points="${hexPts(x,y,.97)}" fill="url(#ibg${t})"/>`;
  // ground texture
  for(let k=0;k<14;k++){ const dx=(R()*2-1)*.8, dy=(R()*2-1)*.8; if(!inHex(dx,dy,.85)) continue;
    g+=`<ellipse cx="${f2(x+dx)}" cy="${f2(y+dy)}" rx="${f2(.05+R()*.08)}" ry="${f2(.02+R()*.03)}" fill="${R()<.5?shade(c.a,.18):shade(c.b,-.08)}" opacity=".55"/>`; }
  if(t==='T'){ places(R,x,y,11,.26,.44).forEach(([px,py])=>g+=tree(px,py+.18,.62+R()*.25,R)); }
  else if(t==='W'){
    for(let k=0;k<16;k++){ const dx=(R()*2-1)*.78, dy=(R()*2-1)*.78; if(!inHex(dx,dy,.8)) continue; g+=`<path d="M${f2(x+dx-.03)} ${f2(y+dy)}l.03 -.06l.03 .06" fill="none" stroke="#4f8f32" stroke-width=".018"/>`; }
    for(let k=0;k<7;k++){ const dx=(R()*2-1)*.7, dy=(R()*2-1)*.7; if(!inHex(dx,dy,.75)||Math.hypot(dx,dy)<.42) continue; g+=`<circle cx="${f2(x+dx)}" cy="${f2(y+dy)}" r=".025" fill="${['#fff','#ffe066','#ff9fc4'][k%3]}"/>`; }
    g+=`<path d="M${f2(x-.62)} ${f2(y+.42)}l.32 .18M${f2(x-.6)} ${f2(y+.36)}v.12M${f2(x-.45)} ${f2(y+.46)}v.12M${f2(x-.32)} ${f2(y+.53)}v.12" stroke="#8a5a2b" stroke-width=".025" stroke-linecap="round"/>`;
    places(R,x,y,4,.3,.46,.72).forEach(([px,py],k)=>g+=sheep(px,py+.08,.9+R()*.3,k%2)); }
  else if(t==='G'){
    let rows=''; for(let k=-8;k<=8;k++){ const o=k*.12; rows+=`<path d="M${f2(x-1+o)} ${f2(y+1)}L${f2(x+1+o)} ${f2(y-1)}" stroke="${k%2?'#c99422':'#f9e08a'}" stroke-width=".045"/>`; }
    g+=`<g clip-path="url(#ibcl${i})" opacity=".55">${rows}</g>`;
    places(R,x,y,9,.2,.46).forEach(([px,py])=>{ for(let s=-1;s<=1;s++) g+=`<path d="M${f2(px+s*.03)} ${f2(py)}q${f2(s*.02)} -.08 ${f2(s*.035)} -.16" stroke="#a87414" stroke-width=".016" fill="none"/><ellipse cx="${f2(px+s*.035+s*.035)}" cy="${f2(py-.17)}" rx=".018" ry=".04" fill="#e7b53a" stroke="#a87414" stroke-width=".008"/>`; });
    places(R,x,y,2,.5,.55,.7).forEach(([px,py])=>g+=`<ellipse cx="${f2(px+.03)}" cy="${f2(py+.03)}" rx=".17" ry=".05" fill="#000" opacity=".2"/><path d="M${f2(px-.15)} ${f2(py)}q.15 -.32 .3 0Z" fill="#e8c25a" stroke="#b5861f" stroke-width=".015"/><path d="M${f2(px-.1)} ${f2(py-.08)}q.1 .05 .2 0" stroke="#b5861f" stroke-width=".012" fill="none"/>`); }
  else if(t==='C'){
    places(R,x,y,3,.42,.5,.7).forEach(([px,py])=>g+=`<ellipse cx="${f2(px)}" cy="${f2(py)}" rx=".2" ry=".09" fill="${shade(c.b,-.25)}"/><ellipse cx="${f2(px)}" cy="${f2(py+.015)}" rx=".15" ry=".055" fill="#8e3f22"/>`);
    places(R,x,y,3,.32,.5,.74).forEach(([px,py])=>{ for(let rr=0;rr<3;rr++) for(let cc=0;cc<3-rr;cc++){ const bx=px-.1+cc*.07+rr*.035, by=py-rr*.045; g+=`<rect x="${f2(bx)}" y="${f2(by-.04)}" width=".065" height=".04" fill="#c4562d" stroke="#6e2a12" stroke-width=".008"/>`; } });
    const [kx,ky]=places(R,x,y,1,1,.55,.6)[0]||[x+.4,y-.4];
    g+=`<path d="M${f2(kx-.13)} ${f2(ky)}q.13 -.3 .26 0Z" fill="#9a4b2b" stroke="#5c2a14" stroke-width=".015"/><rect x="${f2(kx-.04)}" y="${f2(ky-.06)}" width=".08" height=".06" fill="#ffb347"/><circle class="ibsmoke" cx="${f2(kx+.02)}" cy="${f2(ky-.3)}" r=".05" fill="#e9e1d8" opacity=".6"/>`; }
  else if(t==='S'){
    const pk=[[-.42,-.08,.95],[.38,-.12,1],[0,-.3,1.15],[-.55,.5,.6],[.55,.48,.65],[.05,.82,.5]].map(([dx,dy,s])=>[x+dx+(R()-.5)*.08,y+dy+(R()-.5)*.06,s*(.9+R()*.2)]);
    pk.sort((a,b)=>a[1]-b[1]).forEach(([px,py,s])=>g+=peak(px,py,s,R));
    for(let k=0;k<6;k++){ const dx=(R()*2-1)*.7, dy=(R()*2-1)*.7; if(!inHex(dx,dy,.75)||Math.hypot(dx,dy)<.45) continue; g+=`<ellipse cx="${f2(x+dx)}" cy="${f2(y+dy)}" rx=".05" ry=".03" fill="#5d6270"/>`; } }
  else if(t==='D'){
    for(let k=0;k<4;k++){ const yy=y-.55+k*.33+(R()-.5)*.1; g+=`<path d="M${f2(x-.8)} ${f2(yy)}q.4 -.18 .8 0t.8 0" fill="none" stroke="${k%2?'#c9a75c':'#fff4cf'}" stroke-width=".04" clip-path="url(#ibcl${i})" opacity=".8"/>`; }
    const cx=x+.42, cy=y+.35; g+=`<ellipse cx="${f2(cx+.04)}" cy="${f2(cy+.02)}" rx=".12" ry=".035" fill="#000" opacity=".2"/><path d="M${f2(cx-.035)} ${f2(cy)}v-.34a.035 .035 0 0 1 .07 0v.34ZM${f2(cx-.035)} ${f2(cy-.14)}h-.06v-.08a.025 .025 0 0 1 .05 0v.04h.01ZM${f2(cx+.035)} ${f2(cy-.2)}h.06v-.08a.025 .025 0 0 0 -.05 0v.04h-.01Z" fill="#4c8a3a" stroke="#2d5a22" stroke-width=".012"/>`;
    const px=x-.45, py=y-.15; g+=`<path d="M${f2(px)} ${f2(py+.3)}q.04 -.18 .0 -.36" stroke="#7a5a32" stroke-width=".04" fill="none"/>${[0,60,120,180,240,300].map(a=>`<path d="M${f2(px)} ${f2(py-.06)}q${f2(Math.cos(a*Math.PI/180)*.12)} ${f2(Math.sin(a*Math.PI/180)*.08-.08)} ${f2(Math.cos(a*Math.PI/180)*.2)} ${f2(Math.sin(a*Math.PI/180)*.1+.02)}" stroke="#3f8a3a" stroke-width=".035" fill="none" stroke-linecap="round"/>`).join('')}`;
  }
  g+=`<polygon points="${hexPts(x,y,.97)}" fill="none" stroke="#fff6dc" stroke-opacity=".55" stroke-width=".035"/>`;
  return g; }

export function token(x,y,n){ const red=n===6||n===8, pips=6-Math.abs(7-n), col=red?'#c4161c':'#2a2016';
  let g=`<g pointer-events="none"><circle cx="${x+.03}" cy="${y+.06}" r=".34" fill="#000" opacity=".35"/><circle cx="${x}" cy="${y}" r=".34" fill="url(#ibtok)" stroke="#8a6a3a" stroke-width=".025"/><circle cx="${x}" cy="${y}" r=".29" fill="none" stroke="#c9ae7c" stroke-width=".012"/>
    <text x="${x}" y="${y+.1}" font-size="${red?.34:.3}" text-anchor="middle" font-weight="900" font-family="Fredoka,Nunito,sans-serif" fill="${col}">${n}</text>`;
  for(let k=0;k<pips;k++) g+=`<circle cx="${f2(x+(k-(pips-1)/2)*.065)}" cy="${y+.19}" r=".022" fill="${col}"/>`;
  return g+'</g>'; }

export function port(A,B,t,info){ const mx=(A.x+B.x)/2, my=(A.y+B.y)/2, L=Math.hypot(mx,my), ux=mx/L, uy=my/L, px=mx+ux*.66, py=my+uy*.66;
  const plank=(P)=>{ const x1=P.x+(px-P.x)*.15, y1=P.y+(py-P.y)*.15, x2=P.x+(px-P.x)*.8, y2=P.y+(py-P.y)*.8;
    return `<line x1="${f2(x1)}" y1="${f2(y1+.04)}" x2="${f2(x2)}" y2="${f2(y2+.04)}" stroke="#000" stroke-opacity=".3" stroke-width=".13"/><line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="#8a5a2b" stroke-width=".11"/><line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="#c4935c" stroke-width=".05" stroke-dasharray=".04 .03"/>`; };
  const ring=t==='3'?'#ffffff':info.c;
  // little boat beside the badge
  const bx=px+uy*.48, by=py-ux*.48;
  return `<g pointer-events="none">${plank(A)}${plank(B)}
   <g class="ibboat" style="animation-delay:-${(Math.abs(mx*7)%3).toFixed(1)}s"><path d="M${f2(bx-.17)} ${f2(by)}h.34l-.07 .09h-.2Z" fill="#7a4a22" stroke="#3f2410" stroke-width=".015"/><path d="M${f2(bx)} ${f2(by-.02)}v-.28l.14 .25Z" fill="#fff" stroke="#ccc" stroke-width=".01"/></g>
   <circle cx="${f2(px+.03)}" cy="${f2(py+.05)}" r=".36" fill="#000" opacity=".3"/><circle cx="${f2(px)}" cy="${f2(py)}" r=".36" fill="#fdf6e4" stroke="${ring==='#ffffff'?'#c9a36b':ring}" stroke-width=".07"/>
   ${t==='3'?`<text x="${f2(px)}" y="${f2(py-.02)}" font-size=".2" text-anchor="middle">⚓</text><text x="${f2(px)}" y="${f2(py+.2)}" font-size=".19" text-anchor="middle" font-weight="900" font-family="Fredoka,Nunito,sans-serif" fill="#1f5ea8">3:1</text>`
     :`<text x="${f2(px)}" y="${f2(py-.01)}" font-size=".24" text-anchor="middle">${info.i}</text><text x="${f2(px)}" y="${f2(py+.21)}" font-size=".19" text-anchor="middle" font-weight="900" font-family="Fredoka,Nunito,sans-serif" fill="#1f5ea8">2:1</text>`}</g>`; }

export function road(A,B,col,cls='',style=''){
  const x1=A.x+(B.x-A.x)*.16, y1=A.y+(B.y-A.y)*.16, x2=B.x+(A.x-B.x)*.16, y2=B.y+(A.y-B.y)*.16;
  const L=`x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}"`;
  return `<g class="${cls}" style="${style}" pointer-events="none"><line ${L} transform="translate(.03 .07)" stroke="#000" stroke-opacity=".4" stroke-width=".2" stroke-linecap="round"/>
   <line ${L} transform="translate(0 .045)" stroke="${shade(col,-.45)}" stroke-width=".18" stroke-linecap="round"/>
   <line ${L} stroke="#1a1a1a" stroke-width=".19" stroke-linecap="round"/><line ${L} stroke="${col}" stroke-width=".13" stroke-linecap="round"/>
   <line ${L} transform="translate(0 -.025)" stroke="${shade(col,.45)}" stroke-width=".035" stroke-linecap="round"/></g>`; }

export function building(x,y,t,col,cls='',style=''){
  const dk=shade(col,-.35), lt=shade(col,.3), roof=shade(col,-.55), o='stroke="#141414" stroke-width=".022" stroke-linejoin="round"';
  let g=`<ellipse cx="${f2(x+.05)}" cy="${f2(y+.17)}" rx="${t===2?.34:.26}" ry=".08" fill="#000" opacity=".4"/>`;
  if(t===1){ const k=.23;
    g+=`<path d="M${f2(x+.25*k)} ${f2(y-.2*k)}L${f2(x+k)} ${f2(y-.45*k)}V${f2(y+.42*k)}L${f2(x+.25*k)} ${f2(y+.7*k)}Z" fill="${dk}" ${o}/>
      <path d="M${f2(x-k)} ${f2(y-.2*k)}H${f2(x+.25*k)}V${f2(y+.7*k)}H${f2(x-k)}Z" fill="${col}" ${o}/>
      <path d="M${f2(x-k)} ${f2(y-.2*k)}L${f2(x-.37*k)} ${f2(y-1.05*k)}L${f2(x+.25*k)} ${f2(y-.2*k)}Z" fill="${lt}" ${o}/>
      <path d="M${f2(x-.37*k)} ${f2(y-1.05*k)}L${f2(x+.38*k)} ${f2(y-1.3*k)}L${f2(x+k)} ${f2(y-.45*k)}L${f2(x+.25*k)} ${f2(y-.2*k)}Z" fill="${roof}" ${o}/>
      <rect x="${f2(x-.55*k)}" y="${f2(y+.18*k)}" width="${f2(.3*k)}" height="${f2(.52*k)}" fill="#3a2414"/><rect x="${f2(x-.12*k)}" y="${f2(y+.05*k)}" width="${f2(.25*k)}" height="${f2(.22*k)}" fill="#ffe38a" stroke="#141414" stroke-width=".012"/>`; }
  else { const k=.27;
    // main hall
    g+=`<path d="M${f2(x+.35*k)} ${f2(y-.1*k)}L${f2(x+1.05*k)} ${f2(y-.35*k)}V${f2(y+.45*k)}L${f2(x+.35*k)} ${f2(y+.7*k)}Z" fill="${dk}" ${o}/>
      <path d="M${f2(x-.45*k)} ${f2(y-.1*k)}H${f2(x+.35*k)}V${f2(y+.7*k)}H${f2(x-.45*k)}Z" fill="${col}" ${o}/>
      <path d="M${f2(x-.45*k)} ${f2(y-.1*k)}L${f2(x-.05*k)} ${f2(y-.75*k)}L${f2(x+.35*k)} ${f2(y-.1*k)}Z" fill="${lt}" ${o}/>
      <path d="M${f2(x-.05*k)} ${f2(y-.75*k)}L${f2(x+.65*k)} ${f2(y-1*k)}L${f2(x+1.05*k)} ${f2(y-.35*k)}L${f2(x+.35*k)} ${f2(y-.1*k)}Z" fill="${roof}" ${o}/>
      <rect x="${f2(x-.2*k)}" y="${f2(y+.3*k)}" width="${f2(.3*k)}" height="${f2(.4*k)}" fill="#3a2414"/>`;
    // tower
    g+=`<path d="M${f2(x-1.05*k)} ${f2(y-1.1*k)}H${f2(x-.4*k)}V${f2(y+.75*k)}H${f2(x-1.05*k)}Z" fill="${col}" ${o}/>
      <path d="M${f2(x-.4*k)} ${f2(y-1.1*k)}L${f2(x-.15*k)} ${f2(y-1.25*k)}V${f2(y+.6*k)}L${f2(x-.4*k)} ${f2(y+.75*k)}Z" fill="${dk}" ${o}/>
      <path d="M${f2(x-1.05*k)} ${f2(y-1.1*k)}v-.06h.05v.05h.05v-.05h.05v.05h.05v-.05h.05v.06Z" fill="${col}" ${o}/>
      <rect x="${f2(x-.85*k)}" y="${f2(y-.75*k)}" width="${f2(.25*k)}" height="${f2(.3*k)}" fill="#ffe38a" stroke="#141414" stroke-width=".012"/>
      <path d="M${f2(x-.72*k)} ${f2(y-1.16*k)}v-.2" stroke="#141414" stroke-width=".018"/><path class="ibflag" d="M${f2(x-.72*k)} ${f2(y-1.16*k-.2)}l.14 .04l-.14 .045Z" fill="${lt}" stroke="#141414" stroke-width=".01"/>`; }
  return `<g class="${cls}" style="${style}" pointer-events="none">${g}</g>`; }

export function bandit(x,y,cls='',style=''){
  return `<g class="${cls}" style="${style}" pointer-events="none"><ellipse cx="${f2(x+.04)}" cy="${f2(y+.33)}" rx=".22" ry=".07" fill="#000" opacity=".45"/>
   <path d="M${f2(x-.2)} ${f2(y+.32)}Q${f2(x-.22)} ${f2(y-.02)} ${f2(x-.1)} ${f2(y-.12)}L${f2(x+.1)} ${f2(y-.12)}Q${f2(x+.22)} ${f2(y-.02)} ${f2(x+.2)} ${f2(y+.32)}Z" fill="url(#ibcloak)" stroke="#000" stroke-width=".02"/>
   <circle cx="${x}" cy="${f2(y-.24)}" r=".15" fill="url(#ibcloak)" stroke="#000" stroke-width=".02"/>
   <path d="M${f2(x-.1)} ${f2(y-.25)}q.1 -.06 .2 0v.05q-.1 .04 -.2 0Z" fill="#0a0a0d"/>
   <circle cx="${f2(x-.045)}" cy="${f2(y-.225)}" r=".022" fill="#ffd23f"/><circle cx="${f2(x+.045)}" cy="${f2(y-.225)}" r=".022" fill="#ffd23f"/>
   <path d="M${f2(x-.17)} ${f2(y+.05)}q.17 .08 .34 0" stroke="#7a1c1c" stroke-width=".04" fill="none"/></g>`; }

// a nice flat die face as SVG (for the side panel)
export function dieFace(v,size=64,col='#fff',pip='#c4161c'){ const P={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[1,1],[0,2],[2,2]],6:[[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]]}[v]||[];
  return `<svg width="${size}" height="${size}" viewBox="0 0 10 10"><rect x=".4" y=".7" width="9.2" height="9.2" rx="1.8" fill="#000" opacity=".3"/><rect x=".4" y=".4" width="9.2" height="9.2" rx="1.8" fill="${col}" stroke="#d6cdb8" stroke-width=".3"/>${P.map(([c,r])=>`<circle cx="${2.6+c*2.4}" cy="${2.6+r*2.4}" r="1" fill="${v===1?'#c4161c':pip==='#c4161c'?'#222':pip}"/>`).join('')}</svg>`; }
