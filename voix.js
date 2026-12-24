// Voix et public : enregistrements du dossier voix/ (voir voix/LICENCE.md), joués par Web Audio.
(function (root) {
  const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  const bank = {}, live = new Set(); let until = 0;
  // chaque fichier n'est chargé qu'une fois ; en cas d'échec, la bulle de texte suffit
  function load(c, name) { return bank[name] = bank[name] || fetch('voix/' + name + '.mp3').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => c.decodeAudioData(b)).catch(() => { delete bank[name]; return null; }); }
  function play(c, out, name, o) {
    const asked = c.currentTime; o = o || {};
    return load(c, name).then(buf => {
      if (!buf || c.currentTime - asked > 0.6 || o.alive && !o.alive()) return;
      const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime, d = Math.min(buf.duration, o.d || 99); s.buffer = buf; s.playbackRate.value = o.rate || 1; g.gain.value = o.v || 1;
      if (o.d) { g.gain.setValueAtTime(g.gain.value, t + d * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + d); }
      s.connect(g).connect(out); s.start(t); s.stop(t + d / s.playbackRate.value + 0.05);
      if (o.speech) { live.add(s); until = Math.max(until, t + d); } s.onended = () => live.delete(s);
    });
  }
  function hush() { turn++; live.forEach(s => { try { s.stop(); } catch (e) {} }); live.clear(); until = 0; }
  let turn = 0;
  const say = (c, out, who, text, now) => { if (now) hush(); const my = turn; return play(c, out, who + '-' + slug(text), { speech: true, v: 1.5, alive: () => my === turn }); };
  const some = n => Math.floor(Math.random() * n), rate = () => 0.95 + Math.random() * 0.1;
  const cry = (c, out, who, v) => play(c, out, who + '-cri-' + some(3), { v, rate: rate() }), ouch = (c, out, who) => play(c, out, who + '-aie-' + some(2), { v: 0.8, rate: rate() });
  const crowd = (c, out, d, lv) => play(c, out, 'foule', { d, v: lv, rate: rate() });
  root.Voix = { load, say, cry, ouch, crowd, hush, slug, talking: c => c.currentTime < until };
})(this);
