// cardart.js – the playing-card look for index.html: pip layouts, original court-card portraits,
// the joker and the card back. Classic script, sets window.CardArt. All drawing is inline SVG / CSS.
(function(){
  const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
  // pip positions (x %, y %) inside the middle of the card; pips in the lower half are drawn upside down
  const PIPS = {
    2: [[50, 0], [50, 100]], 3: [[50, 0], [50, 50], [50, 100]],
    4: [[22, 0], [78, 0], [22, 100], [78, 100]], 5: [[22, 0], [78, 0], [50, 50], [22, 100], [78, 100]],
    6: [[22, 0], [78, 0], [22, 50], [78, 50], [22, 100], [78, 100]], 7: [[22, 0], [78, 0], [50, 25], [22, 50], [78, 50], [22, 100], [78, 100]],
    8: [[22, 0], [78, 0], [50, 25], [22, 50], [78, 50], [50, 75], [22, 100], [78, 100]],
    9: [[22, 0], [78, 0], [22, 33], [78, 33], [50, 50], [22, 67], [78, 67], [22, 100], [78, 100]],
    10: [[22, 0], [78, 0], [50, 17], [22, 33], [78, 33], [22, 67], [78, 67], [50, 83], [22, 100], [78, 100]],
  };
  function pips(rank, s) {
    const n = +rank; if (!PIPS[n]) return '';
    return `<span class="pips">${PIPS[n].map(([x, y]) => `<i style="left:${x}%;top:${y}%"${y > 50 ? ' class="dn"' : ''}>${SYM[s]}</i>`).join('')}</span>`;
  }
  // court cards: an original double-ended portrait (king, queen, knave) in the suit's colours
  const ROBE = { K: ['#b3202d', '#1f4f9e'], Q: ['#1f4f9e', '#b3202d'], J: ['#2a7d4a', '#c9861a'] };
  function half(rank, s, red) {
    const ink = red ? '#c8202f' : '#1b1b1b', [robe, trim] = ROBE[rank], skin = '#f5d6b0', gold = '#e9b730';
    const hair = rank === 'Q' ? '#d9a23a' : rank === 'K' ? '#7a4b25' : '#5a3a1c';
    let head = '';
    if (rank === 'K') head = `<path d="M19 14 L21 4 L25.5 10 L30 2 L34.5 10 L39 4 L41 14 Z" fill="${gold}" stroke="#7a5a10" stroke-width=".7"/><circle cx="30" cy="9" r="1.6" fill="${ink}"/><circle cx="23" cy="11" r="1" fill="#2a7d4a"/><circle cx="37" cy="11" r="1" fill="#2a7d4a"/>`;
    if (rank === 'Q') head = `<path d="M21 14 Q30 6 39 14 L37 9 L33.5 12 L30 6.5 L26.5 12 L23 9 Z" fill="${gold}" stroke="#7a5a10" stroke-width=".6"/><circle cx="30" cy="9.5" r="1.3" fill="${ink}"/>`;
    if (rank === 'J') head = `<path d="M18 15 Q19 6 30 6 Q41 6 41 14 Z" fill="${trim}" stroke="#4a2c0c" stroke-width=".6"/><path d="M38 9 Q48 2 50 9 Q44 7 40 12 Z" fill="#fff" stroke="#999" stroke-width=".4"/>`;
    const beard = rank === 'K' ? `<path d="M23.5 24 Q30 36 36.5 24 Q34 28 30 28 Q26 28 23.5 24 Z" fill="${hair}"/>` : '';
    const locks = rank === 'Q' ? `<path d="M22 15 Q19 26 21.5 33 L24 31 Q22.5 24 24 17 Z M38 15 Q41 26 38.5 33 L36 31 Q37.5 24 36 17 Z" fill="${hair}"/>` : rank === 'J' ? `<path d="M22.5 15 Q21.5 22 23 25 L24.5 17 Z M37.5 15 Q38.5 22 37 25 L35.5 17 Z" fill="${hair}"/>` : '';
    const prop = rank === 'K' ? `<path d="M47 46 L47 16 M44 20 L50 20" stroke="#8a8f99" stroke-width="1.6"/><path d="M47 13 L45.6 16 L48.4 16 Z" fill="#8a8f99"/>`
      : rank === 'Q' ? `<path d="M13 46 L13 30" stroke="#2a7d4a" stroke-width="1.1"/><circle cx="13" cy="27" r="3" fill="${red ? '#e0505c' : '#e08a3a'}"/><circle cx="13" cy="27" r="1.1" fill="${gold}"/>`
      : `<path d="M48 46 L48 14" stroke="#7a4b25" stroke-width="1.6"/><path d="M48 12 L45 18 L51 18 Z" fill="#8a8f99"/>`;
    return `<path d="M8 46 Q10 33 20 30 L30 34 L40 30 Q50 33 52 46 Z" fill="${robe}"/>
      <path d="M20 30 L30 34 L40 30 L37 46 L23 46 Z" fill="${trim}" opacity=".9"/><path d="M20 30 L30 34 L40 30" fill="none" stroke="${gold}" stroke-width="1.4"/>
      <text x="30" y="44" font-size="9" text-anchor="middle" fill="${red ? '#fff' : '#fff'}" font-family="serif">${SYM[s]}</text>
      ${locks}<ellipse cx="30" cy="21" rx="6.8" ry="8" fill="${skin}" stroke="#c69a6a" stroke-width=".4"/>
      <circle cx="27.4" cy="20" r=".8" fill="#222"/><circle cx="32.6" cy="20" r=".8" fill="#222"/><path d="M27.5 24.5 Q30 26.3 32.5 24.5" fill="none" stroke="#a4453a" stroke-width=".7"/>
      ${rank === 'Q' ? '<circle cx="26" cy="23" r="1.2" fill="#f2a0a0" opacity=".6"/><circle cx="34" cy="23" r="1.2" fill="#f2a0a0" opacity=".6"/>' : ''}
      ${beard}${head}${prop}`;
  }
  function court(rank, s, red) {
    const ink = red ? '#c8202f' : '#1b1b1b', h = half(rank, s, red);
    return `<svg class="court" viewBox="0 0 60 92" preserveAspectRatio="none"><rect x="1" y="1" width="58" height="90" rx="3" fill="#fbf3df" stroke="${ink}" stroke-width="1.2"/>
      <g>${h}</g><g transform="rotate(180 30 46)">${h}</g><path d="M4 46 H56" stroke="${ink}" stroke-width=".6" opacity=".5"/>
      <text x="6" y="11" font-size="9" fill="${ink}" font-family="serif">${SYM[s]}</text><text x="54" y="87" font-size="9" fill="${ink}" font-family="serif" text-anchor="middle" transform="rotate(180 54 84)">${SYM[s]}</text></svg>`;
  }
  const jester = `<svg class="court" viewBox="0 0 60 92"><rect x="1" y="1" width="58" height="90" rx="3" fill="#f6efff" stroke="#6b2fb3" stroke-width="1.2"/>
    <path d="M30 40 L14 16 Q10 12 8 17 L18 42 Z" fill="#d7263d"/><path d="M30 40 L30 10 Q30 5 34 9 L34 40 Z" fill="#1b6fd1"/><path d="M30 40 L46 16 Q50 12 52 17 L42 42 Z" fill="#2a9d3a"/>
    <circle cx="8" cy="16" r="2.6" fill="#f5c542"/><circle cx="32" cy="8" r="2.6" fill="#f5c542"/><circle cx="52" cy="16" r="2.6" fill="#f5c542"/>
    <path d="M18 40 Q30 44 42 40 L41 45 Q30 49 19 45 Z" fill="#f5c542"/>
    <ellipse cx="30" cy="55" rx="10" ry="11" fill="#f5d6b0"/><circle cx="26" cy="53" r="1.2" fill="#222"/><circle cx="34" cy="53" r="1.2" fill="#222"/>
    <path d="M24 59 Q30 65 36 59" fill="none" stroke="#a4453a" stroke-width="1.3"/><circle cx="23" cy="58" r="2" fill="#f2a0a0" opacity=".6"/><circle cx="37" cy="58" r="2" fill="#f2a0a0" opacity=".6"/>
    <path d="M16 72 L22 66 L26 72 L30 66 L34 72 L38 66 L44 72 L44 76 L16 76 Z" fill="#6b2fb3"/>
    <text x="30" y="88" font-size="8" text-anchor="middle" fill="#6b2fb3" font-family="sans-serif" font-weight="900" letter-spacing="1">JOKER</text></svg>`;
  // the back: deep red with a gold lattice, white border and a moon medallion (matches the Rummy Night logo)
  const backSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none">
    <defs><pattern id="l" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#9c1426"/><path d="M0 0H10M0 0V10" stroke="#d9a63a" stroke-width="1" opacity=".55"/><circle cx="5" cy="5" r="1.1" fill="#f1cf6a" opacity=".7"/></pattern>
    <radialGradient id="g" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient></defs>
    <rect width="100" height="140" fill="#7d0f1e"/><rect x="5" y="5" width="90" height="130" rx="6" fill="url(#l)" stroke="#e9c15a" stroke-width="1.6"/>
    <rect x="9" y="9" width="82" height="122" rx="4" fill="none" stroke="#e9c15a" stroke-width=".6" opacity=".7"/>
    <circle cx="50" cy="70" r="20" fill="#14204a" stroke="#e9c15a" stroke-width="2"/><circle cx="50" cy="70" r="16.5" fill="none" stroke="#e9c15a" stroke-width=".6"/>
    <path d="M55 58 A13 13 0 1 0 55 82 A10 10 0 1 1 55 58 Z" fill="#f5d36b"/><circle cx="58" cy="64" r="1.4" fill="#fff"/><circle cx="61" cy="73" r="1" fill="#fff"/><circle cx="56" cy="78" r=".8" fill="#fff"/>
    <rect width="100" height="140" fill="url(#g)"/></svg>`;
  const backURL = 'url("data:image/svg+xml,' + encodeURIComponent(backSVG.replace(/\s+/g, ' ')) + '")';
  document.documentElement.style.setProperty('--cardback', backURL);
  // felt texture (fine fibre noise), drawn once by the browser
  const felt = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/></filter><rect width="220" height="220" filter="url(#n)"/></svg>`;
  document.documentElement.style.setProperty('--feltgrain', 'url("data:image/svg+xml,' + encodeURIComponent(felt) + '")');

  // middle of a card face: pips for numbers, a portrait for J/Q/K, a big ornate suit for aces
  function middle(rank, s, red) {
    if (rank === 'J' || rank === 'Q' || rank === 'K') return `<span class="mid face">${court(rank, s, red)}</span>`;
    if (rank === 'A') return `<span class="mid ace"><i>${SYM[s]}</i></span>`;
    return `<span class="mid num"><b class="one">${SYM[s]}</b>${pips(rank, s)}</span>`;
  }
  // a small stable tilt for a card (so piles look hand-dropped, but don't jiggle on every redraw)
  function tilt(c, max = 5) { let h = 0; for (const ch of String(c)) h = (h * 31 + ch.charCodeAt(0)) | 0; return ((h % 1000) / 1000) * max; }
  window.CardArt = { middle, jester, tilt, SYM };
})();
