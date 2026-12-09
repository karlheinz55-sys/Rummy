// cardfx.js – card-game sounds and animations for index.html (tablet + a little on the phone).
// Works by comparing each new room snapshot with the previous one, so the game logic needs no changes.
// Sounds come from the shared fx.js (tablet only, after the first tap, mute button bottom-left).
// index.html calls: CFX.before() just before the tablet re-renders, CFX.table(room, h) after
// (h = {cardHTML, isLocal, isBot, nameOf}), CFX.phone(room, pid) after the phone renders,
// and CFX.wait() = ms the bots should still hold off so everyone can follow the cards.
const STYLE = `
#cfx-layer{position:fixed;inset:0;pointer-events:none;z-index:55;overflow:hidden}
#cfx-layer .card{position:fixed;margin:0!important;box-shadow:0 8px 18px rgba(0,0,0,.45)}
.cfx-pop{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);font-family:Fredoka,Nunito,system-ui,sans-serif;font-size:min(8vw,64px);font-weight:900;color:#f5c542;text-shadow:0 4px 0 #6b4a2b,0 8px 24px rgba(0,0,0,.6);white-space:nowrap;text-align:center}
.cfx-tag{position:fixed;transform:translate(-50%,-50%);font-weight:900;font-size:22px;color:#fff;background:#2a9d3a;border:3px solid #fff;border-radius:14px;padding:4px 12px;box-shadow:0 6px 16px rgba(0,0,0,.4);white-space:nowrap}
.cfx-conf{position:fixed;top:-20px;width:10px;height:16px;border-radius:2px}
.pchip.cfx-turn{animation:cfxTurn .7s ease-out}
@keyframes cfxTurn{0%{transform:scale(1)}35%{transform:scale(1.1)}100%{transform:scale(1)}}
.pchip.cfx-win{animation:cfxWin 1.2s ease-in-out infinite;border-color:#f5c542}
@keyframes cfxWin{50%{transform:translateY(-6px) scale(1.05);box-shadow:0 0 24px #f5c542}}
.banner.cfx-banner{animation:cfxBounce .9s cubic-bezier(.2,1.6,.4,1)}
@keyframes cfxBounce{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}
.meld.cfx-good{animation:cfxGood 1s ease-out}
@keyframes cfxGood{0%{box-shadow:0 0 0 0 rgba(80,230,120,.9);background:rgba(80,230,120,.35)}100%{box-shadow:0 0 0 18px rgba(80,230,120,0)}}
.phone .hand .card.cfx-new,.tabhand .hand .card.cfx-new{animation:cfxNew .8s cubic-bezier(.2,1.4,.4,1)}
@keyframes cfxNew{0%{transform:translateY(-70px) scale(1.3) rotate(-10deg);opacity:0}45%{opacity:1}100%{transform:none}}
`;
let layer = null, prev = null, phonePrev = null, busyUntil = 0, lastRects = new Map();
const sfx = (name, at = 0) => { const go = () => { try { const F = globalThis.FX; if (F && F.play) F.play(name); } catch {} }; at > 0 ? setTimeout(go, at) : go(); };
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
const busy = ms => { busyUntil = Math.max(busyUntil, Date.now() + ms); };
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = s => (window.CSS && CSS.escape) ? CSS.escape(s) : s;
const center = rc => rc ? { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 } : { x: innerWidth / 2, y: 80 };

function setup() {
  if (layer) return;
  const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
  layer = document.createElement('div'); layer.id = 'cfx-layer'; document.body.appendChild(layer);
}

// where every card is: S stock, D discard, M meld, H:<player> hand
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
    top: (r.discard || [])[(r.discard || []).length - 1], melds: (r.melds || []).length,
    books: Object.fromEntries((r.order || []).map(p => [p, ((r.books || {})[p] || []).length])),
    hands: Object.fromEntries((r.order || []).map(p => [p, ((r.hands || {})[p] || []).length])),
  };
}

// remember where each visible card was drawn, just before the tablet re-renders
function before() {
  lastRects = new Map();
  if (!layer) return;
  document.querySelectorAll('#app [data-cid]').forEach(el => lastRects.set(el.dataset.cid, el.getBoundingClientRect()));
}

const chipEl = (r, p) => document.querySelectorAll('.players .pchip')[(r.order || []).indexOf(p)];
const cardRect = sel => { const el = document.querySelector(sel); return el && (el.querySelector('.card') || el).getBoundingClientRect(); };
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

// a loose card flying across the table (face up, or face down if html is null)
function flyCard(html, from, to, { delay = 0, ms = 520, spin = 0, fade = true, size = 70 } = {}) {
  const box = document.createElement('div'); box.innerHTML = html || '<div class="card back"></div>';
  const el = box.firstElementChild; el.style.setProperty('--w', size + 'px');
  el.style.left = (from.x - size / 2) + 'px'; el.style.top = (from.y - size * .7) + 'px'; layer.appendChild(el);
  const dx = to.x - from.x, dy = to.y - from.y;
  const a = el.animate([
    { transform: 'translate(0,0) scale(.9) rotate(0)', opacity: 0 },
    { transform: `translate(${dx * .5}px,${dy * .5 - 60}px) scale(1.1) rotate(${spin / 2}deg)`, opacity: 1, offset: .45 },
    { transform: `translate(${dx}px,${dy}px) scale(${fade ? .55 : 1}) rotate(${spin}deg)`, opacity: fade ? .15 : 1 }],
    { duration: ms, delay, easing: 'ease-in-out', fill: 'both' });
  a.onfinish = () => el.remove();
}
// a card that is already drawn in its new place glides there from where it came from
function glideIn(el, from, { delay = 0, ms = 480 } = {}) {
  const rc = el.getBoundingClientRect(), dx = from.x - (rc.left + rc.width / 2), dy = from.y - (rc.top + rc.height / 2);
  el.animate([
    { transform: `translate(${dx}px,${dy}px) scale(.8) rotate(-14deg)`, opacity: .2 },
    { transform: `translate(${dx * .45}px,${dy * .45 - 40}px) scale(1.15) rotate(6deg)`, opacity: 1, offset: .55 },
    { transform: 'none', opacity: 1 }], { duration: ms, delay, easing: 'ease-out', fill: 'backwards' });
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
      { transform: `translate(${dx * .6}px,${up}px) rotate(${360 * Math.random()}deg)`, opacity: 1, offset: origin ? .35 : .1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${720 + 360 * Math.random()}deg)`, opacity: origin ? 0 : .9 }],
      { duration: 1800 + Math.random() * 1800, delay: Math.random() * (origin ? 150 : 900), easing: 'cubic-bezier(.25,.6,.5,1)', fill: 'both' });
    a.onfinish = () => el.remove();
  }
}
function bigText(html, ms = 1800) {
  const el = document.createElement('div'); el.className = 'cfx-pop'; el.innerHTML = html; layer.appendChild(el);
  const a = el.animate([
    { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
    { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: .2 },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .75 },
    { transform: 'translate(-50%,-70%) scale(1)', opacity: 0 }], { duration: ms, easing: 'ease-out' });
  a.onfinish = () => el.remove();
}
function tag(html, at, ms = 1500) {
  const el = document.createElement('div'); el.className = 'cfx-tag'; el.innerHTML = html;
  el.style.left = at.x + 'px'; el.style.top = at.y + 'px'; layer.appendChild(el);
  const a = el.animate([{ transform: 'translate(-50%,-30%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.1)', opacity: 1, offset: .25 },
    { transform: 'translate(-50%,-160%) scale(1)', opacity: 0 }], { duration: ms, easing: 'ease-out' });
  a.onfinish = () => el.remove();
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// New round: riffle, then cards fly round the table to every player
function dealAnim(r, h, now) {
  const anim = !reduced(), stock = center(zoneRect(r, 'S', h)), order = r.order || [];
  sfx('riffle');
  const per = Math.min(Math.max(...order.map(p => now.hands[p] || 0), 0), 7), total = per * order.length;
  const gap = total ? Math.min(110, 1700 / total) : 0, start = 650;
  if (anim) for (let k = 0; k < total; k++) {
    const p = order[k % order.length], to = center(zoneRect(r, 'H:' + p, h));
    flyCard(null, stock, to, { delay: start + k * gap, ms: 420, spin: 180, size: 54 });
  }
  for (let k = 0; k < total; k += 2) sfx('flick', start + k * gap + 300);
  const end = start + total * gap + 400;
  // the first discard turns over
  const top = now.top && document.querySelector(`[data-act="tapDiscard"] [data-cid="${css(now.top)}"]`);
  if (top && anim) top.animate([{ transform: 'rotateY(90deg)', opacity: 0 }, { transform: 'rotateY(90deg)', opacity: 1, offset: .01 }, { transform: 'none', opacity: 1 }],
    { duration: 320, delay: end, fill: 'backwards' });
  if (top) sfx('slap', end + 200);
  if (anim) document.querySelectorAll('.tabhand .hand .card').forEach((el, i) =>
    el.animate([{ transform: 'translateY(-60px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: start + i * 70, fill: 'backwards' }));
  busy(end + 500);
}

// Tablet: animate and sound out what changed since the last snapshot
function table(r, h) {
  setup();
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
    const d = k++ * 120, old = lastRects.get(m.c);
    const src = old && !m.from.startsWith('H:') || old && h.isLocal(r, m.from.slice(2)) ? center(old) : center(zoneRect(r, m.from, h));
    const el = document.querySelector(`#app [data-cid="${css(m.c)}"]`);
    const kind = m.from === 'S' ? 'draw' : m.to === 'D' ? 'discard' : m.to[0] === 'M' ? 'meld' : m.from === 'D' ? 'take' : 'pass';
    if (anim) {
      if (el && el.closest('.meldsbig,[data-act="tapDiscard"],.tabhand')) glideIn(el, src, { delay: d });
      else {
        const faceUp = m.from === 'D' || m.from[0] === 'M';
        flyCard(faceUp ? h.cardHTML(m.c) : null, src, center(zoneRect(r, m.to, h)), { delay: d, spin: faceUp ? 0 : 200, size: 62 });
      }
    }
    if (kind === 'meld') { if (!melded.has(m.to)) { melded.add(m.to); sfx('meld', d + 380); } }
    else sfx(kind === 'discard' ? 'slap' : 'flick', d + (kind === 'discard' ? 400 : 120));
    landed = d + 520;
    if (kind === 'discard' && (r.game === 'eights' && /^8/.test(m.c) || r.game === 'clash' && /^cc.[SFDW4]/.test(m.c))) sfx(/^cc.[D4]/.test(m.c) ? 'zap' : 'magic', d + 600);
  }
  if (moves.length > 14) for (let i = 0; i < Math.min(moves.length - 14, 6); i++) sfx('flick', 14 * 120 + i * 90);
  if (melded.size && anim) setTimeout(() => melded.forEach(z => { const el = document.querySelectorAll('.meldsbig .meld')[+z.slice(1)]; if (el) el.classList.add('cfx-good'); }), landed);
  // 2. Go Fish books
  for (const pl of r.order || []) if ((now.books[pl] || 0) > (p.books[pl] || 0)) {
    const at = center(zoneRect(r, 'H:' + pl, h));
    setTimeout(() => { tag('📚 Book!', at); sfx('coins'); }, landed + 100); landed += 600;
  }
  if (r.game === 'fish' && now.status === 'playing' && now.turn !== p.turn && !moves.length) sfx('splash'); // go fish, pond empty
  // 3. round / game over
  if (now.status !== 'playing' && p.status === 'playing') {
    const lr = r.lastRound || {}, b = document.querySelector('.banner');
    if (b && anim) b.classList.add('cfx-banner');
    if (lr.gin) { sfx('knuckle'); landed = Math.max(landed, 500); }
    setTimeout(() => {
      if (lr.draw) { sfx('lose'); return; }
      const who = h.nameOf(r, lr.winner), over = now.status === 'gameover';
      confetti(over ? 200 : 110);
      bigText(over ? `🏆 ${esc(h.nameOf(r, r.champion))} wins!` : `🎉 ${esc(who)} went out!`, over ? 3000 : 2200);
      sfx(over ? 'fanfare' : 'win');
    }, landed + 100);
    busy(landed + 2600);
  }
  if (now.status === 'gameover' && r.champion) { const w = chipEl(r, r.champion); if (w) w.classList.add('cfx-win'); }
  // 4. next player's turn: the name tag bounces (a soft chime when it's a person)
  if (now.status === 'playing' && now.turn !== p.turn) {
    const el = chipEl(r, now.cur), t = Math.max(landed, 250);
    if (el && anim) setTimeout(() => el.classList.add('cfx-turn'), t);
    if (!h.isBot(r, now.cur)) sfx('turn', t + 120);
  }
  busy(landed + 250);
}

// Phone: new cards drop into the hand (no sound on phones)
function phone(r, pid) {
  setup();
  if (!r || r.status === 'lobby' || !r.hands) { phonePrev = r && r.status === 'lobby' ? { round: null, hand: new Set() } : null; return; }
  const hand = r.hands[pid] || [], p = phonePrev;
  phonePrev = { round: r.round, hand: new Set(hand) };
  if (!p || reduced()) return;
  const fresh = p.round !== r.round ? hand : hand.filter(c => !p.hand.has(c));
  fresh.slice(0, 14).forEach((c, i) => { const el = document.querySelector(`.hand [data-cid="${css(c)}"]`); if (el) { el.style.animationDelay = (p.round !== r.round ? i * 70 : 0) + 'ms'; el.classList.add('cfx-new'); } });
}
const wait = () => Math.max(0, busyUntil - Date.now());

const CFX = { before, table, phone, wait, confetti, buzz };
export default CFX;
