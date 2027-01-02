/* traffic.js: the others on the streets of the Kigali drive (world.js): cars, minibuses, buses, moto-taxis and a few bicycles. No drawing here.
   Each one follows the lanes of the real road graph and picks its own way at every junction. It keeps its distance, slows for bends, gives way
   at junctions and roundabouts, obeys the officers and reacts to the learner. Buses stop at the bus stops of the map (halts), moto-taxis and a few cars
   let somebody off at the side; on a road with two lanes one way they change lanes to get past; who is held up by the learner sounds the horn, a few
   times only and never at a junction or a crossing. How many there are, and where, is invented.
     var T = Traffic.make(world, { n: 14, rnd: Math.random, posts, signal });  T.fill(learner)  T.step(dt, learner, time)  T.list */
(function (f) { var V = typeof module === 'object' ? require('./vehicle.js') : window.Vehicle, T = f(V, typeof module === 'object' ? require('./fleet.js') : window.Fleet, typeof module === 'object' ? require('./impact.js') : window.Impact); if (typeof module === 'object') module.exports = T; else window.Traffic = T; })(function (V, FL, IM) {
  'use strict';
  var PI = Math.PI, NEAR = 90, FAR = 215, GONE = 255, LEVELS = [0, 7, 14, 24];
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function norm(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  /* distance from a point to a body: a line along its middle with half its width round it */
  function toBody(x, y, b) { var t = (x - b.ax) * b.c + (y - b.ay) * b.s; t = t < 0 ? 0 : t > b.l ? b.l : t; return hyp(x - b.ax - b.c * t, y - b.ay - b.s * t) - b.hw; }
  function body(o, v, x, y, h, sp) { var hw = v.W / 2; o.c = Math.cos(h); o.s = Math.sin(h); o.ax = x - o.c * (v.ro - hw); o.ay = y - o.s * (v.ro - hw); o.l = v.L - 2 * hw; o.hw = hw; o.x = x; o.y = y; o.h = h; o.v = sp; o.mx = x + o.c * v.wb / 2; o.my = y + o.s * v.wb / 2; return o; }
  /* one on a bridge and one under it do not see each other. up: metres above the ground */
  function apart(a, b) { return Math.abs((a.up || 0) - (b.up || 0)) > 2.5; }

  var FOOT = { id: -1, v: 0, foot: 1, wait: 0 };
  function make(M, o) {
    var rnd = o.rnd || Math.random, list = [], ids = 0, held = {}, beg = {}, posts = {}, clock = 0, me = null;
    /* only: the one road where others may appear, for a moment (mission.js) */
    var T = { list: list, n: o.n || 0 };
    var zeb = {}; (o.zebras || []).forEach(function (z) { (zeb[z.e.n] = zeb[z.e.n] || []).push(z); });
    var halts = {}; (o.halts || []).forEach(function (h) { (halts[h.e.n] = halts[h.e.n] || []).push(h); });
    (o.posts || []).forEach(function (P) { (P.nodes || [P.node]).forEach(function (n) { posts[n] = P; }); });
    function real(n) { return n.real || (n.real = n.e.filter(function (e) { return !e.out; })); }
    function trim(n, e) { var l = real(n); if (l.length < 3) return Math.min(0.8, e.L * 0.2); if (e.ring) return Math.min(2, e.L * 0.25); var w = 0; l.forEach(function (q) { if (q !== e) w = Math.max(w, q.w); }); return Math.min(e.L * 0.38, w / 2 + 2.4); }
    /* bicycles keep to the right edge of the road */
    function side(e, k, a) { var d = M.lane(e, k); if (a.k === 'cycle') return e.ring ? d + 0.6 * k : k * Math.max(Math.abs(d), e.w / 2 - 0.8); return d + (a.k === 'moto' ? 0.55 * k : 0); }
    function top(e, a) { if (a.k === 'cycle') return 4.7 * a.brisk; var v = e.c <= 2 ? 11 : e.c === 3 ? 10 : 8.2; if (e.ring) v = 6.5; if (!e.paved) v = Math.min(v, 6.9); if (e.lim) v = Math.min(v, e.lim / 3.6); return e.cam ? Math.min(v * a.brisk, e.cam / 3.6 * 0.97) : v * a.brisk; }

    /* ---------- the way ahead: points with the length along them, how fast they may be taken, and the junctions on it ---------- */
    function put(a, x, y, v) { var p = a.p, q = p[p.length - 1], l = q ? hyp(x - q.x, y - q.y) : 0; if (q && l < 0.05) return; p.push({ x: x, y: y, d: q ? q.d + l : 0, v: v }); }
    function lane(a, e, k, from) { var n0 = M.nodes[k > 0 ? e.a : e.b], n1 = M.nodes[k > 0 ? e.b : e.a], t0 = from != null ? from : trim(n0, e), t1 = e.L - trim(n1, e), z, d = side(e, k, a), v = top(e, a), d0 = a.p.length ? a.p[a.p.length - 1].d : 0; (zeb[e.n] || []).forEach(function (q) { a.zb.push({ z: q, at: d0 + (k > 0 ? q.s : e.L - q.s) - t0 }); }); aside(a, e, k, d0 - t0, t0, t1, d); for (z = t0; ; z = Math.min(z + 3, t1)) { var q = M.on(e, k > 0 ? z : e.L - z, d); put(a, q.x, q.y, v); if (z >= t1) break; } a.last = { e: e, k: k, end: a.p[a.p.length - 1].d }; }
    /* where it will stop at the side for passengers: a: metres on its way, o: metres to the right of its lane */
    function aside(a, e, k, d0, t0, t1, d) {
      if (e.ring || !e.paved || a.k === 'cycle' || a.t === 'lorry' || a.police) return; var big = a.t === 'bus' || a.t === 'coaster', z = null, off = Math.max(0, Math.min(1.1, e.w / 2 - Math.abs(d) - a.veh.W / 2 - 0.2));
      if (big) (halts[e.n] || []).forEach(function (h) { if (h.k === k && rnd() < 0.8) z = k > 0 ? h.s : e.L - h.s; }); else if (t1 - t0 > 70 && e.c > 0 && rnd() < (a.k === 'moto' ? 0.12 : 0.05)) z = t0 + 26 + rnd() * (t1 - t0 - 52);
      var pk = !big && a.k === 'car' && e.c >= 3 && !e.ow && t1 - t0 > 70 && z == null && rnd() < 0.16; if (pk) z = t0 + 26 + rnd() * (t1 - t0 - 52);                     /* a car that parks at the kerb of a quieter street, and leaves again */
      if (z == null || z < t0 + 14 || z > t1 - 12) return; for (var i = -12; i <= 9; i += 7) if (Math.abs(norm(M.on(e, k > 0 ? z + i : e.L - z - i).h - M.on(e, k > 0 ? z : e.L - z).h)) > 0.25) return; if ((zeb[e.n] || []).some(function (q) { return Math.abs((k > 0 ? q.s : e.L - q.s) - z) < 16; })) return;
      a.hs.push({ at: d0 + z, o: off, t: big ? 8 + rnd() * 7 : pk ? 22 + rnd() * 40 : 4 + rnd() * 6, pk: pk ? 1 : 0 });
    }
    function pick(a) {
      var e = a.last.e, k = a.last.k, i = k > 0 ? e.b : e.a, n = M.nodes[i], h = heading(e, k, 1), sum = 0, big = a.k === 'bus' || a.k === 'coaster', l = real(n).filter(function (q) { return q !== e && (!q.ow || q.a === i) && q.a !== q.b; }).map(function (q) { var kk = q.a === i ? 1 : -1, t = norm(heading(q, kk, 0) - h), w = 1 / (1 + q.c * (big ? 1.4 : 0.45)); if (Math.abs(t) < 0.5) w *= 2; if (Math.abs(t) > 2.5) w *= 0.02; if (!q.paved) w *= 0.1; if (e.ring) w *= q.ring ? 1.1 : 1; sum += w; return { e: q, k: kk, t: t, w: w }; });
      if (!l.length) return { e: e, k: -k, t: PI, i: i, back: 1 }; var to = a.goal && a.goal(i), on = to && l.filter(function (q) { return q.e === to.e && q.k === to.k; })[0]; if (on) { on.i = i; return on; } var r = rnd() * sum, q = l[0]; for (var j = 0; j < l.length; j++) { r -= l[j].w; if (r <= 0) { q = l[j]; break; } } q.i = i; return q;
    }
    function heading(e, k, end) { var z = end ? Math.max(0, e.L - 6) : Math.min(e.L, 6), p = M.on(e, k > 0 ? z : e.L - z); return norm(p.h + (k < 0 ? PI : 0)); }
    function grow(a) {
      while (a.p[a.p.length - 1].d - a.d < 75) {
        var q = pick(a), e = a.last.e, A = a.p[a.p.length - 1], B0 = a.p[a.p.length - 2] || A, h1 = Math.atan2(A.y - B0.y, A.x - B0.x), n = M.nodes[q.i], z = trim(n, q.e), P = M.on(q.e, q.k > 0 ? z : q.e.L - z, side(q.e, q.k, a)), h2 = norm(P.h + (q.k < 0 ? PI : 0)), l = hyp(P.x - A.x, P.y - A.y), g = q.back ? Math.max(3, l * 1.2) : l * 0.39, t = norm(h2 - h1), len = l * (1 + Math.abs(t) * 0.12) + (q.back ? 8 : 0), v = Math.min(top(e, a), top(q.e, a)), m = Math.max(1, Math.ceil(len / 1.2));
        if (Math.abs(t) > 0.12) v = Math.max(2.2, Math.min(v, Math.sqrt(2.3 * Math.max(3, len / Math.abs(t))))); 
        var ev = real(n).length > 2 ? { i: q.i, from: e, k: a.last.k, to: q.e, at: A.d, h: h1, t: t, ring: n.ring != null ? n.ring : (n.ring = real(n).some(function (x) { return x.ring; })), P: posts[q.i] } : null;
        for (var i = 1; i <= m; i++) { var u = i / m, w = 1 - u, b1 = 3 * w * w * u, b2 = 3 * w * u * u, c0 = w * w * w, c3 = u * u * u; put(a, A.x * c0 + (A.x + Math.cos(h1) * g) * b1 + (P.x - Math.cos(h2) * g) * b2 + P.x * c3, A.y * c0 + (A.y + Math.sin(h1) * g) * b1 + (P.y - Math.sin(h2) * g) * b2 + P.y * c3, v); }
        if (ev) { ev.out = a.p[a.p.length - 1].d; if (ev.P) ev.leg = ev.P.legs.filter(function (x) { return x.e === e && (x.node == null || x.node === q.i); })[0]; ev.stop = ev.at - (!ev.P || ev.P.lights && !ev.leg ? 0.4 : ev.P.lights ? Math.max(0.4, ev.leg.line + 0.7 - hyp(A.x - n.p[0], A.y - n.p[1])) : Math.max(0, ev.P.line + 0.6 - hyp(A.x - ev.P.x, A.y - ev.P.y))); a.ev.push(ev); } lane(a, q.e, q.k);
      }
      if (a.j > 50) { a.p.splice(0, a.j - 4); a.j = 4; }
    }
    /* a patrol (patrol.js) may change its mind: from the first junction it has not yet begun to enter, the way ahead is taken back and chosen anew */
    function open(a) { for (var n = 0; n < a.ev.length; n++) { var ev = a.ev[n]; if (!ev.go && ev.at - a.d > a.veh.L + 2 + a.v * a.v / 4) return { i: ev.i, d: ev.at - a.d, n: n }; } return { i: a.last.k > 0 ? a.last.e.b : a.last.e.a, d: a.last.end - a.d, n: -1 }; }
    function cut(a) { var q = open(a), ev = a.ev[q.n]; if (!ev) return; while (a.p.length > 2 && a.p[a.p.length - 1].d > ev.at + 0.01) a.p.pop(); a.ev.length = q.n; a.zb = a.zb.filter(function (z) { return z.at <= ev.at; }); a.hs = a.hs.filter(function (z) { return z.at <= ev.at; }); a.last = { e: ev.from, k: ev.k, end: ev.at }; if (a.j > a.p.length - 2) a.j = 0; grow(a); }
    function at(a, d, o) { var p = a.p, j = o ? a.jf || a.j : a.j; if (j >= p.length - 1) j = 0; while (j < p.length - 2 && p[j + 1].d < d) j++; while (j > 0 && p[j].d > d) j--; if (!o) a.j = j; var q = p[j], r = p[j + 1], t = Math.max(0, Math.min(1, (d - q.d) / (r.d - q.d || 1))); return { x: q.x + (r.x - q.x) * t, y: q.y + (r.y - q.y) * t, j: j }; }
    function stand(a) { var r = at(a, a.d), f = at(a, a.d + a.veh.wb), h = Math.atan2(f.y - r.y, f.x - r.x), was = a.h; if (a.o || a.or) { var hs = Math.sin(h), hc = Math.cos(h); r.x -= hs * a.or; r.y += hc * a.or; f.x -= hs * a.o; f.y += hc * a.o; h = Math.atan2(f.y - r.y, f.x - r.x); } a.x = r.x; a.y = r.y; if (was != null && a.v > 0.3) a.st = Math.max(-1, Math.min(1, (a.st || 0) * 0.9 + 0.1 * norm(h - was) / (a.v / 60) * a.veh.wb * 1.5)); a.h = h; body(a.b, a.veh, r.x, r.y, h, a.v); a.b.up = M.decks && M.decks.length ? M.over(a.x, a.y, h) - M.H(a.x, a.y) : 0; }

    /* ---------- coming and going, out of the learner's sight ---------- */
    function near2(x, y, r) { if (me && hyp(me.mx - x, me.my - y) < r + 3) return true; return list.some(function (q) { return hyp(q.b.mx - x, q.b.my - y) < r; }); }
    function closest(e, x, y) { var s = 0, bd = 1e9; for (var i = 0; i < e.p.length; i++) { var d = hyp(e.p[i][0] - x, e.p[i][1] - y); if (d < bd) { bd = d; s = e.s[i]; } } return s; }
    function spawn(from, only) {
      var few = list.filter(function (q) { return q.k === 'cycle'; }).length < bikes() && list.length > 2;
      var here = T.only ? [T.only] : M.near(me.mx, me.my, FAR).filter(function (e) { return !e.out && !e.ring && e.L > 24 && e.c < 6; }), km = here.reduce(function (q, e) { q[e.paved ? 1 : 0] += Math.min(e.L, 2 * FAR); return q; }, [0, 0]);
      if (!T.only && !(km[0] > 0.6 * km[1])) here = here.filter(function (e) { return e.paved; }); if (!here.length) return null;      /* where most small roads are of earth the others drive there too */
      for (var i = 0; i < 40; i++) {
        var e = here[Math.floor(rnd() * here.length)], z = only && only.t ? only : only === 'bike' || few && !only && e.c > 1 && i < 20 && rnd() < 0.5 ? FL.bike(rnd) : FL.pick(rnd, e.c, e.w, FL.few), ty = FL.TYPES[z.t], kind = ty.k; if (rnd() > [1, 1, 1, 0.8, 0.45, 0.3][e.c]) continue;
        var k = e.ow || rnd() < 0.5 ? 1 : -1, t0 = trim(M.nodes[k > 0 ? e.a : e.b], e) + 2, t1 = Math.max(t0, e.L - trim(M.nodes[k > 0 ? e.b : e.a], e) - 8), mine = e.L > 400 ? closest(e, me.mx, me.my) : 0, lo = e.L > 400 ? Math.max(t0, (k > 0 ? mine : e.L - mine) - FAR) : t0, hi = e.L > 400 ? Math.min(t1, lo + 2 * FAR) : t1, s = Math.min(t1, lo + rnd() * Math.max(0, hi - lo)), q = M.on(e, k > 0 ? s : e.L - s, M.lane(e, k)), d = hyp(q.x - me.mx, q.y - me.my), ahead = (q.x - me.mx) * me.c + (q.y - me.my) * me.s; if (d > FAR || M.at(q.x, q.y) < 0 || d < (from || (ahead > 0 ? NEAR + 45 : NEAR))) continue; if (near2(q.x, q.y, 15)) continue;
        var a = { id: ++ids, k: kind, veh: ty, t: z.t, model: z.model, c: z.c, dust: z.dust, pas: z.pas, o: 0, or: 0, pass: 0, over: null, turn: rnd() * 6, foot_: 0, brisk: 0.86 + rnd() * 0.22, p: [], ev: [], zb: [], hs: [], side: 0, halt: 0, fr: 0, j: 0, d: 0, spin: 0, a: 0, wait: 0, b: {}, max: 11, box: null }; if (z.police) { a.police = z.police; a.keep = 1; a.brisk = 0.95; }
        lane(a, e, k, s); if (a.p.length < 2) continue; a.v = top(e, a) * 0.6; grow(a); if (a.ev[0]) a.v = Math.min(a.v, Math.sqrt(3 * Math.max(0, a.ev[0].stop - a.d - ty.L + ty.ro - 0.5))); stand(a); list.push(a); return a;
      } return null;
    }
    /* how many bicycles belong to this much traffic: few, but always some */
    function bikes() { return T.n ? Math.max(1, Math.round(T.n / 9)) : 0; }
    function drop(a) { Object.keys(held).forEach(function (i) { held[i] = held[i].filter(function (h) { return h.a !== a; }); }); list.splice(list.indexOf(a), 1); }

    /* ---------- who may enter a junction ---------- */
    function turn(t) { return t < -0.55 ? 'L' : t > 0.55 ? 'R' : 'S'; }
    function clash(p, q) { if (p.from === q.from) return false; var opp = Math.abs(norm(p.h - q.h)) > 2.3, a = turn(p.t), b = turn(q.t); if (opp && a !== 'L' && b !== 'L') return p.to === q.to; if (a === 'R' && b === 'R' && p.to !== q.to) return false; return true; }
    /* somebody on another road who gets to the junction n within t seconds */
    function comes(b, n, t) { var dx = n.p[0] - b.mx, dy = n.p[1] - b.my, d = hyp(dx, dy), al = dx * b.c + dy * b.s; return b.v > 0.6 && al > 0 && al > d * 0.75 && d / b.v < t; }
    function may(a, ev, dist) {
      var n = M.nodes[ev.i], l = held[ev.i] = held[ev.i] || [], i, q;
      if (ev.P && ev.leg) { var z = o.signal(ev.P, clock); a.sig = z.g === null ? null : z.g === ev.leg.g ? 'go' : 'stop'; if (z.g !== null && (z.g !== ev.leg.g || z.t < 0.7)) return false; if (z.left != null && z.left < 1.2 + dist / Math.max(3, a.v)) return false; }
      if (ev.ring && !ev.from.ring) { for (i = 0; i < list.length; i++) { q = list[i]; if (q !== a && onRing(q) && toNode(q.b, n, a.wait > 12 ? 9 : 15)) return false; } if (me && me.ring && !apart(me, a.b) && toNode(me, n, 15)) return false; for (i = 0; i < l.length; i++) if (l[i].a !== a && clash(l[i].ev, ev) && !(a.wait > 12 && l[i].a.wait > 9)) return false; return true; }
      if (ev.ring) { for (i = 0; i < l.length; i++) if (l[i].a !== a && !l[i].ev.from.ring && clash(l[i].ev, ev) && a.wait < 5) return false; return true; }
      /* who has waited long at a side road, or beside a stream that never ends is let in by the next one who can still stop easily */
      var bg = beg[ev.i]; if (bg && bg.a !== a && clock - bg.t < 0.5 && a.wait < 9 && dist > (a.let_ === ev.i ? -0.5 : 1 + a.v * a.v / 4) && clash(bg.ev, ev)) { a.let_ = ev.i; return false; }
      a.let_ = null; if (!ev.P && a.wait > 12 && a.v < 0.3 && dist < 3 && !(bg && bg.a !== a && clock - bg.t < 0.5)) beg[ev.i] = { a: a, ev: ev, t: clock };
      /* room behind the junction, or nobody can cross; and when all have stopped for long, the first who tries may go */
      if (a.wait < 14) for (i = 0; i < list.length; i++) { q = list[i]; if (q !== a && q.v < 0.6 && q.on === ev.to && q.d - q.veh.ro < (q.j0 || 0) + a.veh.L + 1.5 && q.in_ === ev.i) return false; }
      for (i = 0; i < l.length; i++) if (l[i].a !== a && clash(l[i].ev, ev) && !(a.wait > 12 && l[i].a.wait > 9)) return false;
      if (!ev.P) for (i = 0; i < list.length; i++) { q = list[i]; var qe = q.ev[0]; if (q !== a && qe && qe.i === ev.i && qe.from.c < ev.from.c && clash(qe, ev) && comes(q.b, n, 3.2)) return false; }
      if (me && me.e !== ev.from && !apart(me, a.b)) { var d = hyp(me.mx - n.p[0], me.my - n.p[1]); if (d < 6.5 && (me.v > 0.4 || a.wait < 3) || comes(me, n, 4.6) && d < 45) return false; }
      return true;
    }
    function onRing(q) { var e = q.ev[0]; return e && e.from.ring || q.on && q.on.ring; }
    function toNode(b, n, r) { var dx = n.p[0] - b.mx, dy = n.p[1] - b.my, d = hyp(dx, dy); return d < 5 || d < r && dx * b.c + dy * b.s > d * 0.2; }

    /* ---------- one look ahead: how hard to press or brake ---------- */
    function think(a) {
      var v = a.v, nose = a.veh.L - a.veh.ro, front = a.d + nose, look = 9 + v * 2.6, want = 99, i, j = a.j, p = a.p, gap = 1e9, lv = 0, who = null, l = [], q;
      while (j < p.length && p[j].d < a.d - 1) j++; for (i = j; i < p.length && p[i].d < front + 32; i++) { var d0 = Math.max(0, p[i].d - a.d - a.veh.wb * 0.6), w = Math.sqrt(p[i].v * p[i].v + 2 * 1.5 * d0); if (w < want) want = w; }
      if (a.rush) want *= 1.28;                                               /* a patrol that was called: quicker, by the same rules */
      if (a.slam) want = 0;                                                   /* it brakes at once: a hazard of a mission (mission.js) */
      if (T.wet) want *= 0.86;                                                /* on a wet road everybody is slower and keeps more distance */
      if (a.k === 'cycle' && M.H) { var up = (M.H(a.x + a.b.c * 9, a.y + a.b.s * 9) - M.H(a.x, a.y)) / 9; want = Math.min(want, 4.7 * a.brisk * Math.max(0.5, Math.min(1.35, 1 - up * 7))); }
      var cx = a.b.mx, cy = a.b.my, R = look + 12; for (i = 0; i < list.length; i++) { q = list[i]; if (q !== a && hyp(q.b.mx - cx, q.b.my - cy) < R && !apart(q.b, a.b) && !(a.skip === q.id && clock < a.skipt && a.wait_ > 13)) l.push(q.b, q); }
      /* people on the road are as solid as cars */
      if (!(a.b.up > 2.5)) (T.people || []).concat(T.men || []).forEach(function (q) { var dx = q.x - cx, dy = q.y - cy, al = dx * a.b.c + dy * a.b.s; if (al > 0 && al < R && Math.abs(dy * a.b.c - dx * a.b.s) < 9) l.push({ ax: q.x, ay: q.y, l: 0, hw: 0.24, c: 1, s: 0, mx: q.x, my: q.y, v: q.v || 0, h: q.h }, FOOT); });
      var mine = me && !apart(me, a.b) && hyp(me.mx - cx, me.my - cy) < R + 6 ? me : null, hw = a.veh.W / 2;
      /* what is in the way on the path, or on the path moved aside by up to `to` metres */
      function scan(to, look) {
        var jj = j, r = { gap: 1e9, lv: 0, who: null }; for (var t = 0.4; t < look; t += 1.4) {
          var d = front + t; while (jj < p.length - 2 && p[jj + 1].d < d) jj++; while (jj > 0 && p[jj].d > d) jj--; var A = p[jj], B = p[jj + 1], u = (d - A.d) / (B.d - A.d || 1), x = A.x + (B.x - A.x) * u, y = A.y + (B.y - A.y) * u, th = Math.atan2(B.y - A.y, B.x - A.x), oo = a.o + Math.max(-t * 0.6, Math.min(t * 0.6, to - a.o)); x -= Math.sin(th) * oo; y += Math.cos(th) * oo;
          for (i = 0; i < l.length; i += 2) { var sk = Math.sin(l[i].h - th); if (toBody(x, y, l[i]) < hw + (a.skip === l[i + 1].id && a.skip && clock < a.skipt ? 0.04 - Math.abs(sk) * 0.9 * (l[i].l > 2 && hw > 0.6 && Math.abs(sk) < 0.6 ? 1 : 0) : l[i].hw > 1 || hw > 1 ? 0.36 : 0.22) + (l[i].l > 2 && hw > 0.6 && Math.abs(sk) < 0.6 ? Math.abs(sk) * 0.9 : 0)) { var al = l[i].v * Math.cos(l[i].h - th); if (al < -1 && t > 6 && !to && !l[i + 1].pass) continue; r.gap = t; r.lv = Math.max(0, al); r.who = l[i + 1]; return r; } }
          if (mine) { var hit = toBody(x, y, mine) < hw + (to ? 0.3 : 0.45); if (!hit && mine.v > 0.7 && t < 22) { var tm = Math.min(1.4, t / Math.max(2, v)); hit = toBody(x - mine.c * mine.v * tm, y - mine.s * mine.v * tm, mine) < hw + 0.4 && Math.abs(Math.sin(mine.h - th)) > 0.3; } if (hit) { r.gap = t; r.lv = Math.max(0, mine.v * Math.cos(mine.h - th)); r.who = 'me'; return r; } }
        } return r;
      }
      /* is the road straight and without a junction for as long as it takes to get past a bicycle? */
      function room(gap, q) {
        var u = Math.min(p[j].v * 0.95, 9), z = u - q.v > 1.5 ? (gap + a.veh.L + 9) * u / (u - q.v) : 99; if (z > 68 || a.ev[0] && a.ev[0].out > a.d && a.ev[0].stop - front < z) return false;
        var A = p[j], h = Math.atan2(p[j + 1].y - A.y, p[j + 1].x - A.x); for (var n = j + 1; n < p.length - 1 && p[n].d < front + z; n++) if (Math.abs(norm(Math.atan2(p[n + 1].y - p[n].y, p[n + 1].x - p[n].x) - h)) > 0.3) return false; return true;
      }
      /* round a learner who stands still: only when the other side is free far enough, and never at a junction */
      if (a.over) { var ob = a.over.b, oal = (ob.mx - cx) * a.b.c + (ob.my - cy) * a.b.s; if (list.indexOf(a.over) < 0 || a.over.loose || oal < -(a.veh.L / 2 + (a.over.k === 'cycle' ? 2 : a.over.veh.L / 2 + 2.5)) || oal > 26) { if (beside(a, 0, 1)) want = Math.min(want, 6); else { a.over = null; a.pass = 0; } } else if (a.over.k === 'cycle' || a.over.halt) want = Math.min(want, 9);
        /* a junction comes and it is not past yet: it falls back and goes in behind */
        else if (a.ev[0] && a.ev[0].stop - front < 16 + v * 2.2 && a.ev[0].out > a.d && oal > -a.veh.L / 2) { if (beside(a, 0, 1)) want = Math.min(want, Math.max(0.8, a.over.v - 2)); else { a.over = null; a.pass = 0; } } }
      else if (a.pass) { if (!mine || (mine.mx - cx) * a.b.c + (mine.my - cy) * a.b.s < -(a.veh.L / 2 + 3.2) || mine.v > 2.5 && Math.abs(a.o) < 0.4) { if (!beside(a, 0, 1)) a.pass = 0; } else want = Math.min(want, 4.5); }
      if (l.length || mine) { var S = scan(a.pass || a.side, look); if (S.who === 'me' && !a.tail && a.pass > -2.6 && mine.v < 0.3 && a.wait > 2.2 && !(a.ev[0] && !a.ev[0].go && a.ev[0].stop - front < 14 && a.ev[0].stop > front) && !cars(a, 80)) { [-3, -3.4].some(function (o) { if (beside(a, o) || scan(o, 20).gap < 1e8) return false; a.pass = o; a.over = null; S = scan(o, look); return true; }); if (a.pass) want = Math.min(want, 4.5); } 
        /* past a bicycle: with room beside it, when nobody comes and no junction is near; otherwise it waits behind */
        if (S.who && S.who.k === 'cycle' && a.k !== 'cycle' && !a.pass && S.gap < 22 && Math.cos(S.who.h - a.h) > 0.9 && room(S.gap, S.who) && !cars(a, 75) && !(me && facing(a, me, 75))) [-0.9, -1.3, -1.8, -2.3].some(function (o) { var z = scan(o, S.gap + 12); if (z.gap < 1e8) return false; a.pass = o; a.over = S.who; S = scan(o, look); return true; });
        /* past somebody who stops at the side; on two lanes one way, past a slower one by changing lanes. Nobody may be beside or close behind in that lane */
        else if (S.who && S.who.veh && S.who !== a && S.who.k !== 'cycle' && a.k !== 'cycle' && !a.pass && !a.halt && !a.tail && !(a.hs[0] && a.hs[0].at - a.d < 60) && S.gap < 24 && Math.cos(S.who.h - a.h) > 0.95) {
          var ln = two(a), sl = S.who, go = sl.halt ? ln ? [-ln] : [-1.3, -1.9, -2.5, -3.1] : ln && v > 2.5 && !sl.pass && sl.v < Math.min(want, p[j].v) - 1.4 ? [-ln] : null;
          if (go && (room(S.gap + sl.veh.L, sl) || sl.park && a.wait > 8) && (ln || !cars(a, 80) && !(me && facing(a, me, 80)))) go.some(function (o) { if (beside(a, o)) return false; var z = scan(o, S.gap + 14); if (z.gap < 1e8) return false; a.pass = o; a.over = sl; S = scan(o, look); return true; });
        }
        gap = S.gap; lv = S.lv; who = S.who; }
      /* ways that run together: where both will be in the next seconds; who is behind lets the other go first */
      if (v > 0.3) for (i = 0; i < l.length; i += 2) {
        q = l[i + 1]; if (q.v < 0.3 || q.pass || a.pass || Math.cos(q.h - a.h) < -0.2) continue; var fx = (q.b.mx - cx) * a.b.c + (q.b.my - cy) * a.b.s, bx = (cx - q.b.mx) * q.b.c + (cy - q.b.my) * q.b.s; if (fx < bx || fx === bx && a.id < q.id) continue;
        for (var s1 = 0.4; s1 < 2.9; s1 += 0.5) { var m1 = ghost(a, a.d + v * s1), m2 = ghost(q, q.d + q.v * s1); if (hyp(m1.mx - m2.mx, m1.my - m2.my) < 9 && touch(m1, m2, 0.3)) { var g1 = Math.max(0.6, v * s1 - 1); if (g1 < gap) { gap = g1; lv = q.v * 0.6; who = q; } break; } }
      }
      /* the next junction */
      while (a.ev.length && a.d - a.veh.ro > a.ev[0].out + 0.5) { var g = a.ev.shift(); if (held[g.i]) held[g.i] = held[g.i].filter(function (h) { return h.a !== a; }); a.on = g.to; a.in_ = g.i; a.j0 = g.out; }
      var line = 1e9; a.sig = null; for (i = 0; i < a.ev.length && i < 2; i++) { var ev = a.ev[i], dist = ev.stop - front; if (ev.go || dist > 6 + v * v / 3 + v * 0.6) continue; if (dist < -1.5 && !ev.go || may(a, ev, dist)) { ev.go = 1; (held[ev.i] = held[ev.i] || []).push({ a: a, ev: ev }); } else { line = Math.max(0.01, dist); break; } }
      /* a zebra crossing with people on it or waiting: stop before it, when there is still room to stop */
      a.zyield = null; while (a.zb.length && a.zb[0].at + 1.8 < a.d - a.veh.ro) a.zb.shift(); for (i = 0; i < a.zb.length && i < 2; i++) { var zb = a.zb[i], zd = zb.at - 2.4 - front; if (zd > 7 + v * v / 3 || zd < -1.2 || !(zb.z.cross || zb.z.want && a.wait < 12) || v * v / (2 * Math.max(0.3, zd)) > 3.4) continue; a.zyield = zb.z; line = Math.min(line, Math.max(0.01, zd)); break; }
      /* passengers: to the side, stop, wait, look back, go */
      while (a.hs.length && !a.halt && (a.hs[0].at < a.d - 1.5 || a.pass && a.hs[0].at - a.d < 25)) a.hs.shift(); var hs = a.hs[0], hd = hs ? hs.at - a.d : 1e9; a.side = 0;
      if (hs && hd < 8 + v * v / 2.6 + v) {
        a.side = hs.o; line = Math.min(line, Math.max(0.01, hd)); if (!a.halt && v < 0.12 && hd < 1.6) { a.halt = 1; a.ht = hs.t; a.pk = hs.pk; a.h0 = hs.t; } if (a.halt) { line = 0.01; a.ht -= 0.1; if (a.ht < 0 && !beside(a, 0)) { a.halt = a.pk = 0; a.hs.shift(); a.side = 0; a.out = 25; line = 1e9; } }
      }
      /* the officer has changed the signal and there is still room to stop */
      var e1 = a.ev[0]; if (e1 && e1.go && e1.P && e1.leg && e1.stop - front > 0.4 + v * v / 5 && o.signal(e1.P, clock).g !== e1.leg.g && o.signal(e1.P, clock).g !== null) { e1.go = 0; held[e1.i] = held[e1.i].filter(function (h) { return h.a !== a; }); line = Math.min(line, e1.stop - front); }
      var acc = a.k === 'cycle' ? 0.8 : a.k === 'moto' ? 2.2 : a.k === 'car' ? 1.7 : 1.1, br = 2.4, r = v / Math.max(0.5, Math.min(want, 13)), f = acc * (1 - r * r * r * r); if (v > want + 0.3) f = Math.max(-4, -(v - want) * 2);
      if (gap < 1e8) { var s0 = who === 'me' && !a.pass && me.v < 0.5 ? 5 : 1.8, sx = s0 + Math.max(0, v * (T.wet ? 1.7 : 1.15) + v * (v - lv) / (2 * Math.sqrt(acc * br))); f = Math.min(f, gap < 1.3 && lv < 0.5 ? -6 : acc * (1 - r * r * r * r - sx * sx / (gap * gap))); }
      if (line < 1e8) { var need = v * v / (2 * Math.max(0.15, line - 0.35)); f = Math.min(f, line < 0.7 ? (v > 0.05 ? -5 : 0) : need > 1.1 ? -need : line < 2.2 ? 0.5 - v : f); if (line < 0.7 && v < 0.05) f = -1; }
      a.a = Math.max(-7, Math.min(acc, f)); a.wait = v < 0.25 && !a.halt ? a.wait + 0.1 : 0; a.who = who === 'me' ? 'me' : who ? who.id : 0; a.held_ = line < 1e8 ? 1 : 0;
      /* two that wait for each other: the older one goes first */
      if (a.wait > 5 && who && who !== 'me' && who.wait > 4 && who.who === a.id && a.id < who.id) { a.skip = who.id; a.skipt = clock + 3; a.wait_ = a.wait; }
      var e0 = a.ev[0], tn = e0 && e0.at - front < 28 ? turn(e0.t) : ''; if (e0 && e0.from.ring && e0.to.ring) tn = ''; if (e0 && e0.ring && !e0.from.ring) tn = ''; a.blL = tn === 'L'; a.blR = tn === 'R'; if (a.out) a.out--; if (a.pass < -1 && a.o - a.pass > 0.5 || a.out) { a.blL = true; a.blR = false; } else if (a.side && hd < 40 || !a.pass && a.o < -1) { a.blR = true; a.blL = false; }
      if (a.pk) { a.blR = a.h0 - a.ht < 3; a.blL = a.ht < 3; if (a.blL) a.blR = false; }
      hoot(a, v, front); a.brake = a.a < -0.7 || v < 0.1 ? 1 : 0;
    }
    /* width of a lane when the road here has two lanes one way, or 0 */
    function two(a) { var q = M.nearest(a.x, a.y, a.h), e = q && q.e; return e && e.ow && !e.ring && e.w > 6.4 ? e.w / 2 : 0; }
    /* is somebody beside, or coming up from behind, on the way moved to o? */
    function beside(a, o, m) { function on(b, L) { var dx = b.mx - a.b.mx, dy = b.my - a.b.my, al = dx * a.b.c + dy * a.b.s, la = -dx * a.b.s + dy * a.b.c + a.o - o, r = (a.veh.L + L) / 2, w = a.veh.W / 2 + b.hw + 0.35; if (Math.abs(la) > w || Math.cos(b.h - a.b.h) < 0) return false; return al > 0 ? al < r + (Math.abs(o) > 1 ? 2 : m && b === me ? 3.5 + a.v * 1.3 : 0.6) : -al < r + (Math.abs(o) > 1 || b.v > 0.5 ? 2.5 : 0.6) || b.v > a.v + 0.5 && -al < r + 3 + (b.v - a.v) * 3.2; } if (o < -1 && list.some(function (q) { return q.over === a; })) return true; return !!me && !apart(me, a.b) && on(me, 4.5) || list.some(function (q) { return q !== a && !apart(q.b, a.b) && Math.abs(q.b.mx - a.b.mx) < 60 && Math.abs(q.b.my - a.b.my) < 60 && on(q.b, q.veh.L); }); }
    /* the horn: when the learner stands in the way for no reason to be seen */
    function hoot(a, v, front) {
      if (a.who !== 'me' || a.police || v > 0.3 || a.k === 'cycle' || a.halt || a.pass) { a.fr = 0; return; } var e = a.ev[0], z = a.zb[0]; if (me.v > 0.4 || e && e.stop - front < 45 && e.stop > front - 3 || z && z.at - front < 40 || (a.hoots || 0) > 2) return;
      a.fr += 0.1; if (a.fr > 4 && !(clock < (T.hoot_ || 0))) { a.fr = -4 - rnd() * 5; a.hoots = (a.hoots || 0) + 1; T.hoot_ = clock + 3; T.honk = { k: a.k, vol: Math.max(0.15, 1 - hyp(a.b.mx - me.mx, a.b.my - me.my) / 40), n: a.hoots }; }
    }
    /* somebody who comes the other way within r metres */
    function facing(a, b, r) { var dx = b.mx - a.b.mx, dy = b.my - a.b.my, al = dx * a.b.c + dy * a.b.s, la = -dx * a.b.s + dy * a.b.c; return al > 0 && al < r && la > -7 && la < 1 && Math.cos(b.h - a.b.h) < -0.3; }
    function cars(a, r) { return list.some(function (q) { if (q === a) return false; var dx = q.b.mx - a.b.mx, dy = q.b.my - a.b.my, al = dx * a.b.c + dy * a.b.s, la = -dx * a.b.s + dy * a.b.c; return al > 0 && al < r && la > -7 && la < 1 && Math.cos(q.b.h - a.b.h) < -0.3; }); }
    /* a rider who stands across the learner's nose pushes the motorcycle back with the feet, so that neither waits for ever */
    function shove(a, dt) {
      if ((a.bk || 0) > 3 || !me || me.v > 0.3 || hyp(a.b.mx - me.mx, a.b.my - me.my) > 4.5 || a.d < 2) return; stand(a); var s = 0.5 * dt, far = lat(), d0 = a.d, o0 = a.o, r0 = a.or;
      function lat() { return Math.abs((a.b.my - me.my) * me.c - (a.b.mx - me.mx) * me.s); }
      function ok(back) { a.d = d0 - (back ? s : 0); a.o = o0 + (back ? 0 : s); a.or = r0 + (back ? 0 : s); stand(a); return lat() > far + s * 0.3 && !list.some(function (q) { return q !== a && hyp(q.b.mx - a.b.mx, q.b.my - a.b.my) < 12 && touch(a.b, q.b, 0.3); }); }
      if (ok(1) || ok(0)) a.bk = (a.bk || 0) + s; else { a.d = d0; a.o = o0; a.or = r0; stand(a); }
    }
    /* where a body will be when its rear axle has come to d on its way */
    function ghost(a, d) { var r = at(a, d, 1), f = at(a, d + a.veh.wb, 1); return body({}, a.veh, r.x, r.y, Math.atan2(f.y - r.y, f.x - r.x), a.v); }
    function touch(p, q, m) { for (var z = 0; z <= p.l; z += 0.7) if (toBody(p.ax + p.c * z, p.ay + p.s * z, q) < p.hw + m) return true; return toBody(p.ax + p.c * p.l, p.ay + p.s * p.l, q) < p.hw + m; }
    function box(a) { var v = a.veh, w = v.W / 2, B = a.box || (a.box = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]]), c = a.b.c, s = a.b.s; [[v.L - v.ro, w], [v.L - v.ro, -w], [-v.ro, -w], [-v.ro, w], [v.L - v.ro, w]].forEach(function (q, i) { B[i][0] = a.x + q[0] * c - q[1] * s; B[i][1] = a.y + q[0] * s + q[1] * c; }); return B; }

    /* ---------- a vehicle that was hit: pushed and turned like a body on tyres until it stands, then its driver looks, and drives on ---------- */
    function part(a) { var g = a.bd || (a.bd = IM.of(a.t, a.veh)), c = Math.cos(a.h), s = Math.sin(a.h); g.h = a.h; g.x = a.x + c * g.mid; g.y = a.y + s * g.mid; if (!a.loose) { g.vx = c * a.v; g.vy = s * a.v; g.w = 0; } return g; }
    function loosen(a, hard) { var g = a.bd; if (!a.loose) { a.loose = { still: 0, wait: a.k === 'moto' || a.k === 'cycle' ? 5 : 3 + rnd() * 2 }; a.pass = 0; a.over = null; } if (hard > 1.4) a.loose.t0 = 0; a.loose.still = 0; a.loose.on = 0; if ((a.k === 'moto' && hard > 2.2 || a.k === 'cycle' && hard > 1.2) && !a.loose.fall) a.loose.fall = -g.vx * Math.sin(a.h) + g.vy * Math.cos(a.h) >= 0 ? 1 : -1; }
    function place(a) { var g = a.bd; a.h = norm(g.h); a.x = g.x - Math.cos(g.h) * g.mid; a.y = g.y - Math.sin(g.h) * g.mid; body(a.b, a.veh, a.x, a.y, a.h, a.v); box(a); }
    function blocked(g, up) { var dk = up > 2.5 && M.deck(g.x, g.y, 2), l = dk ? M.rim(g.x, g.y, g.hl + 4, dk.D) : M.around(g.x, g.y, g.hl + 1).solid, p = IM.corners(g); return l.some(function (q) { return V.hits(p, q); }); }
    function slide(a, dt) {
      var g = a.bd, z = a.loose, x = g.x, y = g.y, h = g.h; a.brake = 1; a.blL = a.blR = true; a.sig = null; a.wait = 0; a.a = 0; a.who = 0;
      if (!z.on) {
        z.t0 = (z.t0 || 0) + dt; var u = IM.rub(g, dt, z.fall ? 6 : z.t0 < 0.6 ? 1.2 : 5, z.fall ? 6 : 7, 3.4); g.x += g.vx * dt; g.y += g.vy * dt; g.h += g.w * dt; if ((g.vx || g.vy || g.w) && blocked(g, a.b.up) && !z.in_) { g.x = x; g.y = y; g.h = h; g.vx *= -0.2; g.vy *= -0.2; g.w *= -0.3; }
        a.v = Math.abs(u); a.spin += u * dt; place(a); z.tip = Math.min(1, (z.tip || 0) + dt * 2.6); if (z.fall) a.tip = z.fall * 1.32 * z.tip * z.tip;
        if (hyp(g.vx, g.vy) < 0.05 && Math.abs(g.w) < 0.05) { g.vx = g.vy = g.w = 0; z.still += dt; } if (z.still > z.wait) { z.on = 1; z.t = 0; } return;
      }
      /* up again, then back to the lane: slowly round, or at once when it still stands well */
      if (a.tip) { a.tip = z.fall * Math.max(0, Math.abs(a.tip) - dt * 1.1); if (!a.tip) z.fall = 0; return; } z.t += dt; a.brake = 0;
      var b = back(a), S = { x: g.x, y: g.y, h: g.h, hl: g.hl, hw: g.hw }; if (b.ok) { a.d = b.d; a.j = 0; at(a, a.d); a.or = b.or; a.o = b.o; a.v = 0; a.loose = null; a.blL = a.blR = false; a.a = null; return; }
      var tx = b.x - a.x, ty = b.y - a.y, tn = norm(Math.atan2(ty, tx) - a.h), sp = 1.4, dir = Math.abs(tn) > 2 ? -1 : 1, dh = Math.max(-1, Math.min(1, tn * 1.5 * dir)) * dir * sp / 4.8 * dt; S.h += dh; S.x = a.x + dir * Math.cos(a.h) * sp * dt + Math.cos(S.h) * g.mid; S.y = a.y + dir * Math.sin(a.h) * sp * dt + Math.sin(S.h) * g.mid; a.v = 0; a.brake = 1;
      if (z.t < 40 && !blocked(S, a.b.up) && !(T.my && IM.meet(S, T.my)) && !list.some(function (q) { return q !== a && hyp(q.b.mx - g.x, q.b.my - g.y) < 12 && IM.meet(S, part(q)); })) { g.x = S.x; g.y = S.y; g.h = S.h; a.v = sp; a.brake = 0; a.spin += dir * sp * dt; place(a); }
    }
    /* the nearest place on its own way, and whether it stands well enough there */
    function back(a) {
      var p = a.p, b = 1e9, d = a.d, i; for (i = 1; i < p.length; i++) { if (Math.abs(p[i].d - a.d) > 25) continue; var A = p[i - 1], B = p[i], l = B.d - A.d || 1, t = Math.max(0, Math.min(1, ((a.x - A.x) * (B.x - A.x) + (a.y - A.y) * (B.y - A.y)) / (l * l))), e = hyp(a.x - A.x - (B.x - A.x) * t, a.y - A.y - (B.y - A.y) * t); if (e < b) { b = e; d = A.d + l * t; } }
      var r = at(a, d, 1), f = at(a, d + a.veh.wb, 1), h = Math.atan2(f.y - r.y, f.x - r.x), th = norm(a.h - h), c = Math.cos(h), s = Math.sin(h), or = -(a.x - r.x) * s + (a.y - r.y) * c, q = at(a, Math.min(p[p.length - 1].d, d + 7), 1); return { ok: Math.abs(th) < 0.75 && Math.abs(or) < 2.6, d: d, or: or, o: or + a.veh.wb * Math.sin(th), x: q.x, y: q.y };
    }
    /* the learner's vehicle g against the others, and those that were pushed against their neighbours. Gives back how hard the learner was hit, and by what */
    T.meet = function (g) {
      T.my = g; var hard = 0, who = null; list.forEach(function (a) {
        if (a.far > 24 || me && apart(me, a.b)) return; var b = part(a), t = IM.meet(g, b), v; if (!t) return; v = IM.push(g, b, t); var sh = v > 0.35 || a.loose ? g.m / (g.m + b.m) : 0; b.x += t.n[0] * t.d * sh; b.y += t.n[1] * t.d * sh; g.x -= t.n[0] * t.d * (1 - sh); g.y -= t.n[1] * t.d * (1 - sh); g.met = 1;
        if (v > 0.35) loosen(a, v); if (a.loose) { if (a.loose.on) loosen(a, 0); place(a); } else a.v = 0; if (v > hard) { hard = v; who = a; }
      });
      list.forEach(function (a) { if (!a.loose || a.loose.on || a.far > 60) return; list.forEach(function (q) { if (q === a || apart(q.b, a.b) || hyp(q.b.mx - a.b.mx, q.b.my - a.b.my) > 13) return; var A = part(a), B = part(q), t = IM.meet(A, B), v; if (!t) return; v = IM.push(A, B, t); if (v > 0.35) loosen(q, v); var sh = q.loose ? A.m / (A.m + B.m) : 0; A.x -= t.n[0] * t.d * (1 - sh); A.y -= t.n[1] * t.d * (1 - sh); B.x += t.n[0] * t.d * sh; B.y += t.n[1] * t.d * sh; place(a); if (q.loose) place(q); else q.v = 0; }); });
      return { v: hard, a: who };
    };

    /* the rider: pedals while pressing on, lets it roll when slowing down, puts a foot on the road when standing */
    function ride(a, dt) { if (a.v > 0.4 && a.a > -0.35) a.turn += a.v * dt / 0.72; var f = a.v < 0.35 && a.a < 0.3 ? 1 : 0; a.foot_ += Math.max(-dt * 2.6, Math.min(dt * 2.6, f - a.foot_)); }

    /* ---------- */
    function learner(s, v, q) { me = body(me || {}, v, s.x, s.y, s.h, Math.abs(s.v)); me.up = o.up ? o.up(s.x, s.y) - M.H(s.x, s.y) : 0; me.e = q ? q.e : null; me.ring = !!(q && q.e.ring); return me; }
    T.fill = function (s, v, q) { learner(s, v, q); for (var i = 0; i < T.n * 3 && list.length < T.n; i++) spawn(26); };
    T.step = function (dt, s, v, q, time) {
      learner(s, v, q); clock = time; if (!dt) return; T.k = (T.k || 0) + 1; if (T.k % 12 === 0 && list.length < T.n) spawn();
      for (var i = list.length - 1; i >= 0; i--) {
        var a = list[i], d = hyp(a.b.mx - me.mx, a.b.my - me.my); if (d > GONE || a.loose && a.loose.t > 40 && d > 45 || a.wait > 25 && !a.held_ && a.who !== 'me' && d > 60 || list.length > T.n && d > NEAR && !a.keep) { if (!a.park) { drop(a); continue; } }
        if (a.park) { if (a.loose) { a.loose.still = 0; slide(a, dt); } a.far = d; a.brake = 0; continue; }
        if (a.loose) { slide(a, dt); a.far = d; continue; }
        if ((T.k + a.id) % 6 === 0 || a.a == null) { grow(a); think(a); } a.v = Math.max(0, a.v + a.a * dt); a.d += a.v * dt; if (a.wait > 5 && a.k === 'moto' && a.who === 'me') shove(a, dt); else if (a.v > 1) a.bk = 0; if (a.pass || a.side || a.o || a.or) { var dz = (a.pass || a.side) - a.o, mv = a.v * dt * 0.6; a.o += Math.max(-mv, Math.min(mv, dz)); a.or += (a.o - a.or) * Math.min(1, a.v * dt / a.veh.wb); if (!a.pass && !a.side && Math.abs(a.o) < 0.01 && Math.abs(a.or) < 0.02) a.o = a.or = 0; } a.spin += a.v * dt; if (a.k === 'cycle') ride(a, dt); if (a.v > 0 || !a.box) stand(a); a.far = d; if (d < 24) box(a);
      }
    };
    /* a parked car at the edge of a street (mission.js): it stands, others go round it, it can be hit like the rest. k: which way the road runs there */
    T.park = function (x, y, h, m, as) { var t = as || (FL.few ? ['suv', 'car'][m % 2] : ['hatch', 'suv', 'car'][m % 3]), ty = FL.TYPES[t], a = { id: ++ids, k: 'car', veh: ty, t: t, model: ty.model, c: ['silver', 'white', 'blue'][m % 3], dust: 0.6, park: 1, halt: 1, hs: [], side: 0, o: 0, or: 0, pass: 0, p: [], ev: [], zb: [], j: 0, d: 0, v: 0, a: 0, spin: 0, wait: 0, b: {}, max: 11, x: x, y: y, h: h }; body(a.b, ty, x, y, h, 0); box(a); list.push(a); T.n++; return a; };
    /* put it somewhere else (events.js) */
    T.lay = function (a, x, y, h) { a.x = x; a.y = y; a.h = h; body(a.b, a.veh, x, y, h, 0); box(a); };
    /* a vehicle put at a given place: z: as from Fleet.pick, and police for a patrol; e, k, s: the road, which way, metres along that way */
    T.add = function (z, e, k, s) { var ty = FL.TYPES[z.t], a = { id: ++ids, k: ty.k, veh: ty, t: z.t, model: ty.model, c: z.c, dust: z.dust || 0, pas: z.pas, police: z.police, keep: 1, o: 0, or: 0, pass: 0, over: null, turn: 0, foot_: 0, brisk: 0.95, p: [], ev: [], zb: [], hs: [], side: 0, halt: 0, fr: 0, j: 0, d: 0, spin: 0, a: 0, wait: 0, b: {}, max: 11, box: null }; lane(a, e, k, s); if (a.p.length < 2) return null; a.v = z.v || 0; grow(a); stand(a); list.push(a); return a; };
    /* how far to the right of its lane a vehicle can stand on road e */
    T.room = function (a, e, k) { return Math.max(0, Math.min(1.1, e.w / 2 - Math.abs(side(e, k, a)) - a.veh.W / 2 - 0.2)); };
    T.open = open; T.cut = cut; T.drop = function (a) { if (list.indexOf(a) >= 0) drop(a); };
    T.level = function (k) { T.n = LEVELS[k] || 0; }; T.spawn = spawn; T.only = null; return T;
  }
  return { make: make, LEVELS: LEVELS };
});
