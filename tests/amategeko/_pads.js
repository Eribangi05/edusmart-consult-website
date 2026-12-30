/* PRETEND game devices for the tests, in the shape the Gamepad API gives them. Not recordings of real hardware: the PXN one is invented,
   on purpose with another order than the layout in controls.js, so that the setup has to find the pedals by itself. */
(function () {
  function dev(id, mapping, axes, n, more) { var p = { id: id, mapping: mapping, connected: true, index: 0, timestamp: 0, axes: axes, buttons: [] }; for (var i = 0; i < n; i++) p.buttons.push({ pressed: false, touched: false, value: 0 }); p.set = function (i, v) { p.buttons[i] = { pressed: v > 0.5, touched: v > 0, value: v }; }; Object.assign(p, more || {}); return p; }
  var z = function (n) { return Array(n).fill(0); };
  var F = {
    xbox: function () { return dev('Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'standard', z(4), 17); },
    g29: function () { var p = dev('G29 Driving Force Racing Wheel (Vendor: 046d Product: c24f)', '', z(10), 25); p.wake = function () { p.axes[1] = p.axes[2] = p.axes[5] = 1; p.axes[9] = 1.2857; p.axes[0] = 0.001; }; return p; },
    wheel: function () { return dev('USB Racing Wheel (Vendor: 1234 Product: 0001)', '', z(10), 20); },
    pxn: function () { var p = dev('PXN-V9 (Vendor: 11ff Product: 9999)', '', z(10), 32, { at: { gas: 1, brake: 2, clutch: 6, g1: 12, g2: 13, g3: 14, g4: 15, g5: 16, g6: 17, gR: 18 } }); p.wake = function () { p.axes[1] = p.axes[2] = p.axes[6] = -1; p.axes[9] = 1.2857; p.axes[0] = 0.001; }; p.lever = function (g) { for (var i = 12; i < 19; i++) p.set(i, 0); if (g) p.set(p.at[g], 1); }; return p; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = F; else window.PADS = F;
})();
