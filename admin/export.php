<?php
require __DIR__ . '/inc/bootstrap.php';
send_admin_headers();
start_admin_session();
$admin = require_login();

$status = (string) ($_GET['status'] ?? '');
$valid = ['new', 'under_review', 'contacted', 'proposal_requested', 'proposal_submitted', 'won', 'lost', 'archived'];
$qs = trim((string) ($_GET['q'] ?? ''));
$where = []; $types = ''; $params = [];
if (in_array($status, $valid, true)) { $where[] = 'status = ?'; $types .= 's'; $params[] = $status; }
if ($qs !== '') {
    $like = '%' . addcslashes(mb_substr($qs, 0, 100), '%_\\') . '%';
    $where[] = '(name LIKE ? OR org LIKE ? OR email LIKE ? OR ref LIKE ? OR message LIKE ? OR service LIKE ?)';
    $types .= 'ssssss'; array_push($params, $like, $like, $like, $like, $like, $like);
}
$w = $where ? 'WHERE ' . implode(' AND ', $where) : '';
$list = rows("SELECT ref, created_at, status, source, lang, name, org, email, phone, category, service, subject, message, page FROM enquiries $w ORDER BY created_at DESC, id DESC LIMIT 20000", $types, $params);

// A cell that starts with = + - @ can run as a formula when opened in Excel: prefix it so it stays plain text.
function safe_cell($v): string { $v = (string) $v; return ($v !== '' && strpos("=+-@\t\r", $v[0]) !== false) ? "'" . $v : $v; }

audit('export_csv', count($list) . ' rows');
header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="enquiries-' . gmdate('Y-m-d') . '.csv"');
$out = fopen('php://output', 'w');
fwrite($out, "\xEF\xBB\xBF");                       // so Excel reads accents correctly
fputcsv($out, ['Reference', 'Received (UTC)', 'Status', 'Form', 'Language', 'Name', 'Organisation', 'Email', 'Phone', 'Type', 'Service', 'Subject', 'Message', 'Page'], ',', '"', '\\');
foreach ($list as $r) { fputcsv($out, array_map('safe_cell', array_values($r)), ',', '"', '\\'); }
fclose($out);
