// Vue 1re personne : même combat, projeté en perspective depuis les yeux du joueur.
// Repère : X le long de l'aire, Y vers le haut, Z sur le côté.
(function (root) {
  const R = Math.PI / 180, F = 480, BACK = 70, NEAR = 14, { shade } = Art;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sin = a => Math.sin(a * R), cos = a => Math.cos(a * R);
  let yaw = 0, H = 225, roll = 0, C = { x: 0, y: 170, z: 0 };
  const hipOf = p => Math.max((cos(p[5]) + cos(p[6])) * 46, (cos(p[7]) + cos(p[8])) * 46, 14) + 6;

  // une fois par pas de jeu : orientation et inclinaison du regard
  function tick(g, views, snap) {
    const [me, o] = g.f, p = views[0].pose, d = Math.abs(o.x - me.x), goal = me.face > 0 ? 0 : Math.PI, k = snap ? 1 : 0.14;
    yaw += (goal - yaw) * k;
    let h = 225 - 45 * clamp((250 - d) / 140, 0, 1) - Math.max(0, p[0] - 20) * 1.5;
    if (o.act === 'down') h = 130;
    if (me.act === 'down') h = 290;
    H += (h - H) * (snap ? 1 : 0.12); roll += ((me.act === 'down' ? 0.22 : 0) - roll) * (snap ? 1 : 0.1);
    C = { x: me.x - BACK * Math.cos(yaw), y: hipOf(p) + cos(p[0] * 0.8) * 84 + me.y, z: -BACK * Math.sin(yaw) };
  }
  // monde -> caméra [côté, hauteur, profondeur] -> écran [x, y, échelle]
  function view(X, Y, Z) { const a = X - C.x, b = Z - C.z, s = Math.sin(yaw), k = Math.cos(yaw); return [b * k - a * s, Y - C.y, a * k + b * s]; }
  const flat = v => { const s = F / Math.max(NEAR, v[2]); return [480 + v[0] * s, H - v[1] * s, s, v[2]]; };
  const project = (X, Y, Z) => flat(view(X, Y, Z));
  function ground(c, pts, col) { // polygone au sol, coupé au plan proche
    const v = pts.map(q => view(q[0], 0, q[1])), out = [];
    v.forEach((a, i) => { const b = v[(i + 1) % v.length]; if (a[2] >= NEAR) out.push(a);
      if (a[2] >= NEAR !== b[2] >= NEAR) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push(a.map((q, j) => q + (b[j] - q) * t)); } });
    if (out.length < 3) return; c.fillStyle = col; c.beginPath(); out.forEach(q => { const [x, y] = flat(q); c.lineTo(x, y); }); c.fill();
  }

  function backdrop(c, img, stage) {
    const k = 1.35, w = 960 * k, h = 382 * k, turn = w * 2, off = ((yaw / (2 * Math.PI) * turn) % turn + turn) % turn;
    c.fillStyle = ['#0f1f3d', '#1d1838', '#24395f'][stage]; c.fillRect(-200, -200, 1360, H + 200);
    for (let i = -1; i < 4; i++) { const x = 480 - w / 2 + i * w - off; if (x > 1160 || x + w < -200) continue;
      c.save(); if (i & 1) { c.translate(x + w, 0); c.scale(-1, 1); } else c.translate(x, 0); c.drawImage(img, 0, 0, img.width, img.height * 382 / 540, 0, H - h, w + 1, h + 1); c.restore(); }
    const gr = c.createLinearGradient(0, H, 0, 540); gr.addColorStop(0, Art.GROUND[stage][1]); gr.addColorStop(1, Art.GROUND[stage][0]); c.fillStyle = gr; c.fillRect(-200, H, 1360, 900);
    ground(c, [[10, -125], [950, -125], [950, 125], [10, 125]], '#a8483f');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const x = 30 + i * 100, z = j * 105 - 105; ground(c, [[x, z], [x + 100, z], [x + 100, z + 105], [x, z + 105]], (i + j) % 2 ? '#4f7f8c' : '#477380'); }
    ground(c, [[476, -40], [484, -40], [484, 40], [476, 40]], '#fff6e4');
  }
  const RING = [];
  for (let i = 0; i < 14; i++) [-1, 1].forEach(s => RING.push([i * 74, s * (190 + i % 2 * 34)]));
  for (let i = -3; i < 4; i++) RING.push([-70 - (i & 1) * 40, i * 62], [1030 + (i & 1) * 40, i * 62]);
  function audience(c, o) {
    const list = RING.map((q, i) => ({ p: project(q[0], 0, q[1]), i })); list.push({ p: project(480, 0, -150), owl: true });
    list.filter(q => q.p[3] > 70 && q.p[0] > -160 && q.p[0] < 1120).sort((a, b) => b.p[3] - a.p[3]).forEach(({ p, i, owl }) => {
      c.save(); c.translate(p[0], p[1]);
      if (owl) { c.scale(p[2] * 1.15, p[2] * 1.15); c.translate(-480, -444); Art.owl(c, o.clock, o.up, [o.cast[0].gi, o.cast[1].gi]); }
      else { c.scale(p[2] * 2, p[2] * 2); Art.villager(c, { x: 0, y: 0, h: 54 + i * 37 % 15, p: i * 2.4, i }, o.clock, o.cheer, o.cast[0].gi); }
      c.restore();
    });
  }

  // segment arrondi dont l'épaisseur suit la perspective
  function cap(c, a, ra, b, rb, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
    c.fillStyle = col; c.beginPath(); c.moveTo(a[0] + nx * ra, a[1] + ny * ra); c.lineTo(b[0] + nx * rb, b[1] + ny * rb); c.lineTo(b[0] - nx * rb, b[1] - ny * rb); c.lineTo(a[0] - nx * ra, a[1] - ny * ra); c.fill();
    c.beginPath(); c.arc(a[0], a[1], ra, 0, 7); c.fill(); c.beginPath(); c.arc(b[0], b[1], rb, 0, 7); c.fill();
  }
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // membre : articulation, coude ou genou, main ou cheville (points écran) ; contour pour rester lisible devant la veste
  function limb(c, a, b, e, r1, r2, cloth, skin, q, glow) {
    const m = mix(b, e, q), line = shade(cloth, 0.55), w = 1.3;
    if (glow) { const g = c.createRadialGradient(e[0], e[1], 0, e[0], e[1], 26 * e[2]); g.addColorStop(0, 'rgba(255,190,80,.95)'); g.addColorStop(1, 'rgba(255,150,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(e[0], e[1], 26 * e[2], 0, 7); c.fill(); }
    const hand = () => { cap(c, m, 5.5 * m[2], e, 5.5 * e[2], shade(skin, 0.9)); c.fillStyle = shade(skin, 0.6); c.beginPath(); c.arc(e[0], e[1], 10 * e[2], 0, 7); c.fill(); c.fillStyle = skin; c.beginPath(); c.arc(e[0], e[1], 9 * e[2], 0, 7); c.fill(); };
    const cloths = () => { cap(c, a, (r1 + w) * a[2], b, (r1 + w) * b[2], line); cap(c, b, (r1 + w) * b[2], m, (r2 + w) * m[2], line); cap(c, a, r1 * a[2], b, r1 * b[2], cloth); cap(c, b, r1 * b[2], m, r2 * m[2], cloth); };
    if (e[3] < b[3]) { cloths(); hand(); } else { hand(); cloths(); }
  }

  // visage de face, mêmes proportions que Art.head
  function face(c, who, mood, back) {
    const E = (x, y, a, b) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); }, st = who.style;
    c.lineCap = 'round'; c.fillStyle = shade(who.skin, 0.8); c.fillRect(-6, 8, 12, 15);
    if (st === 'braid') { c.strokeStyle = who.hair; c.lineWidth = 9; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * 13, -2); c.quadraticCurveTo(s * 21, 14, s * 16, 36); c.stroke(); }); }
    c.fillStyle = shade(who.skin, 0.88); E(-15, 1, 3.5, 5); E(15, 1, 3.5, 5);
    c.fillStyle = who.skin; E(0, 0, 15, 17.5);
    c.fillStyle = who.hair;
    if (back) { E(0, -3, 17, 17); return; }
    if (st === 'spike') { c.beginPath(); [[-17, -1], [-22, -12], [-15, -13], [-17, -26], [-7, -19], [0, -32], [6, -19], [17, -26], [15, -13], [22, -12], [17, -1], [11, -9], [4, -7], [-3, -10], [-10, -7]].forEach(q => c.lineTo(q[0], q[1])); c.fill(); }
    else if (st === 'curly') [[-15, -5, 5], [-13, -12, 7], [-6, -17, 7.5], [2, -18, 7.5], [9, -15, 7], [14, -8, 5.5]].forEach(q => E(q[0], q[1], q[2], q[2]));
    else { c.beginPath(); c.arc(0, -2, 17, Math.PI * 0.98, Math.PI * 2.02); c.quadraticCurveTo(10, -12, 1, -12); c.quadraticCurveTo(-10, -12, -17, -1); c.fill(); }
    if (st === 'beard' || st === 'curly') { c.fillStyle = who.beard || who.hair; c.beginPath(); c.moveTo(-15, 2); c.quadraticCurveTo(-8, 8, 0, 5); c.quadraticCurveTo(8, 8, 15, 2); c.quadraticCurveTo(16, 20, 0, 28); c.quadraticCurveTo(-16, 20, -15, 2); c.fill(); }
    c.fillStyle = c.strokeStyle = '#1b1a24'; c.lineWidth = 2;
    const hurt = mood === 'hurt', glad = mood === 'glad', fierce = mood === 'fierce';
    [-1, 1].forEach(s => {
      if (hurt || glad || mood === 'bow') { c.beginPath(); c.arc(s * 6, glad ? 0 : -3, 3, glad ? Math.PI : 0, glad ? 0 : Math.PI); c.stroke(); } else E(s * 6, -1, 2.1, 2.5);
      c.beginPath(); c.moveTo(s * 10, fierce ? -9 : -7); c.lineTo(s * 3, fierce ? -5 : -7); c.stroke();
    });
    if (mood === 'bow') { c.fillStyle = who.hair; E(0, -10, 17.5, 11); } // on voit le dessus de la tête
    c.strokeStyle = shade(who.skin, 0.72); c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(1.5, 4); c.lineTo(-1, 5); c.stroke();
    c.fillStyle = '#7d2f33';
    if (fierce || hurt) E(0, 11, 4.5, 3.5); else if (glad) { c.beginPath(); c.arc(0, 9, 6, 0, Math.PI); c.fill(); } else c.fillRect(-4, 10, 8, 2);
  }

  // l'adversaire, reconstruit en volume à partir de la même pose que la vue de côté
  function rival(c, f, who, p) {
    const hip = hipOf(p) + f.y, at = (fwd, up, side) => project(f.x + f.face * fwd, up, f.face * side), m = Engine.MOVES[f.act], warn = m && f.t < m.s + m.a;
    const s0 = project(f.x, 0, 0); if (s0[3] < 24) return;
    c.fillStyle = 'rgba(12,22,40,.3)'; c.beginPath(); c.ellipse(s0[0], s0[1], 34 * s0[2], 9 * s0[2], 0, 0, 7); c.fill();
    const tx = v => sin(p[0]) * 54 * v, ty = v => hip + cos(p[0]) * 54 * v, parts = [];
    const add = (pts, draw) => parts.push({ z: pts.reduce((a, q) => a + q[3], 0) / pts.length, draw });
    [[5, -1], [7, 1]].forEach(([j, s]) => { // jambes
      const up = p[j] > 60 && p[j + 1] > 40, kx = sin(p[j]) * 46, ky = hip - cos(p[j]) * 46;
      const a = at(0, hip, s * 9), b = at(kx, ky, s * (up ? 9 : 14)), fx = kx + sin(p[j + 1]) * 46, fy = ky - cos(p[j + 1]) * 46, e = at(fx, fy, s * (up ? 3 : 13)), toe = at(fx + sin(p[j + 1] + 82) * 14, fy - cos(p[j + 1] + 82) * 14, s * (up ? 3 : 16));
      add([a, b, e], () => { cap(c, e, 6 * e[2], toe, 5.5 * toe[2], shade(who.skin, 0.88)); limb(c, a, b, e, 11.5, 12.5, j === 5 ? who.pants : shade(who.pants, 0.82), who.skin, 0.78, warn && j === 5 && !['punch', 'low'].includes(f.act)); });
    });
    [[1, -1], [3, 1]].forEach(([j, s]) => { // bras
      const hit = warn && j === 3 && ['punch', 'low'].includes(f.act), ex = tx(0.92) + sin(p[j]) * 31, ey = ty(0.92) - cos(p[j]) * 31;
      const a = at(tx(0.92), ty(0.92), s * 19), b = at(ex, ey, s * 25), e = at(ex + sin(p[j + 1]) * 31, ey - cos(p[j + 1]) * 31, s * (hit ? 3 : 14));
      add([a, b, e, e], () => limb(c, a, b, e, 9, 10.5, j === 1 ? who.gi : shade(who.gi, 0.86), who.skin, 0.6, hit));
    });
    const T = (v, s) => at(tx(v), ty(v), s), mid = T(0.5, 0);
    parts.push({ z: mid[3], draw() { // veste
      const line = shade(who.gi, 0.6), body = (w, col) => { const L = [T(0, -10), T(1, -14)], Q = [T(0, 10), T(1, 14)]; cap(c, L[0], (9 + w) * L[0][2], L[1], (8 + w) * L[1][2], col); cap(c, Q[0], (9 + w) * Q[0][2], Q[1], (8 + w) * Q[1][2], col); c.beginPath(); [L[0], L[1], Q[1], Q[0]].forEach(q => c.lineTo(q[0], q[1])); c.fill(); };
      body(1.4, line); body(0, who.gi); if (f.face * Math.cos(yaw) > 0) return;
      const n = [T(1.13, -7), T(1.13, 7), T(0.62, 0)]; c.fillStyle = who.skin; c.beginPath(); n.forEach(q => c.lineTo(q[0], q[1])); c.fill();
      c.strokeStyle = line; c.lineWidth = 3 * mid[2]; c.lineCap = 'round'; const w = T(0.18, 9), w2 = T(0.18, -9); c.beginPath(); c.moveTo(n[0][0], n[0][1]); c.lineTo(w[0], w[1]); c.moveTo(n[1][0], n[1][1]); c.lineTo((w2[0] + n[2][0]) / 2, (w2[1] + n[2][1]) / 2); c.stroke();
    } }, { z: mid[3] - 0.5, draw() { // ceinture
      const l = T(0.1, -18), r = T(0.1, 18), k = T(0.1, 0), s = k[2]; c.strokeStyle = who.belt; c.lineCap = 'butt'; c.lineWidth = 8 * s; c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(r[0], r[1]); c.stroke();
      c.lineWidth = 5 * s; c.beginPath(); c.moveTo(k[0], k[1]); c.lineTo(k[0] + 8 * s, k[1] + 22 * s); c.moveTo(k[0], k[1]); c.lineTo(k[0] - 7 * s, k[1] + 19 * s); c.stroke();
    } });
    const hd = at(sin(p[0] * 0.8) * 80, hip + cos(p[0] * 0.8) * 80, 0);
    parts.push({ z: hd[3] - 2, draw() { c.save(); c.translate(hd[0], hd[1]); c.scale(hd[2], hd[2]); face(c, who, ['down', 'stun'].includes(f.act) ? 'hurt' : f.act === 'win' ? 'glad' : m ? 'fierce' : p[0] > 30 && f.act !== 'crouch' && f.act !== 'low' ? 'bow' : '', f.face * Math.cos(yaw) > 0); c.restore(); } });
    parts.sort((a, b) => b.z - a.z).forEach(q => q.draw());
  }

  // les bras et la jambe du joueur ; arms = bras réels suivis par la webcam
  function own(c, f, who, p, arms, flip) {
    const at = (x, y, z) => { const s = 430 / Math.max(10, z + 24); return [480 + x * s, 262 - y * s, s, z]; }, m = Engine.MOVES[f.act], lean = Math.max(0, sin(p[0])) * 20;
    if (f.act === 'down') return;
    if (p[5] > 62 && m) {
      const s = flip ? 1 : -1, lift = 34 * clamp((126 - p[5]) / 34, 0, 1) + 34 * clamp((88 - p[5]) / 18, 0, 1), y0 = -80 + lift, ky = y0 - cos(p[5]) * 46, kz = sin(p[5]) * 46, fy = ky - cos(p[6]) * 46, fz = kz + sin(p[6]) * 46;
      const b = at(s * 9, ky, kz), e = at(s * 4, fy, fz), toe = at(s * 5, fy + 13, fz + 3); limb(c, at(s * 12, y0, 0), b, e, 11, 12, who.pants, who.skin, 0.8); cap(c, e, 7 * e[2], toe, 6 * toe[2], who.skin);
    }
    [[1, -1], [3, 1]].forEach(([j, s0]) => {
      const s = flip ? -s0 : s0, a = at(s * 20, -27, lean), hit = j === 3 && ['punch', 'low'].includes(f.act), A = arms && !m && arms[s < 0 ? 0 : 1];
      let E, W;
      if (A) { E = [s * 20 + A[0][0], -27 + A[0][1], Math.max(2, A[0][2])]; W = [s * 20 + A[1][0], -27 + A[1][1], Math.max(8, A[1][2])]; }
      else if (f.act === 'win') { const u = Math.sin(f.t * 0.19 + s) * 4; E = [s * 34, -24 + u, 34]; W = [s * 27, 4 + u, 52]; } // poings levés
      else { E = [s * 27, -27 - cos(p[j]) * 31, lean + sin(p[j]) * 31]; W = [s * (hit ? 5 : 18), E[1] - cos(p[j + 1]) * 31, E[2] + sin(p[j + 1]) * 31]; if (f.act === 'idle' || f.act === 'walk') W[1] += j === 3 ? 13 : 5; }
      if (W[2] < 4) return; // bras le long du corps ou levés : hors du champ
      const e = at(...W); if (e[1] - 9 * e[2] > 540) return;
      limb(c, a, at(...E), e, 9, 10, who.gi, who.skin, 0.6);
      c.strokeStyle = shade(who.skin, 0.65); c.lineWidth = 1.2 * e[2]; c.lineCap = 'round'; c.beginPath(); [-4, 0, 4].forEach(k => { c.moveTo(e[0] + k * e[2], e[1] - 7 * e[2]); c.lineTo(e[0] + k * e[2], e[1] - 2 * e[2]); }); c.stroke();
    });
  }
  // o : { g, views, cast, scene, stage, clock, cheer, up, arms, flip, calm }
  function draw(c, o) {
    c.save(); if (roll && !o.calm) { c.translate(480, 270); c.rotate(roll); c.scale(1 + roll, 1 + roll); c.translate(-480, -270); }
    backdrop(c, o.scene, o.stage); audience(c, o); rival(c, o.g.f[1], o.cast[1], o.views[1].pose); c.restore();
    own(c, o.g.f[0], o.cast[0], o.views[0].pose, o.arms, o.flip);
  }
  root.FP = { tick, draw, project };
})(this);
