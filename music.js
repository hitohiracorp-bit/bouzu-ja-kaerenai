/* オリジナルの演歌「一本綱」。ヨナ抜き短音階（ラシドミファ）。曲も音色もこのゲームのために作ったもの */
(function (root) {
'use strict';
const N = { A3: 57, B3: 59, C4: 60, E4: 64, F4: 65, A4: 69, B4: 71, C5: 72, E5: 76, F5: 77, A5: 81, G4: 67, D5: 74, G5: 79, C6: 84 }, MJ = [48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], SC = [52, 53, 57, 59, 60, 64, 65, 69, 71, 72, 76, 77, 81, 83, 84], hz = m => 440 * Math.pow(2, (m - 69 + root.MUSIC.up) / 12);
const P = s => s.split('|').map(b => b.trim().split(/\s+/).map(x => { const [n, l] = x.split(':'); return [n === 'r' ? 0 : N[n], +l]; }));
/* 1小節=8。数字は8分音符いくつぶんか */
const INTRO = P('E5:3 F5:1 E5:2 C5:2|B4:3 C5:1 A4:4|E4:2 A4:2 B4:2 C5:2|B4:6 r:2'), VA = P('E4:2 A4:2 A4:1 B4:1 C5:2|B4:2 A4:1 F4:1 E4:4|A4:2 C5:2 E5:3 C5:1|B4:7 r:1|C5:3 B4:1 A4:2 F4:2|E4:3 F4:1 A4:4|B4:2 C5:1 B4:1 F4:2 E4:2|A4:7 r:1');
const SB = P('E5:4 F5:1 E5:1 C5:2|E5:7 r:1|A5:3 F5:1 E5:2 C5:2|B4:6 r:2|C5:2 E5:2 F5:3 E5:1|C5:2 B4:2 A4:4|F4:2 A4:2 B4:2 C5:1 B4:1|A4:7 r:1');
const CH = { Am: [45, 57, 60, 64], Dm: [50, 57, 62, 65], F: [41, 57, 60, 65], E: [40, 56, 59, 64] }, cs = s => s.split(' ').map(k => CH[k]);
const bars = (mel, ch, part) => mel.map((m, i) => ({ m, c: ch[i], part, i }));
const I = bars(INTRO, cs('Am Am F E'), 'intro'), A = bars(VA, cs('Am Am F E F Am E Am'), 'verse'), A2 = bars(VA, cs('Am Am F E F Am E Am'), 'verse2'), S = bars(SB, cs('Am Am Dm E F Am E Am'), 'sabi');
const SONG = { enka: { bpm: 96, bars: [...I, ...A, ...A2, ...S] }, fight: { bpm: 144, bars: [...I, ...S, ...I, ...A2] } };
/* 大漁モードの曲「どんと大漁」。ヨナ抜き長音階（ドレミソラ）、はねる拍の はやい演歌。これも このゲームのための 新しい曲 */
const FAN = P('G5:1 r:1 G5:1 A5:1 G5:2 E5:2|D5:2 E5:2 G5:4'), SB2 = P('G4:1 A4:1 C5:2 C5:1 D5:1 E5:2|G5:3 E5:1 D5:4|E5:2 G5:1 E5:1 D5:2 C5:2|A4:6 r:2|C5:2 A4:1 C5:1 D5:2 E5:2|G5:2 A5:2 G5:1 E5:1 D5:2|E5:1 D5:1 C5:2 A4:2 D5:2|C5:6 r:2'), TAG = P('C5:1 D5:1 E5:1 G5:1 A5:2 G5:2|G5:2 E5:2 C5:4'), VB = P('A4:2 A4:1 G4:1 A4:2 C5:2|D5:3 C5:1 A4:4|G4:2 A4:1 C5:1 D5:2 E5:2|D5:6 r:2|E5:2 E5:1 D5:1 C5:2 A4:2|C5:2 D5:1 C5:1 A4:2 G4:2|A4:2 C5:2 D5:2 E5:1 D5:1|G5:6 r:2');
Object.assign(CH, { C: [48, 60, 64, 67], G: [43, 59, 62, 67], F2: [41, 60, 65, 69], A2: [45, 60, 64, 69], D2: [50, 57, 62, 65] }); const two = s => s.split(' ').map(k => k.split('/').map(x => CH[x])), bars2 = (mel, ch, part) => mel.map((m, i) => ({ m, c: two(ch)[i], part, i }));
SONG.tairyo = { bpm: 160, bars: [...bars2(FAN, 'C G', 'fan'), ...bars2(SB2, 'C C/G C A2 F2 C F2/G C', 'sabi'), ...bars2(TAG, 'F2/G C', 'fan'), ...bars2(VB, 'A2 D2 C G A2 F2 F2/G G', 'verse')] };
function kit(ac, out, nb) {
  const env = (t, a, d, v) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d - .09)); g.gain.linearRampToValueAtTime(.0001, t + d); g.connect(out); return g; };
  const osc = (ty, f, t, d, to, det = 0) => { const o = ac.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(to); o.start(t); o.stop(t + d + .03); return o; };
  const filt = (ty, f, q, to) => { const b = ac.createBiquadFilter(); b.type = ty; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const hiss = (t, d, f, q, v, ty = 'bandpass') => { const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = nb; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(filt(ty, f, q, g)); g.connect(out); n.start(t, (t * 7) % .9); n.stop(t + d + .02); };
  return {
    /* 歌のかわりの笛と声の中間の音。こぶしと、あとから深くなるゆれ */
    sing(m, t, d, v, e, SC0 = SC) { const g = env(t, .05, d, v), mix = ac.createGain(); mix.connect(g); const f1 = filt('bandpass', 760, 2.2, mix), f2 = filt('bandpass', 1250, 3, mix), lo = filt('lowpass', 900, .5, mix), o = ac.createOscillator(), f = hz(m); o.type = 'sawtooth'; const i = SC0.indexOf(m), up = hz(SC0[i + 1] || m), dn = hz(SC0[i - 1] || m), q = o.frequency; q.setValueAtTime(d > e * 1.5 ? dn : f, t); q.linearRampToValueAtTime(f, t + .07); if (d > e * 3.5) { const k = t + d * .42; q.setValueAtTime(f, k); q.linearRampToValueAtTime(up, k + .06); q.setValueAtTime(up, k + .1); q.linearRampToValueAtTime(f, k + .17); } const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.7; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(d > e * 1.5 ? f * .022 : 0, t + Math.min(d, .55)); l.connect(lg); lg.connect(q); o.connect(f1); o.connect(f2); o.connect(lo); o.start(t); l.start(t); o.stop(t + d + .03); l.stop(t + d + .03); },
    brass(m, t, d, v) { const g = env(t, .03, d, v), b = filt('lowpass', 900, .8, g); b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(2600, t + .07); b.frequency.linearRampToValueAtTime(1500, t + d); osc('sawtooth', hz(m), t, d, b, -7); osc('sawtooth', hz(m), t, d, b, 7); },
    pad(ns, t, d, v) { const g = env(t, .18, d, v), b = filt('lowpass', 1300, .4, g); ns.forEach((m, i) => osc('sawtooth', hz(m + 12), t, d, b, i * 5 - 5)); },
    bass(m, t, d, v) { const g = env(t, .012, d, v); osc('triangle', hz(m), t, d, g); },
    pluck(m, t, v) { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); g.connect(out); osc('sawtooth', hz(m), t, .28, filt('bandpass', 1700, 1.1, g)); hiss(t, .02, 2600, 2, v * .8); },
    don(t, v) { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .36); g.connect(out); const o = osc('sine', 125, t, .36, g); o.frequency.exponentialRampToValueAtTime(46, t + .2); hiss(t, .07, 260, .8, v * .5, 'lowpass'); }, ka: (t, v) => hiss(t, .045, 2100, 4, v), hat: (t, v) => hiss(t, .035, 7000, 1, v, 'highpass'), snare: (t, v) => { hiss(t, .14, 1900, .7, v); },
    /* 祭りの鉦と、みんなの「ハッ」というかけ声 */
    kane(t, v) { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .11); g.connect(out); osc('square', 2490, t, .11, g); osc('square', 3710, t, .11, g); },
    hey(t, v) { const g = env(t, .015, .2, v), a = filt('bandpass', 850, 3, g), b = filt('bandpass', 1350, 4, g); hiss(t, .05, 1500, .8, v * .35); [215, 228, 290, 322].forEach((f, i) => { for (const q of [a, b]) osc('sawtooth', f, t + i * .004, .2, q).frequency.exponentialRampToValueAtTime(f * .82, t + .2); }); },
  };
}
/* 1小節ぶんを予約する。lead: 主旋律の大きさ */
function bar2(K, b, t, e) {
  /* はねる拍：うらの8分音符を すこし おくらせる */
  const at = p => t + (p % 2 === 1 ? p + .22 : p) * e, fan = b.part === 'fan', sb = b.part === 'sabi', ch = i => b.c[i < 4 ? 0 : b.c.length - 1]; let p = 0;
  for (const [m, l] of b.m) { if (m) { const s = at(p), d = Math.max(.07, (at(p + l) - s) * .94); if (fan) { K.brass(m, s, d, .13); K.brass(m - 12, s, d, .08); } else { K.sing(m - 12, s, d, sb ? .4 : .32, e, MJ); if (sb) K.brass(m, s, d, .05); } } p += l; }
  for (const h of [0, 4]) K.pad(ch(h).slice(1), t + h * e, e * 4, .02);
  for (let i = 0; i < 8; i += 2) { const c = ch(i); K.bass(i % 4 ? (c[0] + 7 > 55 ? c[0] - 5 : c[0] + 7) : c[0], at(i), e * 1.5, .24); K.pluck(c[2], at(i + 1), .1); K.pluck(c[3], at(i + 1), .08); }
  K.don(t, .5); K.don(at(3), .26); K.don(at(4), .4); [2, 6].forEach(i => K.snare(at(i), .13)); for (let i = 0; i < 8; i++) K.hat(at(i), i % 2 ? .035 : .02); [0, 2, 3, 4, 6, 7].forEach(i => K.kane(at(i), i % 4 ? .008 : .014));
  const last = b.m[b.m.length - 1]; if (!last[0]) { [6, 7].forEach(i => K.hey(at(i), .3)); const c = ch(4); [0, 1, 2, 3, 4, 5].forEach(i => K.pluck([c[1], c[2], c[3], c[1] + 12, c[3], c[2]][i] + 12, at(2) + i * e * .5, .13)); [3, 5].forEach(i => K.brass(c[3], at(i), e * .7, .07)); } else if (fan) { K.hey(at(4), .2); [5, 6, 7].forEach((i, k) => K.don(at(i), .24 + k * .08)); }
  return e * 8;
}
function bar(K, name, n, t, lead) {
  if (name === 'tairyo') { const g = SONG.tairyo; return bar2(K, g.bars[n % g.bars.length], t, 60 / g.bpm / 2); }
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
