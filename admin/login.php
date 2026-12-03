<?php
require __DIR__ . '/inc/bootstrap.php';
require __DIR__ . '/inc/layout.php';
send_admin_headers();
start_admin_session();

if (current_admin()) { header('Location: index.php'); exit; }

$error = '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    csrf_check();
    $email = strtolower(trim((string) ($_POST['email'] ?? '')));
    $pass  = (string) ($_POST['password'] ?? '');
    $ip = client_ip();

    // 5 failed attempts in 15 minutes, per address or per email, locks sign-in for a while
    if (rl_count('login_fail_ip', $ip, 900) >= 5 || rl_count('login_fail_email', $email, 900) >= 5) {
        $error = 'Too many attempts. Please wait 15 minutes and try again.';
    } else {
        $a = $email !== '' ? row('SELECT id, name, password_hash, active FROM admins WHERE email=?', 's', [$email]) : null;
        // always run one password check so the response time does not reveal whether the email exists
        $hash = $a['password_hash'] ?? '$2y$10$usesomesillystringforsaltandhashthatnevermatches0000000000000';
        $ok = password_verify($pass, $hash) && $a && $a['active'];
        if ($ok) {
            session_regenerate_id(true);
            $_SESSION['admin_id'] = (int) $a['id']; $_SESSION['born'] = time(); $_SESSION['last'] = time();
            if (password_needs_rehash($a['password_hash'], PASSWORD_DEFAULT)) { q('UPDATE admins SET password_hash=? WHERE id=?', 'si', [password_hash($pass, PASSWORD_DEFAULT), (int) $a['id']])->close(); }
            q('UPDATE admins SET last_login=? WHERE id=?', 'si', [now_utc(), (int) $a['id']])->close();
            audit('login', null, (int) $a['id']);
            header('Location: index.php'); exit;
        }
        rl_hit('login_fail_ip', $ip); if ($email !== '') rl_hit('login_fail_email', $email);
        audit('login_failed', mb_substr($email, 0, 100), null);
        $error = 'Email or password is not correct.';
    }
}

page_head('Sign in');
echo '<section class="card narrow"><h1>Sign in</h1>';
if ($error) echo '<p class="err" role="alert">' . h($error) . '</p>';
echo '<form method="post" autocomplete="on">' . csrf_field()
   . '<label>Email<input type="email" name="email" required autocomplete="username" maxlength="190"></label>'
   . '<label>Password<input type="password" name="password" required autocomplete="current-password" maxlength="200"></label>'
   . '<button class="btn" type="submit">Sign in</button></form></section>';
page_foot();
