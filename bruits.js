// Bruitages et public, entièrement fabriqués par synthèse : aucun fichier, aucune parole.
(function (root) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  let nb, claps;
  function noiseBuf(c) {
    if (!nb || nb.sampleRate !== c.sampleRate) { nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    return nb;
  }
  function env(c, out, t, d, v, att) { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(out); return g; }
  // note : fréquence de départ f, d'arrivée f2
  function tone(c, out, t, f, d, v, type, f2, att) { const o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * 0.7); o.connect(env(c, out, t, d, v, att)); o.start(t); o.stop(t + d + 0.02); }
  // souffle filtré qui glisse de f à f2
  function air(c, out, t, f, d, v, f2, q, att) { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = noiseBuf(c); b.type = 'bandpass'; b.Q.value = q || 1; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(b).connect(env(c, out, t, d, v, att)); s.start(t, rnd(0, 1.2)); s.stop(t + d + 0.02); }
  const taiko = (c, out, t, v) => { tone(c, out, t, 135, 0.7, v, 'sine', 58); tone(c, out, t, 210, 0.16, v * 0.35, 'triangle', 90); air(c, out, t, 900, 0.05, v * 0.7); };
  const wood = (c, out, t, v, f) => { tone(c, out, t, f || 980, 0.09, v, 'sine'); tone(c, out, t, (f || 980) * 2.42, 0.045, v * 0.5, 'sine'); air(c, out, t, 2600, 0.02, v * 0.8); };
  const bell = (c, out, t, f, v, d) => [[1, 1], [2.01, 0.45], [2.98, 0.25], [4.2, 0.12]].forEach(([k, a]) => tone(c, out, t, f * k, d / Math.sqrt(k), v * a, 'sine'));
  const gong = (c, out, t, v) => { [[98, 1], [147, 0.7], [203, 0.6], [271, 0.4], [389, 0.25]].forEach(([f, a]) => tone(c, out, t, f * 1.02, 2.4, v * a, 'sine', f, 0.02)); air(c, out, t, 1800, 0.9, v * 0.25, 500, 0.6, 0.05); };
  const hoot = (c, out, t, v, f, d) => { tone(c, out, t, f * 0.86, d, v, 'sine', f, 0.05); tone(c, out, t, f * 1.72, d, v * 0.18, 'sine', f * 2, 0.05); air(c, out, t, f * 1.5, d, v * 0.35, 0, 3, 0.05); };
  const thud = (c, out, t, v) => { tone(c, out, t, 92, 0.26, v, 'sine', 38); air(c, out, t, 260, 0.16, v * 1.1); };
  const S = {
    step: (c, o, t) => { tone(c, o, t, rnd(95, 125), 0.07, 0.26, 'sine', 60); air(c, o, t, rnd(500, 800), 0.05, 0.22); },
    // o.p : puissance du coup, de 1 (poing) à 3 (tête)
    swing: (c, o, t, p) => { air(c, o, t, 500, 0.13 + p * 0.05, 1.1 + p * 0.3, 1500 + p * 500, 1.6, 0.05); if (p > 1) air(c, o, t + 0.05, 3200, 0.05, 0.35); },
    jump: (c, o, t) => { air(c, o, t, 350, 0.22, 0.9, 1200, 1.2, 0.04); tone(c, o, t, 170, 0.18, 0.28, 'sine', 340); },
    land: (c, o, t) => thud(c, o, t, 0.4),
    block: (c, o, t) => { wood(c, o, t, 0.5, rnd(560, 660)); thud(c, o, t, 0.3); },
    clash: (c, o, t) => { wood(c, o, t, 0.5, 820); wood(c, o, t + 0.05, 0.4, 640); thud(c, o, t, 0.5); },
    hit: (c, o, t, p) => { // claque, choc sourd, puis la chute sur le tatami
      air(c, o, t, 1900, 0.07, 1); air(c, o, t, 620, 0.16, 0.9, 200); tone(c, o, t, 165 - p * 15, 0.3 + p * 0.06, 0.85, 'sine', 40);
      if (p === 3) gong(c, o, t + 0.04, 0.3); thud(c, o, t + 0.52, 0.6); air(c, o, t + 0.56, 420, 0.3, 0.25, 180, 0.8);
      for (let i = 0; i < p; i++) bell(c, o, t + 0.85 + i * 0.13, [523, 659, 880][i], 0.2, 0.7); },
    rei: (c, o, t) => { bell(c, o, t, 392, 0.3, 2.2); air(c, o, t + 0.12, 700, 0.5, 0.12, 350, 0.8, 0.2); },
    hajime: (c, o, t) => { taiko(c, o, t, 0.75); taiko(c, o, t + 0.17, 0.95); wood(c, o, t + 0.17, 0.35); },
    golden: (c, o, t) => { [0, 0.2, 0.36, 0.48, 0.57, 0.64, 0.7].forEach((x, i) => taiko(c, o, t + x, 0.4 + i * 0.07)); gong(c, o, t + 0.8, 0.4); },
    fault: (c, o, t) => { hoot(c, o, t, 0.5, 430, 0.22); hoot(c, o, t + 0.27, 0.55, 400, 0.5); wood(c, o, t + 0.85, 0.5, 520); wood(c, o, t + 1, 0.5, 420); },
    edge: (c, o, t) => { wood(c, o, t, 0.22, 1300); wood(c, o, t + 0.09, 0.22, 1300); },
    ok: (c, o, t) => { bell(c, o, t, 660, 0.22, 0.4); bell(c, o, t + 0.09, 990, 0.22, 0.6); },
    end: (c, o, t) => { gong(c, o, t, 0.4); [392, 466, 587, 784, 587, 784].forEach((f, i) => { const x = t + 0.1 + [0, 0.14, 0.28, 0.42, 0.66, 0.8][i]; tone(c, o, x, f, i === 5 ? 1.1 : 0.3, 0.16, 'triangle'); bell(c, o, x, f * 2, 0.07, 0.5); }); [0.1, 0.42, 0.9].forEach(x => taiko(c, o, t + x, 0.6)); },
    boom: (c, o, t) => { air(c, o, t, 500, 0.35, 0.18, 2400, 4, 0.2); thud(c, o, t + 0.35, 0.7); for (let i = 0; i < 14; i++) air(c, o, t + 0.42 + Math.random() * 0.6, rnd(2500, 6000), 0.03, 0.16); }
  };
  function play(c, out, name, p) { if (S[name]) S[name](c, out, c.currentTime + 0.005, p || 1); }

  // applaudissements : des centaines de claquements de mains, chacun avec son timbre et son rythme, calculés une seule fois
  function clapBuf(c) {
    if (claps && claps.sampleRate === c.sampleRate) return claps;
    const sr = c.sampleRate, L = sr * 7; claps = c.createBuffer(2, L, sr); const ch = [claps.getChannelData(0), claps.getChannelData(1)];
    for (let k = 0; k < 42; k++) {
      const f = rnd(800, 2100), w = 2 * Math.PI * f / sr, r = Math.exp(-1 / (sr * rnd(0.0025, 0.006))), every = rnd(0.19, 0.31), pan = rnd(0.2, 0.8), far = rnd(0.25, 1), n = Math.floor(sr * 0.035);
      for (let t = rnd(0, 0.4); t < 6.9; t += every * rnd(0.85, 1.15)) { let y1 = 0, y2 = 0; const at = Math.floor(t * sr), v = far * rnd(0.6, 1);
        for (let i = 0; i < n && at + i < L; i++) { const x = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.0022)), y = x + 2 * r * Math.cos(w) * y1 - r * r * y2; y2 = y1; y1 = y; ch[0][at + i] += y * v * (1 - pan); ch[1][at + i] += y * v * pan; } }
    }
    let m = 0; ch.forEach(a => a.forEach(v => { m = Math.max(m, Math.abs(v)); })); ch.forEach(a => { for (let i = 0; i < L; i++) a[i] = Math.tanh(a[i] / m * 2.2) * 0.8; });
    return claps;
  }
  // lv : enthousiasme de 0 à 1 ; au-delà de 0,6 on siffle et on tape du pied
  function crowd(c, out, sec, lv) {
    const t = c.currentTime + 0.12, d = Math.min(6, sec), s = c.createBufferSource(), g = c.createGain(); s.buffer = clapBuf(c);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(lv * 0.9, t + 0.3); g.gain.setValueAtTime(lv * 0.9, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    s.connect(g).connect(out); s.start(t, rnd(0, 0.9)); s.stop(t + d);
    if (lv > 0.6) for (let i = 0; i < d * 1.2; i++) { const x = t + 0.3 + rnd(0, d * 0.65), f = rnd(1700, 2300); tone(c, out, x, f, 0.16, 0.04, 'sine', f * 1.3, 0.03); tone(c, out, x + 0.17, f * 1.35, 0.3, 0.045, 'sine', f * 0.85, 0.03); }
    if (lv > 0.8) for (let x = 0.3; x < d - 0.6; x += 0.42) thud(c, out, t + x, 0.2);
  }
  root.Bruits = { play, crowd, prepare: clapBuf, names: Object.keys(S) };
})(this);
