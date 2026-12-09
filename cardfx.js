// cardfx.js – card-game animations and sounds for index.html (tablet + a little on the phone).
// Works by comparing each new room snapshot with the previous one, so the game logic needs no changes.
// Sounds come from fx.js + cardsound.js (tablet only, after the first tap, mute button bottom-left).
// index.html calls: CFX.before() just before the tablet re-renders, CFX.table(room, h) after
// (h = {cardHTML, isLocal, isBot, nameOf}), CFX.phone(room, pid) after the phone renders,
// and CFX.wait() = ms the bots should still hold off so everyone can follow the cards.
const STYLE = `
#cfx-layer{position:fixed;inset:0;pointer-events:none;z-index:55;overflow:hidden}
.cfx-fly{position:fixed;transform-style:preserve-3d;will-change:transform}
.cfx-fly>.card,.cfx-fly>.cfx-face{position:absolute!important;inset:0;margin:0!important;rotate:none!important;translate:none!important}
.cfx-fly .card{width:100%!important;height:100%!important;box-shadow:0 10px 22px rgba(0,0,0,.45)!important;rotate:none!important;translate:none!important;transform:none!important}
.cfx-face{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.cfx-face.f{transform:rotateY(180deg)}
.cfx-pop{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);font-family:Fredoka,Nunito,system-ui,sans-serif;font-size:min(8vw,68px);font-weight:700;white-space:nowrap;text-align:center;
  background:linear-gradient(100deg,#f5c542 0%,#fff6c8 25%,#f5c542 45%,#d99a1a 70%,#f5c542 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 4px 0 #6b4a2b) drop-shadow(0 10px 22px rgba(0,0,0,.6));animation:cfxShine 1.6s linear infinite}
@keyframes cfxShine{to{background-position:-250% 0}}
.cfx-tag{position:fixed;transform:translate(-50%,-50%);font-weight:900;font-size:22px;color:#fff;background:#2a9d3a;border:3px solid #fff;border-radius:14px;padding:4px 12px;box-shadow:0 6px 16px rgba(0,0,0,.4);white-space:nowrap}
.cfx-conf{position:fixed;top:-20px;width:10px;height:16px;border-radius:2px}
.cfx-spot{position:fixed;inset:0;background:radial-gradient(circle at var(--x) var(--y),rgba(255,230,140,0) 0,rgba(255,230,140,0) 80px,rgba(0,0,0,.5) 280px)}
#cfx-layer canvas{position:fixed;inset:0;width:100%;height:100%;transition:opacity .9s}
.pchip.cfx-turn{animation:cfxTurn .7s ease-out}
@keyframes cfxTurn{0%{transform:scale(1)}35%{transform:scale(1.1)}100%{transform:scale(1)}}
.pchip.cfx-win{animation:cfxWin 1.2s ease-in-out infinite;border-color:#f5c542;position:relative}
.pchip.cfx-win::after{content:"👑";position:absolute;top:-22px;left:50%;transform:translateX(-50%);font-size:28px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.5))}
@keyframes cfxWin{50%{transform:translateY(-6px) scale(1.05);box-shadow:0 0 28px #f5c542}}
.banner.cfx-banner{animation:cfxBounce .9s cubic-bezier(.2,1.6,.4,1)}
@keyframes cfxBounce{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}
.meld.cfx-good{animation:cfxGood 1s ease-out}
@keyframes cfxGood{0%{box-shadow:0 0 0 0 rgba(80,230,120,.9);background:rgba(80,230,120,.35)}100%{box-shadow:0 0 0 18px rgba(80,230,120,0)}}
.phone .hand .card.cfx-new{animation:cfxNew .8s cubic-bezier(.2,1.4,.4,1) both}
@keyframes cfxNew{0%{transform:translateY(-90px) scale(1.25) rotateY(180deg);opacity:0}40%{opacity:1}100%{transform:none}}
`;
let layer = null, prev = null, phonePrev = null, busyUntil = 0, lastRects = new Map(), lastHTML = new Map();
// game event → sound in cardsound.js (falls back to the plain fx.js sound if that pack isn't loaded)
const SND = { riffle: 'c_riffle', flick: 'c_slide', deal: 'c_deal', slap: 'c_slap', meld: 'c_meld', coins: 'c_chips', knuckle: 'c_knock', magic: 'c_harp', zap: 'c_whoosh', win: 'c_win', fanfare: 'c_fanfare', lose: 'c_lose', turn: 'c_turn' };
const sfx = (name, at = 0) => { const go = () => { try { const F = globalThis.FX; if (!F || !F.play) return; const n = SND[name] && F.SOUNDS && F.SOUNDS.includes(SND[name]) ? SND[name] : name; F.play(n); } catch {} }; at > 0 ? setTimeout(go, at) : go(); };
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
const busy = ms => { busyUntil = Math.max(busyUntil, Date.now() + ms); };
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = s => (window.CSS && CSS.escape) ? CSS.escape(s) : s;
const center = rc => rc ? { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2, w: rc.width } : { x: innerWidth / 2, y: 80, w: 60 };
const R = Math.random, rr = (a, b) => a + R() * (b - a);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function setup() {
  if (layer) return;
  const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
  layer = document.createElement('div'); layer.id = 'cfx-layer'; document.body.appendChild(layer);
}

// where every card is: S stock, D discard, M<i> meld, H:<player> hand
function where(r) {
  const m = new Map();
  (r.stock || []).forEach(c => m.set(c, 'S'));
  (r.discard || []).forEach(c => m.set(c, 'D'));
  (r.melds || []).forEach((g, i) => (g.cards || []).forEach(c => m.set(c, 'M' + i)));
  (r.order || []).forEach(p => ((r.hands || {})[p] || []).forEach(c => m.set(c, 'H:' + p)));
  return m;
}
function snap(r) {
  return {
    round: r.round, status: r.status, turn: r.turn, cur: (r.order || [])[r.turn], game: r.game, loc: where(r),
    top: (r.discard || [])[(r.discard || []).length - 1],
    books: Object.fromEntries((r.order || []).map(p => [p, ((r.books || {})[p] || []).length])),
    hands: Object.fromEntries((r.order || []).map(p => [p, ((r.hands || {})[p] || []).length])),
  };
}

// remember where each visible card was drawn (and how it looked), just before the tablet re-renders
function before() {
  lastRects = new Map(); lastHTML = new Map();
  if (!layer) return;
  document.querySelectorAll('#app [data-cid]').forEach(el => { lastRects.set(el.dataset.cid, el.getBoundingClientRect()); lastHTML.set(el.dataset.cid, el.outerHTML); });
}

const chipEl = (r, p) => document.querySelectorAll('.players .pchip')[(r.order || []).indexOf(p)];
const cardRect = sel => { const el = document.querySelector(sel); return el && (el.querySelector('.card.top') || el.querySelector('.card') || el).getBoundingClientRect(); };
function zoneRect(r, z, h) {
  if (z === 'S') return cardRect('[data-act="tapStock"]');
  if (z === 'D') return cardRect('[data-act="tapDiscard"]');
  if (z && z[0] === 'M') { const el = document.querySelectorAll('.meldsbig .meld')[+z.slice(1)]; return el && el.getBoundingClientRect(); }
  if (z && z.startsWith('H:')) {
    const p = z.slice(2), th = h.isLocal(r, p) && document.querySelector('.tabhand .hand');
    const el = th || chipEl(r, p); return el && el.getBoundingClientRect();
  }
  return null;
}
const rotOf = el => { try { const v = getComputedStyle(el).rotate; return v && v !== 'none' ? parseFloat(v) || 0 : 0; } catch { return 0; } };
const clean = html => String(html || '').replace(/\sdata-(act|cid|c|i)="[^"]*"/g, '').replace(/\sstyle="[^"]*"/, '').replace(/\s(sel|glow|new|top)(?=[\s"])/g, ' ');

// One card flying along a curved arc: lifted in the middle, turning as it goes, optionally flipping face-up.
// face: html of the face (null = stays face down). to: {x,y,w}. hide: the real card to keep hidden until it lands.
function fly({ face = null, from, to, flip = false, delay = 0, ms = 560, rot0 = rr(-12, 12), rot1 = 0, endScale = 1, fade = false, hide = null, lift = 1 }) {
  const w = Math.max(30, to.w || 60), hgt = w * 1.4;
  const el = document.createElement('div'); el.className = 'cfx-fly';
  el.style.cssText = `left:${to.x - w / 2}px;top:${to.y - hgt / 2}px;width:${w}px;height:${hgt}px;--w:${w}px`;
  const back = `<div class="card back"></div>`;
  el.innerHTML = flip ? `<div class="cfx-face">${back}</div><div class="cfx-face f">${face}</div>` : (face || back);
  el.querySelectorAll('.card').forEach(c => c.style.setProperty('--w', w + 'px'));
  layer.appendChild(el);
  const dx = from.x - to.x, dy = from.y - to.y, dist = Math.hypot(dx, dy), up = (Math.min(240, dist * .32) + 30) * lift;
  const s0 = from.w && to.w ? Math.max(.4, Math.min(1.6, from.w / to.w)) : .8;
  const frames = [];
  for (let k = 0; k <= 14; k++) {
    const t = k / 14, e = ease(t), u = 1 - e;
    // quadratic curve from the source (dx,dy) to here (0,0), bowed upwards
    const x = u * u * dx + 2 * u * e * (dx * .45), y = u * u * dy + 2 * u * e * (Math.min(dy, 0) * .5 - up);
    const sc = (s0 + (endScale - s0) * e) * (1 + .16 * Math.sin(Math.PI * t));
    const rot = rot0 + (rot1 - rot0) * e;
    frames.push({ transform: `translate(${x}px,${y}px) rotate(${rot}deg) rotateY(${flip ? 180 * Math.min(1, Math.max(0, (t - .15) / .7)) : 0}deg) scale(${sc})`, opacity: fade ? (t < .8 ? 1 : 1 - (t - .8) * 4) : 1 });
  }
  if (hide) hide.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + ms, fill: 'none' });
  const a = el.animate(frames, { duration: ms, delay, easing: 'linear', fill: 'both' });
  a.onfinish = () => el.remove();
  return delay + ms;
}

function confetti(n = 140, origin = null) {
  if (reduced()) return;
  const cols = ['#d22b2b', '#1f5fd1', '#e08a00', '#2fae4e', '#f5c542', '#c0187a', '#fff'];
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div'); el.className = 'cfx-conf'; el.style.background = cols[i % cols.length];
    const x0 = origin ? origin.x : Math.random() * innerWidth, y0 = origin ? origin.y : -20;
    el.style.left = x0 + 'px'; el.style.top = y0 + 'px'; layer.appendChild(el);
    const dx = origin ? (Math.random() - .5) * 500 : (Math.random() - .5) * 200, up = origin ? -150 - Math.random() * 250 : 0;
    const dy = origin ? innerHeight * .5 : innerHeight + 40;
    const a = el.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${dx * .6}px,${up}px) rotate(${360 * Math.random()}deg) rotateX(${360 * Math.random()}deg)`, opacity: 1, offset: origin ? .35 : .1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${720 + 360 * Math.random()}deg) rotateX(${720 * Math.random()}deg)`, opacity: origin ? 0 : .9 }],
      { duration: 1800 + Math.random() * 1800, delay: Math.random() * (origin ? 150 : 900), easing: 'cubic-bezier(.25,.6,.5,1)', fill: 'both' });
    a.onfinish = () => el.remove();
  }
}
function bigText(html, ms = 1800) {
  const el = document.createElement('div'); el.className = 'cfx-pop'; el.innerHTML = html; layer.appendChild(el);
  const a = el.animate([
    { transform: 'translate(-50%,-50%) scale(.2) rotate(-8deg)', opacity: 0 },
    { transform: 'translate(-50%,-50%) scale(1.15) rotate(2deg)', opacity: 1, offset: .18 },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .8 },
    { transform: 'translate(-50%,-75%) scale(1)', opacity: 0 }], { duration: ms, easing: 'ease-out' });
  a.onfinish = () => el.remove();
}
function tag(html, at, ms = 1500) {
  const el = document.createElement('div'); el.className = 'cfx-tag'; el.innerHTML = html;
  el.style.left = at.x + 'px'; el.style.top = at.y + 'px'; layer.appendChild(el);
  const a = el.animate([{ transform: 'translate(-50%,-30%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.1)', opacity: 1, offset: .25 },
    { transform: 'translate(-50%,-160%) scale(1)', opacity: 0 }], { duration: ms, easing: 'ease-out' });
  a.onfinish = () => el.remove();
}
function spotlight(at, ms = 2600) {
  if (!at || reduced()) return;
  const el = document.createElement('div'); el.className = 'cfx-spot'; el.style.setProperty('--x', at.x + 'px'); el.style.setProperty('--y', at.y + 'px'); layer.appendChild(el);
  const a = el.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: ms });
  a.onfinish = () => el.remove();
}
// Cards bounce across the table leaving trails (drawn on one canvas, then faded away)
function cascade(n, origins) {
  if (reduced() || !origins.length) return 0;
  const dpr = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight, cv = document.createElement('canvas');
  cv.width = W * dpr; cv.height = H * dpr; layer.appendChild(cv); const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const cw = Math.min(84, W * .08), ch = cw * 1.4, SY = ['♠', '♥', '♦', '♣'], RK = ['A', 'K', 'Q', 'J', '10', '7', '5'];
  const img = (rk, su) => { const c = document.createElement('canvas'); c.width = cw * dpr; c.height = ch * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr);
    const red = su === '♥' || su === '♦', rad = cw * .1;
    x.beginPath(); x.moveTo(rad, 0); x.arcTo(cw, 0, cw, ch, rad); x.arcTo(cw, ch, 0, ch, rad); x.arcTo(0, ch, 0, 0, rad); x.arcTo(0, 0, cw, 0, rad); x.closePath();
    const gr = x.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, '#fffefa'); gr.addColorStop(1, '#efe8d6'); x.fillStyle = gr; x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; x.stroke();
    x.fillStyle = red ? '#c8202f' : '#1b1b1b'; x.font = `bold ${cw * .28}px Georgia,serif`; x.textAlign = 'center'; x.fillText(rk, cw * .18, cw * .3); x.font = `${cw * .22}px serif`; x.fillText(su, cw * .18, cw * .52);
    x.font = `${cw * .62}px serif`; x.fillText(su, cw * .55, ch * .68); return c; };
  const cards = []; let launched = 0, done = false; const t0 = performance.now();
  function frame(now) {
    if (done) return;
    while (launched < n && now - t0 > launched * 230) { const o = origins[launched % origins.length];
      cards.push({ x: o.x - cw / 2, y: o.y - ch / 2, vx: (R() < .5 ? -1 : 1) * rr(3, 7.5), vy: -rr(3, 11), im: img(RK[launched % RK.length], SY[(launched * 3 + 1) % 4]) }); launched++; }
    for (const c of cards) { if (c.out) continue; c.vy += .55; c.x += c.vx; c.y += c.vy;
      if (c.y > H - ch) { c.y = H - ch; c.vy *= -.8; if (Math.abs(c.vy) < 3) c.vy = -rr(6, 9); }
      if (c.x < -cw || c.x > W) c.out = true; else g.drawImage(c.im, c.x, c.y, cw, ch); }
    if ((launched >= n && cards.every(c => c.out)) || now - t0 > 4500) { done = true; cv.style.opacity = 0; setTimeout(() => cv.remove(), 1000); return; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// New round: riffle, then cards spin off the deck round the table; the tablet player's own cards fly into the fan face-up
function dealAnim(r, h, now) {
  const anim = !reduced(), stockRc = zoneRect(r, 'S', h), stock = center(stockRc), order = r.order || [];
  sfx('riffle');
  const per = Math.min(Math.max(0, ...order.map(p => now.hands[p] || 0)), 13), total = per * order.length;
  const gap = total ? Math.min(120, 2000 / total) : 0, start = 1250;
  const mine = [...document.querySelectorAll('.tabhand .hand .card')];
  let localCount = 0, last = start;
  for (let k = 0; k < total; k++) {
    const p = order[k % order.length], d = start + k * gap;
    if ((now.hands[p] || 0) <= Math.floor(k / order.length)) continue;
    if (anim) {
      if (h.isLocal(r, p) && mine[localCount]) {
        const el = mine[localCount++], rc = el.getBoundingClientRect();
        last = fly({ face: clean(el.outerHTML), from: { ...stock, w: rc.width }, to: center(rc), flip: true, delay: d, ms: 520, rot0: rr(-20, 20), rot1: rotOf(el), hide: el, lift: .6 });
      } else last = fly({ from: { ...stock, w: 50 }, to: { ...center(zoneRect(r, 'H:' + p, h)), w: 50 }, delay: d, ms: 440, rot0: 0, rot1: rr(160, 260), endScale: .7, fade: true, lift: .5 });
    }
    if (k % 2 === 0) sfx('deal', d + 120);
  }
  const end = Math.max(last, start + total * gap) + 150;
  // the first discard turns over
  const top = now.top && document.querySelector(`[data-act="tapDiscard"] [data-cid="${css(now.top)}"]`);
  if (top && anim) { const rc = top.getBoundingClientRect(); fly({ face: clean(top.outerHTML), from: center(stockRc), to: center(rc), flip: true, delay: end, ms: 480, rot0: 0, rot1: rotOf(top), hide: top, lift: .4 }); }
  if (top) sfx('slap', end + 420);
  if (anim) document.querySelectorAll('[data-act="tapDiscard"] .under').forEach(el => el.animate([{ opacity: 0 }, { opacity: 0, offset: .9 }, { opacity: 1 }], { duration: end + 400 }));
  busy(end + 700);
}

// Tablet: animate and sound out what changed since the last snapshot
function table(r, h) {
  setup();
  try { globalThis.FX && FX.cardWarm && FX.cardWarm(); } catch {}
  if (!r || r.status === 'lobby') { prev = { lobby: true }; return; }
  const now = snap(r), p = prev; prev = now;
  if (!p) return;                                    // first look at a game already running: nothing to animate
  if (now.status === 'playing' && (p.lobby || p.round !== now.round || p.status !== 'playing')) { dealAnim(r, h, now); return; }
  if (p.lobby) return;
  const anim = !reduced();
  // 1. cards that moved
  const moves = [];
  for (const [c, to] of now.loc) { const from = p.loc.get(c); if (from && from !== to && !(from[0] === 'M' && to[0] === 'M')) moves.push({ c, from, to }); }
  let k = 0, landed = 0; const melded = new Set();
  for (const m of moves.slice(0, 14)) {
    const d = k++ * 130, old = lastRects.get(m.c);
    const fromLocal = m.from.startsWith('H:') && h.isLocal(r, m.from.slice(2)), faceDownSrc = m.from === 'S' || (m.from.startsWith('H:') && !fromLocal);
    const src = old && (fromLocal || !m.from.startsWith('H:')) ? center(old) : center(zoneRect(r, m.from, h));
    if (faceDownSrc && !old) src.w = 56;
    const el = document.querySelector(`#app [data-cid="${css(m.c)}"]`);
    const kind = m.from === 'S' ? 'draw' : m.to === 'D' ? 'discard' : m.to[0] === 'M' ? 'meld' : m.from === 'D' ? 'take' : 'pass';
    let end = d + 560;
    if (anim) {
      if (el && el.closest('.meldsbig,[data-act="tapDiscard"],.tabhand')) {
        const rc = el.getBoundingClientRect();
        end = fly({ face: clean(el.outerHTML), from: src, to: center(rc), flip: faceDownSrc, delay: d, ms: kind === 'discard' ? 520 : 600, rot0: faceDownSrc ? rr(-25, 25) : 0, rot1: rotOf(el), hide: el, lift: kind === 'meld' ? .5 : .8 });
      } else {
        const faceUp = !faceDownSrc, html = faceUp ? clean(lastHTML.get(m.c) || h.cardHTML(m.c)) : null;
        end = fly({ face: html, from: src, to: { ...center(zoneRect(r, m.to, h)), w: 54 }, delay: d, ms: 520, rot0: 0, rot1: faceUp ? rr(-15, 15) : rr(150, 220), endScale: .6, fade: true, lift: .6 });
      }
    }
    if (kind === 'meld') { if (!melded.has(m.to)) { melded.add(m.to); sfx('meld', d + 380); } }
    else if (kind === 'discard') sfx('slap', d + 440);
    else sfx('flick', d + 60);
    landed = Math.max(landed, end);
    if (kind === 'discard' && (r.game === 'eights' && /^8/.test(m.c) || r.game === 'clash' && /^cc.[SFDW4]/.test(m.c))) sfx(/^cc.[D4]/.test(m.c) ? 'zap' : 'magic', d + 620);
  }
  if (moves.length > 14) for (let i = 0; i < Math.min(moves.length - 14, 6); i++) sfx('flick', 14 * 130 + i * 90);
  if (melded.size && anim) setTimeout(() => melded.forEach(z => { const el = document.querySelectorAll('.meldsbig .meld')[+z.slice(1)]; if (el) el.classList.add('cfx-good'); }), landed);
  // 2. Go Fish books
  for (const pl of r.order || []) if ((now.books[pl] || 0) > (p.books[pl] || 0)) {
    const at = center(zoneRect(r, 'H:' + pl, h));
    setTimeout(() => { tag('📚 Book!', at); sfx('coins'); }, landed + 100); landed += 600;
  }
  if (r.game === 'fish' && now.status === 'playing' && now.turn !== p.turn && !moves.length) sfx('splash'); // go fish, pond empty
  // 3. round / game over: spotlight on the winner, bouncing cards, confetti, applause or a fanfare
  if (now.status !== 'playing' && p.status === 'playing') {
    const lr = r.lastRound || {}, b = document.querySelector('.banner'), over = now.status === 'gameover';
    if (b && anim) b.classList.add('cfx-banner');
    if (lr.gin) { sfx('knuckle'); landed = Math.max(landed, 500); }
    if (lr.draw) { setTimeout(() => sfx('lose'), landed + 100); busy(landed + 2200); }
    else {
      const winner = over ? r.champion : lr.winner, chip = chipEl(r, winner), at = chip && center(chip.getBoundingClientRect());
      const origins = [zoneRect(r, 'D', h), zoneRect(r, 'S', h), chip && chip.getBoundingClientRect()].filter(Boolean).map(center);
      setTimeout(() => {
        spotlight(at, over ? 3200 : 2400);
        cascade(over ? 12 : 5, origins);
        confetti(over ? 220 : 100);
        bigText(over ? `🏆 ${esc(h.nameOf(r, r.champion))} wins!` : `🎉 ${esc(h.nameOf(r, lr.winner))} went out!`, over ? 3400 : 2400);
        sfx(over ? 'fanfare' : 'win');
        const c2 = chipEl(r, winner); if (c2) c2.classList.add('cfx-win');
      }, landed + 100);
      busy(landed + (over ? 5000 : 3200));
    }
  } else if (now.status !== 'playing') { const w = chipEl(r, now.status === 'gameover' ? r.champion : (r.lastRound || {}).winner); if (w) w.classList.add('cfx-win'); }
  // 4. next player's turn: the name tag bounces (a soft marimba when it's a person)
  if (now.status === 'playing' && now.turn !== p.turn) {
    const el = chipEl(r, now.cur), t = Math.max(landed, 250);
    if (el && anim) setTimeout(() => el.classList.add('cfx-turn'), t);
    if (!h.isBot(r, now.cur)) sfx('turn', t + 120);
  }
  busy(landed + 250);
}

// Phone: new cards flip and drop into the hand (no sound on phones)
function phone(r, pid) {
  setup();
  if (!r || r.status === 'lobby' || !r.hands) { phonePrev = r && r.status === 'lobby' ? { round: null, hand: new Set() } : null; return; }
  const hand = r.hands[pid] || [], p = phonePrev;
  phonePrev = { round: r.round, hand: new Set(hand) };
  if (!p || reduced()) return;
  const fresh = p.round !== r.round ? hand : hand.filter(c => !p.hand.has(c));
  fresh.slice(0, 14).forEach((c, i) => { const el = document.querySelector(`.hand [data-cid="${css(c)}"]`); if (el) { el.style.animationDelay = (p.round !== r.round ? i * 90 : 0) + 'ms'; el.classList.add('cfx-new'); } });
}
const wait = () => Math.max(0, busyUntil - Date.now());

const CFX = { before, table, phone, wait, confetti, buzz };
export default CFX;
