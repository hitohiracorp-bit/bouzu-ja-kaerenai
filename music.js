/* オリジナルの演歌「一本綱」。ヨナ抜き短音階（ラシドミファ）。曲も音色もこのゲームのために作ったもの */
(function (root) {
'use strict';
const N = { A3: 57, B3: 59, C4: 60, E4: 64, F4: 65, A4: 69, B4: 71, C5: 72, E5: 76, F5: 77, A5: 81 }, SC = [52, 53, 57, 59, 60, 64, 65, 69, 71, 72, 76, 77, 81, 83, 84], hz = m => 440 * Math.pow(2, (m - 69 + root.MUSIC.up) / 12);
const P = s => s.split('|').map(b => b.trim().split(/\s+/).map(x => { const [n, l] = x.split(':'); return [n === 'r' ? 0 : N[n], +l]; }));
/* 1小節=8。数字は8分音符いくつぶんか */
const INTRO = P('E5:3 F5:1 E5:2 C5:2|B4:3 C5:1 A4:4|E4:2 A4:2 B4:2 C5:2|B4:6 r:2'), VA = P('E4:2 A4:2 A4:1 B4:1 C5:2|B4:2 A4:1 F4:1 E4:4|A4:2 C5:2 E5:3 C5:1|B4:7 r:1|C5:3 B4:1 A4:2 F4:2|E4:3 F4:1 A4:4|B4:2 C5:1 B4:1 F4:2 E4:2|A4:7 r:1');
const SB = P('E5:4 F5:1 E5:1 C5:2|E5:7 r:1|A5:3 F5:1 E5:2 C5:2|B4:6 r:2|C5:2 E5:2 F5:3 E5:1|C5:2 B4:2 A4:4|F4:2 A4:2 B4:2 C5:1 B4:1|A4:7 r:1');
const CH = { Am: [45, 57, 60, 64], Dm: [50, 57, 62, 65], F: [41, 57, 60, 65], E: [40, 56, 59, 64] }, cs = s => s.split(' ').map(k => CH[k]);
const bars = (mel, ch, part) => mel.map((m, i) => ({ m, c: ch[i], part, i }));
const I = bars(INTRO, cs('Am Am F E'), 'intro'), A = bars(VA, cs('Am Am F E F Am E Am'), 'verse'), A2 = bars(VA, cs('Am Am F E F Am E Am'), 'verse2'), S = bars(SB, cs('Am Am Dm E F Am E Am'), 'sabi');
const SONG = { enka: { bpm: 96, bars: [...I, ...A, ...A2, ...S] }, fight: { bpm: 144, bars: [...I, ...S, ...I, ...A2] } };
function kit(ac, out, nb) {
  const env = (t, a, d, v) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d - .09)); g.gain.linearRampToValueAtTime(.0001, t + d); g.connect(out); return g; };
  const osc = (ty, f, t, d, to, det = 0) => { const o = ac.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(to); o.start(t); o.stop(t + d + .03); return o; };
  const filt = (ty, f, q, to) => { const b = ac.createBiquadFilter(); b.type = ty; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const hiss = (t, d, f, q, v, ty = 'bandpass') => { const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = nb; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(filt(ty, f, q, g)); g.connect(out); n.start(t, (t * 7) % .9); n.stop(t + d + .02); };
  return {
    /* 歌のかわりの笛と声の中間の音。こぶしと、あとから深くなるゆれ */
    sing(m, t, d, v, e) { const g = env(t, .05, d, v), mix = ac.createGain(); mix.connect(g); const f1 = filt('bandpass', 760, 2.2, mix), f2 = filt('bandpass', 1250, 3, mix), lo = filt('lowpass', 900, .5, mix), o = ac.createOscillator(), f = hz(m); o.type = 'sawtooth'; const i = SC.indexOf(m), up = hz(SC[i + 1] || m), dn = hz(SC[i - 1] || m), q = o.frequency; q.setValueAtTime(d > e * 1.5 ? dn : f, t); q.linearRampToValueAtTime(f, t + .07); if (d > e * 3.5) { const k = t + d * .42; q.setValueAtTime(f, k); q.linearRampToValueAtTime(up, k + .06); q.setValueAtTime(up, k + .1); q.linearRampToValueAtTime(f, k + .17); } const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.7; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(d > e * 1.5 ? f * .022 : 0, t + Math.min(d, .55)); l.connect(lg); lg.connect(q); o.connect(f1); o.connect(f2); o.connect(lo); o.start(t); l.start(t); o.stop(t + d + .03); l.stop(t + d + .03); },
    brass(m, t, d, v) { const g = env(t, .03, d, v), b = filt('lowpass', 900, .8, g); b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(2600, t + .07); b.frequency.linearRampToValueAtTime(1500, t + d); osc('sawtooth', hz(m), t, d, b, -7); osc('sawtooth', hz(m), t, d, b, 7); },
    pad(ns, t, d, v) { const g = env(t, .18, d, v), b = filt('lowpass', 1300, .4, g); ns.forEach((m, i) => osc('sawtooth', hz(m + 12), t, d, b, i * 5 - 5)); },
    bass(m, t, d, v) { const g = env(t, .012, d, v); osc('triangle', hz(m), t, d, g); },
    pluck(m, t, v) { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); g.connect(out); osc('sawtooth', hz(m), t, .28, filt('bandpass', 1700, 1.1, g)); hiss(t, .02, 2600, 2, v * .8); },
    don(t, v) { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .36); g.connect(out); const o = osc('sine', 125, t, .36, g); o.frequency.exponentialRampToValueAtTime(46, t + .2); hiss(t, .07, 260, .8, v * .5, 'lowpass'); }, ka: (t, v) => hiss(t, .045, 2100, 4, v), hat: (t, v) => hiss(t, .035, 7000, 1, v, 'highpass'), snare: (t, v) => { hiss(t, .14, 1900, .7, v); },
  };
}
/* 1小節ぶんを予約する。lead: 主旋律の大きさ */
function bar(K, name, n, t, lead) {
  const sg = SONG[name], b = sg.bars[n % sg.bars.length], e = 60 / sg.bpm / 2 / root.MUSIC.fast, F = name === 'fight', sb = b.part === 'sabi', it = b.part === 'intro'; let p = 0;
  for (const [m, l] of b.m) { if (m) { const at = t + p * e, d = l * e * .96; if (it || F) { K.brass(m, at, d, .12 * lead); K.brass(m - 12, at, d, .07 * lead); } else { K.sing(m - 12, at, d, (sb ? .36 : .27) * lead, e); if (sb) K.brass(m, at, d, .045 * lead); } } p += l; }
  const last = b.m[b.m.length - 1], hold = b.m.find(x => x[1] >= 6), c = b.c; K.pad(c.slice(1), t, e * 8, F ? .018 : .026);
  if (F) { for (let i = 0; i < 8; i++) K.bass(c[0] + (i % 4 === 3 ? 7 : 0), t + i * e, e * .8, .2); [0, 3, 4, 6].forEach((i, k) => K.don(t + i * e, k ? .34 : .5)); [2, 6].forEach(i => K.snare(t + i * e, .14)); for (let i = 1; i < 8; i += 2) K.ka(t + i * e, .09); }
  else { [[0, 3], [3, 1], [4, 3], [7, 1]].forEach(([i, l], k) => K.bass(c[0] + (k === 2 ? 7 : 0), t + i * e, l * e * .92, .22)); K.don(t, it || sb ? .42 : .26); if (it || sb) K.don(t + 3 * e, .22); [2, 6].forEach(i => K.snare(t + i * e, .07)); for (let i = 0; i < 8; i++) K.hat(t + i * e, i % 2 ? .016 : .028); }
  /* のばす音のうしろで、三味線とラッパが合いの手 */
  if (!F && hold) { const up = [c[2], c[3], c[1] + 12, c[2] + 12]; for (let i = 0; i < 6; i++) K.pluck(up[i < 4 ? i : 7 - i] + 0, t + (2 + i * .5) * e, .15); if (b.part !== 'verse') { K.brass(c[3], t + 6 * e, e * .8, .05); K.brass(c[3] + (c[3] === 64 ? 5 : 0), t + 7 * e, e * .8, .05); } } else if (!F) [1, 5].forEach(i => K.pluck(c[2], t + i * e, .07));
  return e * 8;
}
root.MUSIC = { up: 0, fast: 1, kit, bar, SONG };
})(typeof window === 'undefined' ? globalThis : window);
