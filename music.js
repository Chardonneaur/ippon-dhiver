// Musique originale d'Ippon d'Hiver, jouée par synthèse. Un pas = une double croche.
(function (root) {
  const _ = null;
  const LEAD = [
    [12,_,_,7,_,_,10,_,12,_,15,_,14,_,10,_], [12,_,_,7,_,_,5,_,7,_,3,_,5,_,7,_],
    [8,_,_,12,_,_,15,_,17,_,15,_,12,_,8,_], [10,_,_,14,_,_,17,_,14,_,12,_,10,_,14,_],
    [17,_,15,_,12,_,_,17,_,_,15,_,12,_,8,_], [12,_,15,_,17,_,_,20,_,_,17,_,15,_,12,_],
    [19,_,_,15,_,_,12,_,15,_,14,_,12,_,7,_], [11,_,14,_,17,_,14,_,19,_,17,_,14,_,11,_]];
  const FORM = [0, 1, 2, 3, 0, 1, 2, 3, 4, 5, 6, 7, 4, 5, 6, 7];
  const CHORD = [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5], [5, 8, 12], [5, 8, 12], [0, 3, 7], [-5, -1, 2]];
  let nb;
  function note(c, out, f, t, d, v, type, cut) {
    const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = cut;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(l).connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
  }
  function hiss(c, out, t, d, v, hp) {
    if (!nb || nb.sampleRate !== c.sampleRate) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5, d);
  }
  function step(c, out, n, t, o) {
    const bar = FORM[(n >> 4) % 16], k = n % 16, B = (n >> 4) % 16 >= 8, ch = CHORD[bar], base = 110 * 2 ** ((o.key || 0) / 12), hz = s => base * 2 ** (s / 12);
    if (k % 4 === 0) { const x = c.createOscillator(), g = c.createGain(); x.frequency.setValueAtTime(150, t); x.frequency.exponentialRampToValueAtTime(45, t + 0.11); g.gain.setValueAtTime(o.full ? 0.75 : 0.45, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); x.connect(g).connect(out); x.start(t); x.stop(t + 0.22); }
    if (k % 4 === 2) hiss(c, out, t, 0.05, 0.16, 7500); else if (o.full && k % 2) hiss(c, out, t, 0.025, 0.06, 9000);
    if (o.full && (k === 4 || k === 12)) { hiss(c, out, t, 0.14, 0.34, 1400); note(c, out, 190, t, 0.09, 0.2, 'triangle', 2000); }
    if (o.full && (n >> 4) % 8 === 7 && k >= 12) hiss(c, out, t, 0.07, 0.12 + (k - 12) * 0.05, 1800);
    if (k % 2 === 0) note(c, out, hz(ch[0] - 12 + (k % 4 === 2 ? 12 : 0)), t, 0.17, 0.3, 'sawtooth', 520);
    if ([3, 6, 11, 14].includes(k)) ch.forEach(s => note(c, out, hz(s + 12), t, 0.12, 0.055, 'square', 1700));
    if (B && o.full) note(c, out, hz(ch[k % 3] + 24), t, 0.08, 0.03, 'square', 3200);
    const m = LEAD[bar][k];
    if (m !== _) { note(c, out, hz(m + 12), t, 0.26, 0.16, 'square', 2400); note(c, out, hz(m + 12) * 1.006, t, 0.26, 0.09, 'sawtooth', 2600); }
  }
  root.Music = { step, dur: fast => 60 / (fast ? 158 : 140) / 4 };
})(this);
