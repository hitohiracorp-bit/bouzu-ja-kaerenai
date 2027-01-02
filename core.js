/* 海と魚の計算（画面なしで動く） */
(function (root) {
'use strict';
const D = root.DATA, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const T = {
  boatV: 15, engV: 2.2, turn: 1.25, ahead: 27, zoneR: 15, spook: 11, rivalV: 11.5,
  warn: .72, runOut: 7, runOutP: 6, strong: 1, lineUp: .1, slack: 2.2, lineMax: 200, heatT: 92, creep: .17, grip: .3, shockAt: 25, stun: 3.2,
};
const pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- 群れをさがす ---------- */
class Search {
  constructor(trip, up, bonus = 0) {
    this.trip = trip; this.up = up; this.boat = { x: 0, y: 0, a: 0, w: 0, v: 0 }; this.v = T.boatV + up.engine * T.engV; this.fuel = this.fuel0 = trip.fuel + bonus; this.t = 0; this.cool = 0; this.ev = []; this.bait = null;
    this.schools = trip.kgs.map((kg, i) => this.spawn({ kg, i }, [-.55, .5, 1.5][i] + rnd(-.2, .2), 150 + i * 60));
    this.rivals = Array.from({ length: trip.rivals }, (_, i) => ({ x: (i ? -1 : 1) * 190, y: 230 + i * 50, a: Math.PI, hold: 0, busy: 0, i }));
  }
  spawn(s, ang, dist) {
    const b = this.boat; if (ang === undefined) { ang = b.a + rnd(-1.3, 1.3); dist = rnd(120, 190); }
    return Object.assign(s, { x: b.x + Math.sin(ang) * dist, y: b.y + Math.cos(ang) * dist, a: rnd(0, TAU), v: 5 + s.kg / 110, sink: 0, tw: rnd(0, 9) });
  }
  zone(s) { return { x: s.x + Math.sin(s.a) * T.ahead, y: s.y + Math.cos(s.a) * T.ahead }; }
  /* いま頭を取れている群れ */
  lead() { let r = null, m = T.zoneR; for (const s of this.schools) if (!s.sink) { const z = this.zone(s), d = Math.hypot(z.x - this.boat.x, z.y - this.boat.y); if (d < m) { m = d; r = s; } } return r && { s: r, q: 1 - m / T.zoneR }; }
  near() { let r = null, m = 1e9; for (const s of this.schools) if (!s.sink) { const d = Math.hypot(s.x - this.boat.x, s.y - this.boat.y); if (d < m) { m = d; r = s; } } return { s: r, d: m }; }
  /* はじめの案内：いちばん近い群れの前へ、どちらに曲がるか（うしろから乗り上げないように 回りこむ） */
  guide() {
    const b = this.boat; let r = null, m = 1e9; for (const s of this.schools) if (!s.sink) { const z = this.zone(s), d = Math.hypot(z.x - b.x, z.y - b.y); if (d < m) { m = d; r = s; } } if (!r) return null;
    let z = this.zone(r); const sn = Math.sin(r.a), cs = Math.cos(r.a), dx = b.x - r.x, dy = b.y - r.y, al = dx * sn + dy * cs, la = dx * cs - dy * sn; if (al < 12) { const k = la >= 0 ? 1 : -1; z = { x: r.x + cs * 26 * k + sn * 24, y: r.y - sn * 26 * k + cs * 24 }; } return { d: m, e: wrap(Math.atan2(z.x - b.x, z.y - b.y) - b.a) };
  }
  cast() {
    if (this.cool > 0) return null; this.cool = 1.3; const l = this.lead(); if (l) { this.ev.push('bite'); return l; }
    this.fuel -= 2; this.ev.push(this.near().d < 60 ? 'behind' : 'empty'); return null;
  }
  step(dt, steer) {
    const b = this.boat; this.t += dt; this.cool = Math.max(0, this.cool - dt); const f0 = this.fuel; this.fuel -= dt; if (f0 > 25 && this.fuel <= 25) this.ev.push('low'); if (this.fuel <= 0) { this.fuel = 0; this.ev.push('out'); return; }
    b.v += (this.v - b.v) * Math.min(1, dt * 1.2); b.w += (steer * T.turn - b.w) * Math.min(1, dt * 5); b.a = wrap(b.a + b.w * dt); b.x += Math.sin(b.a) * b.v * dt; b.y += Math.cos(b.a) * b.v * dt;
    for (const s of this.schools) {
      if (s.sink) { s.sink -= dt; if (s.sink <= 0) this.spawn(s); continue; }
      s.a = wrap(s.a + Math.sin(this.t * .23 + s.tw) * .13 * dt); s.x += Math.sin(s.a) * s.v * dt; s.y += Math.cos(s.a) * s.v * dt;
      const d = Math.hypot(s.x - b.x, s.y - b.y); if (d < T.spook) { s.sink = 5; this.ev.push('spook'); } else if (d > 330) this.spawn(s);
    }
    for (const r of this.rivals) {
      if (r.busy > 0) { r.busy -= dt; continue; } let t = null, m = 1e9; for (const s of this.schools) if (!s.sink) { const z = this.zone(s), d = Math.hypot(z.x - r.x, z.y - r.y) + (s.kg < 50 ? 200 : 0); if (d < m) { m = d; t = z; t.s = s; } }
      if (!t) continue; const w = wrap(Math.atan2(t.x - r.x, t.y - r.y) - r.a); r.a = wrap(r.a + clamp(w, -.8 * dt, .8 * dt)); const near = Math.hypot(t.x - r.x, t.y - r.y) < 13, v = near ? t.s.v : T.rivalV; r.x += Math.sin(r.a) * v * dt; r.y += Math.cos(r.a) * v * dt;
      r.hold = near ? r.hold + dt : 0; if (r.hold > 2.6) { r.hold = 0; r.busy = 16; t.s.sink = 7; this.ev.push('rivalTake'); }
    }
  }
}

/* ---------- なにが食うか ---------- */
function bite(trip, sc, nth, day) {
  if (sc.kg < 50 || nth >= 2) return 'tuna'; if (day === 0) return nth ? 'tuna' : 'buri';
  if (Math.random() < (sc.kg > 180 ? .68 : .56)) return 'tuna'; return pick(['buri', 'buri', 'shiira', 'same', 'manbo', 'boot']);
}
/* ---------- 糸でたたかう ---------- */
class Fight {
  constructor(kg, up, q = .5, sp = 'tuna') {
    this.sp = sp; this.fx = 0; this.fv = 0; this.ft = rnd(-.5, .5); this.hx = 0; this.off = 0; this.shown = false;
    this.kg = kg; this.up = up; this.p = clamp((kg - 40) / 280, 0, 1); this.L = 74 + 56 * this.p; this.S = 1; this.ten = .4; this.cap = T.strong + up.line * T.lineUp; this.dmg = 0; this.slack = 0; this.slackMax = T.slack + q * 1.2; this.heat = 0; this.t = 0; this.mode = 'run'; this.mt = 1.6; this.next = null; this.warn = 0; this.shocks = 1 + up.shock; this.ring = 0; this.ev = []; this.over = null; this.hold = false; this.vel = 0; this.last = 'run'; this.misses = 0; this.fat = 0; if (sp !== 'tuna') { const o = D.OTHER[sp]; this.L = o.L; this.S = o.S; }
    this.L0 = 0; this.done = {}; this.tired = 0; this.clock = 0; this.act = { k: 'set', t: 0, at: rnd(1.7, 2.5) };
  }
  /* ---- 見せ場：合わせ → 大ジャンプ → 船の下 → 最後の綱引き。見せ場では糸は切れない ---- */
  begin(k) { this.act = { k, t: 0, bad: 0, m: .38, d: this.fx > 0 ? -1 : 1, ok: 0 }; this.done[k] = 1; this.next = null; this.vel = 0; this.fat = 0; this.ev.push('act'); }
  end(res, mode) { const a = this.act; this.act = null; this.slack = 0; this.ev.push(a.k + ':' + res); this.set(mode); if (mode === 'rest') this.mt = 2.3; }
  /* いま何をすればいいか（画面の言葉と自動プレイが使う） */
  get cue() { const a = this.act; if (!a) return ''; return a.k === 'set' ? a.t >= a.at ? 'press' : 'wait' : a.k === 'leap' ? a.t < 2.8 ? 'free' : 'press' : a.k === 'dive' ? 'side' : a.t > 1.5 ? 'mash' : 'wait'; }
  stepAct(dt, hold, press) {
    const a = this.act, p0 = a.t; a.t += dt; const pass = x => p0 < x && a.t >= x, hurt = v => { this.dmg = Math.min(.9, this.dmg + v); }; let tg = .3;
    if (a.k !== 'set') this.heat = Math.min(1, this.heat + dt / T.heatT);
    if (a.k === 'set') {
      tg = a.t > a.at ? .7 : .12; if (pass(.6) || pass(1.15)) this.ev.push('nibble'); if (pass(a.at)) this.ev.push('strike');
      if (press && a.t < a.at) { if (!a.early) this.ev.push('early'); a.early = 1; } else if (a.t >= a.at && (press || (hold && a.t > a.at + .3))) { const g = press && !a.early; if (g) { this.S -= .08; this.slackMax += .8; } this.end(g ? 'good' : 'ok', 'run'); } else if (a.t > a.at + 1.1) { this.slackMax -= .3; this.end('late', 'run'); }
    } else if (a.k === 'leap') {
      if (pass(.8)) this.ev.push('leap'); if (pass(2.8)) this.ev.push('land'); tg = hold ? 1.1 : .2; if (hold && a.t > 1.4 && a.t < 2.65) a.bad += dt;
      if (a.t > 2.65 && a.bad > .45) { if (a.t > 3) { hurt(.28); this.end('bad', 'run'); } } else if (press && a.t > 2.65) a.hit = 1; else if (a.t > 3.7) this.end('late', 'cruise');
      if (this.act && a.hit && a.t >= 2.85) { this.S = Math.max(.05, this.S - .16); this.L -= clamp(this.L * .18, 3, 12); this.end('good', 'rest'); }
    } else if (a.k === 'dive') {
      tg = .8 + .3 * Math.min(1, a.t / 2); this.ft = a.d * .85; a.ok = this.hx * a.d > .5 ? a.ok + dt : 0;
      if (a.ok > .15 && a.t > .9) { this.S = Math.max(.05, this.S - .12); this.L = Math.max(10, this.L - 3); this.end('good', 'rest'); } else if (a.t > 3) { hurt(.28); this.L += 6; this.end('bad', 'run'); }
    } else {
      tg = .9; if (a.t > 1.5) { if (press) { a.m += .09; this.ev.push('pull'); } a.m += ((hold ? .03 : 0) - Math.max(.08, .15 + .05 * this.p + .05 * this.S - .05 * this.tired)) * dt; this.L = 9 - 5 * clamp(a.m, 0, 1); if (a.m >= 1) { this.act = null; this.ev.push('last:good'); this.over = 'near'; } else if (a.m <= 0) { this.tired++; this.L = 20; this.done.last = 0; this.end('bad', 'run'); } }
    }
    this.ten += (tg - this.ten) * Math.min(1, dt * 6);
  }
  /* つぎの見せ場に入るところか */
  stage() {
    const d = this.done, t = this.sp === 'tuna', L = this.L; if (this.ring || this.mode === 'stun' && L > 13.5) return false;
    if (!d.leap && (t ? L < this.L0 * .6 && L > 12 : this.sp === 'shiira' ? L < 34 : this.sp === 'boot' && L < 30)) this.begin('leap'); else if (!d.dive && L < 17 && L > 9 && (t ? this.kg > 95 : this.sp === 'same')) this.begin('dive'); else if (t && !d.last && L <= 9 && this.kg >= 30) this.begin('last'); else return false; return true;
  }
  set(m) { this.mode = m; const S = this.S; this.ft = m === 'run' ? (this.fx > .25 ? -1 : this.fx < -.25 ? 1 : Math.random() < .5 ? -1 : 1) * rnd(.45, .9) : m === 'rush' ? 0 : clamp(this.fx + rnd(-.5, .5), -.8, .8); this.mt = m === 'run' ? rnd(1.7, 2.7) * (.6 + .4 * S) : m === 'rest' ? rnd(1.7, 2.6) + (1 - S) * 1.2 : m === 'rush' ? rnd(1.3, 1.8) : m === 'shake' ? rnd(1.6, 2.2) : rnd(1.3, 2.4); if (m === 'run' || m === 'rush') this.ev.push(m); }
  choose() {
    if (this.sp === 'manbo' || this.sp === 'boot') return 'cruise';
    if (this.mode === 'run') return Math.random() < .5 + .3 * (1 - this.S) ? 'rest' : 'cruise'; if (this.mode === 'rest') return Math.random() < .6 ? 'cruise' : 'run'; if (this.mode === 'rush') return 'cruise';
    const r = Math.random(); return this.t > 12 && r < .2 && this.L > 30 ? 'rush' : r < .36 && this.t > 20 ? 'shake' : r < .36 ? 'rest' : 'run';
  }
  canShock() { return !this.act && this.shocks > 0 && !this.ring && this.mode !== 'stun' && this.L <= T.shockAt; }
  shock() { if (!this.canShock()) return false; this.shocks--; this.ring = .9; this.ev.push('ring'); return true; }
  step(dt, hold, aim = this.fx, press = hold && !this.hold) {
    if (this.over) return; this.clock += dt; if (!this.L0) this.L0 = this.L; if (!this.act) this.t += dt;
    /* 魚は左右にも走る。手を糸の向きに合わせないと、張りが上がって引けない */
    const fs = this.mode === 'run' ? .75 : this.mode === 'stun' ? 0 : .3; this.fx += clamp(this.ft - this.fx, -fs * dt, fs * dt); this.hx += (clamp(aim, -1, 1) - this.hx) * Math.min(1, dt * 9); this.off = Math.max(0, Math.abs(this.fx - this.hx) - T.grip);
    if (this.act) { this.hold = hold; return this.stepAct(dt, hold, press); }
    if (!this.shown && this.L < 26) { this.shown = true; this.ev.push('shown'); } this.hold = hold; const p = this.p, S = this.S;
    if (this.ring) { this.ring -= dt; if (this.ring <= 0) { this.ring = 0; this.mode = 'stun'; this.next = null; this.mt = T.stun; this.S = Math.max(.05, S - .22); this.ev.push('shock'); } }
    this.mt -= dt;
    /* 走る・向かってくる前には、かならず前ぶれがある */
    if (this.mt <= 0 && !this.next) { const n = this.choose(); if (n === 'run' || n === 'rush') { this.next = n; this.warn = T.warn + (this.help || 0) * 1.4; this.ev.push('warn'); } else this.set(n); }
    if (this.next) { this.warn -= dt; if (this.warn <= 0) { const n = this.next; this.next = null; this.set(n); } }
    const m = this.mode; let tg, v;
    /* 引きっぱなしだと、張りがじわじわ上がる。ゆるめると、もどる */
    this.fat = hold && m !== 'rush' && m !== 'stun' ? Math.min(3, this.fat + dt) : Math.max(0, this.fat - dt * 3.2);
    if (m === 'run') { tg = hold ? 1.3 + .25 * p : .5; v = (hold ? .3 : 1) * (T.runOut + T.runOutP * p) * (.5 + .5 * S); }
    else if (m === 'rest') { tg = hold ? .4 : .03; v = hold ? -(6 - 1.6 * p) : .3; }
    else if (m === 'rush') { tg = hold ? .32 : 0; v = hold ? -11 : -5; }
    else if (m === 'stun') { tg = hold ? .45 : .12; v = hold ? -9 : .4; }
    else if (m === 'shake') { tg = (hold ? .74 + .1 * p : .22) + Math.sin(this.t * 13) * .2; v = hold ? -(2.6 - p) : 1.4; }
    else { tg = hold ? .64 + .12 * p : .16; v = hold ? -(3.9 - 1.5 * p) : 1.6; }
    if (hold) { tg += this.off * .45; if (v < 0) v *= Math.max(.25, 1 - this.off * 1.1); } if (this.sp === 'manbo') { if (v < 0) v *= .8; } else if (this.sp === 'boot') { tg *= .55; if (!hold) tg = .1; if (v < 0) v *= 1.5; }
    if (hold) tg += Math.max(0, this.fat - .6) * (T.creep + .07 * p) * (m === 'rest' ? .5 : 1) * (.45 + .55 * S);
    this.ten += (tg - this.ten) * Math.min(1, dt * (tg > this.ten ? 4 : 5)); this.vel += (v - this.vel) * Math.min(1, dt * 7); this.L = Math.max(0, this.L + this.vel * dt);
    this.S = Math.max(.05, this.S - dt * (m === 'run' ? .034 : hold ? .021 : .004) * (1.25 - .45 * p));
    this.heat = Math.min(1, this.heat + dt / T.heatT * (m === 'run' ? 1.5 : 1));
    if (this.ten > this.cap) { this.dmg += dt * (.95 + (this.ten - this.cap) * 3.6); if (this.dmg >= 1) { this.over = 'snap'; return; } } else this.dmg = Math.max(0, this.dmg - dt * .04);
    if (this.ten < .07 && m !== 'stun') { this.slack += dt; if (this.slack > this.slackMax) { this.over = 'slack'; return; } } else this.slack = Math.max(0, this.slack - dt * 3);
    if (this.stage()) return;
    if (this.L > T.lineMax) this.over = 'far'; else if (this.L <= 4) this.over = 'near';
  }
  /* 銛をはずした・間に合わなかった */
  escape() { this.over = null; this.misses++; this.L = 20; this.done.last = 0; this.S = Math.min(1, this.S + .05); this.ring = 0; this.next = null; this.set('run'); this.mt = 1.2; this.ten = .4; this.vel = 6; this.slack = 0; }
}

/* ---------- 銛 ---------- */
class Harpoon {
  constructor(f) { this.w = (1.25 + .9 * f.S + .55 * f.p); this.ph = -Math.PI / 2; this.t = 0; this.limit = 9; this.fly = 0; this.res = null; this.amp = .95; }
  get u() { return Math.sin(this.ph) * this.amp; } get dir() { return Math.cos(this.ph) >= 0 ? 1 : -1; } get head() { return this.u + this.dir * .24; }
  strike() { if (!this.fly && !this.res) { this.fly = .13; return true; } }
  step(dt) {
    if (this.res) return; this.t += dt; this.ph += this.w * dt;
    if (this.fly) { this.fly -= dt; if (this.fly <= 0) { this.fly = 0; this.res = Math.abs(this.head) < .115 ? 'head' : Math.abs(this.u) < .36 ? 'body' : 'miss'; } } else if (this.t > this.limit) this.res = 'miss';
  }
}
/* ---------- 手当て（3回止める） ---------- */
class Dress {
  constructor() { this.i = 0; this.ph = 0; this.sc = []; this.wait = .5; }
  get x() { return .5 - .5 * Math.cos(this.ph); }
  step(dt) { if (this.wait > 0) this.wait -= dt; else if (this.i < 3) this.ph += dt * (2.5 + this.i * .55); }
  tap() { if (this.i > 2 || this.wait > 0) return null; const d = Math.abs(this.x - .5), s = d < .09 ? 1 : d < .22 ? .6 : 0; this.sc.push(s); this.i++; this.ph = 0; this.wait = .55; return s; }
  get done() { return this.i > 2 && this.wait <= 0; }
}
/* ---------- 大漁モード：はねる魚を さわって とる。曲の拍に合わせて 出てくる ---------- */
class Fever {
  constructor() { this.t = 0; this.fish = []; this.nx = D.FEVER.wait - .4; this.lane = 1; this.n = 0; this.sushi = 0; this.boots = 0; this.raw = 0; this.stun = 0; this.pile = []; this.out = 0; }
  get p() { return clamp((this.t - D.FEVER.wait) / D.FEVER.T, 0, 1); } get done() { return this.p >= 1; }
  step(dt) {
    this.t += dt; this.stun = Math.max(0, this.stun - dt); const p = this.p;
    while (this.t >= this.nx && p < .93) { const l = this.lane = (this.lane + 1 + (Math.random() * 2 | 0)) % 3, r = Math.random(), k = p > .2 && r < .1 ? 'boot' : r < (p > .78 ? .7 : .17) ? 'sushi' : r < .5 ? 'shiira' : 'buri'; this.out++; this.fish.push({ k, l, x: (l - 1) * .66 + rnd(-.1, .1), t: 0, d: 1.65 - .35 * p, h: rnd(.78, 1), dir: Math.random() < .5 ? -1 : 1, s: Math.random() }); this.nx += p < .33 ? .5625 : p < .7 ? .375 : .28125; }
    for (const o of this.fish) { o.t += dt; } this.fish = this.fish.filter(o => o.got ? o.t < .42 : o.t < o.d);
  }
  /* 長靴をさわると、すこしのあいだ 手がとまる */
  take(o) { if (!o || o.got || this.stun || this.done) return null; o.u = o.t / o.d; o.got = 1; o.t = 0; if (o.k === 'boot') { this.stun = .7; this.boots++; } else { this.n++; this.raw += D.FEVER.yen[o.k]; if (o.k === 'sushi') this.sushi++; } o.i = this.pile.length; this.pile.push(o); return o; }
  /* キーボード用：左・まん中・右の、いちばん高い魚 */
  top(l) { return this.fish.filter(o => !o.got && o.l === l).sort((a, b) => Math.abs(a.t / a.d - .5) - Math.abs(b.t / b.d - .5))[0]; }
}
function value(trip, c, up) {
  const burn = Math.round(c.heat * 52 * (1 - up.ice * .22)), scar = c.hit === 'body' ? 16 : 0, care = Math.round((3 - c.care) * 8), q = clamp(100 - burn - scar - care, 5, 100), g = q >= 80 ? 'S' : q >= 65 ? 'A' : q >= 45 ? 'B' : 'C';
  const size = 1 + Math.max(0, c.kg - 100) / 400, per = Math.round((trip.first ? D.FIRST[g] : trip.base * D.GRADE[g]) * size / 100) * 100; return { q, g, burn, scar, care, per, yen: per * c.kg };
}
root.CORE = { bite, Search, Fight, Harpoon, Dress, Fever, value, T, clamp, lerp, wrap, pick, rnd, TAU };
})(typeof window === 'undefined' ? globalThis : window);
