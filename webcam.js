// Webcam : tout est calculé dans le navigateur, aucune image n'est envoyée ni enregistrée.
(function (root) {
  const LINKS = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]];
  const motion = new Motion();
  let stream, video, model, raf, lastV = -1, lm = null, token = 0;
  const cam = { on: false, last: { events: [] }, motion, listener: null, pulse: {} };
  cam.start = async function (say) {
    const my = ++token;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Ce navigateur ne donne pas accès à la webcam.');
    say('Autorisez la webcam dans la fenêtre du navigateur.');
    let s;
    try { s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false }); }
    catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'La webcam a été refusée. Autorisez-la dans la barre d\'adresse, puis réessayez.' : e.name === 'NotFoundError' ? 'Aucune webcam trouvée.' : 'La webcam ne répond pas. Une autre application l\'utilise peut-être.'); }
    if (my !== token) { s.getTracks().forEach(t => t.stop()); return false; }
    stream = s; video = document.createElement('video'); video.muted = video.playsInline = true; video.srcObject = stream; await video.play();
    if (!model) {
      say('Chargement de la détection de mouvement (20 Mo la première fois)…');
      try {
        const V = await import('./vendor/mediapipe/vision_bundle.mjs');
        const files = { wasmLoaderPath: 'vendor/mediapipe/vision_wasm_internal.js', wasmBinaryPath: 'vendor/mediapipe/vision_wasm_internal.wasm' };
        const make = d => V.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'vendor/mediapipe/pose_landmarker_lite.task', delegate: d }, runningMode: 'VIDEO', numPoses: 1 });
        try { model = await make('GPU'); } catch (e) { model = await make('CPU'); }
      } catch (e) { console.error(e); if (my === token) cam.stop(); throw new Error('La détection de mouvement n\'a pas pu se charger. Vérifiez la connexion et réessayez.'); }
    }
    if (my !== token) return false;
    motion.reset(); cam.pulse = {}; cam.on = true; loop(); return true;
  };
  cam.stop = function () { token++; cam.on = false; cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; lm = null; };
  cam.feed = function (points, world, t, aspect) {
    lm = points; track(world, t); const o = cam.last = motion.feed(points, world, t, aspect);
    o.events.forEach(e => { if (e !== 'calibrated') cam.pulse[e] = t; });
    if (cam.listener) cam.listener(o, t);
  };
  function loop() {
    raf = requestAnimationFrame(loop);
    if (cam.fake || !video || video.readyState < 2 || video.currentTime === lastV) return;
    lastV = video.currentTime; const t = performance.now(), r = model.detectForVideo(video, t);
    cam.feed(r.landmarks[0] || null, r.worldLandmarks[0] || null, t, video.videoWidth / video.videoHeight);
  }
  // true si le joueur est calibré et visible
  cam.ready = () => !!motion.base && performance.now() - motion.seen < 1200;
  let hold = {};
  // bras réels du joueur, relatifs à l'épaule, pour la vue 1re personne : x à droite, y en haut, z vers l'avant
  let arms = null, armsT = 0;
  function track(world, t) {
    if (!world) return;
    const rel = (a, b) => [(world[b].x - world[a].x) * -105, (world[b].y - world[a].y) * -105, (world[b].z - world[a].z) * -105];
    const now = [[11, 13, 15], [12, 14, 16]].map(([s, e, w]) => [rel(s, e), rel(s, w)]);
    arms = arms && t - armsT < 500 ? arms.map((A, i) => A.map((q, j) => q.map((v, n) => v * 0.45 + now[i][j][n] * 0.55))) : now; armsT = t;
  }
  cam.arms = () => performance.now() - armsT < 500 ? arms : null;
  // depth : vue 1re personne, on avance vers l'écran au lieu de se déplacer de côté
  cam.input = function (face, depth) {
    const t = performance.now(), o = cam.last, P = cam.pulse, fwd = face > 0 ? 'r' : 'l';
    const take = k => { const v = P[k] && t - P[k] < 250; P[k] = 0; return v ? 1 : 0; };
    const go = depth ? { [fwd]: o.near, [face > 0 ? 'l' : 'r']: o.far } : o;
    const i = { l: go.l, r: go.r, u: 0, d: o.d, b: o.b, pp: take('punch'), kp: 0 };
    if (take('jump')) i.u = 1;
    if (take('kick')) { i.kp = 1; hold = { t: t + 180, dir: null }; }
    if (take('high')) { i.kp = 1; hold = { t: t + 180, dir: fwd }; }
    if (t < hold.t) { i.l = i.r = 0; if (hold.dir) { i[hold.dir] = 1; i.d = 0; } }
    return i;
  };
  cam.draw = function (cv) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.fillStyle = '#0b1626'; c.fillRect(0, 0, W, H);
    if (!video || !video.videoWidth) return;
    const k = Math.min(W / video.videoWidth, H / video.videoHeight), w = video.videoWidth * k, h = video.videoHeight * k;
    c.save(); c.translate((W + w) / 2, (H - h) / 2); c.scale(-1, 1); c.drawImage(video, 0, 0, w, h);
    if (lm) {
      c.lineCap = 'round'; c.lineWidth = Math.max(3, W / 90); c.strokeStyle = cam.last.full ? '#5fe0b8' : '#ffb04a';
      const v = i => lm[i].visibility === undefined || lm[i].visibility > 0.4;
      LINKS.forEach(([a, b]) => { if (v(a) && v(b)) { c.beginPath(); c.moveTo(lm[a].x * w, lm[a].y * h); c.lineTo(lm[b].x * w, lm[b].y * h); c.stroke(); } });
    }
    c.restore();
  };
  root.Cam = cam;
})(this);
