/* ===== FMIS views, part 6: Excel with photos, custom charts (Insights), alerts, fingerprint and face unlock, open API settings ===== */
'use strict';
Object.assign(TR.fr, { leave: 'Congés', equipment: 'Matériel', insights: 'Analyses', help: 'Aide' });
Object.assign(TR.rw, { leave: 'Ikiruhuko', equipment: 'Ibikoresho', insights: 'Isesengura', help: 'Ubufasha' });

/* ---------- after sign-in and after every sync ---------- */
function afterLogin() { try { ensureRecurring(); } catch (e) { /* ignore */ } setTimeout(() => { try { checkAlerts(true); } catch (e) { /* ignore */ } }, 1500); }
function afterSync() { try { ensureRecurring(); checkAlerts(); } catch (e) { /* ignore */ } }

/* ---------- Excel export with the photos inside ---------- */
const xlsxValue = (x, v) => { if (v == null) return ''; if (x.type === 'number' || x.type === 'decimal' || x.type === 'calc') return Number.isFinite(+v) ? +v : String(v); const s = subValue(x, v); return s === '—' ? '' : s; };
ACT.exportXlsx = async ({ id }) => {
  const f = S.form(id); if (!f) return; toast('Building the Excel file…');
  try {
    const subs = S.subsOfForm(id).filter((s) => s.status !== 'DRAFT' && inScope(s.memberId) && (role() !== 'VIEWER' || s.status === 'APPROVED')).sort((a, b) => a.at - b.at);
    const plain = f.fields.filter((x) => x.type !== 'note' && x.type !== 'repeat'); const textCols = plain.filter((x) => !isMedia(x.type)), picCols = plain.filter((x) => x.type === 'photo' || x.type === 'signature');
    const rows = [['Response ID', 'Collected by', 'Date', 'Status', 'Time taken (s)', ...textCols.map((x) => x.label), ...picCols.map((x) => x.label), 'Latitude', 'Longitude', 'Review note']]; const images = [];
    subs.forEach((s) => { const r = rows.length; rows.push([s.id, S.name(s.memberId), fdt(s.at), STATUS.submission[s.status] || s.status, s.secs == null ? '' : s.secs, ...textCols.map((x) => xlsxValue(x, s.values[x.id])), ...picCols.map(() => ''), s.gps ? s.gps.lat : '', s.gps ? s.gps.lng : '', (s.review && s.review.note) || '']);
      picCols.forEach((x, k) => { const u = s.values[x.id]; if (u && /^data:image\/(jpeg|png)/.test(u)) images.push({ r, c: 5 + textCols.length + k, url: u }); }); });
    const sheets = [{ name: 'Responses', rows, images, widths: [14, 20, 18, 12, 10, ...textCols.map(() => 22), ...picCols.map(() => 24), 11, 11, 30] }];
    f.fields.filter((x) => x.type === 'repeat').forEach((rp) => {
      const sub = (rp.fields || []).filter((y) => y.type !== 'note'); const sText = sub.filter((y) => !isMedia(y.type)), sPic = sub.filter((y) => y.type === 'photo' || y.type === 'signature'); const rr = [['Response ID', 'Collected by', 'Entry', ...sText.map((y) => y.label), ...sPic.map((y) => y.label)]]; const im = [];
      subs.forEach((s) => (s.values[rp.id] || []).forEach((inst, i) => { const r = rr.length; rr.push([s.id, S.name(s.memberId), i + 1, ...sText.map((y) => xlsxValue(y, inst[y.id])), ...sPic.map(() => '')]); sPic.forEach((y, k) => { const u = inst[y.id]; if (u && /^data:image\/(jpeg|png)/.test(u)) im.push({ r, c: 3 + sText.length + k, url: u }); }); }));
      sheets.push({ name: rp.label, rows: rr, images: im, widths: [14, 20, 8, ...sText.map(() => 22), ...sPic.map(() => 24)] });
    });
    const bytes = await XLSX.build(sheets); await exportBinary(`${f.name.replace(/[^\w]+/g, '-')}-responses.xlsx`, bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast(`Exported ${subs.length} response${subs.length === 1 ? '' : 's'} with ${images.length} picture${images.length === 1 ? '' : 's'}`);
  } catch (e) { console.error(e); toast('Could not build the Excel file: ' + (e.message || e), true); }
};

/* ---------- Insights: charts you build yourself ---------- */
Charts.line = (data, color = 'var(--teal)', h = 200) => {
  const w = 560, pad = { l: 34, r: 12, t: 12, b: 26 }; const max = Math.max(1, ...data.map((d) => d.v)); const nice = Math.pow(10, Math.floor(Math.log10(max))); const top = Math.ceil(max / nice) * nice; const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b; const n = Math.max(1, data.length - 1);
  const X = (i) => pad.l + (data.length === 1 ? iw / 2 : (iw * i) / n), Y = (v) => pad.t + ih - (ih * v) / top; let g = '';
  for (let i = 0; i <= 4; i++) { const y = pad.t + ih - (ih * i) / 4; g += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" class="gl"/><text x="${pad.l - 6}" y="${y + 4}" class="ax" text-anchor="end">${Math.round((top * i) / 4)}</text>`; }
  const pts = data.map((d, i) => `${X(i)},${Y(d.v)}`).join(' '); const step = Math.max(1, Math.ceil(data.length / 8));
  g += `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` + `<polygon points="${pad.l},${pad.t + ih} ${pts} ${X(data.length - 1)},${pad.t + ih}" fill="${color}" fill-opacity=".12"/>`;
  data.forEach((d, i) => { g += `<circle cx="${X(i)}" cy="${Y(d.v)}" r="3.5" fill="${color}"><title>${esc(d.l)}: ${d.v}</title></circle>`; if (i % step === 0) g += `<text x="${X(i)}" y="${h - 8}" class="ax" text-anchor="middle">${esc(String(d.l).slice(0, 8))}</text>`; });
  return `<svg viewBox="0 0 ${w} ${h}" class="chart" role="img">${g}</svg>`;
};
const PALETTE = ['#0f8a8f', '#f5a623', '#2f7fd1', '#1a9f6e', '#d64545', '#8e5bd6', '#e0568a', '#7a8b94'];
const CH_SOURCES = { RESP: 'Responses to forms', TASKS: 'Tasks', ATT: 'Check-ins', EXP: 'Expense claims', LEAVE: 'Leave' };
const CH_GROUPS = { RESP: [['q', 'Answers to a question'], ['day', 'Day'], ['week', 'Week'], ['member', 'Person'], ['region', 'Region'], ['status', 'Review status'], ['form', 'Form']], TASKS: [['status', 'Status'], ['member', 'Person'], ['project', 'Project'], ['priority', 'Priority']], ATT: [['member', 'Person'], ['day', 'Day']], EXP: [['category', 'Category'], ['member', 'Person'], ['day', 'Day'], ['decision', 'Decision']], LEAVE: [['member', 'Person'], ['type', 'Type'], ['status', 'Status']] };
const dayLabel = (ts) => fdate(ts, { day: 'numeric', month: 'short' }).replace(/ \d{4}$/, '');
function chartData(c) {
  const since = c.days ? Date.now() - c.days * DAY : 0; const recs = []; const regionOf = (id) => (S.member(id) || {}).region || 'Unassigned';
  if (c.source === 'RESP') {
    const f = c.formId ? S.form(c.formId) : null; const x = f && c.qid ? f.fields.find((y) => y.id === c.qid) : null; const vx = f && c.vid ? f.fields.find((y) => y.id === c.vid) : null;
    DB.submissions.filter((s) => s.status !== 'DRAFT' && inScope(s.memberId) && (role() !== 'VIEWER' || s.status === 'APPROVED') && s.at >= since && (!c.formId || s.formId === c.formId) && (c.status === 'ALL' || (c.status === 'APPROVED' ? s.status === 'APPROVED' : s.status !== 'REJECTED'))).forEach((s) => {
      const base = { at: s.at, member: s.memberId, region: regionOf(s.memberId), status: STATUS.submission[s.status], form: (S.form(s.formId) || {}).name || 'Form', val: vx && typeof s.values[vx.id] === 'number' ? s.values[vx.id] : null };
      if (c.group === 'q' && x) { let v = s.values[x.id]; if (v == null) return; (Array.isArray(v) ? v : [v]).forEach((it) => { let k = x.type === 'yesno' ? (it ? 'Yes' : 'No') : x.type === 'rwloc' ? it.district || it.sector : typeof it === 'object' ? JSON.stringify(it) : String(it); if (/^Other(: |$)/.test(k)) k = 'Other'; recs.push({ ...base, key: k }); }); } else recs.push(base);
    });
  } else if (c.source === 'TASKS') DB.tasks.filter((t) => inScope(t.assigneeId) && (t.createdAt || 0) >= since).forEach((t) => recs.push({ at: t.createdAt, key: c.group === 'status' ? STATUS.task[t.status] : c.group === 'member' ? S.name(t.assigneeId) : c.group === 'project' ? (S.project(t.projectId) || { name: 'No project' }).name : PRIORITY[t.priority || 'NORMAL'] }));
  else if (c.source === 'ATT') DB.checkins.filter((k) => k.type === 'IN' && inScope(k.memberId) && k.at >= since).forEach((k) => recs.push({ at: k.at, member: k.memberId, key: S.name(k.memberId) }));
  else if (c.source === 'EXP') DB.reports.filter((r) => r.type === 'EXPENSE' && inScope(r.memberId) && r.at >= since).forEach((r) => recs.push({ at: r.at, member: r.memberId, val: +r.amount || 0, key: c.group === 'category' ? r.category || 'Other' : c.group === 'member' ? S.name(r.memberId) : (r.review && r.review.decision && DECISION[r.review.decision] ? DECISION[r.review.decision][0] : 'Waiting') }));
  else if (c.source === 'LEAVE') DB.leaves.filter((l) => inScope(l.memberId) && l.from >= since).forEach((l) => recs.push({ at: l.from, member: l.memberId, val: +l.days || 0, key: c.group === 'member' ? S.name(l.memberId) : c.group === 'type' ? LEAVE_TYPES[l.type] || l.type : (LEAVE_PILL[l.status] || [l.status])[0] }));
  const measure = c.source === 'EXP' || c.source === 'LEAVE' ? 'SUM' : c.measure; const agg = (list) => (measure === 'SUM' ? list.reduce((a, r) => a + (r.val || 0), 0) : measure === 'AVG' ? (list.filter((r) => r.val != null).length ? list.reduce((a, r) => a + (r.val || 0), 0) / list.filter((r) => r.val != null).length : 0) : list.length);
  const round1 = (n) => Math.round(n * 10) / 10;
  if (c.group === 'day' || c.group === 'week') {
    const n = c.days || 30; const buckets = []; const step = c.group === 'week' ? 7 : 1; const end = dayStart(Date.now());
    for (let d = end - (c.group === 'week' ? Math.min(n, 180) - 1 : Math.min(n, 90) - 1) * DAY; d <= end; d += step * DAY) buckets.push({ d, l: dayLabel(d), list: [] });
    recs.forEach((r) => { const b = [...buckets].reverse().find((x) => x.d <= r.at); if (b) b.list.push(r); }); return buckets.map((b) => ({ l: b.l, v: round1(agg(b.list)) }));
  }
  const groups = {}; recs.forEach((r) => { const k = c.group === 'member' && c.source !== 'TASKS' ? S.name(r.member) : c.group === 'region' ? r.region : c.group === 'status' && c.source === 'RESP' ? r.status : c.group === 'form' ? r.form : r.key; if (k == null || k === '') return; (groups[k] = groups[k] || []).push(r); });
  return Object.entries(groups).map(([l, list]) => ({ l, v: round1(agg(list)) })).sort((a, b) => b.v - a.v).slice(0, 12);
}
function chartHtml(c) {
  let data = []; try { data = chartData(c); } catch (e) { return empty('⚠️', 'This chart could not be drawn', esc(e.message)); }
  if (!data.length || data.every((d) => !d.v)) return empty('📈', 'No data for this chart yet');
  const col = data.map((d, i) => ({ ...d, c: PALETTE[i % PALETTE.length] }));
  return c.type === 'LINE' ? Charts.line(data) : c.type === 'DONUT' ? Charts.donut(col, String(col.reduce((a, d) => a + d.v, 0)), c.measure === 'AVG' ? 'average' : 'total') : c.type === 'HBAR' ? Charts.hbars(col) : Charts.bars(col);
}
const chartStore = (shared) => (shared ? (DB.org.charts = DB.org.charts || []) : (DB.prefs.charts = DB.prefs.charts || []));
const chartCard = (c, shared) => `<div class="card chartcard"><div class="row"><h3 class="sp" style="margin:0">${esc(c.title)}</h3><span class="pill">${esc(CH_SOURCES[c.source] || '')}</span>${(shared ? can.admin() : role() !== 'VIEWER') ? `<button class="iconbtn" style="width:32px;height:32px" data-act="chartPin" data-id="${esc(c.id)}" data-sh="${shared ? 1 : 0}" title="${c.pin ? 'Unpin from the dashboard' : 'Pin to the dashboard'}" aria-label="Pin">${c.pin ? '📌' : '📍'}</button><button class="iconbtn" style="width:32px;height:32px" data-act="chartDel" data-id="${esc(c.id)}" data-sh="${shared ? 1 : 0}" title="Delete" aria-label="Delete chart">✕</button>` : ''}</div><div class="muted sm" style="margin:2px 0 8px">${esc(chartSummary(c))}</div>${chartHtml(c)}</div>`;
function chartSummary(c) { const f = c.formId ? S.form(c.formId) : null; return [f ? f.name : (c.source === 'RESP' ? 'All forms' : ''), c.days ? `last ${c.days} days` : 'all time', c.source === 'RESP' ? ({ VALID: 'excluding rejected', APPROVED: 'approved only', ALL: 'every status' }[c.status] || '') : ''].filter(Boolean).join(' · '); }
VIEWS.insights = () => {
  const shared = DB.org.charts || [], mine = DB.prefs.charts || [];
  return `<div class="bar row wrap"><span class="muted sm">Build your own charts from responses, tasks, check-ins, expenses and leave. Pin the ones you want on the dashboard.</span><span class="sp"></span>${role() !== 'VIEWER' ? '<button class="btn p" data-act="newChart">＋ New chart</button>' : ''}</div>
  ${shared.length ? `<h4 class="mt">Shared charts</h4><div class="grid g2">${shared.map((c) => chartCard(c, true)).join('')}</div>` : ''}${mine.length ? `<h4 class="mt">My charts (only on this device)</h4><div class="grid g2">${mine.map((c) => chartCard(c, false)).join('')}</div>` : ''}${!shared.length && !mine.length ? `<div class="mt">${empty('📈', 'No charts yet', role() !== 'VIEWER' ? 'Press New chart and choose what to count.' : '')}</div>` : ''}`;
};
ACT.newChart = () => {
  if (role() === 'VIEWER') return;
  const fOpts = [['', 'All forms'], ...DB.forms.map((f) => [f.id, f.name])];
  modal({ title: '📈 New chart', wide: true, submit: 'Save chart', body: `${F([{ name: 'title', label: 'Title', required: true, full: true, placeholder: 'e.g. Water sources by district' }, { name: 'source', label: 'What to chart', options: options(CH_SOURCES), value: 'RESP' }, { name: 'formId', label: 'Form', options: fOpts, value: '' }, { name: 'group', label: 'Group by', options: CH_GROUPS.RESP, value: 'q' }, { name: 'qid', label: 'Question', options: [['', '—']], value: '' }, { name: 'measure', label: 'Measure', options: [['COUNT', 'Number of responses'], ['SUM', 'Total of a number question'], ['AVG', 'Average of a number question']], value: 'COUNT' }, { name: 'vid', label: 'Number question', options: [['', '—']], value: '' }, { name: 'type', label: 'Chart', options: [['BAR', 'Columns'], ['HBAR', 'Bars'], ['DONUT', 'Ring'], ['LINE', 'Line']], value: 'BAR' }, { name: 'days', label: 'Period', options: [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['0', 'All time']], value: '30' }, { name: 'status', label: 'Responses to include', options: [['VALID', 'All except rejected'], ['APPROVED', 'Approved only'], ['ALL', 'Every status']], value: 'VALID' }])}${can.admin() ? '<label class="chkl" style="margin-top:10px"><input type="checkbox" name="shared" checked> Share with the whole team</label>' : ''}<label class="chkl" style="margin-top:10px"><input type="checkbox" name="pin"> Pin to the dashboard</label><div id="chartPreview" class="mt"></div>`,
    onInput: (v, form) => {
      const set = (name, opts, cur) => { const el = form.querySelector(`[name=${name}]`); if (!el) return; const had = el.value; el.innerHTML = opts.map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join(''); el.value = opts.some(([k]) => k === (cur !== undefined ? cur : had)) ? (cur !== undefined ? cur : had) : opts[0][0]; };
      const groups = CH_GROUPS[v.source] || CH_GROUPS.RESP; if (![...form.querySelector('[name=group]').options].every((o, i) => groups[i] && groups[i][0] === o.value) || form.querySelector('[name=group]').options.length !== groups.length) set('group', groups, undefined);
      const f = v.formId ? S.form(v.formId) : null; const qOpts = f ? f.fields.filter((x) => ['choice', 'multi', 'yesno', 'rating', 'rwloc', 'text'].includes(x.type) && x.type !== 'text').map((x) => [x.id, x.label]) : []; const nOpts = f ? f.fields.filter((x) => ['number', 'decimal', 'calc', 'rating'].includes(x.type)).map((x) => [x.id, x.label]) : [];
      const cur = { q: form.querySelector('[name=qid]').value, v: form.querySelector('[name=vid]').value }; if (form.querySelector('[name=qid]').options.length !== (qOpts.length || 1) || ![...form.querySelector('[name=qid]').options].every((o, i) => (qOpts[i] || ['', '—'])[0] === o.value)) set('qid', qOpts.length ? qOpts : [['', 'Choose a form first']], cur.q);
      if (form.querySelector('[name=vid]').options.length !== (nOpts.length || 1) || ![...form.querySelector('[name=vid]').options].every((o, i) => (nOpts[i] || ['', '—'])[0] === o.value)) set('vid', nOpts.length ? nOpts : [['', 'Choose a form first']], cur.v);
      const pv = $('#chartPreview'); if (pv) { const c = { ...v, days: +v.days, pin: false }; pv.innerHTML = `<h4>Preview</h4>${chartHtml(c)}`; }
    },
    onSubmit: (v) => {
      if (v.source === 'RESP' && v.group === 'q' && !v.qid) { toast('Choose a form and a question to group by.', true); return false; } if (v.source === 'RESP' && v.measure !== 'COUNT' && !v.vid) { toast('Choose the number question to add up or average.', true); return false; }
      const c = { id: uid(), title: v.title.trim(), source: v.source, formId: v.formId || '', group: v.group, qid: v.qid || '', measure: v.measure, vid: v.vid || '', type: v.type, days: +v.days, status: v.status, pin: !!v.pin }; const shared = can.admin() && !!v.shared; chartStore(shared).push(c); audit('Chart created', c.title); commit(); render(); toast('Chart saved');
    } });
};
ACT.chartPin = ({ id, sh }) => { const list = chartStore(sh === '1'); const c = list.find((x) => x.id === id); if (!c) return; c.pin = !c.pin; commit(); render(); toast(c.pin ? 'Pinned to the dashboard' : 'Unpinned'); };
ACT.chartDel = ({ id, sh }) => { const shared = sh === '1'; const list = chartStore(shared); const c = list.find((x) => x.id === id); if (!c) return; confirmBox(`Delete the chart <b>${esc(c.title)}</b>?`, () => { if (shared) DB.org.charts = list.filter((x) => x.id !== id); else DB.prefs.charts = list.filter((x) => x.id !== id); commit(); render(); }, 'Delete', true); };
{
  const _d = VIEWS.dashboard;
  VIEWS.dashboard = () => { let h = _d(); if (role() === 'AGENT') return h; const pinned = [...(DB.org.charts || []).filter((c) => c.pin).map((c) => chartCard(c, true)), ...(DB.prefs.charts || []).filter((c) => c.pin).map((c) => chartCard(c, false))]; return pinned.length ? h + `<h4 class="mt">📌 Pinned charts</h4><div class="grid g2">${pinned.join('')}</div>` : h; };
}

/* ---------- alerts on this device ---------- */
const alertsCfg = () => (DB.prefs.alerts = DB.prefs.alerts || { on: false, since: Date.now() });
const alertsAvailable = () => !!(window.FmisNative && window.FmisNative.notify) || 'Notification' in window;
async function askNotifyPermission() {
  if (window.api && window.api.askNotify) return window.api.askNotify();
  if (!('Notification' in window)) return false; if (Notification.permission === 'granted') return true; if (Notification.permission === 'denied') return false;
  try { return (await Notification.requestPermission()) === 'granted'; } catch (e) { return false; }
}
async function showAlert(title, body) {
  if (window.api && window.api.notify) { window.api.notify(title, body); return; }
  try { const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration()); if (reg && reg.showNotification && Notification.permission === 'granted') { reg.showNotification(title, { body, icon: 'assets/logo-192.png', tag: 'fmis' }); return; } } catch (e) { /* use the plain way */ }
  try { if (Notification.permission === 'granted') new Notification(title, { body, icon: 'assets/logo-192.png', tag: 'fmis' }); } catch (e) { /* not allowed here */ }
}
function alertItems(since) {
  const me = SESSION.id; const out = []; const lead = can.review();
  DB.tasks.filter((t) => t.assigneeId === me && t.createdBy !== me && (t.createdAt || 0) > since).forEach((t) => out.push(['New task', t.title]));
  DB.submissions.filter((s) => s.memberId === me && s.review && s.review.by !== me && (s.review.at || 0) > since).forEach((s) => out.push(['Response ' + (STATUS.submission[s.status] || '').toLowerCase(), (S.form(s.formId) || {}).name || 'Form']));
  DB.leaves.filter((l) => l.memberId === me && l.review && (l.review.at || 0) > since).forEach((l) => out.push(['Leave ' + (l.status === 'APPROVED' ? 'approved' : 'declined'), leaveLine(l)]));
  DB.reports.filter((r) => r.type === 'EXPENSE' && r.memberId === me && r.review && (r.review.at || 0) > since).forEach((r) => out.push(['Expense decided', `${num(r.amount)} RWF: ${(DECISION[r.review.decision] || [''])[0]}`]));
  const threads = new Set(threadsFor().map((t) => t.id)); DB.messages.filter((m) => m.from !== me && m.at > since && threads.has(m.thread)).slice(-5).forEach((m) => out.push([S.name(m.from), m.text.slice(0, 80)]));
  if (lead) { const n = DB.submissions.filter((s) => s.status === 'SUBMITTED' && inScope(s.memberId) && s.at > since).length; if (n) out.push(['Waiting for review', `${n} new response${n > 1 ? 's' : ''}`]); const lv = DB.leaves.filter((l) => l.status === 'PENDING' && l.memberId !== me && inScope(l.memberId) && l.at > since).length; if (lv) out.push(['Leave request', `${lv} new request${lv > 1 ? 's' : ''}`]); }
  return out;
}
function checkAlerts(onLogin) {
  if (!SESSION) return; const cfg = alertsCfg(); if (!cfg.on) return; const since = cfg.since || Date.now(); const items = alertItems(since); cfg.since = Date.now(); Store.save(DB); if (!items.length || onLogin === true && false) return;
  const title = items.length === 1 ? items[0][0] : `${items.length} new things in FMIS`; const body = items.length === 1 ? items[0][1] : items.slice(0, 4).map((x) => x[0] + ': ' + x[1]).join('\n');
  if (!document.hidden) { toast(title + (items.length === 1 ? ': ' + items[0][1] : '')); return; } showAlert(title, body);
}
ACT.alertsToggle = async () => {
  const cfg = alertsCfg(); if (cfg.on) { cfg.on = false; Store.save(DB); render(); return toast('Alerts are off on this device'); }
  if (!alertsAvailable()) return toast('This device cannot show alerts.', true); const ok = await askNotifyPermission(); if (!ok) return toast('Allow notifications for FMIS in the device settings, then try again.', true);
  cfg.on = true; cfg.since = Date.now(); Store.save(DB); render(); toast('Alerts are on'); showAlert('FMIS alerts are on', 'You will be told about new tasks, decisions and messages.');
};

/* ---------- fingerprint or face unlock ---------- */
let BIO_OK = false;
async function bioAvailable() {
  if (window.api && window.api.biometricAvailable) { try { return !!(await window.api.biometricAvailable()); } catch (e) { return false; } }
  try { return !!(window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; }
}
setTimeout(() => { bioAvailable().then((ok) => { BIO_OK = ok; }); }, 300);
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))), unb64u = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const bioCfg = () => (DB.prefs.bio = DB.prefs.bio || {});
async function bioAsk(u, enrol) {
  if (window.api && window.api.biometric) return !!(await window.api.biometric(enrol ? 'Turn on unlock for ' + u.name : 'Unlock FMIS'));
  const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
  if (enrol) { const cred = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'FMIS' }, user: { id: new TextEncoder().encode(u.id), name: u.name, displayName: u.name }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }, timeout: 60000 } }); if (!cred) return false; bioCfg()[u.id] = { cred: b64u(cred.rawId) }; return true; }
  const c = bioCfg()[u.id]; if (!c || !c.cred) return false; const got = await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: unb64u(c.cred) }], userVerification: 'required', timeout: 60000 } }); return !!got;
}
const bioOn = (id) => !!(DB && DB.prefs && DB.prefs.bio && DB.prefs.bio[id]);
function bioButton(u) { return BIO_OK && bioOn(u.id) ? '<div class="c" style="margin-top:14px"><button type="button" class="btn p" data-act="bioLogin">👆 Use fingerprint or face</button></div>' : ''; }
ACT.bioLogin = async () => { const u = PICK; if (!u || SESSION) return; try { if (await bioAsk(u, false)) completeLogin(u); else toast('Not recognised. Use your PIN.', true); } catch (e) { toast('Not recognised. Use your PIN.', true); } };
function bioAuto(id) { if (BIO_OK && bioOn(id)) setTimeout(() => { if (PICK && !SESSION && PICK.id === id) ACT.bioLogin(); }, 400); }   // offer the fingerprint as soon as the person is chosen
ACT.bioToggle = async () => {
  const u = SESSION; if (bioOn(u.id)) { delete bioCfg()[u.id]; Store.save(DB); render(); return toast('Fingerprint unlock is off'); }
  try { if (await bioAsk(u, true)) { if (!bioOn(u.id)) bioCfg()[u.id] = { native: true }; Store.save(DB); render(); toast('You can now sign in with your fingerprint or face'); } else toast('That did not work. Set up a fingerprint or face on this device first.', true); } catch (e) { toast('That did not work. Set up a fingerprint or face on this device first.', true); }
};
function deviceCard() {
  const cfg = alertsCfg(); const bio = BIO_OK;
  return `<div class="card mt"><h3>📱 This device</h3><div class="list"><div class="row li"><div class="sp"><b>Alerts</b><div class="muted sm">New tasks, decisions and messages show up as notifications while FMIS is open or in the background.</div></div><button class="btn s ${cfg.on ? 'p' : ''}" data-act="alertsToggle">${cfg.on ? 'On' : 'Turn on'}</button></div>
    ${bio ? `<div class="row li"><div class="sp"><b>Fingerprint or face unlock</b><div class="muted sm">Sign in on this device without typing your PIN. Your PIN always still works.</div></div><button class="btn s ${bioOn(SESSION.id) ? 'p' : ''}" data-act="bioToggle">${bioOn(SESSION.id) ? 'On' : 'Turn on'}</button></div>` : ''}</div></div>`;
}
{ const _p = VIEWS.profile; VIEWS.profile = () => { const h = _p(); const i = h.lastIndexOf('<div class="card mt"><button class="btn r wide" data-act="signout">'); return i >= 0 ? h.slice(0, i) + deviceCard() + h.slice(i) : h + deviceCard(); }; }

/* ---------- open API and webhook settings (Admin) ---------- */
function apiCard() {
  if (!window.Cloud || !Cloud.linked() || !can.admin()) return '';
  return `<div class="card mt" id="apiCard"><h3>🔌 Open API and webhooks</h3><p class="muted">Let other systems (Power BI, Excel, a ministry platform) read your data, or be told when a response is sent. Read only, and no PINs or ID numbers are ever shared.</p><div id="apiBox" class="muted sm">Loading…</div><p class="muted sm" style="margin-top:10px"><a href="https://www.edusmartconsult.rw/fmis-api.html" target="_blank" rel="noopener">Read the API guide</a></p></div>`;
}
{ const _s2 = VIEWS.settings; VIEWS.settings = () => _s2() + apiCard(); }
async function loadApiBox() {
  const box = $('#apiBox'); if (!box || !(window.Cloud && Cloud.linked())) return; const wid = DB.cloud.workspaceId;
  try {
    const [k, w] = await Promise.all([Cloud.call('GET', `/workspaces/${wid}/api-keys`), Cloud.call('GET', `/workspaces/${wid}/webhook`)]); if (!$('#apiBox')) return;
    if (!k.ok) { box.textContent = k.message || 'Could not load.'; return; }
    box.innerHTML = `<div class="list">${k.keys.map((x) => `<div class="row li"><div class="sp"><b>${esc(x.name)}</b><div class="muted sm">${esc(x.prefix)}… · made ${fdate(new Date(x.created_at).getTime())}${x.last_used_at ? ' · used ' + ago(new Date(x.last_used_at).getTime()) : ' · never used'}</div></div><button class="btn s r" data-act="apiRevoke" data-id="${esc(x.id)}">Revoke</button></div>`).join('') || '<div class="muted sm">No API keys yet.</div>'}</div><div class="mt"><button class="btn p" data-act="apiNewKey">＋ New API key</button></div>
      <h4 style="margin-top:16px">Webhook</h4>${w.webhook ? `<div class="row li"><div class="sp"><b style="word-break:break-all">${esc(w.webhook.url)}</b><div class="muted sm">${w.webhook.enabled ? 'On' : 'Off'}${w.webhook.last_status ? ' · last answer: ' + esc(w.webhook.last_status) : ''}</div></div></div><div class="row wrap" style="gap:8px;margin-top:8px"><button class="btn s" data-act="apiWebhook">Change</button><button class="btn s" data-act="apiWebhookTest">Send a test</button><button class="btn s r" data-act="apiWebhookRemove">Remove</button></div>` : '<div class="muted sm">No webhook set.</div><div class="mt"><button class="btn" data-act="apiWebhook">＋ Set a webhook address</button></div>'}`;
  } catch (e) { box.textContent = 'Could not reach the server.'; }
}
ACT.apiNewKey = () => modal({ title: '🔑 New API key', submit: 'Create key', body: F([{ name: 'name', label: 'Name of the key', required: true, full: true, placeholder: 'e.g. Power BI' }]), onSubmit: async (v) => {
  const j = await Cloud.call('POST', `/workspaces/${DB.cloud.workspaceId}/api-keys`, { name: v.name }); if (!j.ok) { toast(j.message || 'Could not make the key.', true); return false; }
  setTimeout(() => { modal({ title: '🔑 Copy your key now', cancel: 'Close', submit: 'Copy key', body: `<p class="muted">This key is shown only once. Anyone who has it can read your data, so keep it private.</p><div class="alert"><span>🔑</span><span style="word-break:break-all;font-family:monospace">${esc(j.key)}</span></div><p class="muted sm">Address: <b>${esc(Cloud.apiBase())}/v1/api/fms/</b> &nbsp; Header: <b>Authorization: Bearer ${esc(j.key.slice(0, 11))}…</b></p>`, onSubmit: () => { try { navigator.clipboard.writeText(j.key); toast('Key copied'); } catch (e) { toast('Select the key and copy it by hand.'); } return false; } }); }, 60); render();
} });
ACT.apiRevoke = ({ id }) => confirmBox('Revoke this key? Anything using it stops working at once.', async () => { const j = await Cloud.call('POST', `/workspaces/${DB.cloud.workspaceId}/api-keys/${id}/revoke`, {}); toast(j.ok ? 'Key revoked' : j.message || 'Could not revoke.', !j.ok); render(); }, 'Revoke', true);
ACT.apiWebhook = () => modal({ title: '🔔 Webhook', submit: 'Save', body: F([{ name: 'url', label: 'Address (must start with https://)', required: true, full: true, placeholder: 'https://example.org/fmis-hook' }]) + '<p class="muted sm" style="margin-top:8px">FMIS sends a signed message each time a response is sent, approved, returned or rejected. The message carries an X-FMIS-Signature header you can check with the secret.</p>', onSubmit: async (v) => {
  const j = await Cloud.call('POST', `/workspaces/${DB.cloud.workspaceId}/webhook`, { url: v.url.trim() }); if (!j.ok) { toast(j.message || 'Could not save.', true); return false; }
  if (j.secret) setTimeout(() => modal({ title: '🔐 Copy the signing secret', cancel: 'Close', submit: 'Copy secret', body: `<p class="muted">Use this to check that a message really came from FMIS. It is shown only once.</p><div class="alert"><span>🔐</span><span style="word-break:break-all;font-family:monospace">${esc(j.secret)}</span></div>`, onSubmit: () => { try { navigator.clipboard.writeText(j.secret); toast('Secret copied'); } catch (e) { /* by hand */ } return false; } }), 60); render();
} });
ACT.apiWebhookTest = async () => { const j = await Cloud.call('POST', `/workspaces/${DB.cloud.workspaceId}/webhook/test`, {}); toast(j.delivered ? 'The test message was delivered' : 'The other side did not answer with a success status', !j.delivered); render(); };
ACT.apiWebhookRemove = () => confirmBox('Remove the webhook?', async () => { await Cloud.call('POST', `/workspaces/${DB.cloud.workspaceId}/webhook`, { remove: true }); render(); }, 'Remove', true);
{ const _ar = afterRender; afterRender = function () { _ar(); if (ROUTE === 'settings') loadApiBox(); }; }
