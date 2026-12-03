/* ===== FMIS views, part 5: supervisor teams, leave and absence, equipment and stock, recurring tasks, work sites (check-in area), field rules ===== */
'use strict';

/* ---------- small helpers ---------- */
const seenMap = () => (DB.prefs.seen = DB.prefs.seen || {});            // "I have looked at this" lives on this device only (a synced flag would be refused by the server for agents)
const addDays = (ts, n) => ts + n * DAY;
function addMonth(ts) { const d = new Date(ts); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return d.getTime(); }
const ymd = (ts) => toInputDate(ts).replace(/-/g, '');
const metres = (a, b) => { const R = 6371000, rad = (x) => (x * Math.PI) / 180; const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng); const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

/* ---------- leave and absence ---------- */
const LEAVE_TYPES = { ANNUAL: 'Annual leave', SICK: 'Sick leave', PERMISSION: 'Permission (a day or less)', TRAVEL: 'Day off after a mission', OTHER: 'Other' };
const LEAVE_PILL = { PENDING: ['Waiting', 'info'], APPROVED: ['Approved', 'ok'], REJECTED: ['Declined', 'bad'], WITHDRAWN: ['Withdrawn', ''] };
const leaveDays = (from, to) => Math.max(1, Math.round((dayStart(to) - dayStart(from)) / DAY) + 1);
const onLeave = (mid, ts = Date.now()) => DB.leaves.some((l) => l.memberId === mid && l.status === 'APPROVED' && dayStart(l.from) <= dayStart(ts) && dayStart(ts) <= dayStart(l.to));
const leaveAllowance = () => +(DB.org.leaveDays || 21);
const leaveUsed = (mid, year = new Date().getFullYear()) => DB.leaves.filter((l) => l.memberId === mid && l.status === 'APPROVED' && l.type === 'ANNUAL' && new Date(l.from).getFullYear() === year).reduce((a, l) => a + (+l.days || 0), 0);
const leavePill = (l) => { const p = LEAVE_PILL[l.status] || ['', '']; return pill(p[0], p[1]); };
const leaveLine = (l) => `${fdate(l.from)}${dayStart(l.from) === dayStart(l.to) ? '' : ' to ' + fdate(l.to)} · ${l.days} day${l.days === 1 ? '' : 's'}`;

VIEWS.leave = () => {
  const me = SESSION.id; const lead = can.review(); const tab = VS.tab.leave || (lead ? 'INBOX' : 'MINE');
  (DB.leaves || []).forEach((l) => { if (l.memberId === me && l.review) seenMap()['lv' + l.id] = true; });
  const tabs = lead ? [['INBOX', `To decide ${DB.leaves.filter((l) => l.status === 'PENDING' && inScope(l.memberId) && l.memberId !== me).length}`], ['AWAY', 'Who is away'], ['MINE', 'My requests'], ['ALL', 'All requests']] : [['MINE', 'My requests'], ['AWAY', 'Who is away']];
  const head = `<div class="bar row wrap">${tabsBar('leave', tabs, tab)}<span class="sp"></span>${can.report() ? '<button class="btn p" data-act="newLeave">＋ Ask for leave</button>' : ''}${lead ? '<button class="btn" data-act="exportLeave">⬇ Export</button>' : ''}</div>`;
  const row = (l, decide) => `<div class="card" style="margin-bottom:10px"><div class="row wrap"><div class="row sp">${avatar(S.name(l.memberId), 34)}<div><b>${esc(S.name(l.memberId))}</b><div class="muted sm">${esc(LEAVE_TYPES[l.type] || l.type)} · ${leaveLine(l)}</div></div></div>${leavePill(l)}</div>${l.reason ? `<p style="margin:8px 0 0">${esc(l.reason)}</p>` : ''}${l.review && l.review.note ? `<div class="alert"><span>💬</span><span><b>${esc(S.name(l.review.by))}:</b> ${esc(l.review.note)}</span></div>` : ''}
    <div class="row wrap" style="gap:8px;margin-top:8px">${decide && l.status === 'PENDING' && l.memberId !== me ? `<button class="btn s p" data-act="leaveDecide" data-id="${esc(l.id)}" data-d="APPROVED">Approve</button><button class="btn s r" data-act="leaveDecide" data-id="${esc(l.id)}" data-d="REJECTED">Decline</button>` : ''}${l.memberId === me && l.status === 'PENDING' ? `<button class="btn s" data-act="leaveWithdraw" data-id="${esc(l.id)}">Withdraw</button>` : ''}</div></div>`;
  if (tab === 'AWAY') return head + awayPanel();
  if (tab === 'MINE') {
    const used = leaveUsed(me), allow = leaveAllowance(); const mine = DB.leaves.filter((l) => l.memberId === me).sort((a, b) => b.from - a.from);
    return head + `<div class="grid g3 mt">${kpi('a', '🌴', 'Annual leave left', Math.max(0, allow - used) + ' days', `${used} of ${allow} days used in ${new Date().getFullYear()}`)}${kpi('c', '⏳', 'Waiting', mine.filter((l) => l.status === 'PENDING').length, 'for a decision')}${kpi('d', '✅', 'Approved this year', mine.filter((l) => l.status === 'APPROVED' && new Date(l.from).getFullYear() === new Date().getFullYear()).length, 'requests')}</div><div class="mt">${mine.map((l) => row(l, false)).join('') || empty('🌴', 'No requests yet', 'Use the button above to ask for leave.')}</div>`;
  }
  let list = DB.leaves.filter((l) => inScope(l.memberId)).sort((a, b) => b.at - a.at); if (tab === 'INBOX') list = list.filter((l) => l.status === 'PENDING' && l.memberId !== me);
  return head + `<div class="mt">${list.map((l) => row(l, true)).join('') || empty('🌴', tab === 'INBOX' ? 'Nothing to decide' : 'No leave requests yet')}</div>`;
};
function awayPanel() {
  const days = Array.from({ length: 14 }, (_, i) => dayStart(Date.now()) + i * DAY); const people = DB.members.filter((m) => m.role !== 'VIEWER' && m.status !== 'INACTIVE' && inScope(m.id));
  const away = people.filter((m) => days.some((d) => onLeave(m.id, d)));
  return `<div class="card mt tw"><h3>🌴 Who is away in the next 14 days</h3><table><thead><tr><th>Person</th>${days.map((d) => `<th class="c">${new Date(d).getDate()}</th>`).join('')}</tr></thead><tbody>${away.map((m) => `<tr><td><b>${esc(m.name)}</b></td>${days.map((d) => `<td class="c">${onLeave(m.id, d) ? '<span class="awaydot" title="On leave">●</span>' : '<span class="muted">·</span>'}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="15">${empty('🌴', 'Everyone is available', 'Nobody has approved leave in the next two weeks.')}</td></tr>`}</tbody></table></div>`;
}
ACT.newLeave = () => {
  if (!guard(can.report())) return;
  modal({ title: '🌴 Ask for leave', submit: 'Send request', body: F([{ name: 'type', label: 'Type', options: options(LEAVE_TYPES) }, { name: 'from', label: 'First day', type: 'date', required: true, value: toInputDate(Date.now()) }, { name: 'to', label: 'Last day', type: 'date', required: true, value: toInputDate(Date.now()) }, { name: 'reason', label: 'Reason (optional)', type: 'textarea', full: true, rows: 3 }]),
    onSubmit: (v) => {
      const from = fromInputDate(v.from), to = fromInputDate(v.to); if (!from || !to || to < from) { toast('The last day cannot be before the first day.', true); return false; }
      const days = leaveDays(from, to); if (v.type === 'ANNUAL' && leaveUsed(SESSION.id) + days > leaveAllowance()) toast(`This goes over your ${leaveAllowance()} annual days. Your supervisor will decide.`, true);
      DB.leaves.push({ id: uid(), memberId: SESSION.id, type: v.type, from, to, days, reason: (v.reason || '').trim(), status: 'PENDING', at: Date.now(), review: null }); audit('Leave requested', `${LEAVE_TYPES[v.type]}, ${days} day${days === 1 ? '' : 's'}`); commit(); refresh(); toast('Request sent');
    } });
};
ACT.leaveWithdraw = ({ id }) => { const l = DB.leaves.find((x) => x.id === id); if (!l || l.memberId !== SESSION.id || l.status !== 'PENDING') return; l.status = 'WITHDRAWN'; audit('Leave withdrawn', ''); commit(); refresh(); toast('Request withdrawn'); };
ACT.leaveDecide = ({ id, d }) => {
  const l = DB.leaves.find((x) => x.id === id); if (!l || !guard(can.review() && inScope(l.memberId))) return; if (l.memberId === SESSION.id) return toast('You cannot decide your own request.', true);
  modal({ title: (d === 'APPROVED' ? 'Approve' : 'Decline') + ' leave for ' + esc(S.name(l.memberId)), submit: d === 'APPROVED' ? 'Approve' : 'Decline', danger: d !== 'APPROVED', body: `<p class="muted">${esc(LEAVE_TYPES[l.type])} · ${leaveLine(l)}</p>${F([{ name: 'note', label: 'Note to ' + S.name(l.memberId).split(' ')[0] + ' (optional)', type: 'textarea', full: true, rows: 2 }])}`,
    onSubmit: (v) => { l.status = d; l.review = { by: SESSION.id, at: Date.now(), note: (v.note || '').trim() }; audit('Leave ' + (d === 'APPROVED' ? 'approved' : 'declined'), S.name(l.memberId)); commit(); refresh(); toast('Decision saved'); } });
};
ACT.exportLeave = async () => { await exportCSV('leave-requests.csv', [['Person', 'Type', 'First day', 'Last day', 'Days', 'Status', 'Reason', 'Decided by', 'Note'], ...DB.leaves.filter((l) => inScope(l.memberId)).sort((a, b) => a.from - b.from).map((l) => [S.name(l.memberId), LEAVE_TYPES[l.type] || l.type, fdate(l.from), fdate(l.to), l.days, (LEAVE_PILL[l.status] || [l.status])[0], l.reason || '', l.review ? S.name(l.review.by) : '', (l.review && l.review.note) || ''])]); toast('Exported'); };

/* ---------- equipment and stock ---------- */
const MOVE_TYPES = { RESTOCK: 'Received in store', ISSUE: 'Issued to a person', RETURN: 'Returned to store', USE: 'Used up', LOST: 'Lost or damaged' };
function stockInfo(it) {
  let store = +it.opening || 0; const held = {};
  DB.stockmoves.filter((m) => m.itemId === it.id).forEach((m) => { const q = +m.qty || 0;
    if (m.type === 'RESTOCK') store += q; else if (m.type === 'ISSUE') { store -= q; held[m.memberId] = (held[m.memberId] || 0) + q; } else if (m.type === 'RETURN') { store += q; held[m.memberId] = (held[m.memberId] || 0) - q; } else held[m.memberId] = (held[m.memberId] || 0) - q; });
  const out = Object.values(held).reduce((a, b) => a + Math.max(0, b), 0); return { store, held, out };
}
const lowStock = () => DB.equipment.filter((it) => it.min !== undefined && it.min !== '' && it.min !== null && stockInfo(it).store <= +it.min);
const heldBy = (it, mid) => Math.max(0, stockInfo(it).held[mid] || 0);
VIEWS.equipment = () => {
  const me = SESSION.id; const lead = can.assign(); const full = can.manageWork() || !hierarchyOn(); const tab = VS.tab.equip || (lead ? 'ITEMS' : 'MINE');
  const tabs = lead ? [['ITEMS', 'Items'], ['HOLD', 'Who holds what'], ['LOG', 'Movements'], ['MINE', 'What I hold']] : [['MINE', 'What I hold'], ['LOG', 'My movements']];
  const head = `<div class="bar row wrap">${tabsBar('equip', tabs, tab)}<span class="sp"></span>${can.manageWork() ? '<button class="btn p" data-act="newItem">＋ New item</button>' : ''}${lead ? '<button class="btn" data-act="exportStock">⬇ Export</button>' : ''}</div>`;
  const nm = (id) => (DB.equipment.find((x) => x.id === id) || { name: 'Deleted item' }).name;
  if (tab === 'MINE') {
    const mine = DB.equipment.map((it) => ({ it, n: heldBy(it, me) })).filter((x) => x.n > 0);
    return head + `<div class="mt">${mine.map(({ it, n }) => `<div class="card" style="margin-bottom:10px"><div class="row wrap"><div class="sp"><b>${esc(it.name)}</b><div class="muted sm">${esc(it.category || '')}${it.serial ? ' · ' + esc(it.serial) : ''}</div></div><b style="font-size:20px">${n} ${esc(it.unit || '')}</b></div><div class="row wrap" style="gap:8px;margin-top:8px"><button class="btn s" data-act="moveItem" data-id="${esc(it.id)}" data-t="USE">Record use</button><button class="btn s" data-act="moveItem" data-id="${esc(it.id)}" data-t="RETURN">Return</button><button class="btn s r" data-act="moveItem" data-id="${esc(it.id)}" data-t="LOST">Lost or damaged</button></div></div>`).join('') || empty('🧰', 'You hold nothing right now', 'Equipment issued to you appears here.')}</div>`;
  }
  if (tab === 'LOG') {
    const log = DB.stockmoves.filter((m) => (lead ? inScope(m.memberId) : m.memberId === me)).sort((a, b) => b.at - a.at).slice(0, 300);
    return head + `<div class="card mt tw"><table><thead><tr><th>When</th><th>Item</th><th>What happened</th><th>Person</th><th class="r">Qty</th><th>Note</th></tr></thead><tbody>${log.map((m) => `<tr><td>${fdt(m.at)}</td><td>${esc(nm(m.itemId))}</td><td>${esc(MOVE_TYPES[m.type] || m.type)}</td><td>${m.type === 'RESTOCK' ? esc(S.name(m.by)) : esc(S.name(m.memberId))}</td><td class="r"><b>${esc(m.qty)}</b></td><td class="muted">${esc(m.note || '')}</td></tr>`).join('') || `<tr><td colspan="6">${empty('🧰', 'No movements yet')}</td></tr>`}</tbody></table></div>`;
  }
  if (tab === 'HOLD') {
    const rows = []; DB.equipment.forEach((it) => { const h = stockInfo(it).held; Object.keys(h).forEach((mid) => { if (h[mid] > 0 && inScope(mid)) rows.push({ it, mid, n: h[mid] }); }); });
    return head + `<div class="card mt tw"><table><thead><tr><th>Person</th><th>Item</th><th class="r">Holding</th><th></th></tr></thead><tbody>${rows.sort((a, b) => S.name(a.mid).localeCompare(S.name(b.mid))).map((x) => `<tr><td><b>${esc(S.name(x.mid))}</b></td><td>${esc(x.it.name)}</td><td class="r">${x.n} ${esc(x.it.unit || '')}</td><td class="r"><button class="btn s" data-act="moveItem" data-id="${esc(x.it.id)}" data-t="RETURN" data-m="${esc(x.mid)}">Take back</button></td></tr>`).join('') || `<tr><td colspan="4">${empty('🧰', 'Nothing is issued right now')}</td></tr>`}</tbody></table></div>`;
  }
  const low = lowStock();
  return head + `<div class="grid g4 mt">${kpi('a', '🧰', 'Items', DB.equipment.length, 'in the list')}${kpi(low.length ? 'e' : 'd', '⚠️', 'Low on stock', low.length, 'at or below the minimum')}${kpi('c', '👥', 'Issued out', DB.equipment.reduce((a, it) => a + stockInfo(it).out, 0), 'units with people')}${kpi('b', '📥', 'Movements this month', DB.stockmoves.filter((m) => m.at >= Date.now() - 30 * DAY).length, 'last 30 days')}</div>
  <div class="card mt tw"><table><thead><tr><th>Item</th><th>Category</th>${full ? '<th class="r">In store</th>' : ''}<th class="r">With people</th><th></th></tr></thead><tbody>${DB.equipment.map((it) => { const s = stockInfo(it); const isLow = it.min !== undefined && it.min !== '' && it.min !== null && s.store <= +it.min; return `<tr><td><b>${esc(it.name)}</b><div class="muted sm">${esc(it.serial || '')}</div></td><td>${esc(it.category || '—')}</td>${full ? `<td class="r"><b>${s.store}</b> ${esc(it.unit || '')} ${isLow ? '<span class="pill bad">low</span>' : ''}</td>` : ''}<td class="r">${s.out}</td><td class="r"><div class="row wrap" style="gap:6px;justify-content:flex-end"><button class="btn s p" data-act="moveItem" data-id="${esc(it.id)}" data-t="ISSUE">Issue</button><button class="btn s" data-act="moveItem" data-id="${esc(it.id)}" data-t="RESTOCK">Receive</button>${can.manageWork() ? `<button class="btn s" data-act="editItem" data-id="${esc(it.id)}">Edit</button>` : ''}</div></td></tr>`; }).join('') || `<tr><td colspan="5">${empty('🧰', 'No equipment yet', can.manageWork() ? 'Add phones, tablets, bags, uniforms or supplies with the button above.' : '')}</td></tr>`}</tbody></table></div>`;
};
const itemFields = (it = {}) => [{ name: 'name', label: 'Item', required: true, full: true, value: it.name || '', placeholder: 'e.g. Tablet, Raincoat, Questionnaire booklet' }, { name: 'category', label: 'Category', value: it.category || '', placeholder: 'Device, Clothing, Supplies…' }, { name: 'unit', label: 'Unit', value: it.unit || 'pcs' },
  { name: 'serial', label: 'Serial or tag (optional)', value: it.serial || '' }, { name: 'opening', label: 'Quantity in store now', type: 'number', min: 0, value: it.opening ?? 0 }, { name: 'min', label: 'Warn me when the store has this many or fewer', type: 'number', min: 0, value: it.min ?? '' }];
ACT.newItem = () => { if (!guard(can.manageWork())) return; modal({ title: '🧰 New item', body: F(itemFields()), submit: 'Add item', onSubmit: (v) => { DB.equipment.push({ id: uid(), name: v.name.trim(), category: v.category.trim(), unit: v.unit.trim() || 'pcs', serial: v.serial.trim(), opening: +v.opening || 0, min: v.min === '' ? '' : +v.min, createdAt: Date.now() }); audit('Equipment added', v.name); commit(); refresh(); toast('Item added'); } }); };
ACT.editItem = ({ id }) => { const it = DB.equipment.find((x) => x.id === id); if (!it || !guard(can.manageWork())) return; modal({ title: 'Edit ' + esc(it.name), body: F(itemFields(it)), footer: `<button type="button" class="btn r" data-act="deleteItem" data-id="${esc(id)}">Delete</button>`, onSubmit: (v) => { Object.assign(it, { name: v.name.trim(), category: v.category.trim(), unit: v.unit.trim() || 'pcs', serial: v.serial.trim(), opening: +v.opening || 0, min: v.min === '' ? '' : +v.min }); audit('Equipment updated', it.name); commit(); refresh(); toast('Saved'); } }); };
ACT.deleteItem = ({ id }) => { const it = DB.equipment.find((x) => x.id === id); if (!it || !guard(can.manageWork())) return; confirmBox(`Delete <b>${esc(it.name)}</b> and its movement history?`, () => { DB.equipment = DB.equipment.filter((x) => x.id !== id); DB.stockmoves = DB.stockmoves.filter((m) => m.itemId !== id); audit('Equipment deleted', it.name); commit(); refresh(); closeModal(); }, 'Delete', true); };
ACT.moveItem = ({ id, t, m }) => {
  const it = DB.equipment.find((x) => x.id === id); if (!it) return; const agentSelf = !can.assign(); const info = stockInfo(it);
  if (agentSelf && !['USE', 'RETURN', 'LOST'].includes(t)) return toast('You can record use, a return, or a loss.', true);
  if (!agentSelf && !guard(can.assign())) return; const needsPerson = t !== 'RESTOCK';
  const people = DB.members.filter((x) => x.role !== 'VIEWER' && x.status !== 'INACTIVE' && inScope(x.id)).filter((x) => t === 'ISSUE' ? true : heldBy(it, x.id) > 0 || x.id === m);
  modal({ title: `${MOVE_TYPES[t]}: ${esc(it.name)}`, submit: 'Save', body: `<p class="muted">${t === 'ISSUE' || t === 'RESTOCK' ? `In store now: <b>${info.store}</b> ${esc(it.unit || '')}` : `${agentSelf ? 'You hold' : 'Held'}: <b>${agentSelf ? heldBy(it, SESSION.id) : ''}</b> ${esc(it.unit || '')}`}</p>${F([...(needsPerson && !agentSelf ? [{ name: 'person', label: t === 'ISSUE' ? 'Issue to' : 'Person', options: people.map((x) => [x.id, x.name + (t === 'ISSUE' ? '' : ` (holds ${heldBy(it, x.id)})`)]), value: m || '', full: true }] : []), { name: 'qty', label: 'Quantity', type: 'number', min: 1, step: 'any', required: true, value: 1 }, { name: 'note', label: 'Note (optional)', type: 'textarea', full: true, rows: 2 }])}`,
    onSubmit: (v) => {
      const q = +v.qty; if (!(q > 0)) { toast('Enter a quantity.', true); return false; } const who = agentSelf ? SESSION.id : (needsPerson ? v.person : SESSION.id);
      if (needsPerson && !who) { toast('Choose the person.', true); return false; }
      if (t === 'ISSUE' && q > info.store) { toast(`Only ${info.store} in store.`, true); return false; }
      if (['RETURN', 'USE', 'LOST'].includes(t) && q > heldBy(it, who)) { toast(`${S.name(who)} holds only ${heldBy(it, who)}.`, true); return false; }
      DB.stockmoves.push({ id: uid(), itemId: it.id, type: t, qty: q, memberId: who, by: SESSION.id, at: Date.now(), note: (v.note || '').trim() }); audit('Stock: ' + MOVE_TYPES[t], `${it.name} × ${q}${needsPerson ? ' · ' + S.name(who) : ''}`); commit(); refresh(); toast('Saved');
    } });
};
ACT.exportStock = async () => {
  const nm = (id) => (DB.equipment.find((x) => x.id === id) || { name: '' }).name;
  await exportCSV('equipment-and-stock.csv', [['Item', 'Category', 'Serial', 'Unit', 'In store', 'With people', 'Minimum'], ...DB.equipment.map((it) => { const s = stockInfo(it); return [it.name, it.category, it.serial, it.unit, s.store, s.out, it.min]; }), [], ['When', 'Item', 'Movement', 'Person', 'Quantity', 'Recorded by', 'Note'], ...DB.stockmoves.slice().sort((a, b) => a.at - b.at).map((m) => [fdt(m.at), nm(m.itemId), MOVE_TYPES[m.type] || m.type, S.name(m.memberId), m.qty, S.name(m.by), m.note || ''])]); toast('Exported');
};

/* ---------- recurring tasks ---------- */
function recurFrom(v, old) {
  if (!v.repeat) return undefined; const base = fromInputDate(v.due) || fromInputDate(toInputDate(Date.now()));
  const step = (ts) => (v.repeat === 'DAILY' ? addDays(ts, 1) : v.repeat === 'WEEKLY' ? addDays(ts, 7) : addMonth(ts));
  return { freq: v.repeat, nextDue: old && old.recur && old.recur.freq === v.repeat && old.recur.nextDue ? old.recur.nextDue : step(base), until: fromInputDate(v.until) || null };
}
function ensureRecurring() {
  if (!SESSION || !can.assign()) return 0; let made = 0; const today = dayStart(Date.now());
  DB.tasks.filter((t) => t.recur && t.recur.nextDue).forEach((t) => {
    const step = (ts) => (t.recur.freq === 'DAILY' ? addDays(ts, 1) : t.recur.freq === 'WEEKLY' ? addDays(ts, 7) : addMonth(ts)); let guardN = 0;
    while (dayStart(t.recur.nextDue) <= today && guardN++ < 62) {
      if (t.recur.until && t.recur.nextDue > t.recur.until + DAY) { delete t.recur; break; }
      const id = `r_${t.id}_${ymd(t.recur.nextDue)}`;                                    // the same id on every device, so two devices never make the same copy twice
      if (!DB.tasks.some((x) => x.id === id)) { DB.tasks.push({ id, title: t.title, description: t.description || '', assigneeId: t.assigneeId, projectId: t.projectId || null, due: t.recur.nextDue, priority: t.priority || 'NORMAL', status: 'TODO', progress: 0, createdBy: t.createdBy, createdAt: Date.now(), notes: [], checklist: (t.checklist || []).map((c) => ({ text: c.text, done: false })), from: t.id }); made++; }
      t.recur.nextDue = step(t.recur.nextDue);
    }
  });
  if (made) { audit('Repeating tasks created', `${made} new task${made > 1 ? 's' : ''}`); commit(); try { refresh(); } catch (e) { /* not ready */ } }
  return made;
}
setInterval(() => { try { ensureRecurring(); } catch (e) { /* ignore */ } }, 10 * 60 * 1000);

/* ---------- work sites and the check-in area ---------- */
const geoMode = () => (DB.org && DB.org.geofence) || 'off';
function nearestSite(g) { let best = null; (DB.org.sites || []).forEach((s) => { const d = metres(g, s); if (!best || d < best.d) best = { site: s, d }; }); return best; }
function geofenceCheck(type, g) {
  const mode = geoMode(), sites = DB.org.sites || []; if (mode === 'off' || !sites.length || type === 'OUT') return {};
  if (!g) return mode === 'block' ? { block: true, msg: 'A location is needed to check in at a work site. Turn on the phone location and try again.' } : { outside: true, msg: 'No location, so the check-in is marked as outside the work area.' };
  const n = nearestSite(g); if (n.d <= (+n.site.radius || 200)) return { site: n.site.name };
  const away = n.d >= 1000 ? (n.d / 1000).toFixed(1) + ' km' : Math.round(n.d) + ' m';
  return mode === 'block' ? { block: true, msg: `You are ${away} from ${n.site.name}. Check in within ${+n.site.radius || 200} m of a work site.` } : { outside: true, site: n.site.name, msg: `You are ${away} from ${n.site.name}. The check-in is marked as outside the work area.` };
}
function rulesCard() {
  const sites = DB.org.sites || []; const mode = geoMode();
  return `<div class="card mt" id="rulesCard"><h3>📍 Work sites and check-in area</h3><p class="muted">Add the places your team works from. People then check in only when they are close to one of them, or the check-in is marked.</p>
    <div class="row wrap" style="gap:8px"><label class="f" style="margin:0">When someone checks in away from a site</label><select data-geomode style="width:auto"><option value="off" ${mode === 'off' ? 'selected' : ''}>Do nothing (off)</option><option value="warn" ${mode === 'warn' ? 'selected' : ''}>Allow it, but mark it</option><option value="block" ${mode === 'block' ? 'selected' : ''}>Do not allow it</option></select></div>
    <div class="list mt">${sites.map((s, i) => `<div class="row li"><div class="sp"><b>${esc(s.name)}</b><div class="muted sm">${s.lat}, ${s.lng} · ${s.radius} m</div></div><button class="btn s r" data-act="delSite" data-i="${i}">Remove</button></div>`).join('') || '<div class="muted sm">No work sites yet.</div>'}</div>
    <div class="mt"><button class="btn p" data-act="addSite">＋ Add a work site</button></div>
    <h3 style="margin-top:18px">🌴 Leave</h3><div class="row wrap" style="gap:8px"><label class="f" style="margin:0">Annual leave days per person per year</label><input type="number" min="0" max="60" data-leavedays value="${leaveAllowance()}" style="width:90px"></div></div>`;
}
{ const _set = VIEWS.settings; VIEWS.settings = () => _set() + (can.admin() ? rulesCard() : ''); }
document.addEventListener('change', (e) => {
  const g = e.target.closest && e.target.closest('[data-geomode]'); if (g && can.admin()) { DB.org.geofence = g.value; audit('Check-in area rule changed', g.value); commit(); toast('Saved'); return; }
  const l = e.target.closest && e.target.closest('[data-leavedays]'); if (l && can.admin()) { DB.org.leaveDays = Math.max(0, Math.min(60, +l.value || 0)); commit(); toast('Saved'); }
});
ACT.delSite = ({ i }) => { if (!guard(can.admin())) return; (DB.org.sites || []).splice(+i, 1); audit('Work site removed', ''); commit(); render(); };
ACT.addSite = () => {
  if (!guard(can.admin())) return;
  modal({ title: '📍 Add a work site', submit: 'Add site', body: F([{ name: 'name', label: 'Name', required: true, full: true, placeholder: 'e.g. Musanze district office' }, { name: 'lat', label: 'Latitude', required: true, value: '' }, { name: 'lng', label: 'Longitude', required: true, value: '' }, { name: 'radius', label: 'Allowed distance (metres)', type: 'number', min: 30, max: 20000, value: 300, required: true }]) + '<div class="mt"><button type="button" class="btn s" data-act="siteHere">📍 Use my location now</button></div>',
    onSubmit: (v) => { const lat = parseFloat(v.lat), lng = parseFloat(v.lng); if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) { toast('Type a valid latitude and longitude, or use your location.', true); return false; } DB.org.sites = (DB.org.sites || []).concat([{ name: v.name.trim(), lat: +lat.toFixed(6), lng: +lng.toFixed(6), radius: +v.radius || 300 }]); audit('Work site added', v.name); commit(); render(); toast('Work site added'); } });
};
ACT.siteHere = async () => { try { const g = await getPosition(); const f = $('#mform'); f.querySelector('[name=lat]').value = g.lat; f.querySelector('[name=lng]').value = g.lng; toast('Location filled in'); } catch (e) { toast(e.message, true); } };

/* ---------- demo data for the new features ---------- */
function enrichDemo(db) {
  const now = Date.now(), at = (d) => now + d * DAY;
  [['m5', 'm3'], ['m6', 'm3'], ['m7', 'm3'], ['m8', 'm4'], ['m9', 'm4'], ['m10', 'm4']].forEach(([a, s]) => { const m = db.members.find((x) => x.id === a); if (m) m.supervisorId = s; });
  db.leaves = [{ id: 'lv1', memberId: 'm5', type: 'ANNUAL', from: at(6), to: at(10), days: 5, reason: 'Family visit', status: 'PENDING', at: now - DAY, review: null },
    { id: 'lv2', memberId: 'm7', type: 'SICK', from: at(-1), to: at(1), days: 3, reason: 'Malaria treatment', status: 'APPROVED', at: now - 3 * DAY, review: { by: 'm3', at: now - 2 * DAY, note: 'Get well soon.' } },
    { id: 'lv3', memberId: 'm9', type: 'PERMISSION', from: at(2), to: at(2), days: 1, reason: 'Court appointment', status: 'PENDING', at: now - 5 * 3600000, review: null }];
  db.equipment = [{ id: 'eq1', name: 'Tablet', category: 'Device', unit: 'pcs', serial: 'TAB-', opening: 12, min: 2 }, { id: 'eq2', name: 'Power bank', category: 'Device', unit: 'pcs', serial: '', opening: 14, min: 3 }, { id: 'eq3', name: 'Raincoat', category: 'Clothing', unit: 'pcs', serial: '', opening: 20, min: 5 },
    { id: 'eq4', name: 'Printed consent forms', category: 'Supplies', unit: 'sheets', serial: '', opening: 400, min: 100 }, { id: 'eq5', name: 'Backpack', category: 'Clothing', unit: 'pcs', serial: '', opening: 10, min: 2 }];
  const mv = (id, item, type, qty, mem, by, d, note) => ({ id, itemId: item, type, qty, memberId: mem, by, at: at(d), note: note || '' });
  db.stockmoves = [mv('sm1', 'eq1', 'ISSUE', 1, 'm5', 'm3', -20), mv('sm2', 'eq1', 'ISSUE', 1, 'm6', 'm3', -20), mv('sm3', 'eq1', 'ISSUE', 1, 'm7', 'm3', -20), mv('sm4', 'eq1', 'ISSUE', 1, 'm8', 'm4', -20), mv('sm5', 'eq1', 'ISSUE', 1, 'm9', 'm4', -20), mv('sm6', 'eq1', 'ISSUE', 1, 'm10', 'm4', -20), mv('sm7', 'eq1', 'ISSUE', 4, 'm3', 'm2', -21, 'For the field supervisors'),
    mv('sm8', 'eq3', 'ISSUE', 8, 'm5', 'm3', -18), mv('sm9', 'eq3', 'ISSUE', 8, 'm8', 'm4', -18), mv('sm10', 'eq4', 'ISSUE', 120, 'm5', 'm3', -15), mv('sm11', 'eq4', 'USE', 70, 'm5', 'm5', -3), mv('sm12', 'eq4', 'ISSUE', 120, 'm8', 'm4', -15), mv('sm13', 'eq4', 'USE', 100, 'm8', 'm8', -2), mv('sm14', 'eq2', 'ISSUE', 6, 'm3', 'm2', -19), mv('sm15', 'eq5', 'RESTOCK', 4, 'm2', 'm2', -10, 'New delivery'), mv('sm16', 'eq4', 'RESTOCK', 200, 'm2', 'm2', -9, 'Printed in Kigali')];
  db.org.sites = [{ name: 'Musanze district office', lat: -1.4996, lng: 29.6349, radius: 400 }, { name: 'Rubavu field base', lat: -1.6786, lng: 29.3563, radius: 400 }]; db.org.geofence = 'warn'; db.org.leaveDays = 21;
  db.tasks.push({ id: 't_rec1', projectId: 'p1', title: 'Send the weekly summary to the survey manager', description: 'Every Friday before 4 pm.', assigneeId: 'm3', due: at(-3), priority: 'NORMAL', status: 'DONE', progress: 100, createdBy: 'm2', createdAt: now - 20 * DAY, notes: [], checklist: [], recur: { freq: 'WEEKLY', nextDue: at(4), until: null } });
  db.forms.push({ id: 'f4', projectId: 'p1', name: 'Child nutrition screening', description: 'Weigh and measure a child under five. The body mass index is worked out for you.', status: 'PUBLISHED', version: 1, createdBy: 'm2', createdAt: now - 4 * DAY,
    tr: { fr: { name: 'Dépistage nutritionnel de l’enfant', description: 'Pesez et mesurez un enfant de moins de cinq ans. L’indice de masse corporelle est calculé pour vous.' }, rw: { name: 'Gupima imirire y’umwana', description: 'Pima ibiro n’uburebure bw’umwana uri munsi y’imyaka itanu. Igipimo cy’umubyibuho kirabarwa ubwacyo.' } },
    fields: [{ id: 'n_name', label: 'Name of the child', type: 'text', required: true, tr: { fr: { label: 'Nom de l’enfant' }, rw: { label: 'Izina ry’umwana' } } }, { id: 'n_age', label: 'Age in months', type: 'number', required: true, min: 0, max: 59, tr: { fr: { label: 'Âge en mois' }, rw: { label: 'Imyaka mu mezi' } } },
      { id: 'n_w', label: 'Weight (kg)', type: 'decimal', required: true, min: 1, max: 30, tr: { fr: { label: 'Poids (kg)' }, rw: { label: 'Ibiro (kg)' } } }, { id: 'n_h', label: 'Height (m)', type: 'decimal', required: true, min: 0.4, max: 1.3, tr: { fr: { label: 'Taille (m)' }, rw: { label: 'Uburebure (m)' } } },
      { id: 'n_bmi', label: 'Body mass index (calculated)', type: 'calc', expr: 'round({n_w} / ({n_h} * {n_h}), 1)', tr: { fr: { label: 'Indice de masse corporelle (calculé)' }, rw: { label: 'Igipimo cy’umubyibuho (kibarwa)' } } },
      { id: 'n_food', label: 'Main food at home', type: 'choice', other: true, options: ['Maize', 'Beans', 'Cassava', 'Rice', 'Potatoes'], tr: { fr: { label: 'Aliment principal à la maison', options: ['Maïs', 'Haricots', 'Manioc', 'Riz', 'Pommes de terre'] }, rw: { label: 'Ibiryo by’ingenzi mu rugo', options: ['Ibigori', 'Ibishyimbo', 'Imyumbati', 'Umuceri', 'Ibirayi'] } } },
      { id: 'n_gps', label: 'Home location', type: 'rwloc', tr: { fr: { label: 'Lieu de résidence' }, rw: { label: 'Aho atuye' } } }] });
  db.org.charts = [{ id: 'ch1', title: 'Main source of drinking water', source: 'RESP', formId: 'f1', group: 'q', qid: 'q_water', measure: 'COUNT', type: 'DONUT', days: 0, status: 'VALID', pin: true }, { id: 'ch2', title: 'Responses per week', source: 'RESP', formId: '', group: 'day', qid: '', measure: 'COUNT', type: 'LINE', days: 90, status: 'VALID', pin: true }];
}
