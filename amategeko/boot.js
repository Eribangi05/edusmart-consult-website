/* Starts the app once the content is ready. Kept in its own file so the page can forbid inline scripts. */
(function () {
  'use strict';
  var v = (document.currentScript.src.split('?')[1] || '');
  window.AMG_BUILD = v.replace('v=', '');
  window.__amgReady.then(function () {
    var s = document.createElement('script'); s.src = 'app.js' + (v ? '?' + v : '');
    s.onload = function () { if (window.__amgAfterStart) window.__amgAfterStart(); };
    document.body.appendChild(s);
  }).catch(function () {
    var p = document.createElement('p'); p.style.padding = '24px';
    p.textContent = "Porogaramu ntifungutse. Reba interineti wongere ugerageze. / The app could not load. Check your connection and reload the page.";
    document.body.innerHTML = ''; document.body.appendChild(p);
  });
  if (window.__amgIcons) window.__amgIcons.start();
})();
