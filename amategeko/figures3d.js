/* figures3d.js: the people on foot in the Kigali drive (walkers.js says where they go, ground3d.js draws them).
   assets/world/walkers.bin and walkers.webp are made in Blender by tools/amategeko/models/world_walkers.py: a wardrobe of pieces (heads, hair, shirts,
   dresses, trousers, bags) in three sizes, one picture for all. Here the pieces become a person, skin and cloth get their colours, and 18 bones move.
     Figures3D.read(buffer)          the file; Figures3D.D then holds it
     Figures3D.body(name)            the corners of a look: { v, I, lod: [[from, count] x 3] }
     Figures3D.dress(hum)            the colours of one person, from hum.id
     Figures3D.pose(hum, time)       18 bones as rows of 4 numbers. hum: { look, id, v, spin (metres walked), wait, run, gaze,
                                     sit (sits on a seat this many metres high, hands in the lap; x, y stay the place of the feet, the hips go 0.38 m back),
                                     sk (0 stands to 1 sits, for sitting down and getting up; missing: 1), deal (stands and holds out a hand now and then),
                                     act (what the arms do, see ACTS), bag ('pack', 'hand', 'case'), gy (function: height of the ground at a place in front, for steps),
                                     lean ([forward, sideways] push in m/s2, in a bus), stoop (bends under a low roof, radians) }
     Figures3D.things(hum)           what somebody carries: [[name, bones and place]], after pose()
   The feet: while a foot stands on the ground it moves back under the body exactly as fast as the body goes on, so it never slides; the knee follows.
   x forward, y up, z to the right, metres. All people are invented. */
(function (f) { var T = f(); if (typeof module === 'object') module.exports = T; else window.Figures3D = T; })(function () {
  'use strict';
  var PI = Math.PI, NB = 18, T = { D: null }, LOOK = {}, BODY = {}, NZ = 9;
  var CALM = typeof window !== 'undefined' && !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function sm(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  /* a number from 0 to 1 that always belongs to the same person */
  function own(id, n) { var x = Math.sin((id + 1) * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }
  T.own = own;

  T.read = function (buf) {
    var dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x4C41574B) throw new Error('not walkers'); var hl = dv.getUint32(4, true), u8 = new Uint8Array(buf, 8, hl), s = '', i;
    if (typeof TextDecoder !== 'undefined') s = new TextDecoder().decode(u8); else for (i = 0; i < hl; i++) s += String.fromCharCode(u8[i]);
    var D = JSON.parse(s), n = D.n[0], o = 8 + hl; D.p = new Int16Array(buf, o, n * 3); o += n * 6 + 3 & ~3; D.nr = new Int8Array(buf, o, n * 3); o += n * 3 + 3 & ~3; D.uv = new Uint16Array(buf, o, n * 2); o += n * 4; D.b = new Uint8Array(buf, o, n * 4); o += n * 4; D.i = new Uint16Array(buf, o, D.n[1]);
    Object.keys(D.J).forEach(function (k) { D.J[k] = D.J[k].map(function (q) { return [q[0], q[2], -q[1]]; }); }); LOOK = {}; BODY = {}; D.looks.forEach(function (l) { LOOK[l.n] = l; }); T.D = D; return D;
  };
  T.look = function (n) { return LOOK[n] || null; };

  /* ---------- a person from the pieces. Each piece was made on its own joints; it is moved and scaled onto the joints of this body, bone by bone ---------- */
  var OTHER = [0, 1, 2, 5, 6, 3, 4, 10, 11, 12, 7, 8, 9, 14, 13, 16, 15, 17];
  T.body = function (name) {
    if (BODY[name]) return BODY[name]; var D = T.D, L = D && LOOK[name]; if (!L) return null; var to = D.J[L.sk], sb = D.S[L.sk], nv = 0, ni = 0, l, lod = [];
    L.p.forEach(function (e) { var m = D.mods[e[0]], k = m.h ? 2 : 1; m.l.forEach(function (q) { nv += q[1] * k; ni += q[3] * k; }); });
    var B = new ArrayBuffer(nv * 28), F = new Float32Array(B), I8 = new Int8Array(B), U8 = new Uint8Array(B), I = new Uint16Array(ni), a = 0, b = 0;
    for (l = 0; l < 3; l++) { var from = b; L.p.forEach(function (e) { var m = D.mods[e[0]], q = m.l[l], at = D.J[m.sk], sa = D.S[m.sk]; for (var h = 0; h <= m.h; h++) {
      for (var i = 0; i < q[1]; i++) {
        var j = q[0] + i, x = D.p[j * 3] / 32767 * 2.2, y = D.p[j * 3 + 2] / 32767 * 2.2, z = -D.p[j * 3 + 1] / 32767 * 2.2, nz = -D.nr[j * 3 + 1], b1 = D.b[j * 4], b2 = D.b[j * 4 + 1], w = D.b[j * 4 + 2], w0 = D.b[j * 4 + 3]; if (h) { z = -z; nz = -nz; b1 = OTHER[b1]; b2 = OTHER[b2]; }
        if (m.sk !== L.sk) { var X = 0, Y = 0, Z = 0; [[b1, w / 255 * (1 - w0 / 255)], [b2, (1 - w / 255) * (1 - w0 / 255)], [0, w0 / 255]].forEach(function (g) { if (!g[1]) return; var J = at[g[0]], K = to[g[0]], s = sb[g[0]] / sa[g[0]]; X += g[1] * (K[0] + (x - J[0]) * s); Y += g[1] * (K[1] + (y - J[1]) * s); Z += g[1] * (K[2] + (z - J[2]) * s); }); x = X; y = Y; z = Z; }
        var o = (a + i) * 7, c = o * 4; F[o] = x; F[o + 1] = y; F[o + 2] = z; I8[c + 12] = D.nr[j * 3]; I8[c + 13] = D.nr[j * 3 + 2]; I8[c + 14] = nz; I8[c + 15] = Math.round(w0 / 255 * 127); F[o + 4] = D.uv[j * 2] / 65535; F[o + 5] = D.uv[j * 2 + 1] / 65535; U8[c + 24] = b1; U8[c + 25] = b2; U8[c + 26] = w; U8[c + 27] = e[1];
      }
      for (i = 0; i < q[3]; i++) I[b + i] = D.i[q[2] + i] + a; a += q[1]; b += q[3];
    } }); lod.push([from, b - from]); }
    return BODY[name] = { v: B, I: I, lod: lod, n: nv };
  };

  /* ---------- colours: 0 skin, 1 upper, 2 lower, 3 hair, 4 shoes, 5 bag, 6 as painted, 7 second upper, 8 printed cloth. The renderer squares them ---------- */
  var ROUGH = [0.56, 0.86, 0.88, 0.8, 0.5, 0.5, 0.8, 0.84, 0.82];
  T.dress = function (h) {
    if (h.tint && h.of === h.look) return h.tint; var D = T.D, L = LOOK[h.look], o = new Float32Array(NZ * 4), i, k, id = h.id || 0; h.of = h.look; for (i = 0; i < NZ; i++) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = 1; o[i * 4 + 3] = ROUGH[i] * 127; }
    var s = D.skin[Math.floor(own(id, 1) * D.skin.length)], f = 0.92 + 0.16 * own(id, 2); for (k = 0; k < 3; k++) o[k] = D.SK[k] * Math.sqrt(s[k] * f);
    Object.keys(L.c).forEach(function (z, q) { var l = L.c[z], c = l[Math.floor(own(id, 5 + q) * l.length)], g = z === '8' ? 1 : 1.1; for (k = 0; k < 3; k++) o[z * 4 + k] = parseInt(c.substr(1 + k * 2, 2), 16) / 255 * g; }); return h.tint = o;
  };

  /* ---------- bones: rows [r00 r01 r02 x  r10 ... ] ---------- */
  function rot(ax, a, o) { var c = Math.cos(a), s = Math.sin(a); o = o || [1, 0, 0, 0, 1, 0, 0, 0, 1]; var m = ax === 0 ? [1, 0, 0, 0, c, -s, 0, s, c] : ax === 1 ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1], r = [], i, j; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) r.push(o[i * 3] * m[j] + o[i * 3 + 1] * m[3 + j] + o[i * 3 + 2] * m[6 + j]); return r; }   /* o, then m inside it */
  function put(B, i, R, p, J) { var o = i * 12; for (var r = 0; r < 3; r++) { B[o + r * 4] = R[r * 3]; B[o + r * 4 + 1] = R[r * 3 + 1]; B[o + r * 4 + 2] = R[r * 3 + 2]; B[o + r * 4 + 3] = p[r] - R[r * 3] * J[0] - R[r * 3 + 1] * J[1] - R[r * 3 + 2] * J[2]; } }
  function at(B, i, p) { var o = i * 12, r = []; for (var k = 0; k < 3; k++) r.push(B[o + k * 4] * p[0] + B[o + k * 4 + 1] * p[1] + B[o + k * 4 + 2] * p[2] + B[o + k * 4 + 3]); return r; }

  /* where the ankle is in the step. p: 0 to 1, 0 = the heel comes down; C: metres of one whole stride; g: size of the leg; r: 0 walks, 1 hurries.
     Gives forward and upward of the resting place, and the tilt of the foot (+ toes up). Between heel and toe the sole stands still on the ground. */
  var TOE = [0.130, -0.075], HEEL = [-0.055, -0.080];
  function roll(v, a, g) { var c = Math.cos(a), s = Math.sin(a); return [g * (v[0] - (v[0] * c - v[1] * s)), g * (v[1] - (v[0] * s + v[1] * c))]; }
  T.duty = function (r) { return mix(0.62, 0.42, r || 0); };
  function step(p, C, g, r) {
    r = r || 0; p -= Math.floor(p); var D = T.duty(r), HS = mix(0.32, 0.10, r), TO = -mix(0.68, 0.85, r), q;
    if (p < D) { var s = p / D, x = C * D * (mix(0.42, 0.40, r) - s), a = HS * (1 - sm(0, 0.16, s)) + TO * Math.pow(clamp((s - 0.52) / 0.48, 0, 1), 1.7); q = roll(a > 0 ? HEEL : TOE, a, g); return [x + q[0], q[1], a, s]; }
    var u = (p - D) / (1 - D), e = roll(TOE, TO, g), b = roll(HEEL, HS, g), x0 = C * D * (mix(0.42, 0.40, r) - 1) + e[0], x1 = C * D * mix(0.42, 0.40, r) + b[0], k = u - Math.sin(2 * PI * u) / (2 * PI) * 0.62; return [mix(x0, x1, k), mix(e[1], b[1], sm(0, 0.8, u)) + g * mix(0.030, 0.16, r) * Math.sin(PI * Math.pow(u, 0.8)), u < 0.22 ? mix(TO, TO * 1.12, u / 0.22) : mix(TO * 1.12, HS, sm(0.22, 0.86, u)), -1];
  }
  T.step = step;
  T.stride = function (v, g, r, slow) { return g * mix(1.27 * clamp(0.62 + 0.30 * v / g, 0.62, 1) * (slow || 1), 1.75, r); };

  /* ---------- what the arms do: [forward swing, out, elbow, turn inwards] for the right and the left arm, then how far the head bends down. null: as in walking or standing ---------- */
  var ACTS = { phone: [[0.34, 0.10, 1.62, 0.55], null, 0.34], call: [[0.72, 0.34, 2.28, 0.10], null, 0], talk: [[0.30, 0.22, 1.30, 0.25], null, 0], fold: [[0.42, 0.10, 1.62, 1.05], [0.34, 0.10, 1.52, 1.05], 0], wave: [[2.55, 0.25, 0.55, 0], null, -0.06], point: [[1.25, 0.20, 0.10, 0], null, 0],
    rail: [[1.05, 0.34, 0.55, 0.1], null, 0.10], aisle: [[0.42, 0.20, 0.85, 0.1], [0.42, 0.20, 0.85, 0.1], 0.12], hold: [[1.12, 0.14, 0.42, 0.1], [1.12, 0.14, 0.42, 0.1], 0], rise: [[0.85, 0.16, 0.75, 0.1], [0.85, 0.16, 0.75, 0.1], 0], sitphone: [[0.28, 0.12, 1.62, 0.6], [0.26, 0.10, 1.10, 0.6], 0.36], sittalk: [[0.35, 0.22, 1.35, 0.3], null, 0], case: [[-0.52, 0.20, 0.06, 0], null, 0], carry: [[0.02, 0.24, 0.18, 0], null, 0], watch: [null, null, -0.05] };
  T.ACTS = ACTS;
  /* the height of the step under one foot: a standing foot stays on its step, the other one is lifted over the edge in time */
  function tread(h, s, n, fx, air, dt) { var l = s.gh || (s.gh = [0, 0]), w = h.gy ? air ? Math.max(h.gy(fx), h.gy(fx + 0.20)) : h.gy(fx) : 0; l[n] += (w - l[n]) * (h.gy || Math.abs(l[n]) > 0.004 ? 1 - Math.exp(-dt * 16) : 1); return l[n]; }
  T.pose = function (h, time) {
    var D = T.D, L = LOOK[h.look], J = D.J[L.sk], s = h.st, id = h.id || 0, i; if (!s) s = h.st = { ph: own(id, 9), spin: h.spin, t: time, a: h.v > 0.12 ? 1 : 0, r: 0, w: 0, yaw: 0, B: new Float32Array(NB * 12), rnd: own(id, 10), P: [0, 0] };
    if (s.done && s.t === time && s.spin === h.spin) return s.B; s.done = 1; var dt = clamp(time - s.t, 0, 0.1), B = s.B, ds = h.spin - s.spin, v = h.v; s.t = time; s.spin = h.spin; if (ds < 0 || ds > 1) ds = 0;
    var g = (J[7][1] - J[9][1]) / 0.845, wide = L.p.some(function (e) { return e[0] === 'ldress'; }), sit = h.sit ? sm(0, 1, h.sk == null ? 1 : h.sk) : 0, go = v > 0.12 && sit < 0.05 ? 1 : 0; s.a += (go - s.a) * (1 - Math.exp(-dt * (go ? 10 : 7))); s.r += ((h.run || v > 2.15 ? 1 : 0) - s.r) * (1 - Math.exp(-dt * 6)); if (!go && s.a < 0.02) s.a = 0;
    /* arms and head glide from one thing to the next */
    var AC = ACTS[h.act] || null, lk = 1 - Math.exp(-dt * 7), G4 = s.arm || (s.arm = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], 0]), LN = h.lean || null, cs = h.bag === 'case' && !sit; if (cs && (!AC || !AC[0])) AC = [ACTS[h.gy ? 'carry' : 'case'][0], AC && AC[1], 0];
    [0, 1].forEach(function (n) { var w = AC && AC[n], e = G4[n]; e[4] += ((w ? 1 : 0) - e[4]) * lk; if (w) for (var q = 0; q < 4; q++) e[q] = e[4] < 0.05 ? w[q] : e[q] + (w[q] - e[q]) * lk; }); G4[2] += ((AC ? AC[2] : 0) - G4[2]) * lk;
    var a = s.a, r = s.r, C = T.stride(v, g, r, wide ? 0.84 : L.old ? 0.88 : 1); s.ph += ds / C; var ph = s.ph * 2 * PI, co = Math.cos(ph), si = Math.sin(ph), live = CALM ? 0 : 1, tt = time * live + s.rnd * 40;
    /* standing: the weight goes from one leg to the other now and then */
    var sway = Math.sin(tt * 0.42) + 0.25 * Math.sin(tt * 0.97); sway = clamp(sway * 2.2, -1, 1) * (1 - a) * (1 - 0.75 * sit); var stoop = (L.old ? 0.10 : 0.03) + 0.012 * a + 0.13 * r, bob = a * g * (-0.030 - 0.017 * Math.cos(2 * ph - 0.35) * (1 - r) + r * (-0.045 + 0.035 * Math.cos(2 * ph + 0.9))) - (1 - a) * g * 0.006; if (sit) { bob = mix(bob, h.sit + 0.095 * g - J[7][1], sit); stoop += 0.05 * sit + 0.42 * Math.sin(PI * sit); }
    if (h.stoop) stoop += h.stoop; if (LN) stoop -= 0.045 * LN[0] * (sit ? 1 : 1.3);
    var pz = g * (0.018 * a * si + 0.028 * sway), Rp = rot(0, -0.045 * a * si - 0.055 * sway, rot(1, 0.10 * a * co)), p0 = [-0.38 * g * sit, J[0][1] + bob, pz]; put(B, 0, Rp, p0, J[0]);
    /* looking: left, right and left again before crossing; now and then about while walking */
    var want = 0; if (h.gaze != null) want = -clamp(h.gaze, -1.1, 1.1); else if (h.wait) {   /* gaze: what they look at, radians to the right of the body */
      var c = (tt * 0.33) % 1; want = c < 0.36 ? 1.05 : c < 0.42 ? 0 : c < 0.74 ? -1.0 : 0.15; } else if (!CALM) want = 0.34 * clamp(Math.sin(tt * 0.31) * 3 - 2, -1, 1) + 0.24 * clamp(Math.sin(tt * 0.23 + 2) * 3 - 2, 0, 1); s.yaw += (want - s.yaw) * (1 - Math.exp(-dt * 5));
    var br = live * 0.006 * Math.sin(tt * 1.6), Rc = rot(2, -stoop + br, rot(0, 0.030 * a * si + 0.045 * sway - (LN ? 0.050 * LN[1] : 0), rot(1, -0.11 * a * co + s.yaw * 0.16))), pc = at(B, 0, J[1]); put(B, 1, Rc, pc, J[1]);
    put(B, 2, rot(2, (L.old ? -0.02 : 0) - G4[2] + (h.stoop || 0) * 0.7 - 0.02 - 0.012 * a * Math.cos(2 * ph), rot(1, s.yaw)), at(B, 1, J[2]), J[2]);
    var base = [0, 0];
    [1, -1].forEach(function (k, n) {
      var up = n ? 5 : 3, th = n ? 10 : 7, F = step(s.ph + (n ? 0.5 : 0), C, g, r), Jh = J[th], Jk = J[th + 1], Ja = J[th + 2], H = at(B, 0, Jh), fx = mix(k * 0.018 * g + (sway * k < 0 ? 0.03 : 0), F[0], a), fy = F[1] * a + tread(h, s, n, F[0] * a, F[3] < 0 && a > 0.3, dt), fz = mix(Ja[2] + k * 0.012, k * 0.058 * g, a), l1 = Math.sqrt((Jk[1] - Jh[1]) * (Jk[1] - Jh[1]) + (Jk[0] - Jh[0]) * (Jk[0] - Jh[0])), l2 = Math.sqrt((Ja[1] - Jk[1]) * (Ja[1] - Jk[1]) + (Ja[0] - Jk[0]) * (Ja[0] - Jk[0]));
      var dx = fx + Ja[0] - H[0], dy = H[1] - (Ja[1] + fy), dz = fz - H[2], d = Math.min((l1 + l2) * 0.9994, Math.sqrt(dx * dx + dy * dy + dz * dz)), an = Math.atan2(dx, Math.sqrt(dy * dy + dz * dz)), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), kn = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)), t1 = an + al, t2 = t1 - kn, out = rot(0, -Math.atan2(dz, dy)); base[n] = an * 0.45 + t1 * 0.55; s.P[n] = kn;
      put(B, th, rot(2, t1 - Math.atan2(Jk[0] - Jh[0], Jh[1] - Jk[1]), rot(0, Math.atan2(Jk[2] - Jh[2], Jh[1] - Jk[1]), out)), H, Jh); var K = at(B, th, Jk); put(B, th + 1, rot(2, t2 - Math.atan2(Ja[0] - Jk[0], Jk[1] - Ja[1]), rot(0, Math.atan2(Ja[2] - Jk[2], Jk[1] - Ja[1]), out)), K, Jk); put(B, th + 2, rot(2, F[2] * a, rot(1, -k * 0.10)), at(B, th + 1, Ja), Ja);
      /* the arm swings against the leg of its side */
      var bag = n && L.p.some(function (e) { return e[0] === 'bag'; }), sw = -Math.cos(ph + (n ? PI : 0) - 0.25) * a * mix(L.old ? 0.26 : 0.36, 0.62, r) * (bag ? 0.45 : 1) * (0.85 + 0.3 * own(id, 11)), fl = 0.20 + 0.16 * a + Math.max(0, sw) * 0.55 + r * 1.1 + 0.05 * own(id, 12 + n), ad = (L.sk === 'F' ? 0.27 : 0.285) - (bag ? 0.10 : 0) - 0.05 * Math.abs(sway); sw += 0.03 + 0.02 * Math.sin(tt * 0.7 + n) * (1 - a);
      if (sit) { sw = mix(sw, 0.20 + 0.10 * own(id, 16), sit); fl = mix(fl, 1.05, sit); } else if (h.deal && !bag && (n || L.p.some(function (e) { return e[0] === 'bag'; }))) { var gv = sm(0.55, 0.85, Math.sin(tt * 0.55)) * (1 - a); sw = mix(sw, 0.55, gv); fl = mix(0.95, 1.0, gv); }
      var tw = null, e4 = G4[n], e0 = e4[4]; if (n && h.bag === 'hand' && !sit && !(AC && AC[1])) { sw *= 0.35; fl = 0.12; ad += 0.03; }
      if (e0 > 0.01) { var mv_ = h.act === 'wave' ? live * 0.30 * Math.sin(time * 7) : h.act === 'talk' || h.act === 'sittalk' ? live * 0.16 * Math.sin(tt * 2.3) * (n ? 0 : 1) : 0; sw = mix(sw, e4[0] + (h.act === 'wave' ? 0 : mv_), e0); ad = mix(ad, e4[1] + (h.act === 'wave' ? mv_ : 0), e0); fl = mix(fl, e4[2] + mv_ * 0.6, e0); tw = e4[3]; }
      if (L.pose === 'umbrella' && !n) { sw = 0.50 + 0.03 * a * co; fl = 1.95; ad = 0.30; }
      var Ju = J[up], Rk = rot(1, -0.11 * a * co + s.yaw * 0.16), A = rot(0, k * ad, rot(2, sw - stoop * 0.5, Rk)); put(B, up, A, at(B, 1, Ju), Ju); put(B, up + 1, rot(0, k * ad, rot(2, sw + fl - stoop * 0.5, rot(1, k * mix(sit ? mix(0.06, 0.35, sit) : fl > 1 && tw == null ? 0.35 : 0.06, tw || 0, tw == null ? 0 : e0), Rk))), at(B, up, J[up + 1]), J[up + 1]);
    });
    /* cloth: four quarters of a skirt; the front goes with the leg that is ahead, the back with the one behind */
    var bR = base[0], bL = base[1], fr = function (m, o) { return m > 0 ? m * 1.02 + 0.015 : m * 0.30 + Math.max(0, o) * 0.30; }, bk = function (m, o) { return m < 0 ? m * 1.0 - 0.015 : m * 0.30 + Math.min(0, o) * 0.30; }, wave = 0.018 * Math.sin(2 * ph + 1) * a; [[13, fr(bL, bR)], [14, fr(bR, bL)], [15, bk(bL, bR)], [16, bk(bR, bL)]].forEach(function (q) { put(B, q[0], rot(2, q[1] + wave, rot(0, -0.02 * sway)), at(B, 0, J[q[0]]), J[q[0]]); });
    /* what is held: an umbrella stays upright whatever the arm does */
    if (L.pose === 'umbrella') { var G = J[4], f = [G[0] + 0.026, G[1] - 0.30, G[2] + 0.105]; put(B, 17, rot(2, 0.10 + 0.02 * a * co, rot(0, 0.10)), at(B, 4, f), [0, 0, 0]); } else put(B, 17, Rp, p0, J[0]);
    return B;
  };
  /* ---------- carried: the name of a thing (ground3d.js has the shapes) and 12 numbers for its place, like a bone ---------- */
  T.things = function (h) {
    var s = h.st, D = T.D, L = D && LOOK[h.look], l = []; if (!s || !L) return l; var J = D.J[L.sk], B = s.B, sit = h.sit ? sm(0, 1, h.sk == null ? 1 : h.sk) : 0, I = rot(0, 0), o;
    function palm(n) { var e = J[n ? 6 : 4]; return at(B, n ? 6 : 4, [e[0] + 0.02, e[1] - 0.33 * (L.sk === 'C' ? 0.75 : 1), e[2]]); }
    function add(k, R, p) { o = new Float32Array(12); put(o, 0, R, p, [0, 0, 0]); l.push([k, o]); }
    var act = h.act, e = J[4]; if (/phone|call/.test(act) && s.arm && s.arm[0][4] > 0.6) { o = new Float32Array(12); for (var q = 0; q < 12; q++) o[q] = B[48 + q]; var p = at(B, 4, [e[0] + 0.045, e[1] - 0.34, e[2]]); o[3] = p[0]; o[7] = p[1]; o[11] = p[2]; l.push(['phone', o]); }
    if (!h.bag) return l; if (h.bag === 'pack') { if (sit > 0.5) add('pack', rot(2, 0.15), [0.0, h.sit + 0.32, 0]); else { var c = J[1], t = at(B, 1, [c[0] - 0.19, c[1] + 0.19, 0]); o = new Float32Array(12); for (q = 0; q < 12; q++) o[q] = B[12 + q]; o[3] = t[0]; o[7] = t[1]; o[11] = t[2]; l.push(['pack', o]); } }
    else if (h.bag === 'hand') { if (sit > 0.5) add('hand', I, [-0.02, h.sit + 0.46, 0]); else add('hand', I, palm(1)); }
    else if (h.bag === 'case') { if (h.sit) add('case', I, [0.16, 0, 0]); else { var m = palm(0), w = h.gy ? 1 : 0; if (w) add('case', I, [m[0], m[1] - 0.62, m[2] + 0.10]); else { var f = h.v > 0.1 ? 0.52 : 0.08, k = s.cz = mix(s.cz == null ? f : s.cz, f, 0.1); add('case', rot(2, k), [m[0] - 0.95 * Math.sin(k) * 1.05, 0, m[2] + 0.05]); } } }
    return l;
  };
  return T;
});
