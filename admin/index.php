<?php
require __DIR__ . '/inc/bootstrap.php';
require __DIR__ . '/inc/layout.php';
send_admin_headers();
start_admin_session();
$admin = require_login();

$status = (string) ($_GET['status'] ?? '');
if ($status !== '' && !isset(STATUS_LABELS[$status])) { $status = ''; }
$qs = trim((string) ($_GET['q'] ?? ''));
$page = max(1, (int) ($_GET['page'] ?? 1));
$per = 25;

$where = []; $types = ''; $params = [];
if ($status !== '') { $where[] = 'status = ?'; $types .= 's'; $params[] = $status; }
if ($qs !== '') {
    $like = '%' . addcslashes(mb_substr($qs, 0, 100), '%_\\') . '%';
    $where[] = '(name LIKE ? OR org LIKE ? OR email LIKE ? OR ref LIKE ? OR message LIKE ? OR service LIKE ?)';
    $types .= 'ssssss'; array_push($params, $like, $like, $like, $like, $like, $like);
}
$w = $where ? 'WHERE ' . implode(' AND ', $where) : '';

$total = (int) (row("SELECT COUNT(*) AS c FROM enquiries $w", $types, $params)['c'] ?? 0);
$pages = max(1, (int) ceil($total / $per)); if ($page > $pages) $page = $pages;
$off = ($page - 1) * $per;
$list = rows("SELECT id, ref, created_at, name, org, email, category, service, status FROM enquiries $w ORDER BY created_at DESC, id DESC LIMIT $per OFFSET $off", $types, $params);
$counts = []; foreach (rows('SELECT status, COUNT(*) AS c FROM enquiries GROUP BY status') as $r) { $counts[$r['status']] = (int) $r['c']; }

function url_with(array $over): string { $q = array_merge(['status' => $_GET['status'] ?? '', 'q' => $_GET['q'] ?? '', 'page' => 1], $over); $q = array_filter($q, fn($v) => $v !== '' && $v !== null && $v !== 1); return 'index.php' . ($q ? '?' . http_build_query($q) : ''); }

page_head('Enquiries', $admin);
echo '<h1>Enquiries</h1><div class="chips"><a class="chip' . ($status === '' ? ' on' : '') . '" href="' . h(url_with(['status' => ''])) . '">All (' . array_sum($counts) . ')</a>';
foreach (STATUS_LABELS as $k => $label) { echo '<a class="chip' . ($status === $k ? ' on' : '') . '" href="' . h(url_with(['status' => $k, 'page' => 1])) . '">' . h($label) . ' (' . ($counts[$k] ?? 0) . ')</a>'; }
echo '</div><form class="search" method="get">' . ($status ? '<input type="hidden" name="status" value="' . h($status) . '">' : '')
   . '<input type="search" name="q" value="' . h($qs) . '" placeholder="Search name, organisation, email, reference or message" aria-label="Search enquiries" maxlength="100">'
   . '<button class="btn" type="submit">Search</button> <a class="btn ghost" href="' . h('export.php' . ($status || $qs ? '?' . http_build_query(array_filter(['status' => $status, 'q' => $qs])) : '')) . '">Export CSV</a></form>';

if (!$list) { echo '<p class="empty">No enquiries to show yet.</p>'; }
else {
    echo '<div class="tablewrap"><table><thead><tr><th>Reference</th><th>Received</th><th>From</th><th>About</th><th>Status</th></tr></thead><tbody>';
    foreach ($list as $r) {
        echo '<tr><td data-l="Reference"><a href="view.php?id=' . (int) $r['id'] . '">' . h($r['ref']) . '</a></td><td data-l="Received">' . h(show_time($r['created_at'])) . '</td>'
           . '<td data-l="From"><strong>' . h($r['name']) . '</strong><br><small>' . h($r['org'] ?: '') . ($r['org'] ? ' · ' : '') . h($r['email']) . '</small></td>'
           . '<td data-l="About">' . h(trim(($r['category'] ?: '') . ($r['category'] && $r['service'] ? ' · ' : '') . ($r['service'] ?: ''))) . '</td>'
           . '<td data-l="Status">' . status_badge($r['status']) . '</td></tr>';
    }
    echo '</tbody></table></div>';
    echo '<p class="pager">';
    if ($page > 1) echo '<a class="btn ghost" href="' . h(url_with(['page' => $page - 1])) . '">&larr; Newer</a> ';
    echo 'Page ' . $page . ' of ' . $pages . ' · ' . $total . ' enquiries ';
    if ($page < $pages) echo '<a class="btn ghost" href="' . h(url_with(['page' => $page + 1])) . '">Older &rarr;</a>';
    echo '</p>';
}
page_foot();
