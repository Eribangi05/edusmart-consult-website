/* ===== FMIS forms, part 2: several languages in one form, calculated fields, "other, specify" choices, barcode and QR scanning, per-response history ===== */
'use strict';

/* ---------- several languages in one form ---------- */
const FORM_LANGS = { fr: 'Français', rw: 'Ikinyarwanda' };
let FILL_LANG = 'en';
const hasTr = (f, l) => !!(f && ((f.tr && f.tr[l] && (f.tr[l].name || f.tr[l].description)) || (f.fields || []).some((x) => (x.tr && x.tr[l] && (x.tr[l].label || x.tr[l].hint || (x.tr[l].options || []).some(Boolean))) || (x.fields || []).some((y) => y.tr && y.tr[l] && y.tr[l].label))));
const formLangs = (f) => ['en', ...Object.keys(FORM_LANGS).filter((l) => hasTr(f, l))];
const pickFillLang = (f) => { const ls = formLangs(f); return ls.includes(LANG) ? LANG : 'en'; };
const trT = (x, key) => { const t = FILL_LANG !== 'en' && x.tr && x.tr[FILL_LANG] && x.tr[FILL_LANG][key]; return t || x[key] || ''; };
const trO = (x, i) => { const t = FILL_LANG !== 'en' && x.tr && x.tr[FILL_LANG] && (x.tr[FILL_LANG].options || [])[i]; return t || (x.options || [])[i]; };
const trF = (f, key) => { const l = LANG; const t = l !== 'en' && f.tr && f.tr[l] && f.tr[l][key]; return t || f[key] || ''; };
const ynText = (i) => ({ fr: ['Oui', 'Non'], rw: ['Yego', 'Oya'] }[FILL_LANG] || ['Yes', 'No'])[i];
const flatFields = (f) => (f.fields || []).flatMap((x) => (x.type === 'repeat' ? [x, ...(x.fields || [])] : [x]));
function langBar(f) {
  const ls = formLangs(f); if (ls.length < 2) return '';
  return `<div class="row wrap langbar"><label class="f" style="margin:0">🌍 Language of this form</label><select data-filllang style="width:auto">${ls.map((l) => `<option value="${l}" ${l === FILL_LANG ? 'selected' : ''}>${l === 'en' ? 'English' : FORM_LANGS[l]}</option>`).join('')}</select></div>`;
}
function relabelForm(form, f) {
  const by = Object.fromEntries(flatFields(f).map((x) => [x.id, x]));
  form.querySelectorAll('[data-tl]').forEach((el) => { const x = by[el.dataset.tl]; if (x) el.textContent = trT(x, 'label') + (x.required ? ' *' : ''); });
  form.querySelectorAll('[data-tn]').forEach((el) => { const x = by[el.dataset.tn]; if (x) el.textContent = trT(x, 'label'); });
  form.querySelectorAll('[data-th]').forEach((el) => { const x = by[el.dataset.th]; if (x) el.textContent = trT(x, 'hint'); });
  form.querySelectorAll('[data-tg]').forEach((el) => { const x = by[el.dataset.tg]; if (x) el.textContent = trT(x, 'label'); });
  form.querySelectorAll('[data-to]').forEach((el) => { const [id, i] = el.dataset.to.split('|'); const x = by[id]; if (x) el.textContent = trO(x, +i); });
  form.querySelectorAll('[data-yn]').forEach((el) => { el.textContent = ynText(+el.dataset.yn); });
  form.querySelectorAll('[data-other]').forEach((el) => { el.textContent = FILL_LANG === 'fr' ? 'Autre (précisez)' : FILL_LANG === 'rw' ? 'Ikindi (sobanura)' : 'Other (specify)'; });
  const h = form.querySelector('[data-fname]'); if (h) h.textContent = trF(f, 'name');
}
document.addEventListener('change', (e) => { const s = e.target.closest && e.target.closest('[data-filllang]'); if (!s || !FILL_FORM) return; FILL_LANG = s.value; relabelForm(s.closest('form'), FILL_FORM); });

/* ---------- "other, specify" and the choice fields ---------- */
const otherText = () => (FILL_LANG === 'fr' ? 'Autre (précisez)' : FILL_LANG === 'rw' ? 'Ikindi (sobanura)' : 'Other (specify)');
const isOtherVal = (x, v) => x.other && typeof v === 'string' && /^Other(: |$)/.test(v) && !(x.options || []).includes(v);
function CHOICE_HTML(x, name, label, val, isR) {
  const opts = x.options || []; const oth = isOtherVal(x, val); const otext = oth ? esc(val.replace(/^Other:? ?/, '')) : '';
  const otherInput = x.other ? `<input class="otherin" name="${name}__other" placeholder="${esc(otherText())}" value="${otext}" aria-label="Other">` : '';
  if (opts.length + (x.other ? 1 : 0) <= 4) return `<div class="full">${label}<div class="radios">${opts.map((o, i) => `<label><input type="radio" name="${name}" value="${esc(o)}" ${val === o ? 'checked' : ''} ${isR}> <span data-to="${esc(x.id)}|${i}">${esc(trO(x, i))}</span></label>`).join('')}${x.other ? `<label><input type="radio" name="${name}" value="__other__" ${oth ? 'checked' : ''} ${isR}> <span data-other>${esc(otherText())}</span></label>` : ''}</div>${otherInput}</div>`;
  return `<div class="full">${label}<select name="${name}" ${isR}><option value="">Select…</option>${opts.map((o, i) => `<option value="${esc(o)}" data-to="${esc(x.id)}|${i}" ${val === o ? 'selected' : ''}>${esc(trO(x, i))}</option>`).join('')}${x.other ? `<option value="__other__" data-other ${oth ? 'selected' : ''}>${esc(otherText())}</option>` : ''}</select>${otherInput}</div>`;
}
function MULTI_HTML(x, name, label, val) {
  const opts = x.options || []; const list = Array.isArray(val) ? val : []; const oth = x.other && list.find((v) => isOtherVal(x, v)); const otext = oth ? esc(oth.replace(/^Other:? ?/, '')) : '';
  return `<div class="full">${label}<div class="chk">${opts.map((o, i) => `<label><input type="checkbox" name="${name}" value="${esc(o)}" ${list.includes(o) ? 'checked' : ''}> <span data-to="${esc(x.id)}|${i}">${esc(trO(x, i))}</span></label>`).join('')}${x.other ? `<label><input type="checkbox" name="${name}" value="__other__" ${oth ? 'checked' : ''}> <span data-other>${esc(otherText())}</span></label>` : ''}</div>${x.other ? `<input class="otherin" name="${name}__other" placeholder="${esc(otherText())}" value="${otext}" aria-label="Other">` : ''}</div>`;
}
const YESNO_HTML = (x, name, label, val, isR) => `<div>${label}<div class="radios"><label><input type="radio" name="${name}" value="yes" ${val === true ? 'checked' : ''} ${isR}> <span data-yn="0">${ynText(0)}</span></label><label><input type="radio" name="${name}" value="no" ${val === false ? 'checked' : ''} ${isR}> <span data-yn="1">${ynText(1)}</span></label></div></div>`;
{
  const _ro = readOneValue;
  // choices with "other": the typed text travels with the answer ("Other: text"); a calculated field is a number
  readOneValue = function (form, x, prefix) {
    const n = 'f_' + prefix + x.id; let v;
    if (x.type === 'calc') { const el = form.querySelector(`[name="${n}"]`); return el && el.value !== '' && !Number.isNaN(+el.value) ? +el.value : undefined; }
    v = _ro(form, x, prefix);
    if (x.other && (x.type === 'choice' || x.type === 'multi')) {
      const t = ((form.querySelector(`[name="${n}__other"]`) || {}).value || '').trim(); const fix = (s) => (s === '__other__' ? (t ? 'Other: ' + t : 'Other') : s);
      if (Array.isArray(v)) { v = v.map(fix); } else if (v !== undefined) v = fix(v);
    }
    return v;
  };
}

/* ---------- calculated fields: a small formula language, no eval ---------- */
function calcEval(expr, get) {
  const toks = []; const re = /\s*(?:(\d+\.?\d*|\.\d+)|\{([\w-]+)\}|([a-z]+)|(<=|>=|==|!=|[-+*/(),<>]))/gy; let m; let pos = 0; const src = String(expr || '');
  while (pos < src.length) { re.lastIndex = pos; m = re.exec(src); if (!m) { if (/^\s*$/.test(src.slice(pos))) break; throw new Error('bad formula'); } pos = re.lastIndex; if (m[1] !== undefined) toks.push(['n', +m[1]]); else if (m[2] !== undefined) toks.push(['f', m[2]]); else if (m[3] !== undefined) toks.push(['w', m[3]]); else toks.push(['o', m[4]]); }
  let i = 0; const peek = () => toks[i], eat = () => toks[i++]; const isOp = (o) => peek() && peek()[0] === 'o' && peek()[1] === o;
  function expr0() { return cmp(); }
  function cmp() { let a = add(); while (peek() && peek()[0] === 'o' && ['<', '>', '<=', '>=', '==', '!='].includes(peek()[1])) { const o = eat()[1]; const b = add(); a = { '<': a < b, '>': a > b, '<=': a <= b, '>=': a >= b, '==': a === b, '!=': a !== b }[o] ? 1 : 0; } return a; }
  function add() { let a = mul(); while (isOp('+') || isOp('-')) { const o = eat()[1]; const b = mul(); a = o === '+' ? a + b : a - b; } return a; }
  function mul() { let a = unary(); while (isOp('*') || isOp('/')) { const o = eat()[1]; const b = unary(); a = o === '*' ? a * b : (b === 0 ? NaN : a / b); } return a; }
  function unary() { if (isOp('-')) { eat(); return -unary(); } return atom(); }
  function atom() {
    const t = eat(); if (!t) throw new Error('bad formula');
    if (t[0] === 'n') return t[1];
    if (t[0] === 'f') { const v = get(t[1]); if (v === undefined || v === null || Number.isNaN(+v)) throw new Error('missing'); return +v; }
    if (t[0] === 'o' && t[1] === '(') { const v = expr0(); if (!isOp(')')) throw new Error('bad formula'); eat(); return v; }
    if (t[0] === 'w') { if (!isOp('(')) throw new Error('bad formula'); eat(); const args = []; if (!isOp(')')) { args.push(expr0()); while (isOp(',')) { eat(); args.push(expr0()); } } if (!isOp(')')) throw new Error('bad formula'); eat();
      switch (t[1]) { case 'round': { const k = args[1] === undefined ? 0 : args[1]; const p = Math.pow(10, k); return Math.round(args[0] * p) / p; } case 'min': return Math.min(...args); case 'max': return Math.max(...args); case 'abs': return Math.abs(args[0]); case 'if': return args[0] ? args[1] : args[2]; case 'sqrt': return Math.sqrt(args[0]); default: throw new Error('bad formula'); } }
    throw new Error('bad formula');
  }
  const out = expr0(); if (i < toks.length) throw new Error('bad formula'); return out;
}
const calcRefs = (expr) => [...String(expr || '').matchAll(/\{([\w-]+)\}/g)].map((m) => m[1]);
function updateCalcs(form, f) {
  (f.fields || []).filter((x) => x.type === 'calc' && x.expr).forEach((x) => {
    const el = form.querySelector(`[name="f_${x.id}"]`); if (!el) return; let out = '';
    try { const r = calcEval(x.expr, (id) => { const y = (f.fields || []).find((z) => z.id === id); if (!y) return undefined; const v = readOneValue(form, y, ''); return typeof v === 'number' ? v : v === true ? 1 : v === false ? 0 : undefined; }); out = Number.isFinite(r) ? String(Math.round(r * 10000) / 10000) : ''; } catch (e) { out = ''; }
    if (el.value !== out) el.value = out;
  });
}
const CALC_HTML = (x, name, label, val, hint) => `<div>${label}<input name="${name}" type="text" class="calcin" readonly value="${esc(val ?? '')}" aria-label="Calculated answer" placeholder="Worked out for you">${hint}</div>`;
const BARCODE_HTML = (x, name, label, val, hint, isR) => `<div class="full">${label}<div class="row wrap" style="gap:8px"><input class="sp" name="${name}" type="text" value="${esc(val || '')}" placeholder="Scan or type the code" ${isR}><button type="button" class="btn s p" data-act="scanBarcode" data-n="${name}">📷 Scan</button></div>${hint}</div>`;

/* ---------- builder: formula, other, translations ---------- */
function fieldExtras(x, dbf, prior) {
  let h = '';
  if (x.type === 'choice' || x.type === 'multi') h += `<label class="chkl" style="margin-top:6px"><input type="checkbox" data-bf="${dbf}:other" ${x.other ? 'checked' : ''}> Add an "Other, specify" option</label>`;
  if (x.type === 'calc') {
    const nums = prior.filter((y) => ['number', 'decimal', 'calc', 'rating', 'yesno'].includes(y.type));
    h += `<div class="row wrap" style="gap:8px;margin-top:6px"><input class="sp" data-bf="${dbf}:expr" value="${esc(x.expr || '')}" placeholder="Formula, for example {weight} / ({height} * {height})" aria-label="Formula"><select data-bf="${dbf}:exprAdd" aria-label="Add a question to the formula"><option value="">Add a question…</option>${nums.map((y) => `<option value="${esc(y.id)}">${esc(y.label || '(untitled)')}</option>`).join('')}</select></div><div class="muted sm">Use + - * / ( ), round(x, 1), min, max, abs, sqrt and if(a &gt; b, x, y). Questions are put in as {names}.${x.expr ? ' Uses: ' + (calcRefs(x.expr).map((id) => { const y = prior.find((z) => z.id === id); return y ? esc(y.label) : '<b style="color:var(--red)">missing</b>'; }).join(', ') || 'nothing') : ''}</div>`;
  }
  if (x.type !== 'calc' && x.type !== 'repeat') {
    const tr = x.tr || {}; const has = Object.keys(FORM_LANGS).some((l) => tr[l] && (tr[l].label || tr[l].hint));
    h += `<details class="trbox" ${has ? 'open' : ''}><summary>🌍 Translations${has ? ' ✓' : ''}</summary>${Object.entries(FORM_LANGS).map(([l, nmx]) => { const t = tr[l] || {}; return `<div class="trrow"><b>${nmx}</b><input data-bf="${dbf}:tr.${l}.label" value="${esc(t.label || '')}" placeholder="Question in ${nmx}" aria-label="Question in ${nmx}">${x.type === 'choice' || x.type === 'multi' ? `<textarea rows="2" data-bf="${dbf}:tr.${l}.options" placeholder="Options in ${nmx}, one per line, in the same order" aria-label="Options in ${nmx}">${esc((t.options || []).join('\n'))}</textarea>` : ''}<input data-bf="${dbf}:tr.${l}.hint" value="${esc(t.hint || '')}" placeholder="Hint in ${nmx} (optional)" aria-label="Hint in ${nmx}"></div>`; }).join('')}</details>`;
  }
  return h;
}
function formTrHtml(f) {
  const t = f.tr || {}; const has = Object.keys(FORM_LANGS).some((l) => t[l] && (t[l].name || t[l].description));
  return `<details class="trbox" style="margin-top:12px" ${has ? 'open' : ''}><summary>🌍 Form name and instructions in other languages</summary><div class="fg" style="margin-top:8px">${Object.entries(FORM_LANGS).map(([l, nmx]) => fld({ name: 'trName' + l, label: 'Form name in ' + nmx, value: (t[l] || {}).name || '' }) + fld({ name: 'trDesc' + l, label: 'Instructions in ' + nmx, type: 'textarea', rows: 2, value: (t[l] || {}).description || '' })).join('')}</div></details>`;
}
function formTrFrom(v) {
  const out = {}; Object.keys(FORM_LANGS).forEach((l) => { const name = (v['trName' + l] || '').trim(), description = (v['trDesc' + l] || '').trim(); if (name || description) out[l] = { name, description }; });
  return Object.keys(out).length ? out : undefined;
}
document.addEventListener('input', (e) => {
  const el = e.target.closest && e.target.closest('[data-bf]'); if (!el || typeof BLD === 'undefined' || !BLD) return; const [pathStr, p] = el.dataset.bf.split(':'); const f = fieldAt(pathStr.split('.').map(Number)); if (!f) return;
  if (p === 'other') { f.other = el.checked; } else if (p === 'expr') { f.expr = el.value; } else if (p === 'exprAdd') { if (el.value) { f.expr = (f.expr ? f.expr + ' ' : '') + '{' + el.value + '}'; paintBuilder(); } }
  else if (p && p.startsWith('tr.')) { const [, l, key] = p.split('.'); f.tr = f.tr || {}; f.tr[l] = f.tr[l] || {}; f.tr[l][key] = key === 'options' ? el.value.split('\n') : el.value; delete f['tr.' + l + '.' + key]; }
  if (f && p && (p.startsWith('tr.') || p === 'exprAdd')) delete f[p];
});

/* ---------- scanning a barcode or QR code with the camera (no internet needed) ---------- */
let SCAN = null;
function loadJsQR() { return new Promise((res) => { if (window.jsQR) return res(window.jsQR); const s = document.createElement('script'); s.src = 'assets/jsQR.js'; s.onload = () => res(window.jsQR || null); s.onerror = () => res(null); document.head.appendChild(s); }); }
async function makeDecoder() {
  if ('BarcodeDetector' in window) { try { const want = ['qr_code', 'ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'itf', 'data_matrix', 'codabar']; const have = await BarcodeDetector.getSupportedFormats(); const det = new BarcodeDetector({ formats: want.filter((f) => have.includes(f)) }); return async (src) => { const r = await det.detect(src); return r && r[0] ? r[0].rawValue : null; }; } catch (e) { /* fall back to the bundled QR reader */ } }
  const q = await loadJsQR(); if (!q) return null;
  return async (src) => { const w = src.videoWidth || src.width, h = src.videoHeight || src.height; if (!w) return null; const k = Math.min(1, 640 / w); const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height); const r = q(d.data, c.width, c.height, { inversionAttempts: 'attemptBoth' }); return r ? r.data : null; };
}
function stopScan() { if (!SCAN) return; SCAN.stop = true; try { SCAN.stream && SCAN.stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* gone */ } const o = document.getElementById('scan-root'); if (o) o.remove(); SCAN = null; }
function scanDone(n, value) {
  setHidden(n, value); const el = document.querySelector(`#mform [name="${n}"]`); if (el) el.dispatchEvent(new Event('input', { bubbles: true })); try { navigator.vibrate && navigator.vibrate(60); } catch (e) { /* ignore */ }
  stopScan(); toast('Scanned: ' + value);
}
ACT.scanBarcode = async ({ n }) => {
  stopScan(); const o = document.createElement('div'); o.id = 'scan-root'; o.className = 'scan-overlay';
  o.innerHTML = `<div class="scan-card"><div class="row"><h3 class="sp" style="margin:0">📷 Scan a code</h3><button type="button" class="iconbtn" data-act="scanClose" aria-label="Close">✕</button></div><div class="scanbox"><video id="scanvid" playsinline muted></video><div class="scanline"></div></div><p class="muted sm" id="scanmsg">Starting the camera…</p><div class="row wrap" style="gap:8px"><label class="btn s" style="cursor:pointer">🖼 Scan from a photo<input type="file" accept="image/*" hidden id="scanfile"></label><button type="button" class="btn s" data-act="scanClose">Type it instead</button></div></div>`;
  document.body.appendChild(o); SCAN = { n, stop: false, stream: null }; const msg = (t) => { const m = document.getElementById('scanmsg'); if (m) m.textContent = t; };
  const decode = await makeDecoder(); if (!decode) { msg('This device cannot read codes. Type the code instead.'); return; }
  document.getElementById('scanfile').onchange = async (e) => { const file = e.target.files[0]; if (!file) return; try { const bmp = await createImageBitmap(file); const v = await decode(bmp); if (v) scanDone(n, v); else msg('No code found in that photo. Try again, closer and in good light.'); } catch (err) { msg('Could not read that photo.'); } };
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { msg('The camera is not available here. Use "Scan from a photo" or type the code.'); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); if (!SCAN) { stream.getTracks().forEach((t) => t.stop()); return; }
    SCAN.stream = stream; const v = document.getElementById('scanvid'); v.srcObject = stream; await v.play(); msg('Point the camera at a barcode or QR code.');
    const me = SCAN; const tick = async () => { if (me.stop) return; try { const r = await decode(v); if (r && !me.stop) return scanDone(n, r); } catch (err) { /* keep trying */ } setTimeout(tick, 140); }; tick();
  } catch (err) { msg(err && err.name === 'NotAllowedError' ? 'Camera permission was refused. Allow the camera for this app, use "Scan from a photo", or type the code.' : 'Could not start the camera. Use "Scan from a photo" or type the code.'); }
};
ACT.scanClose = () => stopScan();

/* ---------- history of one response ---------- */
function logHist(s, action, note) { s.history = (s.history || []).concat([{ at: Date.now(), by: SESSION ? SESSION.id : null, action, note: note || '' }]).slice(-60); }
const histHtml = (s) => {
  const h = (s.history || []).slice().reverse(); const cloud = window.Cloud && Cloud.linked() && (can.review() || can.manageWork());
  return `<h4 class="mt">History</h4>${h.length ? `<div class="timeline">${h.map((x) => `<div class="tl"><b>${esc(x.action)}</b> <span class="muted sm">${esc(S.name(x.by))} · ${fdt(x.at)}</span>${x.note ? `<div class="muted sm">${esc(x.note)}</div>` : ''}</div>`).join('')}</div>` : '<div class="muted sm">No history on this device yet.</div>'}${cloud ? `<div class="mt"><button type="button" class="btn s" data-act="serverHistory" data-id="${esc(s.id)}">☁ Show what the server recorded</button><div id="srvhist"></div></div>` : ''}`;
};
ACT.serverHistory = async ({ id }) => {
  const box = $('#srvhist'); if (!box) return; box.innerHTML = '<div class="muted sm">Loading…</div>';
  try { const c = DB.cloud; const j = await Cloud.call('GET', `/workspaces/${c.workspaceId}/audit?coll=submissions&doc=${encodeURIComponent(id)}`); if (!j.ok) { box.innerHTML = `<div class="muted sm">${esc(j.message || 'Could not load the history.')}</div>`; return; }
    box.innerHTML = j.history.length ? `<div class="timeline">${j.history.map((x) => `<div class="tl"><b>${esc(x.action)}</b> <span class="muted sm">${esc(x.by || '')} (${esc(ROLES[x.role] || x.role || '')}) · ${fdt(x.at)}</span>${x.summary && x.summary.status ? `<div class="muted sm">Status: ${esc(x.summary.status[0] || '—')} → ${esc(x.summary.status[1] || '—')}</div>` : ''}${(x.summary && x.summary.fields || []).map((f) => `<div class="muted sm">• ${esc(f.k)}: ${esc(f.from)} → ${esc(f.to)}</div>`).join('')}</div>`).join('')}</div>` : '<div class="muted sm">The server has no record yet.</div>'; }
  catch (e) { box.innerHTML = '<div class="muted sm">Could not reach the server.</div>'; }
};
