// Tile Rummy animations and sounds (tablet + phone). Works by comparing each new room
// snapshot with the previous one, so it needs no changes to the game logic.
// board.html calls: TFX.before() just before the tablet re-renders, TFX.table(room) after,
// TFX.phone(room,pid) after the phone renders, TFX.wait() for how long bots should hold off,
// and TFX.tap() for a light tap on the phone rack.
const STYLE = `
#tfx-layer{position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden}
.tfx-back{position:fixed;width:44px;height:58px;border-radius:7px;background:linear-gradient(135deg,#2f7d4f,#1d5a36);border:3px solid #fffaf0;box-shadow:0 6px 14px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;color:#f5c542;font-weight:900;font-size:22px}
.tfx-pop{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);font-size:min(9vw,72px);font-weight:900;color:#f5c542;text-shadow:0 4px 0 #6b4a2b,0 8px 24px rgba(0,0,0,.6);white-space:nowrap;text-align:center}
.tfx-conf{position:fixed;top:-20px;width:10px;height:16px;border-radius:2px}
.tset{transition:border-color .3s,background .3s}
.tset.tfx-good{animation:tfxGood 1s ease-out}
@keyframes tfxGood{0%{box-shadow:0 0 0 0 rgba(80,230,120,.9);background:rgba(80,230,120,.35)}100%{box-shadow:0 0 0 18px rgba(80,230,120,0)}}
.tset.tfx-shake{animation:tfxShake .45s}
@keyframes tfxShake{20%{transform:translateX(-7px)}40%{transform:translateX(7px)}60%{transform:translateX(-5px)}80%{transform:translateX(4px)}}
.pchip.tfx-turn{animation:tfxTurn .7s ease-out}
@keyframes tfxTurn{0%{transform:scale(1)}35%{transform:scale(1.12)}100%{transform:scale(1)}}
.pchip.tfx-win{animation:tfxWin 1.2s ease-in-out infinite;border-color:#f5c542}
@keyframes tfxWin{50%{transform:translateY(-6px) scale(1.06);box-shadow:0 0 24px #f5c542}}
.banner.tfx-banner h2{animation:tfxBounce 1s cubic-bezier(.2,1.6,.4,1)}
@keyframes tfxBounce{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}
.tile[data-t]:active,.rack .tile:active{transform:scale(.9)}
.tile.tsel{animation:tfxLift .25s cubic-bezier(.2,1.8,.4,1)}
@keyframes tfxLift{0%{transform:translateY(0)}100%{transform:translateY(-8px)}}
.rack .tile.tfx-new{animation:tfxNew 1.1s cubic-bezier(.2,1.4,.4,1)}
@keyframes tfxNew{0%{transform:translateY(-90px) scale(1.4) rotate(-12deg);opacity:0}45%{opacity:1}100%{transform:none;box-shadow:0 0 0 3px #f5c542,0 3px 0 #c9b89a}}
`;
let layer = null, prev = null, phonePrev = null, busyUntil = 0, lastRects = new Map();

function setup() {
  if (layer) return;
  const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
  layer = document.createElement('div'); layer.id = 'tfx-layer'; document.body.appendChild(layer);
}
// sounds come from the shared fx.js (tablet only, after the first tap, respects the mute button)
const sfx = name => { try { const F = globalThis.FX; if (F && F.play) F.play(name); } catch {} };
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
const busy = ms => { busyUntil = Math.max(busyUntil, Date.now() + ms); };
const reduced = () => matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const flat = t => (t || []).flat();
const rectOf = el => el && el.getBoundingClientRect();
const center = rc => rc ? { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 } : { x: innerWidth / 2, y: 80 };

function snap(r) {
  const s = r.s || {};
  return {
    round: r.round, status: r.status, turn: r.turn, cur: r.order[r.turn], winner: r.winner,
    pool: (s.pool || []).length, picked: (s.tsel || []).length + Object.values(s.sel || {}).reduce((a, x) => a + (x ? Object.keys(x).length : 0), 0), table: new Set(flat(s.table)),
    opened: Object.keys(s.opened || {}).filter(k => s.opened[k]),
    racks: Object.fromEntries(r.order.map(p => [p, ((s.racks || {})[p] || []).length])),
    bad: new Set([...document.querySelectorAll('.tsets .tset.bad')].map(e => [...e.querySelectorAll('.tile')].map(t => t.dataset.t).sort().join())),
  };
}
const chipEl = (r, p) => document.querySelectorAll('.players .pchip')[r.order.indexOf(p)];

// Remember where every table tile was drawn, just before the tablet re-renders
function before() {
  lastRects = new Map();
  document.querySelectorAll('.tsets .tile[data-t]').forEach(el => lastRects.set(el.dataset.t, el.getBoundingClientRect()));
}

function flyBack(from, to, delay = 0) { // a face-down tile travelling from the pile to a player
  const el = document.createElement('div'); el.className = 'tfx-back'; el.textContent = '?';
  el.style.left = (from.x - 22) + 'px'; el.style.top = (from.y - 29) + 'px'; layer.appendChild(el);
  const dx = to.x - from.x, dy = to.y - from.y;
  const a = el.animate([
    { transform: 'translate(0,0) scale(.6) rotate(0)', opacity: 0 },
    { transform: `translate(${dx * .5}px,${dy * .5 - 120}px) scale(1.3) rotate(200deg)`, opacity: 1, offset: .5 },
    { transform: `translate(${dx}px,${dy}px) scale(.5) rotate(360deg)`, opacity: .2 }],
    { duration: 850, delay, easing: 'ease-in-out', fill: 'both' });
  a.onfinish = () => el.remove();
}

function confetti(n = 140, origin = null) {
  if (reduced()) return;
  const cols = ['#d22b2b', '#1f5fd1', '#e08a00', '#2fae4e', '#f5c542', '#c0187a', '#fff'];
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div'); el.className = 'tfx-conf';
    el.style.background = cols[i % cols.length];
    const x0 = origin ? origin.x : Math.random() * innerWidth, y0 = origin ? origin.y : -20;
    el.style.left = x0 + 'px'; el.style.top = y0 + 'px'; layer.appendChild(el);
    const dx = origin ? (Math.random() - .5) * 500 : (Math.random() - .5) * 200;
    const up = origin ? -150 - Math.random() * 250 : 0;
    const dy = origin ? innerHeight * .5 : innerHeight + 40;
    const a = el.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${dx * .6}px,${up}px) rotate(${360 * Math.random()}deg)`, opacity: 1, offset: origin ? .35 : .1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${720 + 360 * Math.random()}deg)`, opacity: origin ? 0 : .9 }],
      { duration: 1800 + Math.random() * 1800, delay: Math.random() * (origin ? 150 : 900), easing: 'cubic-bezier(.25,.6,.5,1)', fill: 'both' });
    a.onfinish = () => el.remove();
  }
}
function bigText(html, ms = 1600) {
  const el = document.createElement('div'); el.className = 'tfx-pop'; el.innerHTML = html; layer.appendChild(el);
  const a = el.animate([
    { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
    { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: .2 },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .75 },
    { transform: 'translate(-50%,-70%) scale(1)', opacity: 0 }], { duration: ms, easing: 'ease-out' });
  a.onfinish = () => el.remove();
}

// Tablet: animate what changed since the last snapshot
function table(r) {
  setup();
  if (r.game !== 'tiles' || r.status === 'lobby' || !r.s) { prev = r.game === 'tiles' ? { lobby: true } : null; return; }
  const now = snap(r), p = prev; prev = now;
  if (!p || p.lobby || p.round !== now.round) { if (p && now.status === 'playing') { sfx('shuffle'); busy(600); } return; }
  const anim = !reduced();
  // 1. Tiles on the table: slide moved ones, fly new ones in from the player's name tag
  const chip = center(rectOf(chipEl(r, p.cur)));
  let k = 0, landed = 0;
  document.querySelectorAll('.tsets .tile[data-t]').forEach(el => {
    const id = el.dataset.t, old = lastRects.get(id);
    if (!anim) return;
    const rc = el.getBoundingClientRect();
    if (old && p.table.has(id)) {
      const dx = old.left - rc.left, dy = old.top - rc.top;
      if (Math.abs(dx) + Math.abs(dy) > 3) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,.9,.4,1)' });
    } else if (!p.table.has(id)) {
      const dx = chip.x - (rc.left + rc.width / 2), dy = chip.y - (rc.top + rc.height / 2), d = k++ * 90;
      el.animate([
        { transform: `translate(${dx}px,${dy}px) scale(.5) rotate(-25deg)`, opacity: 0 },
        { transform: `translate(${dx * .4}px,${dy * .4 - 60}px) scale(1.25) rotate(8deg)`, opacity: 1, offset: .55 },
        { transform: 'none', opacity: 1 }], { duration: 520, delay: d, easing: 'ease-out', fill: 'backwards' });
      setTimeout(() => sfx('tiledrop'), d + 480); landed = d + 520;
    }
  });
  if (landed) busy(landed + 300);
  // Sets that just came good glow green; a set that just went bad shakes
  document.querySelectorAll('.tsets .tset').forEach(el => {
    const ids = [...el.querySelectorAll('.tile')].map(t => t.dataset.t), key = [...ids].sort().join();
    const fresh = ids.some(id => !p.table.has(id));
    if (el.classList.contains('bad')) { if (!p.bad.has(key) && fresh) { el.classList.add('tfx-shake'); sfx('error'); } }
    else if (fresh && ids.length >= 3) setTimeout(() => el.classList.add('tfx-good'), landed);
  });
  // Picking tiles up (selected on a phone or on the table)
  if (now.picked > p.picked && now.table.size === p.table.size) sfx('tile');
  // 2. Drew from the pile: a face-down tile flies to the player
  if (now.pool < p.pool && now.status === 'playing') {
    const btn = document.querySelector('[data-act="tDraw"]');
    if (anim) flyBack(center(rectOf(btn)), chip);
    sfx('tile'); busy(1000);
  } else if (now.pool === p.pool && now.turn !== p.turn && now.table.size === p.table.size && now.racks[p.cur] === p.racks[p.cur] && now.status === 'playing') {
    sfx('click'); // pile empty, passed
  }
  // 3. Someone opened
  const newly = now.opened.filter(x => !p.opened.includes(x));
  if (newly.length && now.status === 'playing') {
    setTimeout(() => { bigText(`🎉 ${esc(name(r, newly[0]))} opened!`); confetti(50, chip); sfx('coins'); }, landed);
    busy(landed + 1700);
  }
  // 4. New turn: the next player's name tag bounces
  if (now.turn !== p.turn && now.status === 'playing') {
    const el = chipEl(r, now.cur); if (el) setTimeout(() => el.classList.add('tfx-turn'), Math.max(landed, 300));
    setTimeout(() => sfx('turn'), Math.max(landed, 300) + 150);
  }
  // 5. Round won
  if (now.status === 'over' && p.status !== 'over') {
    const b = document.querySelector('.banner'); if (b) b.classList.add('tfx-banner');
    setTimeout(() => { confetti(); bigText(`🏆 ${esc(name(r, r.winner))} wins!`, 2600); sfx('win'); }, landed);
    busy(landed + 3000);
  }
  if (now.status === 'over' && r.winner) { const w = chipEl(r, r.winner); if (w) w.classList.add('tfx-win'); }
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const name = (r, p) => (r.players[p] || {}).name || 'Someone';

// Phone: a new tile drops into the rack; buzz when tiles go down or you win
function phone(r, pid) {
  setup();
  if (r.game !== 'tiles' || r.status === 'lobby' || !r.s || !r.s.racks) { phonePrev = null; return; }
  const rack = r.s.racks[pid] || [], p = phonePrev;
  phonePrev = { round: r.round, rack: new Set(rack), status: r.status, base: r.s.baseR };
  if (!p || p.round !== r.round) return;
  const added = rack.filter(t => !p.rack.has(t)), gone = [...p.rack].filter(t => !rack.includes(t));
  if (added.length && !gone.length) { // drew a tile (or took tiles back)
    added.forEach(id => { const el = document.querySelector(`.rack .tile[data-id="${window.CSS.escape(id)}"]`); if (el) el.classList.add('tfx-new'); });
    sfx('tile'); buzz(40);
  } else if (gone.length && !added.length) { sfx('tiledrop'); buzz([25, 40, 25]); }
  if (r.status === 'over' && p.status !== 'over') {
    if (r.winner === pid) { confetti(); bigText('🏆 You win!', 2600); sfx('win'); buzz([100, 60, 100, 60, 300]); }
    else sfx('lose');
  }
}
function tap() { buzz(12); sfx('click'); }
const wait = () => Math.max(0, busyUntil - Date.now());

const TFX = { before, table, phone, tap, wait, confetti };
export default TFX;
