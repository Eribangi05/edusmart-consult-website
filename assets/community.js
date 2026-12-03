/* EduSmart Consult: "Join our WhatsApp community" invitations.
   One self-contained file (no dependencies). Add it to any page with:  <script src="/assets/community.js" defer></script>
   What it adds, on every page that loads it:
   1. a floating "Join our community" button (bottom corner), with a friendly bubble that appears once after a few seconds
   2. a join card above the footer and a WhatsApp icon in the footer's social icons
   3. a thank-you invitation right after someone taps a download link (the moment people care most)
   4. any element with the attribute  data-wa-join  becomes a join link (put buttons wherever you like)
   Languages: English, Kinyarwanda and French, chosen from <html lang>. The group link lives in ONE place: LINK below. */
(function () {
  'use strict';
  var LINK = 'https://chat.whatsapp.com/HIVVVlZpBkX5uVYWMjjoTY?s=cl&p=i&mlu=4&ilr=4&iam=2';
  var T = {
    en: { btn: 'Join our community', short: 'Join us', bubble: 'Questions or tips about our apps? Join the EduSmart community on WhatsApp.', bubbleBtn: 'Join the WhatsApp group', close: 'Close',
      cardTitle: 'Join the EduSmart community on WhatsApp', cardText: 'Get news about new apps and updates, share ideas, and get quick help from our team and other users.', cardBtn: 'Join the WhatsApp group', foot: 'Join our WhatsApp community',
      thanks: 'Thank you for downloading!', thanksText: 'Join our WhatsApp community to get updates, tips and quick help.', hint: 'Free to join' },
    rw: { btn: 'Twinjire mu muryango', short: 'Twinjire', bubble: 'Ufite ikibazo cyangwa inama ku ma porogaramu yacu? Injira mu muryango wa EduSmart kuri WhatsApp.', bubbleBtn: 'Injira muri WhatsApp', close: 'Funga',
      cardTitle: 'Injira mu muryango wa EduSmart kuri WhatsApp', cardText: 'Menya amakuru y’ama porogaramu mashya n’ivugurura, musangire ibitekerezo, kandi mubone ubufasha bwihuse bwa twe n’abandi bakoresha.', cardBtn: 'Injira muri WhatsApp', foot: 'Injira mu muryango wacu kuri WhatsApp',
      thanks: 'Murakoze gukuramo porogaramu!', thanksText: 'Injira mu muryango wacu wa WhatsApp mubone amakuru mashya, inama n’ubufasha bwihuse.', hint: 'Kwinjira ni ubuntu' },
    fr: { btn: 'Rejoindre la communauté', short: 'Rejoindre', bubble: 'Des questions ou des conseils sur nos applications ? Rejoignez la communauté EduSmart sur WhatsApp.', bubbleBtn: 'Rejoindre le groupe WhatsApp', close: 'Fermer',
      cardTitle: 'Rejoignez la communauté EduSmart sur WhatsApp', cardText: 'Recevez les nouveautés et mises à jour, partagez vos idées et obtenez une aide rapide de notre équipe et des autres utilisateurs.', cardBtn: 'Rejoindre le groupe WhatsApp', foot: 'Rejoindre notre communauté WhatsApp',
      thanks: 'Merci pour votre téléchargement !', thanksText: 'Rejoignez notre communauté WhatsApp pour les mises à jour, conseils et une aide rapide.', hint: 'Gratuit' }
  };
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(); var t = T[lang] || T.en;
  var KEY = 'edu_wa_', DAY = 864e5;
  var store = { get: function (k) { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(KEY + k, v); } catch (e) { /* private mode: it just shows again */ } } };
  var recently = function (k, days) { var v = Number(store.get(k) || 0); return v && Date.now() - v < days * DAY; };
  if (window.__eduWa) return; window.__eduWa = true;
  var WA = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.48-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.48-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.05 21.8h-.01a9.9 9.9 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88zM20.5 3.45A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.5-8.46z"/></svg>';
  function track(where) {
    try { if (window.gtag) window.gtag('event', 'whatsapp_join_click', { placement: where }); if (window.dataLayer && !window.gtag) window.dataLayer.push({ event: 'whatsapp_join_click', placement: where }); } catch (e) { /* analytics is optional */ }
    store.set('clicked', String(Date.now())); store.set('clicks', String(Number(store.get('clicks') || 0) + 1));
  }
  function link(where, cls, html, label) {
    var a = document.createElement('a'); a.href = LINK; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = cls; a.innerHTML = html; if (label) a.setAttribute('aria-label', label);
    a.addEventListener('click', function () { track(where); }); return a;
  }
  var css = '.edu-wa-fab{position:fixed;bottom:18px;z-index:2147483000;display:flex;flex-direction:column;gap:10px;font-family:inherit}.edu-wa-fab.r{right:16px;align-items:flex-end}.edu-wa-fab.l{left:16px;align-items:flex-start}' +
    '.edu-wa-btn{display:inline-flex;align-items:center;gap:9px;background:#25D366;color:#073b1d!important;font-weight:700;font-size:15px;line-height:1;padding:13px 18px 13px 14px;border-radius:999px;text-decoration:none!important;box-shadow:0 6px 20px rgba(7,59,29,.35);transition:transform .15s,box-shadow .15s}' +
    '.edu-wa-btn:hover,.edu-wa-btn:focus-visible{transform:translateY(-2px);box-shadow:0 10px 26px rgba(7,59,29,.45);outline:3px solid #fff;outline-offset:0}.edu-wa-btn svg{flex:none}' +
    '.edu-wa-pulse{animation:eduwa 2.4s ease-out 3}@keyframes eduwa{0%{box-shadow:0 0 0 0 rgba(37,211,102,.7)}70%{box-shadow:0 0 0 16px rgba(37,211,102,0)}100%{box-shadow:0 0 0 0 rgba(37,211,102,0)}}' +
    '.edu-wa-bubble{position:relative;max-width:290px;background:#fff;color:#1b2b3a;border-radius:16px;padding:14px 38px 14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.22);font-size:14px;line-height:1.45;animation:eduwain .35s ease-out}' +
    '.edu-wa-bubble p{margin:0 0 10px}.edu-wa-bubble .edu-wa-btn{font-size:14px;padding:10px 14px 10px 12px;box-shadow:none}.edu-wa-x{position:absolute;top:6px;right:6px;width:30px;height:30px;border:0;border-radius:50%;background:transparent;color:#51606f;font-size:20px;line-height:1;cursor:pointer}.edu-wa-x:hover,.edu-wa-x:focus-visible{background:#eef2f6;outline:2px solid #25D366}' +
    '@keyframes eduwain{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
    '.edu-wa-card{margin:0;padding:26px 16px;background:linear-gradient(135deg,#0b3d2e,#14603f);color:#fff}.edu-wa-card .in{max-width:1100px;margin:0 auto;display:flex;flex-wrap:wrap;gap:16px 28px;align-items:center;justify-content:space-between}' +
    '.edu-wa-card h2{margin:0 0 6px;font-size:1.3rem;color:#fff}.edu-wa-card p{margin:0;max-width:640px;opacity:.95}.edu-wa-card small{display:block;margin-top:6px;opacity:.8}' +
    '.edu-wa-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483001;width:min(440px,calc(100% - 24px));background:#fff;color:#1b2b3a;border-radius:16px;padding:16px 42px 16px 18px;box-shadow:0 14px 40px rgba(0,0,0,.3);font-size:14px;animation:eduwain .35s ease-out}.edu-wa-toast b{display:block;font-size:15px;margin-bottom:4px}.edu-wa-toast p{margin:0 0 10px}.edu-wa-toast .edu-wa-btn{font-size:14px;padding:10px 14px 10px 12px;box-shadow:none}' +
    '.edu-wa-foot{display:inline-flex;align-items:center;justify-content:center;color:inherit}.edu-wa-foot svg{width:20px;height:20px}' +
    '@media (max-width:640px){.edu-wa-btn.fab .lbl-long{display:none}.edu-wa-btn.fab{padding:13px}.edu-wa-fab{bottom:14px}.edu-wa-fab.r{right:12px}.edu-wa-fab.l{left:12px}}' +
    '@media (prefers-reduced-motion:reduce){.edu-wa-pulse,.edu-wa-bubble,.edu-wa-toast{animation:none}.edu-wa-btn{transition:none}}@media print{.edu-wa-fab,.edu-wa-toast,.edu-wa-card{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* 4. any element marked data-wa-join becomes a join link */
  function wire() { [].forEach.call(document.querySelectorAll('[data-wa-join]'), function (el) { if (el.__wa) return; el.__wa = 1; if (el.tagName === 'A') { el.href = LINK; el.target = '_blank'; el.rel = 'noopener noreferrer'; } el.addEventListener('click', function () { track('inline'); if (el.tagName !== 'A') window.open(LINK, '_blank', 'noopener'); }); }); }

  /* 2. footer: join card above the footer, and a WhatsApp icon among the social icons */
  function footer() {
    var f = document.querySelector('footer.footer') || document.querySelector('footer'); if (!f || document.querySelector('.edu-wa-card')) return;
    var card = document.createElement('section'); card.className = 'edu-wa-card'; card.setAttribute('aria-label', t.cardTitle);
    var in_ = document.createElement('div'); in_.className = 'in'; var txt = document.createElement('div'); txt.innerHTML = '<h2></h2><p></p><small></small>';
    txt.querySelector('h2').textContent = t.cardTitle; txt.querySelector('p').textContent = t.cardText; txt.querySelector('small').textContent = t.hint;
    in_.appendChild(txt); in_.appendChild(link('footer-card', 'edu-wa-btn', WA + '<span>' + t.cardBtn + '</span>')); card.appendChild(in_); f.parentNode.insertBefore(card, f);
    var soc = f.querySelector('.foot-social'); if (soc && !soc.querySelector('.edu-wa-foot')) { var a = link('footer-icon', 'edu-wa-foot', WA, t.foot); a.title = t.foot; if (soc.firstElementChild && soc.firstElementChild.className) a.className += ' ' + soc.firstElementChild.className; soc.appendChild(a); }
  }

  /* 1. floating button + a single friendly bubble */
  function fab() {
    if (document.querySelector('.edu-wa-fab')) return;
    var side = 'r'; try { var els = document.body.getElementsByTagName('*'); for (var i = 0; i < els.length && i < 4000; i++) { var s = getComputedStyle(els[i]); if (s.position === 'fixed' && !/edu-wa/.test(els[i].className) && s.display !== 'none') { var r = els[i].getBoundingClientRect(); if (r.width && r.width < 140 && r.height < 140 && r.bottom > innerHeight - 140 && r.right > innerWidth - 140) { side = 'l'; break; } } } } catch (e) { /* default side */ }
    var box = document.createElement('div'); box.className = 'edu-wa-fab ' + side;
    var b = link('floating', 'edu-wa-btn fab edu-wa-pulse', WA + '<span class="lbl-long">' + t.btn + '</span>', t.btn); box.appendChild(b); document.body.appendChild(box);
    if (!store.get('clicked') && !recently('bubble', 7)) setTimeout(function () {
      if (document.hidden || box.querySelector('.edu-wa-bubble')) return;
      var bub = document.createElement('div'); bub.className = 'edu-wa-bubble'; bub.setAttribute('role', 'dialog'); bub.setAttribute('aria-label', t.btn);
      var p = document.createElement('p'); p.textContent = t.bubble; bub.appendChild(p); bub.appendChild(link('bubble', 'edu-wa-btn', WA + '<span>' + t.bubbleBtn + '</span>'));
      var x = document.createElement('button'); x.type = 'button'; x.className = 'edu-wa-x'; x.setAttribute('aria-label', t.close); x.innerHTML = '&times;';
      var shut = function () { store.set('bubble', String(Date.now())); if (bub.parentNode) bub.parentNode.removeChild(bub); }; x.addEventListener('click', shut); bub.appendChild(x);
      bub.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); }); box.insertBefore(bub, b); store.set('bubble', String(Date.now()));
    }, 9000);
  }

  /* 3. right after a download tap: thank, then invite (once a week at most) */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.getAttribute('href') === LINK) return;
    var h = a.getAttribute('href') || ''; if (!/\.(apk|exe|msi|zip|pdf)(\?|#|$)/i.test(h) && !/download/i.test(a.className + ' ' + (a.getAttribute('data-download') || ''))) return;
    if (store.get('clicked') || recently('toast', 7) || document.querySelector('.edu-wa-toast')) return;
    store.set('toast', String(Date.now()));
    setTimeout(function () {
      var tt = document.createElement('div'); tt.className = 'edu-wa-toast'; tt.setAttribute('role', 'status');
      tt.innerHTML = '<b></b><p></p>'; tt.querySelector('b').textContent = t.thanks; tt.querySelector('p').textContent = t.thanksText; tt.appendChild(link('after-download', 'edu-wa-btn', WA + '<span>' + t.bubbleBtn + '</span>'));
      var x = document.createElement('button'); x.type = 'button'; x.className = 'edu-wa-x'; x.setAttribute('aria-label', t.close); x.innerHTML = '&times;'; x.addEventListener('click', function () { tt.remove(); }); tt.appendChild(x);
      document.body.appendChild(tt); setTimeout(function () { if (tt.parentNode) tt.remove(); }, 20000);
    }, 1200);
  }, true);

  function init() { footer(); fab(); wire(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
