// Voix et public, fabriqués par synthèse. Les phrases passent par une voix française installée sur l'appareil, si elle existe.
(function (root) {
  const F = { a: [800, 1250, 2600], i: [300, 2250, 3000], e: [450, 1900, 2600], o: [470, 850, 2500], u: [320, 780, 2400] };
  let nb;
  function noise(c) {
    if (!nb || nb.sampleRate !== c.sampleRate) { nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(); s.buffer = nb; s.loop = true; return s;
  }
  // cri : une source vocale filtrée par trois formants qui glissent d'une voyelle à l'autre
  function shout(c, out, t, o) {
    const d = o.d || 0.4, v = o.v || 0.5, from = F[o.vow[0]], to = F[o.vow[1] || o.vow[0]], g = c.createGain(), src = c.createGain();
    const s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(o.f * 0.9, t); s.frequency.linearRampToValueAtTime(o.f * 1.35, t + d * 0.25); s.frequency.exponentialRampToValueAtTime(o.f * 0.7, t + d);
    const n = noise(c), ng = c.createGain(); ng.gain.value = o.breath || 0.3; s.connect(src); n.connect(ng).connect(src);
    from.forEach((f, i) => { const b = c.createBiquadFilter(), k = c.createGain(); b.type = 'bandpass'; b.Q.value = 7; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(to[i], t + d * 0.35); k.gain.value = [1.6, 1.1, 0.5][i]; src.connect(b).connect(k).connect(g); });
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.att || 0.02)); g.gain.setValueAtTime(v, t + d * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const G = c.createGain(); G.gain.value = 3.2; g.connect(G).connect(out); s.start(t); n.start(t); s.stop(t + d + 0.02); n.stop(t + d + 0.02);
  }
  // public : rumeur, voix mêlées et applaudissements
  function crowd(c, out, t, d, lv) {
    [[700, 1.1], [1500, 0.75], [2700, 0.35]].forEach(([f, v]) => { const n = noise(c), b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 0.9;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * lv, t + 0.25); for (let k = 0.5; k < d - 0.6; k += 0.22) g.gain.linearRampToValueAtTime(v * lv * (0.65 + Math.random() * 0.35), t + k); g.gain.linearRampToValueAtTime(0.0001, t + d); n.connect(b).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + d); });
    for (let i = 0; i < 7 * d; i++) shout(c, out, t + 0.05 + Math.random() * d * 0.6, { f: 130 + Math.random() * 260, vow: ['ea', 'oe', 'o', 'ia', 'a'][i % 5], d: 0.5 + Math.random() * 0.6, v: 0.07 * lv, att: 0.1 });
    for (let i = 0; i < 26 * d; i++) { const x = t + 0.2 + Math.random() * (d - 0.4), n = noise(c), b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.frequency.value = 1000 + Math.random() * 1400; b.Q.value = 1.4; g.gain.setValueAtTime(0.7 * lv * Math.random(), x); g.gain.exponentialRampToValueAtTime(0.0001, x + 0.045); n.connect(b).connect(g).connect(out); n.start(x, Math.random()); n.stop(x + 0.06); }
  }
  // phrase parlée ; à défaut de voix installée, un marmonnement calé sur les voyelles du texte
  function say(c, out, text, o) {
    const sp = root.speechSynthesis, v = sp && sp.getVoices().filter(x => x.localService && x.lang.toLowerCase().startsWith('fr'));
    if (v && v.length) { if (o.now) sp.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v[(o.n || 0) % v.length]; u.lang = u.voice.lang; u.pitch = o.pitch; u.rate = 1.15; sp.speak(u); return 'voix'; }
    const s = (text.normalize('NFD').toLowerCase().match(/[aeiouy]+/g) || []).slice(0, 14); let t = c.currentTime + (o.wait || 0.05);
    s.forEach((q, i) => { shout(c, out, t, { f: o.f * (0.95 + (i * 7 % 5) * 0.04), vow: q[0].replace('y', 'i'), d: 0.13, v: 0.22, breath: 0.1 }); t += 0.12; });
    return 'synthèse';
  }
  root.Voix = { shout, crowd, say, hush: () => root.speechSynthesis && root.speechSynthesis.cancel() };
})(this);
