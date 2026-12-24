// Ippon d'Hiver : personnages, décors et arbitre, dessinés à la volée.
(function (root) {
  const FLOOR = 462, R = Math.PI / 180;
  const CAST = [
    { name: 'Jean-Marc', gi: '#2fa39a', pants: '#efe5d0', belt: '#ffb04a', skin: '#e6b594', hair: '#3a2b25', beard: '#7d4c30', style: 'curly' },
    { name: 'Pim', gi: '#e2b13c', pants: '#3d4a63', belt: '#f4ead8', skin: '#f0c49c', hair: '#b4532a', style: 'spike', line: 'Pim fait beaucoup de bruit et garde peu.' },
    { name: 'Bruma', gi: '#9a86cf', pants: '#efe5d0', belt: '#35557a', skin: '#8d5a3c', hair: '#1e1820', style: 'braid', line: 'Bruma attend que vous vous découvriez.' },
    { name: 'Osvald', gi: '#5f8a4c', pants: '#2c3a33', belt: '#e2b13c', skin: '#e8b48e', hair: '#dca94f', style: 'beard', line: 'Osvald, bûcheron, avance toujours.' },
    { name: 'Ragna', gi: '#e0705a', pants: '#33304a', belt: '#f4ead8', skin: '#c98a62', hair: '#ead9b0', style: 'braid', line: 'Ragna punit chaque coup raté.' },
    { name: 'Maître Corvin', gi: '#3a3350', pants: '#201c30', belt: '#c9ced9', skin: '#d6a683', hair: '#c9ced9', style: 'beard', line: 'Maître Corvin tient le sommet depuis vingt hivers.' }
  ];
  // Angles absolus en degrés : 0 vers le bas, positif vers l'avant. t : buste depuis la verticale.
  // [buste, bras avant h/b, bras arrière h/b, jambe avant h/b, jambe arrière h/b]
  // Le genou plie vers l'avant (cuisse >= tibia), le coude aussi (avant-bras >= bras).
  const P = {
    idle: [7, 48, 128, 26, 138, 40, -8, -18, -42],
    crouch: [13, 52, 132, 30, 140, 82, -8, -44, -66],
    block: [-3, 92, 166, 66, 152, 38, -6, -22, -44],
    blockLow: [18, 52, 58, 60, 136, 82, -8, -44, -66],
    jump: [12, 60, 130, -20, 60, 92, -14, 46, -50],
    punch0: [2, 66, 112, -52, 62, 40, -6, -18, -42], punch1: [16, -30, 74, 90, 92, 52, -4, -36, -46],
    low0: [16, 50, 124, -48, 60, 82, -8, -44, -66], low1: [30, -20, 80, 70, 74, 84, -6, -48, -64],
    kick0: [-4, 44, 126, 10, 110, 104, 6, -4, -14], kick1: [-16, 30, 112, -28, 40, 92, 88, -4, -12],
    high0: [-10, 40, 122, -10, 80, 124, 18, -4, -12], high1: [-36, 20, 90, -48, 10, 126, 122, -8, -12],
    sweep0: [12, 50, 120, -30, 40, 74, -30, 52, -62], sweep1: [-14, 46, 104, -46, 0, 70, 66, 52, -62],
    air1: [-6, 40, 110, -40, 30, 91, 87, 66, -44],
    stun: [-18, 40, 96, 20, 80, 30, 0, -18, -38],
    down: [-88, -110, -70, -95, -60, 84, 78, 104, 52],
    win: [-3, 152, 172, -14, 46, 14, 2, -12, -10], bow: [40, -20, -4, -24, -8, 4, 0, -2, -4],
    stand: [0, 2, 12, -4, 8, 5, 1, -4, -5], kneel: [22, 30, 66, 20, 50, 86, -8, -4, -82],
    cheer: [-6, 150, 168, 196, 184, 16, 2, -14, -12], flex: [-4, 84, 176, 70, 168, 24, -4, -20, -16], pump: [6, 66, 160, 146, 172, 34, -6, -16, -30], clap: [3, 46, 98, 42, 94, 5, 1, -4, -5]
  };
  // Fête du vainqueur : trois styles selon le personnage, puis salut final.
  function party(t, style) {
    const Q = Engine.PARTY, beat = Math.floor(t / 20) % 2;
    if (t >= Q.bow) return t < Q.up ? P.bow : P.win;
    if (t < 146) return t < 14 ? P.pump : style === 1 && Math.floor(t / 33) % 2 ? P.air1 : P.cheer;
    return style === 1 ? (beat ? P.high1 : P.pump) : style === 2 ? P.flex : beat ? P.flex : P.pump;
  }
  function target(f, phase, pt, clock, style) {
    const m = Engine.MOVES[f.act];
    if (phase === 'salute') return pt >= Engine.SALUTE.from && pt < Engine.SALUTE.to ? P.bow : pt < 124 ? P.stand : P.idle;
    if (f.act === 'win') return party(f.t, style);
    if (f.act === 'lose') return f.t < 45 ? P.kneel : f.t >= Engine.PARTY.bow && f.t < Engine.PARTY.up ? P.bow : f.t > 100 && f.t < 205 && Math.floor(f.t / 9) % 2 ? P.clap : P.stand;
    if (m) {
      if (f.act === 'air') return P.air1;
      return f.t < m.s - 2 ? P[f.act + '0'] : f.t < m.s + m.a + 5 ? P[f.act + '1'] : ['low', 'sweep'].includes(f.act) ? P.crouch : P.idle;
    }
    if (f.act === 'walk') {
      const s = Math.sin(f.t * 0.24), p = P.idle.slice();
      p[5] += s * 16; p[7] -= s * 14; const q = Math.cos(f.t * 0.24); p[6] -= Math.max(0, q) * 16; p[8] -= Math.max(0, -q) * 14; return p;
    }
    if (f.act === 'idle') { const p = P.idle.slice(), s = Math.sin(clock * 0.09); p[0] += s * 2; p[2] += s * 5; p[4] -= s * 5; p[5] += s * 2; return p; }
    return P[f.act] || P.idle;
  }
  const pt = (a, l) => [Math.sin(a * R) * l, Math.cos(a * R) * l];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // Appuis : hauteur du bassin et angle de chaque pied. Un pied proche du sol se pose à plat, un pied levé suit le tibia.
  const SOLE = 8;
  function rig(p, air) {
    const reach = [5, 7].map(i => (Math.cos(p[i] * R) + Math.cos(p[i + 1] * R)) * 46), hip = Math.max(reach[0], reach[1], 10) + SOLE, loose = air || Math.abs(p[0]) > 60;
    return { hip, feet: reach.map((v, k) => { const t = loose ? 1 : clamp((hip - v - SOLE - 5) / 20, 0, 1), shin = p[6 + k * 2] + 84; return 90 + (shin - 90) * t; }) };
  }
  // la tête reste tournée vers l'adversaire, sauf pour saluer ou une fois à terre
  const tilt = a => a * (0.3 + 0.6 * (a > 0 ? clamp((a - 32) / 8, 0, 1) : clamp((-a - 50) / 30, 0, 1)));
  function limb(c, x, y, a1, l1, a2, l2, w1, w2, col, skin, foot) {
    const [dx, dy] = pt(a1, l1), [ex, ey] = pt(a2, l2), kx = x + dx, ky = y + dy, fx = kx + ex, fy = ky + ey, leg = foot !== undefined, line = shade(col, 0.68), dark = shade(skin, 0.72);
    c.lineCap = c.lineJoin = 'round';
    const bar = (w, k) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx, fy); c.stroke(); };
    bar(leg ? 13 : 12, dark); bar(leg ? 11 : 10, skin);
    if (leg) { // pied : talon, plante, orteils
      c.save(); c.translate(fx, fy); c.rotate((90 - foot) * R);
      c.beginPath(); c.moveTo(-6, -3); c.quadraticCurveTo(-8, 8, -3, 8); c.lineTo(17, 8); c.quadraticCurveTo(21, 6, 17, 2.5); c.quadraticCurveTo(9, 0, 6, -4); c.closePath();
      c.strokeStyle = dark; c.lineWidth = 2.4; c.stroke(); c.fillStyle = skin; c.fill(); c.restore();
    } else { // poing fermé, pouce dessus
      c.save(); c.translate(fx, fy); c.rotate((90 - a2) * R);
      c.beginPath(); c.roundRect(-5, -7.5, 16, 15, 5.5); c.strokeStyle = dark; c.lineWidth = 2.4; c.stroke(); c.fillStyle = skin; c.fill();
      c.lineWidth = 1.5; c.beginPath(); c.moveTo(1, 1); c.lineTo(7, 1); c.lineTo(7, -4); c.stroke(); c.restore();
    }
    // manche ou jambe de pantalon évasée, d'abord le contour
    const q = leg ? 0.84 : 0.66, mx = kx + ex * q, my = ky + ey * q, nx = Math.cos(a2 * R), ny = -Math.sin(a2 * R);
    [[1.3, line], [0, col]].forEach(([g, k]) => {
      const A = w1 / 2 + g, B = w2 / 2 + g, ox = ex / l2 * g, oy = ey / l2 * g; c.strokeStyle = c.fillStyle = k; c.lineWidth = A * 2;
      c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.stroke();
      c.beginPath(); c.moveTo(kx - nx * A, ky - ny * A); c.lineTo(kx + nx * A, ky + ny * A); c.lineTo(mx + nx * B + ox, my + ny * B + oy); c.lineTo(mx - nx * B + ox, my - ny * B + oy); c.fill();
    });
  }
  function shade(col, k) {
    const v = col[0] === '#' ? [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)) : col.match(/[\d.]+/g).map(Number);
    return 'rgb(' + v.slice(0, 3).map(q => Math.min(255, Math.round(q * k))).join() + ')';
  }
  // cheveux courts bouclés, barbe pleine et moustache châtain-roux
  function curly(c, who) {
    c.fillStyle = who.hair;
    [[-15, 0, 5], [-16, -7, 6], [-13, -14, 7], [-6, -19, 7.5], [2, -20, 7.5], [9, -17, 6.5], [13, -12, 4.5], [-8, -10, 7], [1, -13, 6]].forEach(q => { c.beginPath(); c.arc(q[0], q[1], q[2], 0, 7); c.fill(); });
    c.strokeStyle = shade(who.hair, 1.5); c.lineWidth = 1.4;
    [[-12, -13], [-5, -18], [3, -19], [9, -15], [-13, -5]].forEach(q => { c.beginPath(); c.arc(q[0], q[1], 3.2, 2.6, 5.6); c.stroke(); });
    c.fillStyle = who.beard; c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-9, 5, -3, 5); c.quadraticCurveTo(8, 2, 16, 5);
    c.quadraticCurveTo(19, 16, 11, 23); c.quadraticCurveTo(0, 27, -8, 18); c.quadraticCurveTo(-14, 10, -14, 0); c.fill();
    [[-6, 18, 4], [0, 22, 4.5], [7, 23, 4.5], [13, 18, 4]].forEach(q => { c.beginPath(); c.arc(q[0], q[1], q[2], 0, 7); c.fill(); });
    c.fillStyle = '#c9806e'; c.beginPath(); c.ellipse(10, 11, 4.5, 1.8, 0, 0, 7); c.fill();
    c.fillStyle = shade(who.skin, 0.88); c.beginPath(); c.arc(-9, 1, 3.6, 0, 7); c.fill();
    c.fillStyle = who.hair; c.fillRect(3, -8, 11, 3);
  }
  function head(c, who, sw, shut) {
    c.fillStyle = c.strokeStyle = who.hair; c.lineCap = 'round';
    if (who.style === 'braid') { c.lineWidth = 9; c.beginPath(); c.moveTo(-12, -4); c.quadraticCurveTo(-28, 12, -24 + sw, 38); c.stroke(); }
    c.fillStyle = who.skin; c.fillRect(-6, 8, 12, 14);
    c.beginPath(); c.ellipse(1, 0, 15, 17, 0, 0, 7); c.fill();
    c.fillStyle = who.hair;
    if (who.style === 'spike') { c.beginPath(); c.moveTo(-17, 6);
      [[-25, -6], [-17, -8], [-20, -22], [-9, -16], [-5, -30], [3, -17], [13, -27], [13, -12], [17, -7]].forEach(q => c.lineTo(q[0], q[1]));
      c.lineTo(-6, -5); c.fill();
    } else if (who.style === 'curly') curly(c, who); else { c.beginPath(); c.arc(0, -3, 17, Math.PI * 0.86, Math.PI * 1.93); c.quadraticCurveTo(0, -9, -8, 4); c.fill(); }
    if (who.style === 'beard') { c.beginPath(); c.moveTo(-7, 4); c.lineTo(16, 5); c.quadraticCurveTo(17, 20, 7, 27); c.quadraticCurveTo(-7, 20, -7, 4); c.fill(); }
    c.fillStyle = '#1b1a24';
    if (shut) c.fillRect(5, -1, 7, 2); else { c.beginPath(); c.arc(9, -1, 2.2, 0, 7); c.fill(); c.fillRect(5, -7, 8, 2); }
  }
  function fighter(c, f, who, view, clock) {
    const p = view.pose, L = 46, { hip, feet } = rig(p, f.y > 4), lying = Math.abs(p[0]) > 60;
    // ombre, centrée sous les appuis
    const fx = i => Math.sin(p[i] * R) * L + Math.sin(p[i + 1] * R) * L, x1 = lying ? -80 : Math.min(fx(5), fx(7)), x2 = lying ? 90 : Math.max(fx(5), fx(7)), low = Math.max(0.35, 1 - f.y / 160);
    c.fillStyle = 'rgba(12,22,40,.28)'; c.beginPath(); c.ellipse(f.x + f.face * clamp((x1 + x2) / 2 + 5, -34, 34), FLOOR + 3, clamp((x2 - x1) / 2 + 18, 26, 84) * low, 7 * low, 0, 0, 7); c.fill();
    c.save(); c.translate(f.x, FLOOR - f.y - hip); c.scale(f.face, 1);
    const [sx, sy0] = pt(p[0], 54), sy = -sy0, dg = shade(who.gi, 0.76), dp = shade(who.pants, 0.78), ds = shade(who.skin, 0.84), sw = Math.sin(clock * 0.1) * 3 - f.vx * f.face * 1.5;
    const near = () => limb(c, sx + 3, sy + 6, p[1], 31, p[2], 31, 17, 20, who.gi, who.skin), raised = p[1] > 138;
    limb(c, sx - 3, sy + 6, p[3], 31, p[4], 31, 16, 19, dg, ds);
    limb(c, -4, 0, p[7], L, p[8], L, 20, 25, dp, ds, feet[1]);
    limb(c, 4, 0, p[5], L, p[6], L, 21, 26, who.pants, who.skin, feet[0]);
    if (raised) near(); // bras levé : derrière la tête, pour ne pas cacher le visage
    // tête
    const [hx, hy0] = pt(p[0] * 0.85, 80); c.save(); c.translate(hx, -hy0); c.rotate(tilt(p[0]) * R); head(c, who, sw, f.act === 'down'); c.restore();
    // veste
    const nx = Math.cos(p[0] * R), ny = Math.sin(p[0] * R), q = (u, v) => [sx * v + nx * u, sy * v + ny * u];
    const poly = a => { c.beginPath(); a.forEach((z, i) => { const [x, y] = q(z[0], z[1]); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
    poly([[-17, -0.24], [19, -0.26], [15, 0.22], [18, 0.92], [11, 1.06], [-11, 1.06], [-18, 0.92], [-15, 0.22]]);
    c.lineJoin = 'round'; c.strokeStyle = shade(who.gi, 0.68); c.lineWidth = 2.6; c.stroke(); c.fillStyle = who.gi; c.fill();
    poly([[0, 1.08], [11, 1.06], [10, 0.7]]); c.fillStyle = who.skin; c.fill();
    c.strokeStyle = shade(who.gi, 0.6); c.lineWidth = 3; c.beginPath(); c.moveTo(...q(0, 1.08)); c.lineTo(...q(12, 0.2)); c.stroke();
    c.strokeStyle = who.belt; c.lineWidth = 8; c.lineCap = 'butt'; c.beginPath(); c.moveTo(...q(-16, 0.08)); c.lineTo(...q(16, 0.08)); c.stroke();
    c.lineWidth = 5; const [bx, by] = q(9, 0.08);
    c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 5 - sw, by + 22); c.moveTo(bx, by); c.lineTo(bx - 5 - sw, by + 19); c.stroke();
    if (!raised) near();
    if (view.cup) { const [ax, ay] = pt(p[1], 31), [bx2, by2] = pt(p[2], 31); cup(c, sx + 3 + ax + bx2, sy + 6 + ay + by2 - 6); }
    c.restore();
  }
  function cup(c, x, y) {
    c.save(); c.translate(x, y); c.strokeStyle = '#d9912c'; c.lineWidth = 4; [-1, 1].forEach(s => { c.beginPath(); c.arc(s * 14, -28, 8, 0, 7); c.stroke(); });
    c.fillStyle = '#ffc94f'; c.beginPath(); c.moveTo(-16, -42); c.lineTo(16, -42); c.quadraticCurveTo(15, -16, 3, -13); c.lineTo(3, -5); c.lineTo(11, 0); c.lineTo(-11, 0); c.lineTo(-3, -5); c.lineTo(-3, -13); c.quadraticCurveTo(-15, -16, -16, -42); c.fill();
    c.fillStyle = '#fff0b8'; c.fillRect(-10, -38, 4, 14); c.restore();
  }
  // Arbitre : une chouette sur son perchoir, une aile par combattant.
  function owl(c, clock, side, cols) {
    const x = 480, y = 336; c.save(); c.translate(x, y);
    c.fillStyle = '#4b3527'; c.fillRect(-5, 30, 10, 78); c.fillRect(-36, 28, 72, 8);
    const wing = (s, up) => { c.save(); c.scale(s, 1); c.translate(20, -14); c.rotate(up ? -2.2 : 0); c.fillStyle = up ? cols[s < 0 ? 0 : 1] : '#b9a78f';
      c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(20, 6, 4, 46); c.quadraticCurveTo(-12, 24, -6, -8); c.fill(); c.restore(); };
    c.fillStyle = '#e6d9c2'; c.beginPath(); c.ellipse(0, 0, 27, 33, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-24, -22); c.lineTo(-20, -44); c.lineTo(-6, -32); c.lineTo(6, -32); c.lineTo(20, -44); c.lineTo(24, -22); c.fill();
    wing(-1, side === 0 || side === 2); wing(1, side === 1 || side === 2);
    const blink = clock % 190 < 7;
    [-10, 10].forEach(e => { c.fillStyle = '#fff8e8'; c.beginPath(); c.arc(e, -17, 10, 0, 7); c.fill(); c.fillStyle = '#22202c';
      if (blink) c.fillRect(e - 7, -18, 14, 2); else { c.beginPath(); c.arc(e, -17, 5, 0, 7); c.fill(); } });
    c.fillStyle = '#ffb04a'; c.beginPath(); c.moveTo(-4, -11); c.lineTo(4, -11); c.lineTo(0, -2); c.fill();
    c.fillStyle = '#c9493f'; c.fillRect(-23, 3, 46, 9); c.fillRect(8, 8, 9, 24); c.restore();
  }
  // Public : des villageois emmitouflés, de part et d'autre de la chouette. lv : enthousiasme de 0 à 1.
  const COATS = ['#a8483f', '#d08a3a', '#3f6f8f', '#6d5a8c', '#4f7a5a', '#8a5a48', '#c2a15a', '#39506e'], SKINS = ['#efc6a2', '#c98e66', '#8d5a3c', '#e0ab84'];
  const FOLK = Array.from({ length: 24 }, (_, i) => ({ x: i < 12 ? 22 + i * 34 : 564 + (i - 12) * 34, y: i % 2 ? 424 : 412, h: 52 + (i * 37 % 17), p: i * 2.4, i })).sort((a, b) => a.y - b.y);
  function crowd(c, clock, lv, flag) { FOLK.forEach(q => villager(c, q, clock, lv, flag)); }
  function villager(c, q, clock, lv, flag) {
      const i = q.i, hop = Math.abs(Math.sin(clock * 0.13 + q.p)) * 15 * lv + Math.sin(clock * 0.04 + q.p) * 1.2, y = q.y - hop, top = y - q.h, coat = COATS[i * 5 % 8], hat = COATS[(i * 3 + 2) % 8], up = lv > 0.25 && (i % 3 || lv > 0.7);
      c.fillStyle = 'rgba(12,22,40,.22)'; c.beginPath(); c.ellipse(q.x, q.y + 2, 15, 4, 0, 0, 7); c.fill();
      c.strokeStyle = shade(coat, 0.75); c.lineWidth = 8; c.lineCap = 'round';
      [-1, 1].forEach(s => { const w = Math.sin(clock * 0.3 + q.p + s) * 5; c.beginPath(); c.moveTo(q.x + s * 10, top + 26); if (up) c.lineTo(q.x + s * (17 + w * 0.6), top - 8 + w); else c.lineTo(q.x + s * 14, top + 44); c.stroke(); });
      if (i % 4 === 1) { const h = up ? top - 10 : top + 38; c.fillStyle = '#4b3527'; c.fillRect(q.x + 16, h - 32, 3, 34); c.fillStyle = flag; c.beginPath(); c.moveTo(q.x + 19, h - 32); c.lineTo(q.x + 41, h - 24 + Math.sin(clock * 0.2 + i) * 3); c.lineTo(q.x + 19, h - 15); c.fill(); }
      c.fillStyle = coat; c.beginPath(); c.moveTo(q.x - 10, top + 20); c.lineTo(q.x + 10, top + 20); c.lineTo(q.x + 16, y); c.lineTo(q.x - 16, y); c.fill();
      c.fillStyle = SKINS[i * 7 % 4]; c.beginPath(); c.arc(q.x, top + 10, 11, 0, 7); c.fill();
      c.fillStyle = hat; c.beginPath(); c.arc(q.x, top + 7, 12, Math.PI, 0); c.fill(); if (i % 2) { c.beginPath(); c.arc(q.x, top - 6, 4.5, 0, 7); c.fill(); }
      c.fillRect(q.x - 10, top + 19, 20, 6);
      c.fillStyle = '#22202c'; c.fillRect(q.x - 5, top + 9, 2.5, 3); c.fillRect(q.x + 3, top + 9, 2.5, 3);
      if (lv > 0.25) { c.beginPath(); c.arc(q.x, top + 15, 2 + lv * 1.5, 0, 7); c.fill(); }
  }
  const GROUND = [['#cfe6ec', '#8fbccb'], ['#b98a63', '#7b5444'], ['#f3ece4', '#b9bcd2']];
  function scene(n) {
    const cv = document.createElement('canvas'); cv.width = 960; cv.height = 540;
    const c = cv.getContext('2d'); let s = 11 + n * 97; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const sky = [['#0f1f3d', '#28527a', '#7fb5b5'], ['#1d1838', '#5a3560', '#e58a5e'], ['#24395f', '#8d7fa8', '#ffd3a0']][n];
    const gr = c.createLinearGradient(0, 0, 0, 380); sky.forEach((k, i) => gr.addColorStop(i / 2, k)); c.fillStyle = gr; c.fillRect(0, 0, 960, 540);
    const ridge = (y, h, col, st) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 540); for (let x = 0; x <= 960 + st; x += st) c.lineTo(x, y - r() * h); c.lineTo(960, 540); c.fill(); };
    const pine = (x, y, h, col) => { c.fillStyle = col; for (let i = 0; i < 4; i++) { const w = h * (0.12 + i * 0.08), t = y - h + i * h * 0.2; c.beginPath(); c.moveTo(x, t); c.lineTo(x + w, t + h * 0.38); c.lineTo(x - w, t + h * 0.38); c.fill(); } };
    if (n < 2) { c.fillStyle = '#fff8e8'; for (let i = 0; i < 90; i++) { const z = r() * 2; c.fillRect(r() * 960, r() * 210, z, z); } }
    if (n === 0) { // lac gelé
      for (let k = 0; k < 3; k++) for (let x = 0; x < 960; x += 5) { const y = 70 + k * 34 + Math.sin(x / 95 + k * 2) * 26 + Math.sin(x / 37) * 7;
        const g = c.createLinearGradient(0, y, 0, y + 105); g.addColorStop(0, 'rgba(130,240,190,0)'); g.addColorStop(0.3, 'rgba(130,240,190,.24)'); g.addColorStop(1, 'rgba(120,120,230,0)'); c.fillStyle = g; c.fillRect(x, y, 5, 105); }
      ridge(330, 130, '#35607f', 90); ridge(355, 70, '#244a68', 60);
      for (let i = 0; i < 46; i++) pine(r() * 960, 384 + r() * 8, 50 + r() * 60, r() < 0.5 ? '#173850' : '#1d4358');
      c.fillStyle = '#5b3a2c'; c.fillRect(95, 332, 96, 52); c.fillStyle = '#e8f1f2'; c.beginPath(); c.moveTo(78, 336); c.lineTo(143, 292); c.lineTo(208, 336); c.fill(); c.fillStyle = '#ffc163'; c.fillRect(112, 346, 20, 18); c.fillRect(154, 346, 20, 18);
    } else if (n === 1) { // port et phare
      c.fillStyle = '#ffd9a0'; c.beginPath(); c.arc(700, 268, 42, 0, 7); c.fill();
      c.fillStyle = '#3b3560'; c.fillRect(0, 300, 960, 90); c.fillStyle = '#ffb980'; for (let i = 0; i < 26; i++) c.fillRect(650 + r() * 90, 304 + i * 3, 12 + r() * 46, 2);
      c.fillStyle = '#e9dccb'; c.beginPath(); c.moveTo(120, 384); c.lineTo(132, 170); c.lineTo(172, 170); c.lineTo(184, 384); c.fill(); c.fillStyle = '#2a7f86'; c.fillRect(127, 228, 50, 34); c.fillRect(123, 306, 58, 34);
      c.fillStyle = '#ffd36b'; c.fillRect(136, 142, 32, 28); c.fillStyle = '#251f3d'; c.fillRect(126, 168, 52, 6); c.beginPath(); c.moveTo(130, 142); c.lineTo(152, 118); c.lineTo(174, 142); c.fill();
      [[330, 84], [590, 70], [830, 96]].forEach(([x, w]) => { c.fillStyle = '#251f3d'; c.beginPath(); c.moveTo(x - w / 2, 356); c.lineTo(x + w / 2, 356); c.lineTo(x + w / 3, 380); c.lineTo(x - w / 3, 380); c.fill(); c.fillRect(x - 2, 250, 4, 108); c.fillStyle = '#c97f67'; c.beginPath(); c.moveTo(x + 5, 256); c.lineTo(x + 5, 344); c.lineTo(x + w / 2, 344); c.fill(); });
      c.strokeStyle = '#251f3d'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= 960; x += 8) c.lineTo(x, 118 + Math.sin(x / 960 * Math.PI * 4) ** 2 * 26); c.stroke();
      for (let x = 40; x < 960; x += 80) { const y = 122 + Math.sin(x / 960 * Math.PI * 4) ** 2 * 26; c.fillStyle = 'rgba(255,190,90,.2)'; c.beginPath(); c.arc(x, y + 16, 28, 0, 7); c.fill(); c.fillStyle = x % 160 ? '#ffb04a' : '#5fc4b8'; c.beginPath(); c.ellipse(x, y + 16, 11, 14, 0, 0, 7); c.fill(); }
    } else { // sommet et observatoire
      c.fillStyle = '#fff0cf'; c.beginPath(); c.arc(240, 250, 56, 0, 7); c.fill();
      ridge(330, 170, '#7a86ad', 110); ridge(360, 100, '#566892', 80);
      c.fillStyle = 'rgba(255,240,225,.55)'; for (let i = 0; i < 34; i++) { c.beginPath(); c.ellipse(r() * 960, 345 + r() * 34, 50 + r() * 80, 12, 0, 0, 7); c.fill(); }
      c.fillStyle = '#39456b'; c.fillRect(690, 280, 150, 110); c.beginPath(); c.arc(765, 282, 75, Math.PI, 0); c.fill(); c.fillStyle = '#ffd98c'; c.beginPath(); c.moveTo(752, 280); c.lineTo(752, 208); c.lineTo(778, 208); c.lineTo(778, 280); c.fill(); c.strokeStyle = '#232b49'; c.lineWidth = 15; c.beginPath(); c.moveTo(765, 258); c.lineTo(722, 184); c.stroke();
      for (let i = 0; i < 6; i++) { const x = 30 + i * 11 + (i > 2 ? 850 : 0); pine(x, 392, 80 + r() * 40, '#2a3658'); }
    }
    const fl = GROUND[n], g = c.createLinearGradient(0, 380, 0, 540); g.addColorStop(0, fl[1]); g.addColorStop(1, fl[0]); c.fillStyle = g; c.fillRect(0, 380, 960, 160);
    c.strokeStyle = n === 1 ? 'rgba(60,35,35,.4)' : 'rgba(255,255,255,.5)'; c.lineWidth = 2;
    if (n === 1) for (let i = -14; i < 34; i++) { c.beginPath(); c.moveTo(480 + (i - 10) * 42, 380); c.lineTo(480 + (i - 10) * 78, 540); c.stroke(); }
    else for (let i = 0; i < 16; i++) { const x = r() * 960, y = 392 + r() * 140; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40 + r() * 70, y + r() * 10 - 5); c.stroke(); }
    // tatami : le bord rouge marque la limite à ne pas franchir (Engine.IN et Engine.OUT, à hauteur des pieds)
    const edge = (x, y) => 480 + (x - 480) * (1 + (y - FLOOR) * 0.0021), quad = (x1, x2, y1, y2, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(edge(x1, y1), y1); c.lineTo(edge(x2, y1), y1); c.lineTo(edge(x2, y2), y2); c.lineTo(edge(x1, y2), y2); c.fill(); };
    const A = Engine.IN, B = Engine.OUT, w = (B - A - 32) / 7; quad(A, B, 428, 510, 'rgba(20,40,63,.25)'); quad(A, B, 424, 506, '#a8483f');
    for (let i = 0; i < 7; i++) [[429, 461], [461, 501]].forEach(([y1, y2], j) => quad(A + 16 + i * w, A + 16 + (i + 1) * w, y1, y2, (i + j) % 2 ? '#4f7f8c' : '#477380'));
    return cv;
  }
  root.Art = { CAST, FLOOR, GROUND, shade, rig, target, fighter, head, owl, crowd, villager, scene, P };
})(this);
