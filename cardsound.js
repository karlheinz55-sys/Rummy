// cardsound.js – realistic card-table sounds for index.html (tablet only, through fx.js).
// No audio files: each sound is built sample by sample (filtered noise for paper and felt,
// damped resonances for wood and clay chips, plucked strings, a little brass section and applause),
// then played through a small room reverb. Sounds are made once, in a few variations, and reused.
// Registers with fx.js as: c_slap c_slide c_deal c_riffle c_meld c_chips c_knock c_turn c_harp c_whoosh c_win c_fanfare c_lose
(function(){
  const TAU = Math.PI * 2, R = Math.random;
  const rr = (a, b) => a + R() * (b - a);

  /* ---------- tiny DSP toolkit (plain arrays, works in node too) ---------- */
  function biquad(x, type, f, Q, sr, db = 0) {
    const w = TAU * Math.min(f, sr * .45) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * Q), A = Math.pow(10, db / 40);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; } // peaking
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
    const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
    return y;
  }
  const buf = (sec, sr) => new Float32Array(Math.max(1, Math.ceil(sec * sr)));
  function burst(sr, sec, att, tau, amp = 1) { // noise with a fast attack and exponential decay
    const x = buf(sec, sr), a = Math.max(1, att * sr);
    for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] = (R() * 2 - 1) * amp * (i < a ? i / a : Math.exp(-(t - att) / tau)); }
    return x;
  }
  function ring(sr, sec, f, tau, amp = 1, att = .0006) { // damped resonance (wood, clay, tines)
    const x = buf(sec, sr), a = att * sr, ph = R() * TAU;
    for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] = amp * Math.sin(TAU * f * t + ph) * Math.exp(-t / tau) * (i < a ? i / a : 1); }
    return x;
  }
  function mix(dst, src, at, sr, g = 1) { const o = Math.round(at * sr); for (let i = 0; i < src.length && o + i < dst.length; i++) if (o + i >= 0) dst[o + i] += src[i] * g; return dst; }
  function norm(x, peak = .8) { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m; return x; }
  function fade(x, sr, sec = .02) { const n = Math.min(x.length, sec * sr); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; }

  /* ---------- the sounds ---------- */
  // a card landing on felt: papery snap + soft thump of the cloth
  function slap(sr, size = 1) {
    const out = buf(.28, sr);
    mix(out, biquad(biquad(burst(sr, .12, .0008, .011 * size), 'lp', 5200, .6, sr), 'pk', 1100, 1, sr, 5), 0, sr, 1);
    mix(out, biquad(burst(sr, .2, .002, .04 * size, .4), 'bp', rr(520, 700), .8, sr), .001, sr, 1);
    mix(out, biquad(burst(sr, .2, .001, .035, 1.6), 'bp', rr(130, 170), 2.4, sr), 0, sr, 1.2 * size);
    return norm(out, .85);
  }
  // a card sliding off the deck: rough paper friction rising and falling
  function slide(sr, dur = .2, land = .35, centre = 2300) {
    const out = buf(dur + .3, sr), n = Math.round(dur * sr);
    let m = 0; const tex = new Float32Array(n);
    for (let i = 0; i < n; i++) { m += (R() * 2 - 1 - m) * .02; const p = i / n; tex[i] = (R() * 2 - 1) * Math.pow(Math.sin(Math.PI * Math.pow(p, .7)), 1.4) * (.55 + Math.abs(m) * 4); }
    let s = biquad(biquad(tex, 'bp', centre, .55, sr), 'hp', 650, .7, sr);
    mix(out, s, 0, sr, 1);
    if (land) mix(out, slap(sr, .7), dur * .92, sr, land);
    return norm(out, .8);
  }
  // riffle shuffle: two halves fluttering together, a bridge, then the deck squared on the table
  function riffle(sr) {
    const out = buf(1.45, sr), clicks = buf(1.45, sr), N = 52;
    for (let k = 0; k < N; k++) { const p = k / N, t = .04 + .74 * (p + .08 * Math.sin(p * Math.PI)) + rr(-.003, .003);
      mix(clicks, burst(sr, .012, .0003, rr(.0009, .0018), rr(.45, 1)), t, sr, 1); }
    for (let t = .86; t < 1.08; t += rr(.0035, .0055)) mix(clicks, burst(sr, .01, .0003, .0012, rr(.25, .5) * (1 - (t - .86) / .26)), t, sr, 1);
    mix(out, biquad(biquad(clicks, 'bp', 3600, .6, sr), 'pk', 1500, 1, sr, 4), 0, sr, 1);
    const bed = buf(.8, sr); for (let i = 0; i < bed.length; i++) { const p = i / bed.length; bed[i] = (R() * 2 - 1) * Math.sin(Math.PI * p) * .16; }
    mix(out, biquad(bed, 'bp', 1900, .5, sr), .04, sr, 1);
    mix(out, slide(sr, .24, 0, 1700), .84, sr, .35);
    mix(out, slap(sr, 1.3), 1.16, sr, .55); mix(out, slap(sr, 1.1), 1.27, sr, .4);
    return norm(fade(out, sr), .8);
  }
  function deal(sr) { const out = buf(.3, sr); mix(out, slide(sr, rr(.07, .1), 0, 2800), 0, sr, .7); mix(out, slap(sr, .6), .085, sr, .55); return norm(out, .75); }
  function meld(sr) { const out = buf(.55, sr); mix(out, slide(sr, .12, 0, 2000), 0, sr, .5); [0, .075, .16].forEach((t, k) => mix(out, slap(sr, 1 - k * .15), .09 + t, sr, 1 - k * .2)); return norm(out, .85); }
  function whoosh(sr) { const out = buf(.7, sr); mix(out, slide(sr, .36, 0, 900), 0, sr, 1); mix(out, slap(sr, 1.4), .34, sr, .9); return norm(out, .85); }
  // clay poker chips clicking onto a stack
  function chipClick(sr, amp) { const x = buf(.09, sr); for (let j = 0; j < 3; j++) mix(x, ring(sr, .09, rr(2600, 6400), rr(.012, .028), rr(.4, 1)), 0, sr, 1); mix(x, biquad(burst(sr, .01, .0002, .0008), 'hp', 2500, .7, sr), 0, sr, .8); for (let i = 0; i < x.length; i++) x[i] *= amp; return x; }
  function chips(sr, n = 7) { const out = buf(.75, sr); let t = 0; for (let k = 0; k < n; k++) { mix(out, chipClick(sr, rr(.5, 1)), t, sr, 1); t += rr(.035, .085); } return norm(out, .7); }
  // knuckles on the wooden table edge
  function knock(sr) { const out = buf(.55, sr); [0, .19].forEach(t => { mix(out, ring(sr, .3, rr(175, 195), .055, 1), t, sr, 1); mix(out, ring(sr, .2, rr(400, 440), .03, .5), t, sr, 1); mix(out, biquad(burst(sr, .06, .0005, .012), 'bp', 320, 2.5, sr), t, sr, 2.2); }); return norm(out, .85); }
  // soft marimba "your turn"
  function marimba(sr, f, sec = .9) { const x = ring(sr, sec, f, .32, 1, .002); mix(x, ring(sr, sec, f * 3.93, .05, .25, .001), 0, sr, 1); mix(x, ring(sr, sec, f * 9.2, .015, .08, .0005), 0, sr, 1); return x; }
  function turn(sr) { const out = buf(1.1, sr); mix(out, marimba(sr, 659.3), 0, sr, .7); mix(out, marimba(sr, 987.8), .11, sr, .6); return norm(out, .5); }
  // plucked harp string (Karplus–Strong)
  function pluck(sr, f, sec = 1.6) { const N = Math.round(sr / f), x = buf(sec, sr), d = new Float32Array(N); for (let i = 0; i < N; i++) d[i] = R() * 2 - 1;
    let p = 0, last = 0; for (let i = 0; i < x.length; i++) { const nx = (p + 1) % N, v = .996 * .5 * (d[p] + d[nx]); x[i] = d[p]; d[p] = v * .7 + last * .3; last = v; p = nx; } return biquad(x, 'lp', 5000, .7, sr); }
  function harp(sr) { const out = buf(2.2, sr); [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5].forEach((f, k) => mix(out, pluck(sr, f), k * .055, sr, .5 + k * .04)); return norm(fade(out, sr, .3), .7); }
  // electric-piano tine (two-operator FM)
  function epiano(sr, f, sec = 2) { const x = buf(sec, sr); for (let i = 0; i < x.length; i++) { const t = i / sr, I = 1.4 * Math.exp(-t / .22) + .15; x[i] = Math.sin(TAU * f * t + I * Math.sin(TAU * f * t)) * Math.exp(-t / 1.1) * Math.min(1, t / .003); } return x; }
  // applause: hundreds of single claps, each its own colour and place in the room (stereo)
  function applause(sr, sec = 3, dens = 110) {
    const L = buf(sec, sr), Rr = buf(sec, sr), n = Math.round(sec * dens);
    for (let k = 0; k < n; k++) {
      const t = R() * sec, e = Math.min(1, t / .25) * Math.min(1, (sec - t) / (sec * .55)); if (R() > e) continue;
      const len = Math.round(.012 * sr), a = rr(.15, .6), pan = R(), o = Math.round(t * sr), tau = rr(.0025, .0045); let y = 0;
      for (let i = 0; i < len && o + i < L.length; i++) { y += ((R() * 2 - 1) - y) * a; const v = y * Math.exp(-i / sr / tau) * rr(.6, 1); L[o + i] += v * (1 - pan); Rr[o + i] += v * pan; }
    }
    return [biquad(biquad(L, 'hp', 450, .7, sr), 'pk', 1800, .8, sr, 3), biquad(biquad(Rr, 'hp', 450, .7, sr), 'pk', 1800, .8, sr, 3)];
  }
  // a brass voice: band-limited sawtooth through a filter that opens like a player's lips, with a little scoop and vibrato
  function brass(sr, f, sec, { vol = 1, bend = 0, bright = 1 } = {}) {
    const x = buf(sec + .25, sr), det = [1, 1.0035, .9966]; let ph = det.map(() => R());
    let lp1 = 0, lp2 = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / sr, rel = t > sec ? Math.exp(-(t - sec) / .07) : 1;
      const scoop = Math.pow(2, (-35 * Math.exp(-t / .03)) / 1200), vib = 1 + (t > .18 ? .004 * Math.sin(TAU * 5.4 * t) : 0), bnd = bend ? Math.pow(2, bend * Math.max(0, t - sec * .45) / sec / 12) : 1;
      let v = 0;
      for (let k = 0; k < 3; k++) { const fk = f * det[k] * scoop * vib * bnd, dt = fk / sr; ph[k] += dt; if (ph[k] >= 1) ph[k] -= 1; const p = ph[k];
        let s = 2 * p - 1; if (p < dt) { const q = p / dt; s -= q + q - q * q - 1; } else if (p > 1 - dt) { const q = (p - 1) / dt; s -= q * q + q + q + 1; } v += s; }
      const env = Math.min(1, t / .035) * (.75 + .25 * Math.exp(-t / .12)) * rel;
      const cut = (500 + 2600 * bright * Math.min(1, t / .06) * (.7 + .3 * Math.exp(-t / .25))) * (.6 + .4 * env);
      const a = 1 - Math.exp(-TAU * cut / sr); lp1 += (v - lp1) * a; lp2 += (lp1 - lp2) * a;
      x[i] = lp2 * env * vol / 3;
    }
    return x;
  }
  function win(sr) {
    const sec = 3.2, [L, Rr] = applause(sr, sec, 170), chip = chips(sr, 9);
    for (let i = 0; i < L.length; i++) { L[i] *= .5; Rr[i] *= .5; }
    [[523.3, 0], [659.3, .09], [784, .18], [1046.5, .27], [784, .5], [1046.5, .62]].forEach(([f, t], k) => { const e = epiano(sr, f, 1.6); mix(L, e, t, sr, .32); mix(Rr, e, t + .004, sr, .32); });
    mix(L, chip, .25, sr, .35); mix(Rr, chip, .26, sr, .35);
    return [norm(fade(L, sr, .4), .8), norm(fade(Rr, sr, .4), .8)];
  }
  function fanfare(sr) {
    const sec = 4.6, L = buf(sec, sr), Rr = buf(sec, sr);
    const tune = [[392, 0, .15], [523.3, .17, .15], [659.3, .34, .15], [784, .51, .42], [659.3, .96, .13], [784, 1.12, 1.5]];
    tune.forEach(([f, t, d]) => { const b = brass(sr, f, d, { vol: 1, bright: 1.1 }); mix(L, b, t, sr, .55); mix(Rr, b, t + .006, sr, .5); });
    [[261.6, .51, .42], [329.6, .51, .42], [261.6, 1.12, 1.5], [329.6, 1.12, 1.5], [392, 1.12, 1.5], [196, 1.12, 1.5]].forEach(([f, t, d], k) => { const b = brass(sr, f, d, { vol: .8, bright: .7 }); mix(k % 2 ? L : Rr, b, t, sr, .42); mix(k % 2 ? Rr : L, b, t + .01, sr, .25); });
    // timpani roll into a hit, cymbal on the last chord
    const roll = buf(1.1, sr); for (let i = 0; i < roll.length; i++) { const t = i / sr; roll[i] = (R() * 2 - 1) * (.2 + .8 * t / 1.1) * (.6 + .4 * Math.sin(TAU * 17 * t)); }
    const timp = biquad(roll, 'bp', 95, 3, sr); mix(L, timp, 0, sr, 1.6); mix(Rr, timp, 0, sr, 1.6);
    const hit = ring(sr, 1.4, 98, .5, 1, .004); mix(hit, biquad(burst(sr, .4, .002, .08), 'bp', 120, 2, sr), 0, sr, 2); mix(L, hit, 1.12, sr, .7); mix(Rr, hit, 1.12, sr, .7);
    const cym = biquad(burst(sr, 2.4, .003, .75), 'hp', 5200, .6, sr); mix(L, cym, 1.12, sr, .22); mix(Rr, biquad(burst(sr, 2.4, .003, .75), 'hp', 5200, .6, sr), 1.12, sr, .22);
    const [aL, aR] = applause(sr, 3.2, 190); mix(L, aL, 1.3, sr, .3); mix(Rr, aR, 1.3, sr, .3);
    return [norm(fade(L, sr, .5), .85), norm(fade(Rr, sr, .5), .85)];
  }
  function lose(sr) { const out = buf(2.2, sr); [[392, 0, .28], [370, .34, .28], [349.2, .68, .28], [329.6, 1.02, .85]].forEach(([f, t, d], k) => mix(out, brass(sr, f, d, { vol: 1, bright: .55, bend: k === 3 ? -1.2 : 0 }), t, sr, 1)); return norm(fade(out, sr, .2), .6); }

  // name: [maker, variations, volume, reverb send]
  const DEF = {
    c_slap: [sr => slap(sr), 4, .9, .1], c_slide: [sr => slide(sr, rr(.16, .22)), 4, .7, .08], c_deal: [deal, 4, .5, .06],
    c_riffle: [riffle, 2, .85, .1], c_meld: [meld, 3, .8, .1], c_chips: [sr => chips(sr), 3, .7, .15], c_knock: [knock, 2, .9, .12],
    c_turn: [turn, 1, .45, .2], c_harp: [harp, 1, .55, .3], c_whoosh: [whoosh, 2, .8, .12],
    c_win: [win, 1, .75, .22], c_fanfare: [fanfare, 1, .8, .25], c_lose: [lose, 1, .55, .2],
  };
  const GEN = { slap, slide, riffle, deal, meld, whoosh, chips, knock, turn, harp, win, fanfare, lose, applause, brass, DEF };
  if (typeof window === 'undefined') { if (typeof module !== 'undefined') module.exports = GEN; return; }
  window.CardSoundGen = GEN;

  /* ---------- playback through fx.js ---------- */
  const FX = window.FX; if (!FX || !FX.register) return;
  let cache = new Map(), room = null, forCtx = null;
  function toBuffer(ctx, data) { const ch = Array.isArray(data) ? data : [data], b = ctx.createBuffer(ch.length, ch[0].length, ctx.sampleRate); ch.forEach((d, i) => b.copyToChannel(d, i)); return b; }
  function variants(ctx, name) {
    if (forCtx !== ctx) { cache = new Map(); room = null; forCtx = ctx; }
    let v = cache.get(name); if (!v) { v = []; cache.set(name, v); }
    if (v.length < DEF[name][1]) v.push(toBuffer(ctx, DEF[name][0](ctx.sampleRate)));
    return v;
  }
  function reverb(ctx, master) {
    if (room) return room;
    const sr = ctx.sampleRate, n = Math.round(1.5 * sr), ir = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; y += ((R() * 2 - 1) - y) * (.9 - .7 * Math.min(1, t / 1.2)); d[i] = y * Math.exp(-t / .32) * (i < sr * .008 ? 0 : 1); } }
    const conv = ctx.createConvolver(); conv.buffer = ir; const g = ctx.createGain(); g.gain.value = 1; conv.connect(g); g.connect(master);
    return room = conv;
  }
  Object.keys(DEF).forEach(name => FX.register(name, (ctx, master) => {
    const v = variants(ctx, name), b = v[Math.floor(R() * v.length)], [, , vol, wet] = DEF[name];
    const src = ctx.createBufferSource(); src.buffer = b; if (b.duration < 1) src.playbackRate.value = rr(.95, 1.05);
    const g = ctx.createGain(); g.gain.value = vol; src.connect(g); g.connect(master);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(reverb(ctx, master)); }
    src.start();
  }));
  // build the big ones in quiet moments so the first win doesn't stutter
  FX.cardWarm = function () {
    if (FX.cardWarm.done) return; FX.cardWarm.done = true;
    const names = ['c_riffle', 'c_slap', 'c_slide', 'c_deal', 'c_meld', 'c_win', 'c_fanfare', 'c_chips', 'c_turn'];
    const step = () => { const n = names.shift(); if (!n) return; try { const ctx = FX.ctx && FX.ctx(); if (ctx) variants(ctx, n); else names.unshift(n); } catch {} setTimeout(() => (window.requestIdleCallback || setTimeout)(step), 200); };
    setTimeout(step, 400);
  };
})();
