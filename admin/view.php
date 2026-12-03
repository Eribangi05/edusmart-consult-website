<?php
require __DIR__ . '/inc/bootstrap.php';
require __DIR__ . '/inc/layout.php';
send_admin_headers();
start_admin_session();
$admin = require_login();

$id = (int) ($_GET['id'] ?? $_POST['id'] ?? 0);
$e = $id > 0 ? row('SELECT * FROM enquiries WHERE id=?', 'i', [$id]) : null;
if (!$e) { fail_page(404, 'Enquiry not found.'); }

$flash = '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    csrf_check();
    $act = (string) ($_POST['action'] ?? '');
    if ($act === 'status') {
        $s = (string) ($_POST['status'] ?? '');
        if (isset(STATUS_LABELS[$s])) {
            q('UPDATE enquiries SET status=?, updated_at=? WHERE id=?', 'ssi', [$s, now_utc(), $id])->close();
            audit('enquiry_status', $e['ref'] . ' -> ' . $s); $e['status'] = $s; $flash = 'Status updated.';
        }
    } elseif ($act === 'note') {
        $n = trim((string) ($_POST['note'] ?? ''));
        if ($n !== '' && mb_strlen($n) <= 4000) {
            q('INSERT INTO enquiry_notes (enquiry_id, admin_id, note, created_at) VALUES (?,?,?,?)', 'iiss', [$id, (int) $admin['id'], $n, now_utc()])->close();
            audit('enquiry_note', $e['ref']); $flash = 'Note added.';
        }
    } elseif ($act === 'delete' && ($_POST['confirm'] ?? '') === 'yes') {
        q('DELETE FROM enquiries WHERE id=?', 'i', [$id])->close();
        audit('enquiry_deleted', $e['ref']);
        header('Location: index.php'); exit;
    }
}
$notes = rows('SELECT n.note, n.created_at, a.name FROM enquiry_notes n JOIN admins a ON a.id = n.admin_id WHERE n.enquiry_id=? ORDER BY n.id DESC', 'i', [$id]);

page_head($e['ref'], $admin);
echo '<p><a href="index.php">&larr; All enquiries</a></p><h1>' . h($e['ref']) . ' ' . status_badge($e['status']) . '</h1>';
if ($flash) echo '<p class="ok" role="status">' . h($flash) . '</p>';
echo '<section class="card"><dl>'
   . '<dt>Received</dt><dd>' . h(show_time($e['created_at'])) . ' (Kigali time)</dd>'
   . '<dt>Name</dt><dd>' . h($e['name']) . '</dd><dt>Organisation</dt><dd>' . h($e['org'] ?: '–') . '</dd>'
   . '<dt>Email</dt><dd><a href="mailto:' . h($e['email']) . '">' . h($e['email']) . '</a></dd>'
   . '<dt>Phone</dt><dd>' . h($e['phone'] ?: '–') . '</dd>'
   . '<dt>Type</dt><dd>' . h($e['category'] ?: '–') . '</dd><dt>Service</dt><dd>' . h($e['service'] ?: '–') . '</dd>'
   . '<dt>Subject</dt><dd>' . h($e['subject'] ?: '–') . '</dd><dt>Form</dt><dd>' . h($e['source']) . ' · language ' . h($e['lang']) . ' · page ' . h($e['page'] ?: '–') . '</dd></dl>'
   . '<h2>Message</h2><pre class="msg">' . h($e['message']) . '</pre></section>';

echo '<section class="card"><h2>Status</h2><form method="post" class="row">' . csrf_field() . '<input type="hidden" name="id" value="' . (int) $id . '"><input type="hidden" name="action" value="status">'
   . '<label class="sr">Status<select name="status">';
foreach (STATUS_LABELS as $k => $label) { echo '<option value="' . h($k) . '"' . ($k === $e['status'] ? ' selected' : '') . '>' . h($label) . '</option>'; }
echo '</select></label><button class="btn" type="submit">Save status</button></form></section>';

echo '<section class="card"><h2>Notes</h2><form method="post">' . csrf_field() . '<input type="hidden" name="id" value="' . (int) $id . '"><input type="hidden" name="action" value="note">'
   . '<label>Add a note (only you can see it)<textarea name="note" rows="3" maxlength="4000" required></textarea></label><button class="btn" type="submit">Add note</button></form>';
if ($notes) { echo '<ul class="notes">'; foreach ($notes as $n) { echo '<li><small>' . h(show_time($n['created_at'])) . ' · ' . h($n['name']) . '</small><br>' . nl2br(h($n['note'])) . '</li>'; } echo '</ul>'; }
echo '</section>';

echo '<section class="card danger"><h2>Delete this enquiry</h2><p>Use this if the person asked for their data to be removed. It cannot be undone.</p>'
   . '<form method="post">' . csrf_field() . '<input type="hidden" name="id" value="' . (int) $id . '"><input type="hidden" name="action" value="delete">'
   . '<label class="inl"><input type="checkbox" name="confirm" value="yes" required> I understand this deletes the enquiry and its notes permanently</label> <button class="btn warn" type="submit">Delete permanently</button></form></section>';
page_foot();
