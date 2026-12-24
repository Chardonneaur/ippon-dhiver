// Ippon d'Hiver : boucle de jeu, commandes, son et menus.
(function () {
  const $ = id => document.getElementById(id), cv = $('c'), c = cv.getContext('2d');
  const fr = (navigator.language || 'fr').startsWith('fr'), CAST = Art.CAST;
  const scenes = [0, 1, 2].map(Art.scene);
  // Le prénom vient de l'adresse (#pour=Prénom) ; il n'est ni enregistré ni envoyé au serveur.
  let guest = '';
  try { guest = (new URLSearchParams(location.hash.slice(1)).get('pour') || '').trim().slice(0, 20); } catch (e) {}
  const me = guest || CAST[0].name;
  if (guest) { $('gift').textContent = 'Joyeux Noël ' + guest + ' !'; $('gift').hidden = false; }

  // ---------- commandes ----------
  const K1 = { KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', KeyF: 'p', KeyG: 'k', KeyH: 'b' };
  const K2 = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyK: 'p', KeyL: 'k', Semicolon: 'b' };
  const held = [{}, {}], edge = [{}, {}];
  [['Se déplacer', fr ? 'Q / D' : 'A / D', '← / →'], ['Sauter', fr ? 'Z' : 'W', '↑'], ['Se baisser', 'S', '↓'],
   ['Poing', 'F', 'K'], ['Pied', 'G', 'L'], ['Garde', 'H', fr ? 'M' : ';']].forEach(row => {
    const tr = document.createElement('tr'); row.forEach(t => { const d = document.createElement('td'); d.textContent = t; tr.append(d); }); $('keys').append(tr); });
  function press(p, k) { if (!held[p][k]) edge[p][k] = 1; held[p][k] = 1; }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' && mode !== 'menu') return menu();
    const p = K1[e.code] ? 0 : K2[e.code] ? 1 : -1;
    if (p < 0 || !running) return;
    e.preventDefault(); if (!e.repeat) press(p, (p ? K2 : K1)[e.code]);
  });
  addEventListener('keyup', e => { if (K1[e.code]) held[0][K1[e.code]] = 0; if (K2[e.code]) held[1][K2[e.code]] = 0; });
  addEventListener('blur', clearKeys);
  function clearKeys() { held[0] = {}; held[1] = {}; edge[0] = {}; edge[1] = {}; }
  document.querySelectorAll('#pad button').forEach(b => {
    b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); press(0, b.dataset.k); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { b.classList.remove('on'); held[0][b.dataset.k] = 0; };
  });
  function input(p, both) {
    const h = k => held[p][k] || both && held[1][k] ? 1 : 0, e = k => edge[p][k] || both && edge[1][k] ? 1 : 0;
    return { l: h('l'), r: h('r'), u: h('u') || e('u'), d: h('d'), b: h('b'), pp: e('p'), kp: e('k') };
  }

  // ---------- son ----------
  let ac, master, mute = false, beat = 0, nextT = 0;
  function audio() {
    if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = mute ? 0 : 0.5; master.connect(ac.destination); nextT = ac.currentTime + 0.1; } catch (e) { return; }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f, t, d, v, type, f2) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.02);
  }
  let nb;
  function noise(t, d, v, freq) {
    if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5, d);
  }
  function sfx(n) {
    if (!ac) return; const t = ac.currentTime;
    if (n === 'swing') noise(t, 0.12, 0.35, 1300);
    if (n === 'jump') tone(190, t, 0.15, 0.12, 'sine', 380);
    if (n === 'block') { noise(t, 0.06, 0.6, 700); tone(260, t, 0.08, 0.2, 'square', 170); }
    if (n === 'clash') { noise(t, 0.15, 0.7, 2400); tone(330, t, 0.2, 0.2, 'square', 200); }
    if (n === 'hit') { noise(t, 0.2, 1, 420); tone(150, t, 0.3, 0.7, 'sine', 42); tone(520, t + 0.28, 0.5, 0.16); tone(780, t + 0.4, 0.6, 0.16); }
    if (n === 'hajime' || n === 'golden') { tone(96, t, 0.7, 0.6, 'sine', 62); noise(t, 0.09, 0.4, 300); }
    if (n === 'end') [392, 466, 587, 784].forEach((f, i) => tone(f, t + i * 0.14, 0.6, 0.18));
  }
  // Musique composée au fil de l'eau : marche aléatoire sur une gamme pentatonique mineure.
  const SC = [0, 3, 5, 7, 10, 12, 15, 17], BASS = [0, 0, -4, -2, 0, 3, -2, -5]; let deg = 3;
  function music() {
    if (!ac || ac.state !== 'running') return;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.25) {
      const root = 196 * 2 ** ([0, -2, 3][stage] / 12), bar = BASS[(beat >> 3) % 8], hz = n => root * 2 ** (n / 12);
      if (beat % 8 === 0 || beat % 8 === 5) tone(hz(bar - 24), nextT, 0.5, 0.2);
      if (running && beat % 4 === 2) noise(nextT, 0.04, 0.1, 5000);
      if (Math.random() < (beat % 2 ? 0.3 : 0.66)) { deg = Math.max(0, Math.min(7, deg + Math.floor(Math.random() * 5) - 2)); tone(hz(SC[deg]), nextT, 0.55, 0.075); if (beat % 8 === 0) tone(hz(SC[deg] + 12), nextT, 0.9, 0.03, 'sine'); }
      beat++; nextT += running ? 0.19 : 0.26;
    }
  }
  $('mute').onclick = () => { mute = !mute; audio(); if (master) master.gain.value = mute ? 0 : 0.5; $('mute').textContent = mute ? 'Son : non' : 'Son : oui'; $('mute').blur(); };

  // ---------- parties ----------
  let mode = 'menu', running = false, foe = 1, stage = 0, g, views, clock = 0, sparks = [], shake = 0, stop = 0, banner = null, ended = false;
  const touch = matchMedia('(pointer:coarse)').matches;
  const show = id => ['menu', 'help', 'end'].forEach(k => $(k).hidden = k !== id);
  function begin(m, f) {
    mode = m; foe = f; stage = m === 'solo' ? [0, 1, 0, 1, 2][f - 1] : Math.floor(Math.random() * 3);
    g = Engine.create(0.8 + (f - 1) * 0.8); views = [{ pose: Art.P.idle.slice() }, { pose: Art.P.idle.slice() }]; sparks = []; ended = false; running = m !== 'menu';
    clearKeys(); banner = m === 'solo' ? { a: 'Combat ' + f + ' sur 5', b: CAST[f].line, t: 60 } : null;
    $('pad').hidden = !(touch && m === 'solo');
  }
  function menu() { begin('menu', 1 + Math.floor(Math.random() * 5)); show('menu'); }
  $('solo').onclick = () => { audio(); show(); begin('solo', 1); };
  $('duo').onclick = () => { audio(); show(); begin('duo', 4); };
  $('how').onclick = () => { show('help'); $('back').focus(); };
  $('back').onclick = () => { show('menu'); $('how').focus(); };
  $('quit').onclick = menu;
  $('next').onclick = () => { show(); const won = g.winner === 0; if (mode === 'solo' && won) { if (foe === 5) return menu(); begin('solo', foe + 1); } else begin(mode, foe); };
  function finish() {
    ended = true; running = false; $('pad').hidden = true;
    const w = g.winner, s = g.f[0].score + ' à ' + g.f[1].score;
    if (mode === 'duo') { $('endT').textContent = names()[w] + ' gagne'; $('endP').textContent = 'Score final : ' + s + '.'; $('next').textContent = 'Revanche'; }
    else if (w === 1) { $('endT').textContent = CAST[foe].name + ' vous a battu'; $('endP').textContent = 'Score final : ' + s + '. Vous reprenez à ce combat.'; $('next').textContent = 'Réessayer'; }
    else if (foe === 5) { $('endT').textContent = me + ' remporte le tournoi !'; $('endP').textContent = 'Maître Corvin s\'incline, ' + s + '. La chouette vous confie le perchoir du sommet' + (guest ? '. Joyeux Noël ' + guest + ' !' : '.'); $('next').textContent = 'Retour au menu'; }
    else { $('endT').textContent = 'Victoire, ' + s; $('endP').textContent = 'Prochain adversaire : ' + CAST[foe + 1].name + '.'; $('next').textContent = 'Combat suivant'; }
    show('end'); $('next').focus();
  }
  const names = () => [me, mode === 'duo' ? 'Joueur 2' : CAST[foe].name];

  function tick() {
    clock++;
    sparks = sparks.filter(p => (p.x += p.vx, p.y += p.vy, p.vy += 0.25, --p.t > 0));
    if (shake > 0) shake--;
    if (stop > 0) { stop--; return; }
    if (mode === 'solo' && banner && banner.t > 0) { banner.t--; g.t = 0; } else {
      const cpu = i => Engine.ai(g, i);
      const a = mode === 'menu' ? cpu(0) : input(0, mode === 'solo'), b = mode === 'duo' ? input(1) : cpu(1);
      edge[0] = {}; edge[1] = {};
      Engine.step(g, [a, b]);
    }
    g.f.forEach((f, i) => { const T = Art.target(f, g.phase, g.t, clock), k = Engine.MOVES[f.act] ? 0.5 : f.act === 'down' ? 0.2 : 0.28; views[i].pose = views[i].pose.map((v, j) => v + (T[j] - v) * k); });
    for (const e of g.events) {
      if (mode !== 'menu') sfx(e);
      if (e === 'hit') { stop = 9; shake = 12; const y = Art.FLOOR - { low: 40, mid: 105, high: 155 }[g.last.lvl]; for (let i = 0; i < 22; i++) sparks.push({ x: g.last.x, y, vx: Math.random() * 12 - 6, vy: Math.random() * -8, t: 18 + Math.random() * 16 }); }
      if (e === 'clash' || e === 'block') { shake = 4; for (let i = 0; i < 7; i++) sparks.push({ x: (g.f[0].x + g.f[1].x) / 2, y: 350, vx: Math.random() * 8 - 4, vy: Math.random() * -5, t: 14 }); }
    }
    if (g.phase === 'over' && g.t > 120 && !ended) { if (mode === 'menu') begin('menu', 1 + Math.floor(Math.random() * 5)); else finish(); }
  }

  // ---------- affichage ----------
  const flakes = Array.from({ length: 80 }, () => ({ x: Math.random() * 960, y: Math.random() * 540, z: 0.5 + Math.random() * 1.5 }));
  function text(t, x, y, size, col, al, max) { c.font = '700 ' + size + 'px Georgia, serif'; c.textAlign = al || 'center'; c.lineJoin = 'round'; c.lineWidth = size / 6; c.strokeStyle = '#14283f'; c.strokeText(t, x, y, max); c.fillStyle = col; c.fillText(t, x, y, max); }
  function hud() {
    const n = names(), cols = [CAST[0].gi, CAST[mode === 'duo' ? 4 : foe].gi];
    [0, 1].forEach(i => { const s = i ? -1 : 1, x = i ? 936 : 24;
      text(n[i], x, 40, 25, '#fff6e4', i ? 'right' : 'left', 330);
      for (let k = 0; k < 8; k++) { c.fillStyle = k < g.f[i].score ? cols[i] : 'rgba(20,40,63,.65)'; c.strokeStyle = '#fff6e4'; c.lineWidth = 2; c.beginPath(); c.arc(x + s * (12 + k * 27), 64, 10, 0, 7); c.fill(); c.stroke(); } });
    text(g.golden ? 'Point décisif' : String(Math.ceil(g.time / 60)), 480, 50, g.golden ? 24 : 42, '#ffc163');
    if (banner && banner.t > 0) { text(banner.a, 480, 180, 46, '#ffc163'); text(banner.b, 480, 222, 23, '#fff6e4', 'center', 880); }
    else if (g.phase === 'intro' && g.t > 48) text('Hajime !', 480, 200, 62, '#fff6e4');
    if (g.phase === 'point') { text(g.last.grade + ' !', 480, 190, 66, '#ffc163'); text(g.last.name + ', ' + g.last.pts + (g.last.pts > 1 ? ' points' : ' point') + ' pour ' + n[g.last.who], 480, 230, 24, '#fff6e4', 'center', 900); }
    if (g.phase === 'over' && !ended) text(n[g.winner] + ' gagne !', 480, 200, 54, '#ffc163', 'center', 900);
  }
  function draw() {
    c.setTransform(cv.width / 960, 0, 0, cv.height / 540, 0, 0); c.save();
    if (shake) c.translate(Math.random() * shake - shake / 2, Math.random() * shake / 2 - shake / 4);
    c.drawImage(scenes[stage], 0, 0, 960, 540);
    const f1 = CAST[mode === 'duo' ? 4 : foe], up = g.phase === 'point' ? g.last.who : g.phase === 'over' ? g.winner : g.phase === 'intro' && g.t > 48 ? 2 : -1;
    Art.owl(c, clock, up, [CAST[0].gi, f1.gi]);
    const order = g.f[1].act === 'down' ? [1, 0] : Engine.MOVES[g.f[0].act] ? [1, 0] : [0, 1];
    order.forEach(i => Art.fighter(c, g.f[i], i ? f1 : CAST[0], views[i], clock));
    c.fillStyle = '#fff3cf'; sparks.forEach(p => { c.beginPath(); c.arc(p.x, p.y, Math.min(5, p.t / 4), 0, 7); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.8)'; flakes.forEach(p => { c.beginPath(); c.arc(p.x, p.y, p.z * 1.4, 0, 7); c.fill(); });
    c.restore(); if (mode !== 'menu') hud();
  }
  function size() { const w = Math.min(1920, Math.max(960, Math.round($('stage').clientWidth * (devicePixelRatio || 1)))); cv.width = w; cv.height = Math.round(w * 9 / 16); }
  addEventListener('resize', size);
  let prev = 0, acc = 0;
  function loop(now) {
    acc += Math.min(100, now - prev); prev = now;
    while (acc >= 1000 / 60) { tick(); acc -= 1000 / 60; flakes.forEach(p => { p.y += p.z; p.x += Math.sin(clock / 50 + p.z * 9) * 0.6; if (p.y > 545) { p.y = -5; p.x = Math.random() * 960; } }); }
    music(); draw(); requestAnimationFrame(loop);
  }
  size(); menu(); requestAnimationFrame(loop);
  window.__game = () => ({ g, mode, foe, ended });
})();
