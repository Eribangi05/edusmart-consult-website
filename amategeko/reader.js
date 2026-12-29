/* Shows one page of a PDF at a time, drawn by pdf.js, so documents open inside the app on every phone. pdf.js loads only when a document is opened. */
(function () {
  'use strict';
  var BASE = new URL('.', document.currentScript.src).href, lib = null;
  function load() {
    if (!lib) lib = import(BASE + 'vendor/pdfjs/pdf.min.js').then(function (m) { m.GlobalWorkerOptions.workerSrc = BASE + 'vendor/pdfjs/pdf.worker.min.js'; return m; }).catch(function (e) { lib = null; throw e; });
    return lib;
  }
  /** opts: { url, page, box, onPage(n, total), onError() } -> { go(n), step(+1 or -1), zoom(factor) } */
  function open(opts) {
    var box = opts.box, doc = null, n = opts.page || 1, scale = 1, run = 0, task = null;
    function alive() { return document.body.contains(box); }
    function draw() {
      var my = ++run; if (task) { task.cancel(); task = null; }
      return doc.getPage(n).then(function (p) {
        if (my !== run || !alive()) return;
        var width = Math.max(260, box.clientWidth - 2), one = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale: Math.min(1000, width) / one.width * scale });
        var dpr = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas');
        c.width = Math.floor(vp.width * dpr); c.height = Math.floor(vp.height * dpr); c.style.width = Math.floor(vp.width) + 'px'; c.style.height = Math.floor(vp.height) + 'px';
        c.setAttribute('role', 'img');
        task = p.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: dpr === 1 ? null : [dpr, 0, 0, dpr, 0, 0] });
        return Promise.all([task.promise, p.getTextContent()]).then(function (r) {
          if (my !== run || !alive()) return; task = null;
          c.setAttribute('aria-label', r[1].items.map(function (i) { return i.str; }).join(' ').replace(/\s+/g, ' ').slice(0, 6000));   // read by screen readers
          box.innerHTML = ''; box.appendChild(c); box.scrollLeft = 0; box.dataset.page = n;
          opts.onPage(n, doc.numPages);
        });
      }).catch(function (e) { if (e && e.name === 'RenderingCancelledException') return; if (alive()) opts.onError(e); });
    }
    load().then(function (pdf) {
      return pdf.getDocument({ url: opts.url, disableRange: true, disableStream: true, disableAutoFetch: true, isEvalSupported: false, standardFontDataUrl: BASE + 'vendor/pdfjs/standard_fonts/' }).promise;
    }).then(function (d) { doc = d; if (!alive()) return d.destroy(); n = Math.min(Math.max(1, n), d.numPages); return draw(); })
      .catch(function (e) { if (alive()) opts.onError(e); });
    return {
      go: function (p) { n = Math.max(1, Math.min(p, doc ? doc.numPages : p)); if (doc) draw(); },
      step: function (d) { this.go(n + d); },
      zoom: function (f) { scale = Math.min(4, Math.max(.5, scale * f)); if (doc) draw(); }
    };
  }
  window.Reader = { open: open };
})();
