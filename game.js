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
  // Codes physiques : A S D en QWERTY tombent sur Q S D en AZERTY.
  const KEYS = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'p', KeyS: 'k', KeyD: 'b' };
  let held = {}, edge = {};
  const touch = matchMedia('(pointer:coarse)').matches;
  const L = touch ? { l: 'Gauche', r: 'Droite', u: 'Haut', d: 'Bas', p: 'Poing', k: 'Pied', b: 'Garde' }
    : { l: '←', r: '→', u: '↑', d: '↓', p: fr ? 'Q' : 'A', k: 'S', b: 'D' };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  // 'avant+k' devient : [avant] + [G]
  function combo(spec) {
    const s = el('span', 'combo');
    spec.split(' ').forEach(t => s.append(t === '+' || t === 'puis' ? el('i', '', t) : t === 'avant' ? el('kbd', 'word', 'avant') : el('kbd', '', L[t]))); return s;
  }
  if (touch) document.body.classList.add('touch');
  [['k1', 'Se déplacer', [['r l', 'Avancer, reculer'], ['u', 'Sauter'], ['d', 'Se baisser'], ['b', 'Garde'], ['d + b', 'Garde basse']]],
   ['k2', 'Frapper', [['p', 'Poing', '1 pt'], ['k', 'Pied', '2 pts'], ['avant + k', 'Pied tête', '3 pts'], ['u puis k', 'Pied sauté', '3 pts'], ['d + k', 'Balayage', '1 pt']]]].forEach(([id, title, rows]) => {
    const box = $(id); box.append(el('h3', '', title));
    rows.forEach(r => { const d = el('div', 'kr'); d.append(combo(r[0]), el('span', '', r[1]), el('b', '', r[2] || '')); box.append(d); });
  });
  function still(cv, pose, y) {
    const c2 = cv.getContext('2d'); c2.clearRect(0, 0, cv.width, cv.height); c2.save(); const z = cv.height / 215; c2.scale(z, z); c2.translate(cv.width / z / 2 - 22, 200 - Art.FLOOR);
    Art.fighter(c2, { x: 0, y: y || 0, vx: 0, face: 1, act: 'idle', t: 0 }, CAST[0], { pose }, 0); c2.restore();
  }
  [['Poing', 'p', '1 point', 'punch1'], ['Pied au corps', 'k', '2 points', 'kick1'], ['Pied à la tête', 'avant + k', '3 points', 'high1'], ['Pied sauté', 'u puis k', '3 points', 'air1', 22],
   ['Balayage', 'd + k', '1 point, passe sous la garde haute', 'sweep1'], ['Poing bas', 'd + p', '1 point', 'low1'], ['Garde haute', 'b', 'arrête corps et tête', 'block'], ['Garde basse', 'd + b', 'arrête corps et jambes', 'blockLow']].forEach(m => {
    const d = el('div', 'card'), v = el('canvas'); v.width = 260; v.height = 190; still(v, Art.P[m[3]], m[4]);
    d.append(v, el('strong', '', m[0]));
    d.append(combo(m[1]), el('small', '', m[2])); $('cards').append(d); });
  // ---------- point de vue ----------
  let first = false, zoom = { k: 1, x: 480, y: 270 }, hurt = 0, flip = false;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  try { first = localStorage.getItem('vue') === '1'; } catch (e) {}
  function setView(v) {
    first = v; try { localStorage.setItem('vue', v ? '1' : '3'); } catch (e) {}
    document.querySelectorAll('#view button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === '1') === v)));
    document.querySelector('#pad [data-k=l]').textContent = v ? 'Reculer' : 'Gauche'; document.querySelector('#pad [data-k=r]').textContent = v ? 'Avancer' : 'Droite';
    if (g) FP.tick(g, views, true);
  }
  document.querySelectorAll('#view button').forEach(b => { b.onclick = () => setView(b.dataset.v === '1'); });
  // vainqueur en 1re personne : on savoure sa victoire, puis la caméra sort pour montrer la fête
  const inFirst = () => first && !(g.phase === 'over' && g.winner === 0 && g.t > 85);
  const ahead = () => g.f[1].x >= g.f[0].x ? 1 : -1;
  function press(k) { if (!held[k]) edge[k] = 1; held[k] = 1; }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' && mode !== 'menu') return menu();
    const k = KEYS[e.code]; if (!k || !running) return;
    e.preventDefault(); if (!e.repeat) press(k);
  });
  addEventListener('keyup', e => { if (KEYS[e.code]) held[KEYS[e.code]] = 0; });
  addEventListener('blur', clearKeys);
  function clearKeys() { held = {}; edge = {}; }
  document.querySelectorAll('#pad button').forEach(b => {
    b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); press(b.dataset.k); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { b.classList.remove('on'); held[b.dataset.k] = 0; };
  });
  function input() {
    const h = k => held[k] ? 1 : 0, e = k => edge[k] ? 1 : 0;
    const back = first && ahead() < 0; // en 1re personne, droite = avancer, toujours
    return { l: h(back ? 'r' : 'l'), r: h(back ? 'l' : 'r'), u: h('u') || e('u'), d: h('d'), b: h('b'), pp: e('p'), kp: e('k') };
  }

  // ---------- son ----------
  let ac, master, mute = false, beat = 0, nextT = 0;
  function audio() {
    if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = mute ? 0 : 0.5; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 12; master.connect(lim).connect(ac.destination); nextT = ac.currentTime + 0.1; } catch (e) { return; }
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
    if (n === 'rei') { tone(520, t, 1.1, 0.18, 'sine'); tone(1042, t, 0.8, 0.07, 'sine'); }
    if (n === 'hajime' || n === 'golden') { tone(96, t, 0.7, 0.6, 'sine', 62); noise(t, 0.09, 0.4, 300); }
    if (n === 'point') { tone(660, t, 0.25, 0.2); tone(990, t + 0.09, 0.35, 0.2); }
    if (n === 'end') [392, 466, 587, 784].forEach((f, i) => tone(f, t + i * 0.14, 0.6, 0.18));
  }
  // ---------- voix et répliques ----------
  const TALK = [
    { in: ['Je suis venu de loin pour ça.', 'On se réchauffe un peu ?', 'Prêt quand tu veux.'], pt: ['Et voilà !', 'Celui-là, je l\'ai senti partir.', 'La barbe tient bon !', 'Je commence à m\'amuser.'], ko: ['Ouille, la neige est dure.', 'Bien vu.'], win: 'Merci à tous, quel public !' },
    { in: ['Moi, je tape d\'abord !'], pt: ['Ha ! Trop rapide !', 'T\'as vu ça ?'], ko: ['Même pas mal !', 'Hé, j\'étais pas prêt !'], win: 'C\'est moi le meilleur !' },
    { in: ['Respire. Après, ce sera trop tard.'], pt: ['Tu t\'es découvert.', 'Patience récompensée.'], ko: ['Intéressant.', 'Je retiens la leçon.'], win: 'Le calme gagne toujours.' },
    { in: ['J\'ai fendu dix stères ce matin.'], pt: ['Et une bûche !', 'Ça tombe bien droit.'], ko: ['Solide, le petit gars.', 'Aïe, mon dos.'], win: 'Allez, je paie la soupe.' },
    { in: ['Rate un seul coup, pour voir.'], pt: ['Je t\'attendais.', 'Trop lent !'], ko: ['Tu vas le regretter.', 'Pas mal du tout.'], win: 'Reviens l\'hiver prochain.' },
    { in: ['Vingt hivers que j\'attends un vrai duel.'], pt: ['Encore un effort.', 'La montagne ne plie pas.'], ko: ['Enfin !', 'Voilà un beau geste.'], win: 'Le sommet reste à moi.' }];
  let bub = null, cheer = 0, cheerT = 0, acts = ['', ''], later = [];
  const who = i => i ? foe : 0, pick = a => a[Math.floor(Math.random() * a.length)];
  function speak(i, txt, t) { bub = { i, txt, t: t || 110 }; if (ac && !mute) Voix.say(ac, master, who(i), txt); }
  function referee(txt) { if (ac && !mute) Voix.say(ac, master, 'arbitre', txt, true); }
  function cry(i, v) { if (ac) Voix.cry(ac, master, who(i), v); }
  function acclaim(lv, sec) { cheer = lv; cheerT = sec * 60; if (ac && mode !== 'menu') Voix.crowd(ac, master, Math.min(6, sec + 0.5), lv * 0.9); }
  // charge d'avance ce que le combat va utiliser
  function preload() {
    if (!ac) return; ['Reï !', 'Hajimé !', 'Youko !', 'Ippone !', 'Waza ari !', 'Point décisif !'].forEach(t => Voix.load(ac, 'arbitre-' + Voix.slug(t))); Voix.load(ac, 'foule');
    [0, foe].forEach(n => { const T = TALK[n]; [...T.in, ...T.pt, ...T.ko, T.win].forEach(t => Voix.load(ac, n + '-' + Voix.slug(t))); [0, 1, 2].forEach(k => Voix.load(ac, n + '-cri-' + k)); [0, 1].forEach(k => Voix.load(ac, n + '-aie-' + k)); });
  }
  function voices() {
    if (bub && --bub.t <= 0) bub = null;
    if (cheerT > 0) cheerT--; else cheer *= 0.95;
    later = later.filter(q => --q.t > 0 || (q.f(), false));
    g.f.forEach((f, i) => { const m = Engine.MOVES[f.act]; if (m && acts[i] !== f.act && mode !== 'menu' && (m.pts > 1 || Math.random() < 0.5)) cry(i, 0.45 + m.pts * 0.12); acts[i] = f.act; });
  }
  function react(e) {
    const p = g.last;
    if (e === 'hit') acclaim(p.who ? 0.25 + p.pts * 0.08 : 0.35 + p.pts * 0.15, 1.3 + p.pts * 0.3);
    if (mode === 'menu') { if (e === 'end') acclaim(0.8, 2); return; }
    if (e === 'rei') { bub = null; referee('Reï !'); }
    if (e === 'hajime') { bub = null; referee('Hajimé !'); }
    if (e === 'golden') referee('Point décisif !');
    if (e === 'hit') { if (ac) Voix.ouch(ac, master, who(1 - p.who)); referee(p.grade === 'YUKO' ? 'Youko !' : p.grade === 'IPPON' ? 'Ippone !' : 'Waza ari !');
      const s = Math.random() < 0.3 ? 1 - p.who : p.who; if (g.f[p.who].score < Engine.TARGET) later.push({ t: 45, f: () => speak(s, pick(TALK[who(s)][s === p.who ? 'pt' : 'ko']), 105) }); }
    if (e === 'end') { acclaim(g.winner ? 0.5 : 1, g.winner ? 3 : 5.5); cry(g.winner, 0.8); later.push({ t: 50, f: () => speak(g.winner, TALK[who(g.winner)].win, 150) });
      const cols = g.winner ? [CAST[foe].gi, CAST[foe].belt] : ['#ffb04a', '#5fc4b8', '#e0705a', '#fff6e4'];
      for (let i = 0; i < (g.winner ? 45 : 110); i++) sparks.push({ x: Math.random() * 960, y: -Math.random() * 420, vx: Math.random() * 2 - 1, vy: 1, t: 300, col: cols[i % cols.length] }); }
  }
  // feux d'artifice quand le tournoi est gagné
  function firework() { const x = 120 + Math.random() * 720, y = 70 + Math.random() * 130, col = ['#ffb04a', '#5fc4b8', '#e0705a', '#fff6e4'][Math.floor(Math.random() * 4)];
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, v = 1.5 + Math.random() * 2.5; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 45 + Math.random() * 25, col }); } if (ac) { noise(ac.currentTime, 0.35, 0.35, 260); noise(ac.currentTime + 0.1, 0.5, 0.12, 2600); } }
  let bus, musicVol;
  function music() {
    if (!ac || ac.state !== 'running') return;
    if (!bus) { bus = ac.createDynamicsCompressor(); const v = ac.createGain(); v.gain.value = 1.3; bus.connect(v).connect(master); musicVol = v.gain; }
    musicVol.setTargetAtTime(Voix.talking(ac) ? 0.5 : 1.3, ac.currentTime, 0.12); // la musique s'efface quand on parle
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.2) {
      Music.step(ac, bus, beat++, nextT, { key: [0, 2, -2][stage], full: running });
      nextT += Music.dur(running && (g.golden || g.time < 600));
    }
  }
  addEventListener('pointerdown', audio); addEventListener('keydown', audio);
  $('mute').onclick = () => { mute = !mute; audio(); if (mute) Voix.hush(); if (master) master.gain.value = mute ? 0 : 0.5; $('mute').textContent = mute ? 'Son : non' : 'Son : oui'; $('mute').blur(); };

  // ---------- parties ----------
  let mode = 'menu', running = false, foe = 1, stage = 0, g, views, clock = 0, sparks = [], shake = 0, stop = 0, banner = null, ended = false;
  let cam = false, okHold = 0;
  const show = id => ['menu', 'help', 'end', 'tuto'].forEach(k => $(k).hidden = k !== id);
  function begin(m, f) {
    mode = m; foe = f; stage = m === 'solo' ? [0, 1, 0, 1, 2][f - 1] : Math.floor(Math.random() * 3);
    g = Engine.create(cam ? (f - 1) * 0.55 : 0.8 + (f - 1) * 0.8); beat = running ? beat : 0; views = [{ pose: Art.P.idle.slice() }, { pose: Art.P.idle.slice() }]; sparks = []; ended = false; running = m !== 'menu';
    clearKeys(); banner = m === 'solo' ? { a: 'Combat ' + f + ' sur 5', b: CAST[f].line, t: 215 } : null;
    bub = null; later = []; if (m === 'solo') preload(); cheer = cheerT = 0; hurt = 0; flip = false; zoom = { k: 1, x: 480, y: 270 }; FP.tick(g, views, true); acts = ['', '']; Voix.hush();
    if (m === 'solo') later.push({ t: 25, f: () => speak(1, pick(TALK[f].in), 95) }, { t: 128, f: () => speak(0, pick(TALK[0].in), 95) });
    $('pad').hidden = !(touch && m === 'solo' && !cam); $('live').hidden = !(cam && m === 'solo');
  }
  function menu() { cam = false; Cam.listener = null; Cam.stop(); begin('menu', 1 + Math.floor(Math.random() * 5)); show('menu'); }
  $('solo').onclick = () => { audio(); show(); begin('solo', 1); };
  $('camB').onclick = () => { audio(); openTuto(); };
  $('recal').onclick = () => { Cam.motion.reset(); $('recal').blur(); };
  $('how').onclick = () => { show('help'); $('back').focus(); };
  $('back').onclick = () => { show('menu'); $('how').focus(); };
  $('quit').onclick = menu;
  $('next').onclick = () => { show(); const won = g.winner === 0; if (mode === 'solo' && won) { if (foe === 5) return menu(); begin('solo', foe + 1); } else begin(mode, foe); };
  function finish() {
    ended = true; running = false; $('pad').hidden = true;
    const w = g.winner, s = g.f[0].score + ' à ' + g.f[1].score;
    if (w === 1) { $('endT').textContent = CAST[foe].name + ' vous a battu'; $('endP').textContent = 'Score final : ' + s + '. Vous reprenez à ce combat.'; $('next').textContent = 'Réessayer'; }
    else if (foe === 5) { $('endT').textContent = me + ' remporte le tournoi !'; $('endP').textContent = 'Maître Corvin s\'incline, ' + s + '. La chouette vous confie le perchoir du sommet' + (guest ? '. Joyeux Noël ' + guest + ' !' : '.'); $('next').textContent = 'Retour au menu'; }
    else { $('endT').textContent = 'Victoire, ' + s; $('endP').textContent = 'Prochain adversaire : ' + CAST[foe + 1].name + '.'; $('next').textContent = 'Combat suivant'; }
    if (cam) $('endP').textContent += ' Gardez les deux poings devant le visage 2 secondes pour continuer.';
    okHold = 0; show('end'); $('next').focus();
  }
  // ---------- mode webcam : tutoriel ----------
  const STEPS = [
    { t: 'Placez-vous', d: 'Reculez de 2 à 3 mètres : on doit vous voir de la tête aux pieds. Restez droit, bras le long du corps.', pose: ['stand', 'stand'], n: 1 },
    { t: 'Coup de poing', d: 'Ramenez le poing, puis tendez vite le bras à hauteur d\'épaule.', ev: 'punch', pose: ['idle', 'punch1'], n: 2 },
    { t: 'Garde', d: 'Levez les deux poings devant le visage et tenez une seconde.', held: 'b', pose: ['idle', 'block'], n: 1 },
    { t: 'Pied au corps', d: 'Levez un pied à hauteur du genou de l\'autre jambe, puis reposez-le.', ev: 'kick', pose: ['idle', 'kick1'], n: 2 },
    { t: 'Pied à la tête', d: 'Même geste, mais montez le pied jusqu\'à la hanche. Échauffez-vous, ou passez l\'étape.', ev: 'high', pose: ['idle', 'high1'], n: 1 },
    { t: 'Se déplacer', d: 'Faites un grand pas à droite, puis un grand pas à gauche. Revenez au centre pour vous arrêter.', both: true, pose: ['idle', 'idle'], n: 2, slide: true },
    { t: 'Se baisser', d: 'Pliez les genoux. Baissé, un coup de pied devient un balayage.', held: 'd', pose: ['idle', 'crouch'], n: 1 },
    { t: 'Sauter', d: 'Sautez sur place, si le plancher et les voisins sont d\'accord.', ev: 'jump', pose: ['idle', 'jump'], n: 1, hop: true }];
  const STAND = Art.P.stand, SIDE = STEPS[5];
  const DEPTH = { t: 'Avancer et reculer', d: 'Faites un grand pas vers l\'écran, puis un grand pas en arrière. Revenez à votre place pour vous arrêter.', both: true, depth: true, pose: ['idle', 'idle'], n: 2 };
  let si = 0, cnt = 0, since = 0, sides = {}, okT = 0, demo = STAND.slice();
  async function openTuto() {
    show('tuto'); si = 0; STEPS[5] = first ? DEPTH : SIDE; $('tT').textContent = 'Mode webcam'; $('tMsg').textContent = ''; $('tSkip').hidden = $('tGo').hidden = $('tRetry').hidden = true; $('tN').textContent = '';
    try { if (!await Cam.start(m => $('tD').textContent = m)) return; } catch (e) { $('tD').textContent = e.message; $('tRetry').hidden = false; return; }
    Cam.listener = tutoFeed; step(0);
  }
  function step(i) {
    si = i; cnt = 0; since = 0; sides = {}; okT = 0;
    if (i >= STEPS.length) { $('tT').textContent = 'Vous êtes prêt !'; $('tD').textContent = 'Le combat s\'arrête tout seul si vous sortez de l\'image. Levez la garde 2 secondes, ou cliquez, pour commencer.'; $('tN').textContent = ''; $('tMsg').textContent = ''; $('tSkip').hidden = true; $('tGo').hidden = false; $('tGo').textContent = 'Combattre'; return; }
    const s = STEPS[i]; $('tT').textContent = s.t; $('tD').textContent = s.d; $('tN').textContent = 'Étape ' + (i + 1) + ' sur ' + STEPS.length; $('tMsg').textContent = s.n > 1 ? '0 sur ' + s.n : '';
    $('tSkip').hidden = $('tGo').hidden = i === 0; $('tGo').textContent = 'Passer le tutoriel';
  }
  function tutoFeed(o, t) {
    if (si === 0) {
      if (o.events.includes('calibrated')) { sfx('point'); return step(1); }
      $('tMsg').textContent = !o.ok ? 'Je ne vous vois pas encore.' : !o.full ? 'Reculez encore : je ne vois pas vos pieds.' : o.progress > 0 ? 'Ne bougez plus… ' + Math.round(o.progress * 100) + ' %' : 'Bras le long du corps, sans bouger.'; return;
    }
    if (si >= STEPS.length) { since = o.b ? since || t : 0; if (since && t - since > 2000) camFight(); return; }
    if (okT) { if (t - okT > 900) step(si + 1); return; }
    const s = STEPS[si], before = cnt;
    if (!o.ok) { $('tMsg').textContent = 'Revenez dans l\'image.'; return; }
    if (s.ev) cnt += o.events.filter(e => e === s.ev).length;
    if (s.held) { since = o[s.held] ? since || t : 0; if (since && t - since > (s.held === 'b' ? 900 : 350)) cnt = 1; }
    if (s.both) { if (s.depth ? o.far : o.l) sides.l = 1; if (s.depth ? o.near : o.r) sides.r = 1; cnt = (sides.l || 0) + (sides.r || 0); }
    if (cnt > before) sfx('point');
    if (cnt >= s.n) { okT = t; $('tMsg').textContent = 'Bien !'; } else $('tMsg').textContent = s.n > 1 ? cnt + ' sur ' + s.n : '';
  }
  function camFight() { Cam.listener = null; Cam.pulse = {}; cam = true; show(); begin('solo', 1); }
  $('tSkip').onclick = () => step(si + 1); $('tGo').onclick = camFight; $('tQuit').onclick = menu; $('tRetry').onclick = openTuto;
  function drawTuto() {
    Cam.draw($('tCam')); const s = STEPS[Math.min(si, STEPS.length - 1)], hit = clock % 90 > 45, T = s.pose[hit ? 1 : 0], P = T === 'stand' ? STAND : Art.P[T];
    demo = demo.map((v, j) => v + (P[j] - v) * 0.25); const v = $('tDemo'); still(v, demo, s.hop && hit ? Math.sin((clock % 90 - 45) / 45 * Math.PI) * 28 : 0);
    v.style.transform = s.slide ? 'translateX(' + Math.sin(clock / 28) * 18 + '%)' : s.depth ? 'scale(' + (0.85 + Math.sin(clock / 28) * 0.15) + ')' : '';
  }

  const names = () => [me, CAST[foe].name];

  function tick() {
    clock++;
    sparks = sparks.filter(p => (p.x += p.vx, p.y += p.vy, p.vy += p.col ? 0.02 : 0.25, --p.t > 0));
    if (shake > 0) shake--;
    if (stop > 0) { stop--; return; }
    if (running && (edge.p || edge.k)) { // un coup passe les saluts et la fête
      if (g.phase === 'salute' && !(banner && banner.t > 0) && g.t > 5) { g.phase = 'intro'; g.t = 0; edge = {}; }
      if (g.phase === 'over' && g.t > 60 && g.t < Engine.PARTY.end) { g.t = Engine.PARTY.end; edge = {}; }
    }
    if (banner && banner.t > 5 && banner.t < 215 && (edge.p || edge.k)) { banner.t = 1; later = []; bub = null; Voix.hush(); }
    if (cam && ended) { okHold = Cam.last.b && Cam.ready() ? okHold + 1 : 0; if (okHold > 120) { okHold = 0; $('next').click(); return; } }
    if (cam && running && !Cam.ready()) { Cam.pulse = {}; return; }
    if (mode === 'solo' && banner && banner.t > 0) { banner.t--; g.t = 0; } else {
      const cpu = i => Engine.ai(g, i);
      const a = mode === 'menu' ? cpu(0) : cam ? Cam.input(first ? ahead() : g.f[0].face, first) : input(), b = cpu(1);
      edge = {};
      const was = g.f[0].act; Engine.step(g, [a, b]); const now = g.f[0].act;
      if (cam && now !== was && Engine.MOVES[now]) flip = ['punch', 'low'].includes(now) ? Cam.motion.arm === 0 : Cam.motion.foot === 1; else if (!cam) flip = false;
    }
    g.f.forEach((f, i) => { const T = Art.target(f, g.phase, g.t, clock, who(i) % 3), k = g.phase === 'salute' || f.act === 'lose' || f.act === 'win' && f.t > Engine.PARTY.bow ? 0.11 : Engine.MOVES[f.act] ? 0.5 : f.act === 'down' ? 0.2 : 0.28; views[i].pose = views[i].pose.map((v, j) => v + (T[j] - v) * k); });
    views[0].cup = g.phase === 'over' && g.winner === 0 && foe === 5 && mode === 'solo';
    if (views[0].cup && !ended && g.t % 34 === 5) firework();
    FP.tick(g, views); if (hurt > 0) hurt--;
    { const w = g.phase === 'over' && mode !== 'menu' ? g.f[g.winner] : null, bow = w && g.t > Engine.PARTY.bow - 10, k = !w || first && g.winner ? 1 : bow ? 1.2 : 1.5, to = { k, x: w ? bow ? (g.f[0].x + g.f[1].x) / 2 : w.x : 480, y: w ? 330 : 270 };
      ['k', 'x', 'y'].forEach(q => { zoom[q] += (to[q] - zoom[q]) * 0.06; }); }
    for (const e of g.events) {
      if (mode !== 'menu') sfx(e);
      react(e);
      if (e === 'hit') { stop = 9; shake = 12; const y = Art.FLOOR - { low: 40, mid: 105, high: 155 }[g.last.lvl]; const q = first ? FP.project(g.f[1].x, Art.FLOOR - y, 0) : [g.last.x, y]; if (g.last.who) hurt = 40;
        if (!first || !g.last.who) for (let i = 0; i < 22; i++) sparks.push({ x: q[0], y: q[1], vx: Math.random() * 12 - 6, vy: Math.random() * -8, t: 18 + Math.random() * 16 }); }
      if (e === 'clash' || e === 'block') { shake = 4; for (let i = 0; i < 7; i++) sparks.push({ x: first ? 480 : (g.f[0].x + g.f[1].x) / 2, y: first ? 300 : 350, vx: Math.random() * 8 - 4, vy: Math.random() * -5, t: 14 }); }
    }
    voices();
    if (g.phase === 'over' && g.t > Engine.PARTY.end && !ended) { if (mode === 'menu') begin('menu', 1 + Math.floor(Math.random() * 5)); else finish(); }
  }

  // ---------- affichage ----------
  const flakes = Array.from({ length: 80 }, () => ({ x: Math.random() * 960, y: Math.random() * 540, z: 0.5 + Math.random() * 1.5 }));
  function text(t, x, y, size, col, al, max) { c.font = '700 ' + size + 'px Georgia, serif'; c.textAlign = al || 'center'; c.lineJoin = 'round'; c.lineWidth = size / 6; c.strokeStyle = '#14283f'; c.strokeText(t, x, y, max); c.fillStyle = col; c.fillText(t, x, y, max); }
  function hud() {
    const n = names(), up = inFirst() ? 56 : 0, cols = [CAST[0].gi, CAST[foe].gi];
    [0, 1].forEach(i => { const s = i ? -1 : 1, x = i ? 936 : 24;
      c.save(); c.translate(x + s * 27, 48); c.fillStyle = 'rgba(20,40,63,.75)'; c.beginPath(); c.arc(0, 0, 31, 0, 7); c.fill(); c.scale(s * 1.12, 1.12); Art.head(c, i ? CAST[foe] : CAST[0], 0, false); c.restore();
      const hx = x + s * 68;
      text(n[i], hx, 40, 25, '#fff6e4', i ? 'right' : 'left', 290);
      for (let k = 0; k < 8; k++) { c.fillStyle = k < g.f[i].score ? cols[i] : 'rgba(20,40,63,.65)'; c.strokeStyle = '#fff6e4'; c.lineWidth = 2; c.beginPath(); c.arc(hx + s * (10 + k * 27), 64, 10, 0, 7); c.fill(); c.stroke(); } });
    if (cam && running && !Cam.ready()) { const o = Cam.last; text(Cam.motion.base ? 'Revenez dans l\'image' : 'Recentrage', 480, 270, 46, '#ffc163'); if (!Cam.motion.base) text(o.full ? 'Bras le long du corps, ne bougez plus : ' + Math.round(o.progress * 100) + ' %' : 'Reculez jusqu\'à voir vos pieds', 480, 310, 24, '#fff6e4'); }
    text(g.golden ? 'Point décisif' : String(Math.ceil(g.time / 60)), 480, 50, g.golden ? 24 : 42, '#ffc163');
    if (banner && banner.t > 0) { text(banner.a, 480, 180 - up, 46, '#ffc163'); text(banner.b, 480, 222 - up, 23, '#fff6e4', 'center', 880); }
    else if (g.phase === 'salute' && g.t >= Engine.SALUTE.from - 4 && g.t < Engine.SALUTE.to + 8) text('Rei !', 480, 180 - up, 54, '#fff6e4');
    else if (g.phase === 'intro' && g.t > 48) text('Hajime !', 480, 200 - up, 62, '#fff6e4');
    if (g.phase === 'point') { text(g.last.grade + ' !', 480, 172 - up, 62, '#ffc163'); text(g.last.name + ', ' + g.last.pts + (g.last.pts > 1 ? ' points' : ' point') + ' pour ' + n[g.last.who], 480, 208 - up, 24, '#fff6e4', 'center', 900); }
    if (g.phase === 'over' && !ended) text(n[g.winner] + ' gagne !', 480, 512, 50, '#ffc163', 'center', 900);
  }
  function draw() {
    c.setTransform(cv.width / 960, 0, 0, cv.height / 540, 0, 0); c.save();
    if (shake && !calm) c.translate(Math.random() * shake - shake / 2, Math.random() * shake / 2 - shake / 4);
    const f1 = CAST[foe], up = g.phase === 'point' ? g.last.who : g.phase === 'over' ? g.winner : g.phase === 'intro' && g.t > 48 ? 2 : -1;
    const fp = inFirst(), zx = Math.min(960 - 480 / zoom.k, Math.max(480 / zoom.k, zoom.x)), zy = Math.min(540 - 270 / zoom.k, Math.max(270 / zoom.k, zoom.y));
    if (fp) FP.draw(c, { g, views, cast: [CAST[0], f1], scene: scenes[stage], stage, clock, cheer, up, arms: cam && Cam.ready() ? Cam.arms() : null, flip, calm });
    else {
    c.save(); c.translate(480, 270); c.scale(zoom.k, zoom.k); c.translate(-zx, -zy);
    c.drawImage(scenes[stage], 0, 0, 960, 540);
    Art.crowd(c, clock, cheer, CAST[0].gi);
    Art.owl(c, clock, up, [CAST[0].gi, f1.gi]);
    const order = g.f[1].act === 'down' ? [1, 0] : Engine.MOVES[g.f[0].act] ? [1, 0] : [0, 1];
    order.forEach(i => Art.fighter(c, g.f[i], i ? f1 : CAST[0], views[i], clock)); c.restore();
    }
    sparks.forEach(p => { c.fillStyle = p.col || '#fff3cf'; c.beginPath(); c.arc(p.x, p.y, Math.min(5, p.t / 4), 0, 7); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.8)'; flakes.forEach(p => { c.beginPath(); c.arc(p.x, p.y, p.z * 1.4, 0, 7); c.fill(); });
    c.restore();
    if (fp && hurt && mode !== 'menu') { const v = c.createRadialGradient(480, 270, 180, 480, 270, 560); v.addColorStop(0, 'rgba(190,40,40,0)'); v.addColorStop(1, 'rgba(190,40,40,' + hurt / 55 + ')'); c.fillStyle = v; c.fillRect(0, 0, 960, 540); }
    if (mode !== 'menu') hud();
    if (bub && mode !== 'menu' && !ended) { const f = g.f[bub.i], low = f.act === 'down';
      if (fp && !bub.i) Art.bubble(c, 480, g.phase === 'over' ? 440 : 505, bub.txt, 0);
      else if (fp) { const q = FP.project(f.x, low ? 60 : 208 + f.y, 0); Art.bubble(c, Math.min(900, Math.max(60, q[0])), Math.max(banner && banner.t > 0 ? 218 : 130, q[1]), bub.txt, 1); }
      else { const bx = f.x - (low ? f.face * 78 : 0), by = Art.FLOOR - f.y - (low ? 62 : f.act === 'win' ? 226 : 192); Art.bubble(c, (bx - zx) * zoom.k + 480, Math.max(130, (by - zy) * zoom.k + 270), bub.txt, f.face); } }
  }
  function size() { const w = Math.min(1920, Math.max(960, Math.round($('stage').clientWidth * (devicePixelRatio || 1)))); cv.width = w; cv.height = Math.round(w * 9 / 16); }
  addEventListener('resize', size);
  let prev = 0, acc = 0;
  function loop(now) {
    acc += Math.min(100, now - prev); prev = now;
    while (acc >= 1000 / 60) { tick(); acc -= 1000 / 60; flakes.forEach(p => { p.y += p.z; p.x += Math.sin(clock / 50 + p.z * 9) * 0.6; if (p.y > 545) { p.y = -5; p.x = Math.random() * 960; } }); }
    music(); draw(); if (!$('tuto').hidden) drawTuto(); if (cam && mode === 'solo') Cam.draw($('liveC')); requestAnimationFrame(loop);
  }
  size(); menu(); setView(first); requestAnimationFrame(loop);
  window.__game = () => ({ g, mode, foe, ended, cam, si, bub, cheer, first, views });
})();
