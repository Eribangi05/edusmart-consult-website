/* fuel.js: how much fuel a vehicle burns, what is left, how far that goes, and what a purchase at the pump comes to. No drawing here, so it can be tested in Node.
   The use comes from the work that the engine does in the drive: turning itself (more at higher revs), speed, weight with load, hills, pulling away and the air. Braking gives
   nothing back, and with the engine off nothing is used. It is counted by time, never by pictures. The figures of each vehicle are in data/vehicles.json.
     Fuel.use(J)   Fuel.get(type)   Fuel.tank(type, litres)   Fuel.rate(p, s, v)   Fuel.step(T, s, v, dt, pace)   Fuel.cons(T)   Fuel.range(T, pace)   Fuel.level(T)
     Fuel.quote(T, price, ask, cash) -> {n, sum, why} */
(function (f) { if (typeof module === 'object') module.exports = f(); else window.Fuel = f(); })(function () {
  'use strict';
  var J = null, G = 9.81, ROLL = 0.012, RPM = 60 / (2 * Math.PI);
  /* jeepA is the jeep with the automatic gearbox, auto the car with it */
  function base(t) { return t === 'auto' ? 'car' : J.vehicles[t] ? t : t.replace(/A$/, ''); }
  function get(t) { return J && J.vehicles[base(t)] || null; }
  function tank(t, l) { var p = get(t); return { id: base(t), p: p, cap: p.tank, l: Math.max(0, Math.min(p.tank, l)), used: 0, way: 0, e: p.nom / 100, d: 1, cond: 100 }; }
  /* litres an hour. s: the state of vehicle.js, v: its entry in Vehicle.VEH */
  function rate(p, s, v, cond) {
    if (!s.on) return 0; var rpm = s.w * RPM, sp = Math.abs(s.v), a = s.v < 0 ? -s.a : s.a, up = (s.up || 0) * (s.v < 0 ? -1 : 1), m = v.m + (s.load || 0);
    var kw = sp < 0.05 ? 0 : (m * (a + G * up / Math.sqrt(1 + up * up) + G * ROLL) * sp + p.air * sp * sp * sp) / 1000;
    if (kw <= 0 && s.gas < 0.02 && sp > 3 && s.gear && s.gear !== 'N' && !(s.clutch > 0.7) && rpm > v.idle * 1.4) return 0;      /* rolling in gear with the foot off: the wheels turn the engine */
    return (p.idle * Math.max(0.5, rpm / v.idle) + Math.max(0, kw) * J.fuel[p.fuel]) * (1 + 0.15 * (100 - (cond == null ? 100 : cond)) / 100);
  }
  function step(T, s, v, dt, pace) {
    var u = rate(T.p, s, v, T.cond) * dt / 3600, d = Math.abs(s.v) * dt / 1000, k = Math.exp(-d / 3); T.l = Math.max(0, T.l - u * pace); T.used += u * pace; T.way += d; T.e = T.e * k + u; T.d = T.d * k + d; return T.l;
  }
  /* litres for 100 km, over about the last three kilometres */
  function cons(T) { return Math.min(99, 100 * T.e / Math.max(0.2, T.d)); }
  function range(T, pace) { return pace ? T.l / (cons(T) / 100 * pace) : Infinity; }
  function level(T) { var c = 100 * T.l / T.cap, q = J.levels; return T.l <= 0 ? 'dry' : c <= q.crit ? 'crit' : c <= q.low ? 'low' : c <= q.mid ? 'mid' : ''; }
  /* ask: {k: 'full' | 'half' | 'l' | 'money', v}. Never more than fits. why: full (nothing fits), min (too little), cash */
  function quote(T, price, ask, cash) {
    var room = Math.max(0, T.cap - T.l), n = ask.k === 'full' ? room : ask.k === 'half' ? T.cap / 2 - T.l : ask.k === 'l' ? +ask.v || 0 : (+ask.v || 0) / price, cut = n > room + 0.005; n = Math.floor(Math.max(0, Math.min(n, room)) * 100 + 1e-6) / 100;
    var sum = ask.k === 'money' && !cut && n > 0 ? Math.round(+ask.v) : Math.round(n * price); return { n: n, sum: sum, cut: cut, why: room < 0.1 ? 'full' : n < 0.1 ? 'min' : cash != null && sum > cash ? 'cash' : '' };
  }
  return { use: function (j) { J = j; }, data: function () { return J; }, base: base, get: get, tank: tank, rate: rate, step: step, cons: cons, range: range, level: level, quote: quote };
});
