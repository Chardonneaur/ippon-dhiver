// Ippon d'Hiver : règles du combat, sans affichage (60 pas par seconde).
(function (root) {
  const W = 960, MINX = 45, MAXX = 915, IN = 130, OUT = 830, TARGET = 8, ROUND = 60 * 60;
  // s = préparation, a = frappe active, r = récupération, lvl = hauteur
  const MOVES = {
    punch: { s: 7, a: 4, r: 12, range: 104, pts: 1, lvl: 'mid', name: 'Coup de poing' },
    low:   { s: 8, a: 4, r: 13, range: 100, pts: 1, lvl: 'low', name: 'Poing bas' },
    kick:  { s: 12, a: 4, r: 18, range: 124, pts: 2, lvl: 'mid', name: 'Pied au corps' },
    high:  { s: 19, a: 4, r: 24, range: 122, pts: 3, lvl: 'high', name: 'Pied à la tête' },
    sweep: { s: 14, a: 4, r: 23, range: 122, pts: 1, lvl: 'low', name: 'Balayage' },
    air:   { s: 6, a: 18, r: 99, range: 98, pts: 3, lvl: 'high', name: 'Pied sauté' }
  };
  // salut d'ouverture, puis fête du vainqueur et salut final (en pas de 1/60 s)
  const SALUTE = { from: 34, to: 98, end: 145 }, PARTY = { bow: 235, up: 300, end: 350 };
  const GRADE = { 1: 'YUKO', 2: 'WAZA-ARI', 3: 'IPPON' };

  function fighter(x, face) {
    return { x, y: 0, vx: 0, vy: 0, face, act: 'idle', t: 0, score: 0, hitDone: false,
      guard: 60, bufP: 0, bufK: 0, extra: 0, mem: {} };
  }
  function create(level) {
    const g = { f: [fighter(350, 1), fighter(610, -1)], phase: 'salute', t: 0, time: ROUND,
      golden: false, events: [], last: null, winner: -1, level: level || 0 };
    return g;
  }
  function set(f, act) { f.act = act; f.t = 0; f.hitDone = false; f.extra = 0; }
  function busy(f) { return !!MOVES[f.act] || ['stun', 'down', 'win', 'jump'].includes(f.act); }
  function reset(g) {
    g.f.forEach((f, i) => { f.x = i ? 610 : 350; f.y = f.vx = f.vy = 0; f.face = i ? -1 : 1;
      f.guard = 60; f.bufP = f.bufK = 0; f.mem = {}; set(f, 'idle'); });
    g.phase = 'intro'; g.t = 0;
  }

  function control(g, f, o, inp) {
    f.bufP = inp.pp ? 7 : Math.max(0, f.bufP - 1);
    f.bufK = inp.kp ? 7 : Math.max(0, f.bufK - 1);
    if (f.act === 'jump') {
      if (f.bufK || f.bufP) { f.bufK = f.bufP = 0; set(f, 'air'); g.events.push('swing'); }
      return;
    }
    if (busy(f)) return;
    f.face = o.x >= f.x ? 1 : -1;
    const fwd = f.face > 0 ? inp.r : inp.l, dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    let m = null;
    if (f.bufK) m = inp.d ? 'sweep' : fwd ? 'high' : 'kick';
    else if (f.bufP) m = inp.d ? 'low' : 'punch';
    if (m) { f.bufP = f.bufK = 0; f.vx = 0; set(f, m); g.events.push('swing'); return; }
    if (inp.b && f.guard > 0) {
      f.vx = 0; f.guard--; if (f.guard === 0) f.guard = -30;
      const a = inp.d ? 'blockLow' : 'block'; if (f.act !== a) set(f, a); return;
    }
    if (f.guard < 60) f.guard += f.guard < 0 ? 1 : 0.5;
    if (inp.u) { set(f, 'jump'); f.vy = 11.5; f.vx = dir * 4.2; g.events.push('jump'); return; }
    const a = inp.d ? 'crouch' : dir ? 'walk' : 'idle';
    if (f.act !== a) set(f, a);
    f.vx = a === 'walk' ? dir * (dir === f.face ? 3.3 : 2.7) : 0;
  }

  const inside = x => x >= IN && x <= OUT;
  // un combattant poussé ne quitte pas le tatami : seuls ses propres pas comptent comme une sortie
  function hold(f, was) { if (inside(was)) f.x = Math.min(OUT, Math.max(IN, f.x)); }
  function physics(f) {
    f.t++;
    if (f.act === 'jump' || f.act === 'air') {
      f.y += f.vy; f.vy -= 0.62;
      if (f.y <= 0) { f.y = 0; f.vy = f.vx = 0; set(f, 'stun'); f.extra = 8; }
    } else if (f.y > 0) { f.y = Math.max(0, f.y - 7); }
    const m = MOVES[f.act];
    if (m && f.act !== 'air') {
      if (f.t <= m.s) f.x += f.face * 1.3;             // petit pas dans l'attaque
      if (f.t >= m.s + m.a + m.r + f.extra) set(f, 'idle');
    }
    if (f.act === 'stun') { f.vx *= 0.85; if (f.t >= f.extra) { set(f, 'idle'); f.vx = 0; } }
    if (f.act === 'down') f.vx *= 0.9;
    const was = f.x; f.x = Math.min(MAXX, Math.max(MINX, f.x + f.vx));
    if (f.act === 'stun') hold(f, was); // repoussé par un coup paré : on reste sur le bord
  }

  // null = rien, 'block' = paré, 'hit' = touché
  function strike(f, o) {
    const m = MOVES[f.act];
    if (!m || f.hitDone || f.t < m.s || f.t >= m.s + m.a) return null;
    if ((o.x - f.x) * f.face < -10 || Math.abs(o.x - f.x) > m.range) return null;
    const crouched = ['crouch', 'low', 'sweep', 'blockLow'].includes(o.act);
    if (m.lvl === 'high' && crouched) return null;
    if (m.lvl === 'low' && o.y > 22) return null;
    if (f.act === 'air' && f.y - o.y > 95) return null;
    f.hitDone = true;
    if (o.act === 'block' && m.lvl !== 'low') return 'block';
    if (o.act === 'blockLow' && m.lvl !== 'high') return 'block';
    return 'hit';
  }

  function decide(g) {
    const [a, b] = g.f;
    if (a.score === b.score) return -1;
    return a.score > b.score ? 0 : 1;
  }
  function finish(g) {
    g.winner = decide(g); g.phase = 'over'; g.t = 0;
    g.f.forEach((f, i) => { f.vx = 0; f.face = g.f[1 - i].x >= f.x ? 1 : -1; set(f, i === g.winner ? 'win' : 'lose'); });
    g.events.push('end');
  }

  function step(g, inputs) {
    g.events = []; g.t++;
    const [a, b] = g.f;
    if (g.phase === 'salute') { // salut mutuel, une seule fois par combat
      a.t++; b.t++;
      if (g.t === SALUTE.from) g.events.push('rei');
      if (g.t >= SALUTE.end) { g.phase = 'intro'; g.t = 0; }
      return g;
    }
    if (g.phase === 'intro') {
      a.t++; b.t++;
      if (g.t === 50) g.events.push('hajime');
      if (g.t >= 70) { g.phase = 'fight'; g.t = 0; }
      return g;
    }
    if (g.phase === 'over') {
      physics(a); physics(b);
      const w = g.f[g.winner], s = a.x <= b.x ? 1 : -1;
      if (Math.abs(a.x - b.x) < 170) { [[a, -s], [b, s]].forEach(([f, k]) => { f.x = Math.min(OUT, Math.max(IN, f.x + k * 1.5)); }); }
      w.y = w.t > 14 && w.t < 146 ? Math.abs(Math.sin((w.t - 14) * Math.PI / 33)) * 30 : 0; // sauts de joie
      return g;
    }
    if (g.phase === 'point') {
      physics(a); physics(b);
      if (g.t >= 165) {
        if (g.golden || a.score >= TARGET || b.score >= TARGET) finish(g); else reset(g);
      }
      return g;
    }
    control(g, a, b, inputs[0]); control(g, b, a, inputs[1]);
    physics(a); physics(b);
    if (Math.abs(a.x - b.x) < 46 && Math.abs(a.y - b.y) < 70) {
      const s = a.x <= b.x ? 1 : -1, p = (46 - Math.abs(a.x - b.x)) / 2;
      const wa = a.x, wb = b.x;
      a.x = Math.min(MAXX, Math.max(MINX, a.x - s * p)); b.x = Math.min(MAXX, Math.max(MINX, b.x + s * p)); hold(a, wa); hold(b, wb);
    }
    const res = [strike(a, b), strike(b, a)];
    if (res[0] === 'hit' && res[1] === 'hit') {
      g.events.push('clash'); g.last = { who: -1 };
      g.f.forEach(f => { f.vx = -f.face * 6; f.y = 0; set(f, 'stun'); f.extra = 24; });
    } else res.forEach((r, i) => {
      const f = g.f[i], o = g.f[1 - i], m = MOVES[f.act];
      if (r === 'block') { g.events.push('block'); f.extra = 9; o.vx = f.face * 3; set(o, 'stun'); o.extra = 8; }
      if (r === 'hit') {
        f.score += m.pts;
        g.last = { who: i, pts: m.pts, grade: GRADE[m.pts], name: m.name, x: o.x, lvl: m.lvl };
        set(o, 'down'); o.vx = f.face * (2 + m.pts * 1.6);
        g.phase = 'point'; g.t = 0; g.events.push('hit');
      }
    });
    if (g.phase === 'fight') { // sortie du tatami : faute, un point pour l'autre
      const off = f => f.y > 0 ? 0 : Math.max(IN - f.x, f.x - OUT, 0), i = off(a) >= off(b) ? 0 : 1, f = g.f[i];
      if (off(f) > 0) {
        g.f[1 - i].score++; g.last = { who: 1 - i, pts: 1, fault: true, x: f.x };
        f.vx = 0; set(f, 'idle'); if (g.f[1 - i].act === 'walk') { g.f[1 - i].vx = 0; set(g.f[1 - i], 'idle'); }
        g.phase = 'point'; g.t = 0; g.events.push('fault');
      }
    }
    if (g.phase === 'fight' && !g.golden && --g.time <= 0) {
      g.time = 0;
      if (decide(g) < 0) { g.golden = true; g.events.push('golden'); reset(g); } else finish(g);
    }
    return g;
  }

  // Adversaire ordinateur, niveau 0 (débutant) à 4 (maître).
  function ai(g, i, rnd) {
    rnd = rnd || Math.random;
    const f = g.f[i], o = g.f[1 - i], L = g.level, m = f.mem;
    const out = { l: 0, r: 0, u: 0, d: 0, b: 0, pp: 0, kp: 0 };
    if (g.phase !== 'fight') return out;
    const dist = Math.abs(o.x - f.x), fwd = o.x > f.x ? 'r' : 'l', back = o.x > f.x ? 'l' : 'r';
    const om = MOVES[o.act];
    if (om) {
      if (m.seen !== o.act) { m.seen = o.act; m.react = rnd() < 0.18 + L * 0.13; m.wait = 13 - L * 2; }
      if (m.react && o.t >= m.wait && o.t < om.s + om.a && dist < om.range + 30) {
        out.b = 1; if (om.lvl === 'low') out.d = 1; return out;
      }
      // contre-attaque quand l'autre a raté son coup
      if (m.react && o.t >= om.s + om.a && dist < 118) { out.kp = 1; m.react = false; return out; }
    } else m.seen = null;
    m.cd = (m.cd || 0) - 1;
    if (m.cd <= 0) {
      m.cd = 30 - L * 4 + rnd() * 16; m.plan = null; m.rash = rnd() < 0.3 - L * 0.07; // les débutants oublient parfois la limite
      const r = rnd();
      if (dist > 180) m.plan = r < 0.8 ? 'go' : 'wait';
      else if (dist > 116) m.plan = r < 0.45 ? 'go' : r < 0.6 ? 'back' : r < 0.7 + L * 0.02 ? 'jump' : 'wait';
      else if (r < 0.5 + L * 0.08) {
        const q = rnd(), hi = o.act === 'crouch' || o.act === 'blockLow';
        if (o.act === 'block') out.d = out.kp = 1;
        else if (q < 0.3) out.pp = 1;
        else if (q < 0.6 || hi) out.kp = 1;
        else if (q < 0.78) { out.kp = 1; out[fwd] = 1; }
        else { out.kp = 1; out.d = 1; }
        return out;
      } else m.plan = r < 0.85 ? 'back' : 'wait';
    }
    const room = back === 'l' ? f.x - IN : OUT - f.x, ahead = fwd === 'l' ? f.x - IN : OUT - f.x;
    if (m.plan === 'back' && room < 24 && !m.rash) m.plan = 'go';
    if (m.plan === 'jump' && ahead < 185) m.plan = 'go';
    if (m.plan === 'go' && dist > 95) out[fwd] = 1;
    if (m.plan === 'back') out[back] = 1;
    if (m.plan === 'jump') { out.u = 1; out[fwd] = 1; m.plan = 'airkick'; m.cd = 40; }
    else if (m.plan === 'airkick' && f.act === 'jump' && f.t > 9 && dist < 140) out.kp = 1;
    return out;
  }
  const api = { create, step, ai, MOVES, TARGET, SALUTE, PARTY, W, IN, OUT };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
