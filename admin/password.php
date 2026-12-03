<?php
require __DIR__ . '/inc/bootstrap.php';
require __DIR__ . '/inc/layout.php';
send_admin_headers();
start_admin_session();
$admin = require_login();

$msg = ''; $err = '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    csrf_check();
    $cur = (string) ($_POST['current'] ?? ''); $new = (string) ($_POST['new'] ?? ''); $new2 = (string) ($_POST['new2'] ?? '');
    $row = row('SELECT password_hash FROM admins WHERE id=?', 'i', [(int) $admin['id']]);
    if (rl_count('pw_fail', (string) $admin['id'], 900) >= 5) { $err = 'Too many attempts. Wait 15 minutes.'; }
    elseif (!$row || !password_verify($cur, $row['password_hash'])) { rl_hit('pw_fail', (string) $admin['id']); $err = 'Your current password is not correct.'; }
    elseif (mb_strlen($new) < 12) { $err = 'Use a new password of at least 12 characters.'; }
    elseif ($new !== $new2) { $err = 'The two new passwords do not match.'; }
    else {
        q('UPDATE admins SET password_hash=? WHERE id=?', 'si', [password_hash($new, PASSWORD_DEFAULT), (int) $admin['id']])->close();
        session_regenerate_id(true); audit('password_changed'); $msg = 'Password changed.';
    }
}
page_head('Password', $admin);
echo '<section class="card narrow"><h1>Change password</h1>';
if ($msg) echo '<p class="ok" role="status">' . h($msg) . '</p>';
if ($err) echo '<p class="err" role="alert">' . h($err) . '</p>';
echo '<form method="post" autocomplete="off">' . csrf_field()
   . '<label>Current password<input type="password" name="current" required autocomplete="current-password" maxlength="200"></label>'
   . '<label>New password (12 characters or more)<input type="password" name="new" required minlength="12" autocomplete="new-password" maxlength="200"></label>'
   . '<label>Repeat the new password<input type="password" name="new2" required minlength="12" autocomplete="new-password" maxlength="200"></label>'
   . '<button class="btn" type="submit">Change password</button></form></section>';
page_foot();
