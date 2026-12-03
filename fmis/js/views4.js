/* ===== FMIS views, part 4: signature and Rwanda location fields, form templates and sharing, data quality and bulk review,
   expense claims, today board, live map, global search, help, workspace logo and printing a response ===== */
'use strict';
const FMIS_VERSION = '1.2.0';

/* ---------- signature field ---------- */
function SIG_HTML(x, name, label, val, hint) {
  return `<div class="full">${label}<input type="hidden" name="${name}" value="${esc(val || '')}"><div class="sigbox"><canvas class="sigpad" data-sig="${name}" data-v="${esc(val || '')}" width="600" height="200" aria-label="Signature area: draw with a finger or the mouse"></canvas><div class="row" style="gap:8px"><span class="muted sm sp">Sign inside the box with a finger or the mouse</span><button type="button" class="btn s r" data-act="clearSig" data-n="${name}">Clear</button></div></div>${hint}</div>`;
}
let SIG = null;
const sigPos = (e, c) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)]; };
document.addEventListener('pointerdown', (e) => {
  const c = e.target.closest && e.target.closest('canvas[data-sig]'); if (!c) return; e.preventDefault();
  const ctx = c.getContext('2d'); ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0a3f5c';
  const p = sigPos(e, c); SIG = { c, ctx, p }; try { c.setPointerCapture(e.pointerId); } catch (err) { /* not supported */ }
  ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + 0.01, p[1]); ctx.stroke();
});
document.addEventListener('pointermove', (e) => { if (!SIG) return; const p = sigPos(e, SIG.c); SIG.ctx.beginPath(); SIG.ctx.moveTo(SIG.p[0], SIG.p[1]); SIG.ctx.lineTo(p[0], p[1]); SIG.ctx.stroke(); SIG.p = p; });
const sigEnd = () => { if (!SIG) return; const c = SIG.c; SIG = null; setHidden(c.dataset.sig, c.toDataURL('image/png')); const f = c.closest('form'); if (f) f.dispatchEvent(new Event('input', { bubbles: true })); };
document.addEventListener('pointerup', sigEnd); document.addEventListener('pointercancel', sigEnd);
ACT.clearSig = ({ n }) => { const c = document.querySelector(`canvas[data-sig="${n}"]`); if (c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); c.dataset.v = ''; } setHidden(n, ''); };
function paintSigs() {
  $$('canvas[data-sig]').forEach((c) => { if (c.dataset.done || !c.dataset.v) return; c.dataset.done = '1'; const im = new Image(); im.onload = () => c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.src = c.dataset.v; });
}

/* ---------- Rwanda location field: province, district, sector (works offline from the bundled boundary file) ---------- */
function RWLOC_HTML(x, name, label, val, hint) {
  const v = esc(val ? JSON.stringify(val) : '');
  return `<div class="full">${label}<input type="hidden" name="${name}" value="${v}"><div class="rwloc" data-rwloc="${name}" data-v="${v}"><select data-lv="province" aria-label="Province"><option value="">Province…</option></select><select data-lv="district" aria-label="District" disabled><option value="">District…</option></select><select data-lv="sector" aria-label="Sector" disabled><option value="">Sector…</option></select></div>${hint}</div>`;
}
async function initRwLocs() {
  const boxes = $$('[data-rwloc]:not([data-ready])'); if (!boxes.length) return;
  const gj = await loadSectors(); const rows = gj.features.map((f) => f.properties); const uniq = (a) => [...new Set(a)].sort((a, b) => String(a).localeCompare(String(b)));
  boxes.forEach((box) => {
    box.dataset.ready = '1'; const [sp, sd, ss] = ['province', 'district', 'sector'].map((l) => box.querySelector(`[data-lv="${l}"]`)); const hid = document.querySelector(`#mform [name="${box.dataset.rwloc}"]`);
    let cur = {}; try { cur = JSON.parse(box.dataset.v || 'null') || {}; } catch (e) { cur = {}; }
    const fill = (sel, vals, now, ph) => { sel.innerHTML = `<option value="">${ph}</option>` + vals.map((v) => `<option ${v === now ? 'selected' : ''}>${esc(v)}</option>`).join(''); sel.disabled = !vals.length; };
    const doD = () => fill(sd, uniq(rows.filter((r) => r.province === sp.value).map((r) => r.district)), cur.district, 'District…');
    const doS = () => fill(ss, uniq(rows.filter((r) => r.province === sp.value && r.district === sd.value).map((r) => r.sector)), cur.sector, 'Sector…');
    const upd = () => { if (hid) hid.value = ss.value ? JSON.stringify({ province: sp.value, district: sd.value, sector: ss.value }) : ''; const f = box.closest('form'); if (f) f.dispatchEvent(new Event('input', { bubbles: true })); };
    fill(sp, uniq(rows.map((r) => r.province)), cur.province, 'Province…'); doD(); doS();
    sp.onchange = () => { cur.district = cur.sector = null; doD(); doS(); upd(); }; sd.onchange = () => { cur.sector = null; doS(); upd(); }; ss.onchange = upd;
  });
}
// the modal calls this after it is drawn; repeat entries call it after one is added
function afterModal() { paintSigs(); initRwLocs(); }
{ const _ari = ACT.addRepeatItem; ACT.addRepeatItem = (d, e, el) => { _ari(d, e, el); afterModal(); }; }

/* ---------- how long a form took, and what looks wrong with a response ---------- */
const RW_BOX = { lat: [-2.9, -1.0], lng: [28.8, 31.0] };
const answerKey = (s) => JSON.stringify(s.values, (k, v) => (typeof v === 'string' && v.startsWith('data:') ? 'media' : v));
let QC_CACHE = { key: '', dup: {} };
function qcDupMap() {
  const key = DB.submissions.length + ':' + DB.submissions.reduce((a, s) => Math.max(a, s.updatedAt || s.at || 0), 0); if (QC_CACHE.key === key) return QC_CACHE.dup;
  const seen = {}, dup = {};
  DB.submissions.filter((s) => s.status !== 'DRAFT').sort((a, b) => a.at - b.at).forEach((s) => { if (Object.keys(s.values || {}).length < 3) return; const k = s.formId + '|' + answerKey(s); if (seen[k]) dup[s.id] = seen[k]; else seen[k] = s.id; });
  QC_CACHE = { key, dup }; return dup;
}
function qcFlags(s) {
  const out = []; if (s.status === 'DRAFT') return out; const f = S.form(s.formId); const nq = f ? f.fields.filter((x) => x.type !== 'note').length : 0;
  if (s.secs != null && nq >= 4 && s.secs < Math.max(20, nq * 3)) out.push({ k: 'fast', t: `Finished in ${s.secs} s` });
  if (s.gps) { if (s.gps.manual) out.push({ k: 'typed', t: 'Location typed by hand' }); else if (s.gps.acc > 50) out.push({ k: 'acc', t: `Weak GPS (±${s.gps.acc} m)` });
    if (/rwanda/i.test(DB.org.country || '') && (s.gps.lat < RW_BOX.lat[0] || s.gps.lat > RW_BOX.lat[1] || s.gps.lng < RW_BOX.lng[0] || s.gps.lng > RW_BOX.lng[1])) out.push({ k: 'out', t: 'Location outside Rwanda' }); }
  if (qcDupMap()[s.id]) out.push({ k: 'dup', t: 'Same answers as an earlier response' });
  return out;
}
const qcPills = (s) => qcFlags(s).map((x) => `<span class="pill warn flag" title="${esc(x.t)}">⚠ ${esc(x.t)}</span>`).join(' ');
ACT.selAll = (d, e, el) => { $$('.subck').forEach((c) => { c.checked = el.checked; }); };
const pickedSubs = () => $$('.subck:checked').map((c) => DB.submissions.find((s) => s.id === c.value)).filter(Boolean);
ACT.bulkApprove = () => {
  if (!guard(can.review())) return; const l = pickedSubs(); if (!l.length) return toast('Tick the responses you want to approve first.', true);
  confirmBox(`Approve <b>${l.length}</b> response${l.length > 1 ? 's' : ''}?`, () => { l.forEach((s) => { s.status = 'APPROVED'; s.review = { by: SESSION.id, at: Date.now(), note: '' }; s.updatedAt = Date.now(); s.seen = false; logHist(s, 'Decision: Approved (in bulk)'); }); audit('Responses approved in bulk', `${l.length} responses`); commit(); refresh(); toast(`${l.length} approved`); }, 'Approve');
};
ACT.bulkReturn = () => {
  if (!guard(can.review())) return; const l = pickedSubs(); if (!l.length) return toast('Tick the responses you want to return first.', true);
  modal({ title: `↩ Return ${l.length} response${l.length > 1 ? 's' : ''}`, submit: 'Return for correction', body: F([{ name: 'note', label: 'What should be corrected?', type: 'textarea', required: true, full: true, rows: 3 }]), onSubmit: (v) => { l.forEach((s) => { s.status = 'RETURNED'; s.review = { by: SESSION.id, at: Date.now(), note: v.note.trim() }; s.updatedAt = Date.now(); s.seen = false; logHist(s, 'Decision: Returned (in bulk)', v.note.trim()); }); audit('Responses returned in bulk', `${l.length} responses`); commit(); refresh(); toast(`${l.length} returned`); } });
};

/* ---------- printing one response (answers, photos, signatures) ---------- */
ACT.printSub = ({ id }) => {
  const s = DB.submissions.find((x) => x.id === id); if (!s) return; const f = S.form(s.formId) || { name: 'Form', fields: [] };
  const rows = f.fields.filter((x) => x.type !== 'note' && !isMedia(x.type) && fieldVisible(x, s.values)).map((x) => `<tr><td style="width:38%"><b>${esc(x.label)}</b></td><td>${esc(subValue(x, s.values[x.id]))}</td></tr>`).join('');
  const imgs = f.fields.filter((x) => (x.type === 'photo' || x.type === 'signature') && s.values[x.id]).map((x) => `<div style="display:inline-block;margin:6px 12px 6px 0;vertical-align:top"><div class="muted">${esc(x.label)}</div><img src="${esc(s.values[x.id])}" style="max-width:${x.type === 'signature' ? 220 : 300}px;max-height:220px;border:1px solid #dfe9ed;border-radius:6px;background:#fff"></div>`).join('');
  const flags = qcFlags(s);
  printDoc(`${f.name.replace(/[^\w]+/g, '-')}-${s.id}.pdf`, f.name, `<p class="muted">Collected by <b>${esc(S.name(s.memberId))}</b> on ${fdt(s.at)} · Status: ${esc(STATUS.submission[s.status])} · Response ${esc(s.id)}</p><table>${rows}</table>${imgs ? `<h2>Photos and signatures</h2>${imgs}` : ''}${s.gps ? `<h2>Location</h2><p>${s.gps.lat}, ${s.gps.lng}${s.gps.acc ? ` (±${s.gps.acc} m)` : ''}</p>` : ''}${s.review && s.review.note ? `<h2>Review</h2><p><b>${esc(S.name(s.review.by))}:</b> ${esc(s.review.note)}</p>` : ''}${flags.length ? `<h2>Data quality</h2><p>${flags.map((x) => esc(x.t)).join(' · ')}</p>` : ''}`);
};

/* ---------- form templates, duplicate, share ---------- */
const TPL = [
  { id: 'household', icon: '🏠', name: 'Household survey', description: 'One form per household visited. Ask permission before starting.', fields: [
    { id: 'hh_name', label: 'Name of the respondent', type: 'text', required: true }, { id: 'hh_age', label: 'Age of the respondent', type: 'number', required: true, min: 15, max: 110 }, { id: 'hh_sex', label: 'Sex', type: 'choice', required: true, options: ['Female', 'Male'] },
    { id: 'hh_size', label: 'Number of people in the household', type: 'number', required: true, min: 1, max: 30 }, { id: 'hh_water', label: 'Main source of drinking water', type: 'choice', options: ['Piped water', 'Public tap', 'Protected spring', 'Borehole', 'River or lake', 'Other'] },
    { id: 'hh_power', label: 'Does the household have electricity?', type: 'yesno' }, { id: 'hh_loc', label: 'Village location', type: 'rwloc', required: true }, { id: 'hh_gps', label: 'Household GPS point', type: 'gps', required: true },
    { id: 'hh_photo', label: 'Photo of the dwelling (with permission)', type: 'photo' }, { id: 'hh_sign', label: 'Signature of the respondent (consent)', type: 'signature' }] },
  { id: 'health', icon: '🏥', name: 'Health facility visit', description: 'Complete during the visit to a health post, centre or hospital.', fields: [
    { id: 'hf_name', label: 'Name of the facility', type: 'text', required: true }, { id: 'hf_type', label: 'Type', type: 'choice', required: true, options: ['Health post', 'Health centre', 'District hospital'] }, { id: 'hf_loc', label: 'Location', type: 'rwloc', required: true },
    { id: 'hf_staff', label: 'Number of clinical staff', type: 'number', min: 0, max: 500, required: true }, { id: 'hf_serv', label: 'Services offered', type: 'multi', options: ['Maternity', 'Vaccination', 'Laboratory', 'Pharmacy', 'Emergency'] },
    { id: 'hf_stock', label: 'Stock-out', type: 'repeat', fields: [{ id: 'hf_item', label: 'Item out of stock', type: 'text', required: true }, { id: 'hf_days', label: 'Days without stock', type: 'number', min: 0, max: 365 }] },
    { id: 'hf_cond', label: 'Overall condition of the building', type: 'rating' }, { id: 'hf_gps', label: 'Facility GPS point', type: 'gps', required: true }, { id: 'hf_photo', label: 'Photo of the facility', type: 'photo' }, { id: 'hf_sign', label: 'Signature of the person in charge', type: 'signature' }] },
  { id: 'training', icon: '🎓', name: 'Training attendance', description: 'Record who attended a training, with their signature.', fields: [
    { id: 'tr_title', label: 'Training title', type: 'text', required: true }, { id: 'tr_date', label: 'Date', type: 'date', required: true }, { id: 'tr_loc', label: 'Venue location', type: 'rwloc' },
    { id: 'tr_people', label: 'Participant', type: 'repeat', fields: [{ id: 'tr_pname', label: 'Full name', type: 'text', required: true }, { id: 'tr_phone', label: 'Phone', type: 'phone' }, { id: 'tr_sex', label: 'Sex', type: 'choice', options: ['Female', 'Male'] }, { id: 'tr_sign', label: 'Signature', type: 'signature' }] },
    { id: 'tr_note', label: 'Trainer notes', type: 'longtext' }] },
  { id: 'monitoring', icon: '🔎', name: 'Project monitoring visit', description: 'Check progress at a project site and agree what to do next.', fields: [
    { id: 'mv_site', label: 'Site or activity visited', type: 'text', required: true }, { id: 'mv_date', label: 'Visit date', type: 'date', required: true }, { id: 'mv_prog', label: 'Progress against plan (%)', type: 'number', min: 0, max: 100, required: true },
    { id: 'mv_issues', label: 'Issues found', type: 'multi', options: ['Delay', 'Low quality', 'Missing materials', 'Safety', 'Community concern', 'None'] },
    { id: 'mv_detail', label: 'Describe the issues', type: 'longtext', skipIf: { fieldId: 'mv_issues', op: 'answered', value: '' } }, { id: 'mv_action', label: 'Action agreed', type: 'longtext' },
    { id: 'mv_next', label: 'Next visit date', type: 'date', constraint: { fieldId: 'mv_date', op: 'gt' } }, { id: 'mv_gps', label: 'Site GPS point', type: 'gps' }, { id: 'mv_photo', label: 'Photo of the site', type: 'photo' }] },
  { id: 'incident', icon: '🚨', name: 'Incident report', description: 'Report something that went wrong in the field, as soon as it is safe to do so.', fields: [
    { id: 'in_when', label: 'When did it happen?', type: 'datetime', required: true }, { id: 'in_loc', label: 'Where?', type: 'rwloc' }, { id: 'in_type', label: 'Type of incident', type: 'choice', required: true, options: ['Accident or injury', 'Theft or loss', 'Security', 'Vehicle problem', 'Conflict with community', 'Other'] },
    { id: 'in_people', label: 'Number of people affected', type: 'number', min: 0, max: 1000 }, { id: 'in_desc', label: 'What happened?', type: 'longtext', required: true }, { id: 'in_super', label: 'Supervisor informed?', type: 'yesno', required: true }, { id: 'in_gps', label: 'GPS point', type: 'gps' }, { id: 'in_photo', label: 'Photo (if safe)', type: 'photo' }] },
  { id: 'beneficiary', icon: '🤝', name: 'Beneficiary registration', description: 'Register a person or household who receives support.', fields: [
    { id: 'bn_name', label: 'Full name', type: 'text', required: true }, { id: 'bn_phone', label: 'Phone', type: 'phone' }, { id: 'bn_sex', label: 'Sex', type: 'choice', required: true, options: ['Female', 'Male'] }, { id: 'bn_dob', label: 'Date of birth', type: 'date' },
    { id: 'bn_loc', label: 'Home location', type: 'rwloc', required: true }, { id: 'bn_size', label: 'People in the household', type: 'number', min: 1, max: 40 }, { id: 'bn_vul', label: 'Vulnerability', type: 'multi', options: ['Widow', 'Child-headed household', 'Person with disability', 'Elderly', 'None'] },
    { id: 'bn_photo', label: 'Photo (with permission)', type: 'photo' }, { id: 'bn_sign', label: 'Signature (consent)', type: 'signature', required: true }] },
];
const clone = (o) => JSON.parse(JSON.stringify(o));
const newId = () => 'q' + uid().slice(-6);
ACT.templates = () => {
  if (!guard(can.manageWork())) return;
  modal({ title: '📋 Start from a template', wide: true, cancel: 'Close', body: `<p class="muted">Pick a ready-made form, then change it to fit your work. Nothing is saved until you press <b>Save form</b>.</p><div class="tplgrid">${TPL.map((t) => `<button type="button" class="tpl" data-act="useTemplate" data-id="${t.id}"><span class="ti">${t.icon}</span><b>${esc(t.name)}</b><small>${esc(t.description)}</small><span class="muted sm">${t.fields.length} questions</span></button>`).join('')}</div>` });
};
ACT.useTemplate = ({ id }) => { const t = TPL.find((x) => x.id === id); if (!t) return; closeModal(); BLD = { form: null, fields: clone(t.fields) }; builderModal({ name: t.name, description: t.description, projectId: '', status: 'DRAFT' }); };
ACT.dupForm = ({ id }) => {
  if (!guard(can.manageWork())) return; const f = S.form(id); if (!f) return;
  DB.forms.push({ ...clone(f), id: uid(), name: f.name + ' (copy)', status: 'DRAFT', version: 1, createdBy: SESSION.id, createdAt: Date.now(), updatedAt: undefined }); audit('Form duplicated', f.name); commit(); refresh(); toast('Copied as a draft. Open it with Edit.');
};
// a form file is plain JSON, so it is saved without the spreadsheet byte-order mark
async function saveJsonFile(name, obj) {
  const content = JSON.stringify(obj, null, 1);
  if (window.api && window.api.exportFile) return window.api.exportFile({ name, content, filters: [{ name: 'FMIS form', extensions: ['json'] }] });
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); return name;
}
ACT.shareForm = async ({ id }) => { const f = S.form(id); if (!f) return; await saveJsonFile(`${f.name.replace(/[^\w]+/g, '-')}.fmisform.json`, { fmisForm: 1, name: f.name, description: f.description || '', fields: f.fields }); toast('Form file saved. Send it to another workspace and use Import form there.'); };
ACT.importForm = async () => {
  if (!guard(can.manageWork())) return; let txt;
  if (window.api && window.api.importFile) txt = await window.api.importFile(); else txt = await new Promise((res) => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => (i.files[0] ? i.files[0].text().then(res) : res(null)); i.click(); });
  if (!txt) return;
  try { const d = JSON.parse(txt); if (!d.fmisForm || !Array.isArray(d.fields) || !d.fields.length) throw 0; BLD = { form: null, fields: d.fields }; builderModal({ name: d.name || 'Imported form', description: d.description || '', projectId: '', status: 'DRAFT' }); }
  catch (e) { toast('That file is not an FMIS form.', true); }
};
ACT.dupField = ({ path }) => {
  const idx = path.split('.').map(Number); const list = idx.length === 1 ? BLD.fields : BLD.fields[idx[0]].fields; const i = idx[idx.length - 1]; const c = clone(list[i]); c.id = newId(); if (c.fields) c.fields.forEach((y) => { y.id = newId(); });
  c.label = c.label ? c.label + ' (copy)' : c.label; delete c.skipIf; delete c.constraint; list.splice(i + 1, 0, c); paintBuilder();
};

/* ---------- expense claims (a report of type Expense: no extra server set-up needed) ---------- */
const EXPENSE_CATS = ['Transport', 'Airtime and data', 'Meals', 'Accommodation', 'Equipment', 'Fuel', 'Other'];
ACT.newExpense = () => {
  if (!guard(can.report())) return;
  modal({ title: '💵 Expense claim', wide: true, submit: 'Send claim', body: `${F([{ name: 'amount', label: 'Amount (RWF)', type: 'number', required: true, min: 1, step: 'any' }, { name: 'category', label: 'What was it for?', options: EXPENSE_CATS }, { name: 'date', label: 'Date', type: 'date', value: toInputDate(Date.now()) }, { name: 'projectId', label: 'Project', options: [['', '(general)'], ...memberOpts(DB.projects)] }, { name: 'body', label: 'Description', type: 'textarea', required: true, full: true, rows: 3 }])}<div class="full" style="margin-top:10px"><label class="f">Photo of the receipt</label><input type="hidden" name="f_rp" value=""><div class="photobox"><img id="f_rp_img" alt="" hidden><label class="btn s p" style="cursor:pointer">📷 Add the receipt<input type="file" accept="image/*" hidden data-photo="f_rp"></label></div></div>`,
    onSubmit: (v) => { const amt = +v.amount; if (!(amt > 0)) { toast('Enter the amount.', true); return false; } DB.reports.push({ id: uid(), memberId: SESSION.id, projectId: v.projectId || null, type: 'EXPENSE', title: `${v.category}: ${num(amt)} RWF`, body: v.body.trim(), amount: amt, category: v.category, spentOn: fromInputDate(v.date), photo: v.f_rp || null, at: Date.now(), status: 'SENT', review: null }); audit('Expense claim sent', `${num(amt)} RWF, ${v.category}`); commit(); refresh(); toast('Claim sent for approval'); } });
};
const DECISION = { APPROVED: ['Approved', 'ok'], REJECTED: ['Rejected', 'bad'], MORE: ['Needs more information', 'warn'] };
function expenseLine(r) {
  const d = r.review && r.review.decision && DECISION[r.review.decision];
  return `<div class="alert"><span>💵</span><span><b>${num(r.amount)} RWF</b> · ${esc(r.category || '')}${r.spentOn ? ' · ' + fdate(r.spentOn) : ''} ${d ? pill(d[0], d[1]) : pill('Waiting for approval', 'info')}</span></div>`;
}
ACT.reviewReport = ({ id }) => {
  const r = DB.reports.find((x) => x.id === id); if (!r || !guard(can.review())) return; const exp = r.type === 'EXPENSE';
  modal({ title: (exp ? 'Expense: ' : 'Review: ') + esc(r.title), body: `<p class="muted">${esc(r.body)}</p>${exp ? expenseLine(r) + (r.photo ? `<img class="subphoto" src="${esc(r.photo)}" alt="Receipt">` : '') : ''}${F([...(exp ? [{ name: 'decision', label: 'Decision', options: [['APPROVED', 'Approve'], ['MORE', 'Ask for more information'], ['REJECTED', 'Reject']], full: true }] : []), { name: 'note', label: 'Your reply (optional)', type: 'textarea', full: true, rows: 3 }])}`, submit: exp ? 'Save decision' : 'Mark as reviewed',
    onSubmit: (v) => { r.status = 'REVIEWED'; r.review = { by: SESSION.id, at: Date.now(), note: (v.note || '').trim(), ...(exp ? { decision: v.decision } : {}) }; audit(exp ? 'Expense ' + v.decision.toLowerCase() : 'Report reviewed', r.title); commit(); refresh(); toast(exp ? 'Decision saved' : 'Reviewed'); } });
};
function expensePanel() {
  const all = DB.reports.filter((r) => r.type === 'EXPENSE' && (can.seeAll() || r.memberId === SESSION.id)); const sum = (l) => l.reduce((a, r) => a + (+r.amount || 0), 0);
  const appr = all.filter((r) => r.review && r.review.decision === 'APPROVED'), wait = all.filter((r) => !(r.review && r.review.decision));
  const byCat = {}; all.forEach((r) => { byCat[r.category || 'Other'] = (byCat[r.category || 'Other'] || 0) + (+r.amount || 0); });
  const byMem = {}; appr.forEach((r) => { byMem[r.memberId] = (byMem[r.memberId] || 0) + (+r.amount || 0); });
  return `<div class="grid g4 mt">${kpi('a', '💵', 'Claimed', num(sum(all)) + ' RWF', `${all.length} claim${all.length === 1 ? '' : 's'}`)}${kpi('d', '✅', 'Approved', num(sum(appr)) + ' RWF', `${appr.length} claim${appr.length === 1 ? '' : 's'}`)}${kpi('c', '⏳', 'Waiting', num(sum(wait)) + ' RWF', `${wait.length} claim${wait.length === 1 ? '' : 's'}`)}${kpi('b', '👥', 'People paid back', Object.keys(byMem).length, 'approved claims')}</div>
  <div class="grid g2 mt"><div class="card"><h3>By category</h3>${Object.keys(byCat).length ? Charts.hbars(Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v }))) : empty('💵', 'No claims yet')}</div>
  <div class="card"><h3>Approved, to pay back</h3>${Object.keys(byMem).length ? Object.entries(byMem).sort((a, b) => b[1] - a[1]).map(([m, v]) => `<div class="row li"><div class="sp"><b>${esc(S.name(m))}</b></div><b>${num(v)} RWF</b></div>`).join('') : empty('✅', 'Nothing approved yet')}</div></div>
  <div class="bar row wrap mt"><span class="sp"></span><button class="btn" data-act="exportExpenses">⬇ Export (CSV)</button></div>
  <div class="card mt tw"><table><thead><tr><th>Date</th><th>Person</th><th>For</th><th class="r">Amount</th><th>Decision</th><th></th></tr></thead><tbody>${all.sort((a, b) => b.at - a.at).map((r) => { const d = r.review && r.review.decision && DECISION[r.review.decision]; return `<tr><td>${fdate(r.spentOn || r.at)}</td><td>${esc(S.name(r.memberId))}</td><td>${esc(r.category || '')}<div class="muted sm">${esc(r.body).slice(0, 60)}</div></td><td class="r"><b>${num(r.amount)}</b></td><td>${d ? pill(d[0], d[1]) : pill('Waiting', 'info')}</td><td class="r">${can.review() && !(r.review && r.review.decision) ? `<button class="btn s p" data-act="reviewReport" data-id="${esc(r.id)}">Decide</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="6">${empty('💵', 'No expense claims yet')}</td></tr>`}</tbody></table></div>`;
}
ACT.exportExpenses = async () => { const l = DB.reports.filter((r) => r.type === 'EXPENSE' && (can.seeAll() || r.memberId === SESSION.id)).sort((a, b) => a.at - b.at); await exportCSV('expense-claims.csv', [['Date', 'Person', 'Category', 'Amount (RWF)', 'Description', 'Decision', 'Decided by', 'Note'], ...l.map((r) => [fdate(r.spentOn || r.at), S.name(r.memberId), r.category || '', r.amount || 0, r.body, (r.review && r.review.decision && DECISION[r.review.decision] ? DECISION[r.review.decision][0] : 'Waiting'), r.review ? S.name(r.review.by) : '', (r.review && r.review.note) || ''])]); toast('Exported'); };

/* ---------- task checklist ---------- */
function parseChecklist(text, old) {
  const was = {}; (old || []).forEach((c) => { was[c.text] = c.done; });
  return String(text || '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 40).map((s) => ({ text: s, done: !!was[s] }));
}

/* ---------- today board and region view on the dashboard ---------- */
function todayBoard() {
  const t0 = dayStart(Date.now()); const people = DB.members.filter((m) => (m.role === 'AGENT' || m.role === 'SUPERVISOR') && m.status !== 'INACTIVE');
  const rows = people.map((m) => { const c = S.todayCheckin(m.id); const n = DB.submissions.filter((s) => s.memberId === m.id && s.status !== 'DRAFT' && s.at >= t0).length; const open = S.tasksOf(m.id).filter((t) => t.status !== 'DONE'); return { m, c, n, open, late: open.filter((t) => S.isOverdue(t)).length }; })
    .sort((a, b) => (b.c ? 1 : 0) - (a.c ? 1 : 0) || b.n - a.n);
  const flagged = DB.submissions.filter((s) => s.status === 'SUBMITTED' && qcFlags(s).length).length; const reg = {};
  DB.submissions.filter((s) => s.status !== 'DRAFT' && s.status !== 'REJECTED').forEach((s) => { const m = S.member(s.memberId); const k = (m && m.region) || 'Unassigned'; reg[k] = (reg[k] || 0) + 1; });
  return `<div class="grid g21 mt"><div class="card tw"><h3>📍 Today in the field</h3><table><thead><tr><th>Person</th><th>Status</th><th class="r">Sent today</th><th class="r">Open tasks</th></tr></thead><tbody>${rows.map((x) => `<tr><td><div class="row">${avatar(x.m.name, 28)}<div><b>${esc(x.m.name)}</b><div class="muted sm">${esc(x.m.region || '')}</div></div></div></td><td>${onLeave(x.m.id) ? pill('On leave', 'info') : x.c ? (x.c.type === 'IN' ? pill('In the field since ' + ftime(x.c.at), 'ok') : pill('Checked out ' + ftime(x.c.at), '')) : pill('Not checked in', 'warn')}</td><td class="r"><b>${x.n}</b></td><td class="r">${x.open.length}${x.late ? ` <span class="pill bad">${x.late} late</span>` : ''}</td></tr>`).join('') || `<tr><td colspan="4">${empty('👥', 'No field team yet')}</td></tr>`}</tbody></table></div>
  <div class="card"><h3>🗺️ Responses by region</h3>${Object.keys(reg).length ? Charts.hbars(Object.entries(reg).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([l, v]) => ({ l, v }))) : empty('🗺️', 'No data yet')}${flagged ? `<div class="alert mt" data-act="flagged" style="cursor:pointer"><span>⚠️</span><span><b>${flagged}</b> response${flagged > 1 ? 's need' : ' needs'} a quality check. Tap to look.</span></div>` : ''}</div></div>`;
}
ACT.flagged = () => { VS.tab.subs = 'FLAG'; ACT.go({ r: 'submissions' }); };

/* ---------- live map (street map when online; the plain plot below works with no internet) ---------- */
let LM = null;
function afterRender() {
  if (LM) { try { LM.remove(); } catch (e) { /* gone */ } LM = null; }
  const host = $('#livemap'); if (!host || !window.L) return; const pts = window.MAP_PTS || [];
  const note = $('#livemapNote'); if (!pts.length) { host.hidden = true; return; }
  LM = L.map(host, { scrollWheelZoom: false });
  if (navigator.onLine !== false) L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(LM); else if (note) note.textContent = 'No internet: showing points without a street map.';
  const g = L.featureGroup(pts.slice(0, 600).map((p) => L.circleMarker([p.lat, p.lng], { radius: 8, color: '#fff', weight: 2, fillColor: p.c || '#0f8a8f', fillOpacity: 0.9 }).bindPopup(`<b>${esc(p.l)}</b><br>${p.lat}, ${p.lng}`))).addTo(LM);
  try { LM.fitBounds(g.getBounds().pad(0.2), { maxZoom: 15 }); } catch (e) { LM.setView([pts[0].lat, pts[0].lng], 10); }
  setTimeout(() => { if (LM) LM.invalidateSize(); }, 150);
}

/* ---------- search everything ---------- */
ACT.search = () => {
  modal({ title: '🔎 Search', cancel: 'Close', body: '<input name="q" placeholder="Search people, projects, tasks, forms, responses, library…" autocomplete="off" aria-label="Search everything"><div id="gsr" class="gsr"></div>', onInput: (v) => { const el = $('#gsr'); if (el) el.innerHTML = searchResults(String(v.q || '').trim().toLowerCase()); } });
  const i = $('#mform input[name=q]'); if (i) i.focus();
};
function searchResults(q) {
  if (q.length < 2) return '<div class="muted" style="padding:10px 0">Type at least two letters.</div>';
  const has = (...a) => a.join(' ').toLowerCase().includes(q); const out = []; const add = (icon, kind, title, sub, act, id) => out.push(`<div class="row li gsi" data-act="${act}" data-id="${esc(id)}" tabindex="0"><span class="gsk">${icon}</span><div class="sp"><b>${esc(title)}</b><div class="muted sm">${esc(kind)}${sub ? ' · ' + esc(sub) : ''}</div></div><span class="muted">›</span></div>`);
  const lead = can.seeAll();
  if (lead) { DB.members.filter((m) => has(m.name, m.phone, m.region, m.title)).slice(0, 6).forEach((m) => add('👤', 'Person', m.name, ROLES[m.role], 'gsOpen:member', m.id)); DB.projects.filter((p) => has(p.name, p.region, p.description)).slice(0, 5).forEach((p) => add('📁', 'Project', p.name, STATUS.project[p.status], 'gsOpen:project', p.id)); }
  DB.tasks.filter((t) => (lead || t.assigneeId === SESSION.id) && has(t.title, t.description, S.name(t.assigneeId))).slice(0, 6).forEach((t) => add('✅', 'Task', t.title, S.name(t.assigneeId), 'gsOpen:task', t.id));
  DB.forms.filter((f) => (lead || f.status === 'PUBLISHED') && has(f.name, f.description)).slice(0, 5).forEach((f) => add('📝', 'Form', f.name, STATUS.form[f.status], 'gsOpen:form', f.id));
  DB.submissions.filter((s) => s.status !== 'DRAFT' && (lead || s.memberId === SESSION.id) && (role() !== 'VIEWER' || s.status === 'APPROVED') && has(((S.form(s.formId) || {}).name || ''), S.name(s.memberId), searchText(s))).slice(0, 6).forEach((s) => add('📥', 'Response', (S.form(s.formId) || {}).name || 'Form', `${S.name(s.memberId)} · ${fdate(s.at)}`, 'gsOpen:sub', s.id));
  DB.library.filter((l) => has(l.title, l.body, l.category)).slice(0, 4).forEach((l) => add('📚', 'Library', l.title, l.category, 'gsOpen:lib', l.id));
  return out.join('') || '<div class="muted" style="padding:10px 0">Nothing found.</div>';
}
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-act^="gsOpen:"]'); if (!el) return; e.stopPropagation(); const kind = el.dataset.act.split(':')[1]; const id = el.dataset.id; closeModal();
  const go = { member: () => ACT.viewMember({ id }), project: () => ACT.viewProject({ id }), task: () => ACT.openTask({ id }), form: () => (S.form(id).status === 'PUBLISHED' && can.collect() ? ACT.previewForm({ id }) : ACT.previewForm({ id })), sub: () => ACT.openSub({ id }), lib: () => ACT.openLib({ id }) }[kind];
  if (go) setTimeout(go, 30);
}, true);
document.addEventListener('keydown', (e) => {
  if (!SESSION) return; const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') || (e.target && e.target.isContentEditable);
  if ((e.key === '/' && !typing && !modalOpen()) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); ACT.search(); }
});

/* ---------- workspace logo ---------- */
const orgLogo = () => (DB && DB.org && DB.org.logo) || LOGO_DATA;
document.addEventListener('change', async (e) => {
  const inp = e.target.closest && e.target.closest('[data-orglogo]'); if (!inp || !inp.files[0]) return; if (!guard(can.admin())) return;
  try { const url = await shrinkImage(inp.files[0], 160, 0.85); if (url.length > 60000) return toast('That logo is too large. Choose a simpler picture.', true); DB.org.logo = url; audit('Workspace logo changed', ''); commit(); render(); toast('Logo saved. It now appears on printed reports and certificates.'); } catch (err) { toast('Could not read that picture.', true); }
});
ACT.clearLogo = () => { if (!guard(can.admin())) return; delete DB.org.logo; commit(); render(); toast('Logo removed'); };

/* ---------- help ---------- */
VIEWS.help = () => {
  const r = role();
  const steps = { ADMIN: ['Open <b>Settings</b> and check the workspace name, then turn on <b>cloud sync</b> if your team uses several devices.', 'Add your people in <b>Team</b> (or import a CSV) and give each person a role.', 'Create a <b>project</b>, then build a <b>form</b> (or start from a template) and set it to <b>Published</b>.', 'Assign <b>tasks</b>, watch the <b>dashboard</b> and review responses in <b>Responses</b>.'],
    SUPERVISOR: ['Open <b>Responses</b> to review what your team sent. Approve, return for correction, or reject with a note.', 'Use the <b>Flagged</b> tab to see responses that finished too fast, have a weak GPS point or look duplicated.', 'Assign <b>tasks</b> and follow progress on the <b>dashboard</b> and in <b>Attendance</b>.'],
    AGENT: ['Tap <b>Check in</b> when you start work, and <b>Check out</b> when you finish.', 'Open <b>Collect</b>, choose a form and fill it in. No internet? Keep going: everything is saved on your phone.', 'Use <b>Save draft</b> if you are interrupted. Open <b>Tasks</b> to update your work and <b>Reports</b> to send updates or an expense claim.'],
    VIEWER: ['The <b>dashboard</b> shows approved results and project progress.', 'Open <b>Responses</b> or the <b>map</b> to look at approved data. You cannot change anything.'] };
  steps.MANAGER = steps.ADMIN;
  const faq = [['Does it work without internet?', 'Yes. Everything is saved on your device first. When you are online again, cloud sync sends and receives what changed.'], ['I forgot my PIN.', 'Ask your Admin or Manager to open your name in Team and choose Reset PIN.'], ['Why was my response flagged?', 'The app compares each response with simple rules: finished very fast, weak or hand-typed GPS, outside the country, or the same answers as an earlier response. A flag is a hint to look closer, not a verdict.'], ['Where are my photos?', 'Photos are shrunk to about 100 KB and saved with the response. Open a response to see them.'], ['How do I move to a new phone?', 'Turn on cloud sync and join with your code on the new phone. Or save a backup in Settings and restore it on the new phone.'], ['How do I change the language?', 'Tap the globe button on the sign-in screen or in Settings. English, French and Kinyarwanda are available for menus.']];
  return `<div class="grid g2"><div class="card"><h3>🚀 Get started as ${esc(ROLES[r])}</h3><ol class="helpsteps">${(steps[r] || steps.VIEWER).map((s) => `<li>${s}</li>`).join('')}</ol></div>
  <div class="card"><h3>⌨️ Handy shortcuts</h3><div class="list"><div class="row li"><kbd>/</kbd><span class="sp muted">Search everything</span></div><div class="row li"><kbd>Ctrl</kbd>+<kbd>K</kbd><span class="sp muted">Search everything</span></div><div class="row li"><kbd>Esc</kbd><span class="sp muted">Close a window (not a form you are filling)</span></div></div><p class="muted sm" style="margin-top:10px">The 🔎 button at the top does the same on a phone.</p></div></div>
  <div class="card mt"><h3>❓ Questions and answers</h3>${faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
  <div class="card mt"><h3>💬 Need help?</h3><p class="muted">EduSmart Consult LTD builds and supports FMIS. We can set up your workspace, build your forms and train your team.</p><div class="row wrap"><a class="btn p" href="mailto:info@edusmartconsult.rw?subject=FMIS%20support">✉️ info@edusmartconsult.rw</a><a class="btn" href="tel:+250782368555">📞 +250 782 368 555</a></div><p class="muted sm" style="margin-top:12px">FMIS version ${FMIS_VERSION}${window.FMIS_PLATFORM ? ' · ' + window.FMIS_PLATFORM : ''}</p></div>`;
};

/* ---------- dashboard: the today board goes above the charts for people who lead a team ---------- */
{
  const _dash = VIEWS.dashboard;
  VIEWS.dashboard = () => { let h = _dash(); if (can.seeAll()) { const i = h.indexOf('<div class="grid g21 mt">'); h = i >= 0 ? h.slice(0, i) + todayBoard() + h.slice(i) : h + todayBoard(); } return h; };
}

/* ---------- first steps card for new workspaces ---------- */
function setupCard() {
  if (!can.manageWork() || DB.demo) return '';
  const linked = !!(window.Cloud && Cloud.linked());
  const steps = [[DB.members.length > 1, '👥', 'Add your team', 'Add the people who will collect data.', 'go:team'], [DB.projects.length > 0, '📁', 'Create a project', 'Group your forms, tasks and people.', 'newProject'],
    [DB.forms.some((f) => f.status === 'PUBLISHED'), '📝', 'Publish a form', 'Start from a template or build your own.', 'templates'], [linked, '☁️', 'Turn on cloud sync', 'So the team sees each other\'s work (optional).', 'go:settings'],
    [DB.submissions.some((s) => s.status !== 'DRAFT'), '📥', 'Collect the first response', 'Fill the form once to try it.', 'go:forms']];
  const done = steps.filter((s) => s[0]).length; if (done >= steps.length - (linked ? 0 : 1) && done >= 4) return '';
  return `<div class="card mt setup"><div class="row wrap"><h3 class="sp" style="margin:0">🚀 Set up your workspace</h3><span class="pill info">${done} of ${steps.length} done</span></div>${bar(pct(done, steps.length))}<div class="grid g3 mt" style="gap:10px">${steps.map(([ok, ic, t, d, act]) => `<div class="setstep ${ok ? 'done' : ''}"><span class="ti">${ok ? '✅' : ic}</span><div class="sp"><b>${t}</b><div class="muted sm">${d}</div></div>${ok ? '' : `<button class="btn s p" data-act="${act.startsWith('go:') ? 'go' : act}" ${act.startsWith('go:') ? `data-r="${act.slice(3)}"` : ''}>Do it</button>`}</div>`).join('')}</div></div>`;
}
{
  const _dash2 = VIEWS.dashboard;
  VIEWS.dashboard = () => { let h = _dash2(); if (can.manageWork() && !DB.demo) { const c = setupCard(); if (c) { const i = h.indexOf('<div class="grid g4 mt">'); h = i >= 0 ? h.slice(0, i) + c + h.slice(i) : h + c; } } return h; };
}

/* ---------- a paper copy of a form, for the day the phones are not enough ---------- */
ACT.printBlank = ({ id }) => {
  const f = S.form(id); if (!f) return;
  const line = '<div style="border-bottom:1px solid #8aa0aa;height:24px;margin:4px 0 10px"></div>';
  const box = (o) => `<span style="display:inline-block;margin-right:18px">☐ ${esc(o)}</span>`;
  const q = (x, i, sub) => {
    const t = x.type; let a;
    if (t === 'note') return `<p class="muted"><i>${esc(x.label)}</i></p>`;
    if (t === 'choice' || t === 'multi') a = `<div style="margin:6px 0 12px">${(x.options || []).map(box).join('')}</div>`;
    else if (t === 'yesno') a = `<div style="margin:6px 0 12px">${box('Yes')}${box('No')}</div>`;
    else if (t === 'rating') a = `<div style="margin:6px 0 12px">${[1, 2, 3, 4, 5].map((n) => box(String(n))).join('')}</div>`;
    else if (t === 'longtext') a = line + line + line;
    else if (t === 'gps') a = '<div class="muted" style="margin:6px 0 12px">Latitude ____________ Longitude ____________</div>';
    else if (t === 'rwloc') a = '<div class="muted" style="margin:6px 0 12px">Province ____________ District ____________ Sector ____________</div>';
    else if (t === 'signature') a = '<div style="border:1px solid #8aa0aa;height:70px;margin:6px 0 12px;width:60%"></div>';
    else if (t === 'photo' || t === 'audio') a = `<div class="muted" style="margin:6px 0 12px">(${t === 'photo' ? 'attach or take a photo' : 'record on the phone'})</div>`;
    else a = line;
    return `<div style="break-inside:avoid"><b>${sub ? '' : (i + 1) + '. '}${esc(x.label)}${x.required ? ' *' : ''}</b>${x.min != null || x.max != null ? `<span class="muted"> (${x.min ?? ''} to ${x.max ?? ''})</span>` : ''}${a}</div>`;
  };
  let n = 0; const body = f.fields.map((x) => {
    if (x.type === 'repeat') { n++; return `<h2>${n}. ${esc(x.label)} (repeat for each)</h2>${(x.fields || []).map((y) => q(y, 0, true)).join('')}`; }
    const h = q(x, n, false); if (x.type !== 'note') n++; return h;
  }).join('');
  printDoc(`${f.name.replace(/[^\w]+/g, '-')}-paper.pdf`, f.name, `<p class="muted">${esc(f.description || '')}</p><p>Date: ______________ &nbsp; Collected by: ______________________</p>${body}`);
};
