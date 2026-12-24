// Traduit les 33 points du corps (MediaPipe Pose) en coups. Aucune image ici, seulement des coordonnées.
(function (root) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function angle(a, b, c) { // angle au point b, en 3D
    const u = [a.x - b.x, a.y - b.y, a.z - b.z], v = [c.x - b.x, c.y - b.y, c.z - b.z];
    const n = Math.hypot(...u) * Math.hypot(...v) || 1;
    return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / n))) * 180 / Math.PI;
  }
  class Motion {
    constructor() { this.reset(); }
    reset() { this.base = null; this.still = 0; this.sm = null; this.arms = [{}, {}]; this.leg = {}; this.air = false; this.seen = 0; this.last = 0; this.size = 1; this.legT = -1e9; this.arm = 0; this.foot = 0; }
    // renvoie { ok, full, progress, l, r, near, far, d, b, events } ; near/far : pas vers la caméra ou en arrière
    feed(lm, world, t, aspect) {
      const out = { ok: false, full: false, progress: 0, l: 0, r: 0, near: 0, far: 0, d: 0, b: 0, events: [] };
      if (!lm) { this.still = 0; return out; }
      const dt = Math.min(200, t - this.last); this.last = t;
      const vis = i => (lm[i].visibility === undefined || lm[i].visibility > 0.5) && lm[i].x > -0.03 && lm[i].x < 1.03 && lm[i].y > -0.05 && lm[i].y < 1.03;
      // image en miroir : la droite du joueur est à droite de l'écran
      const now = lm.map(p => ({ x: (1 - p.x) * aspect, y: p.y }));
      const p = this.sm = this.sm ? now.map((q, i) => ({ x: this.sm[i].x * 0.35 + q.x * 0.65, y: this.sm[i].y * 0.35 + q.y * 0.65 })) : now;
      out.ok = [11, 12, 23, 24].every(vis); out.full = out.ok && vis(27) && vis(28);
      if (!out.ok) { this.still = 0; return out; }
      this.seen = t;
      const mid = (a, b) => ({ x: (p[a].x + p[b].x) / 2, y: (p[a].y + p[b].y) / 2 });
      const sh = mid(11, 12), hip = mid(23, 24), ank = mid(27, 28);
      if (!this.base) { // calibrage : debout, en entier et immobile
        const mv = this.prev ? dist(sh, this.prev) + dist(hip, this.prev2) : 1; this.prev = sh; this.prev2 = hip;
        const T = dist(sh, hip), handsDown = p[15].y > sh.y + T * 0.4 && p[16].y > sh.y + T * 0.4;
        this.still = out.full && handsDown && T > 0.08 && mv < T * 0.12 ? this.still + dt : 0;
        out.progress = Math.min(1, this.still / 1500);
        if (out.progress >= 1) { this.base = { cx: hip.x, sy: sh.y, ay: ank.y, T }; out.events.push('calibrated'); }
        return out;
      }
      const B = this.base, T = B.T;
      // jambes
      const lift = out.full || vis(27) || vis(28) ? Math.abs(p[27].y - p[28].y) / T : 0, L = this.leg;
      if (!L.on && lift > 0.35) { L.on = true; L.t = t; L.max = lift; L.done = false; this.foot = p[27].y < p[28].y ? 0 : 1; }
      if (L.on) {
        L.max = Math.max(L.max, lift);
        if (!L.done && lift > 0.95) { L.done = true; out.events.push('high'); }
        else if (!L.done && (t - L.t > 170 || lift < L.max - 0.08)) { L.done = true; out.events.push('kick'); }
        if (lift < 0.2) L.on = false;
      }
      // bras : tendu à hauteur d'épaule, de côté (angle du coude) ou vers la caméra (bras raccourci)
      let ext = false;
      [[11, 13, 15], [12, 14, 16]].forEach(([s, e, w], i) => {
        const A = this.arms[i], a = world ? angle(world[s], world[e], world[w]) : 90;
        const level = Math.abs(p[w].y - p[s].y) < T * 0.42, up = dist(p[s], p[e]);
        const toCam = up < T * 0.26 && dist(p[s], p[w]) < T * 0.4;
        const straight = level && (a > 146 || toCam);
        if (straight && A.ready) { A.ready = false; this.arm = i; out.events.push('punch'); }
        if (!level || a < 118 && up > T * 0.32) A.ready = true;
        ext = ext || straight;
      });
      const face = p[0].y + T * 0.14;
      out.b = !ext && [15, 16].every(w => p[w].y < face && Math.abs(p[w].x - sh.x) < T * 0.6) ? 1 : 0;
      // corps
      const drop = (sh.y - B.sy) / T;
      if (!L.on) {
        out.d = drop > 0.32 ? 1 : 0;
        const up = drop < -0.18 && (B.ay - ank.y) / T > 0.1;
        if (up && !this.air) out.events.push('jump');
        this.air = up || this.air && drop < -0.08;
        if (Math.abs(drop) < 0.12) { B.sy += (sh.y - B.sy) * 0.01; B.ay += (ank.y - B.ay) * 0.01; }
      }
      // pas vers l'écran ou en arrière : le buste grandit ou rétrécit (ignoré jambe levée ou genoux pliés)
      this.size += (dist(sh, hip) / T - this.size) * 0.35;
      if (L.on) this.legT = t;
      if (!this.air && !out.d && drop < 0.24 && t - this.legT > 350) { out.near = this.size > 1.13 ? 1 : 0; out.far = this.size < 0.89 ? 1 : 0; }
      const off = (hip.x - B.cx) / T;
      out.r = off > 0.42 ? 1 : 0; out.l = off < -0.42 ? 1 : 0;
      return out;
    }
  }
  if (typeof module !== 'undefined') module.exports = Motion; else root.Motion = Motion;
})(this);
