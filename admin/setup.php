<?php
/* One-time setup: creates the tables and the first administrator. It refuses to run once an administrator exists. */
require __DIR__ . '/inc/bootstrap.php';
require __DIR__ . '/inc/layout.php';
send_admin_headers();
start_admin_session();

/* Plain-language checks first, so a set-up mistake explains itself instead of showing a generic error. */
try { edu_config(); }
catch (Throwable $e) {
    error_log('[edusmart-cms] setup: configuration problem code ' . $e->getCode());
    $where = edu_config_candidates(); $where = (string) end($where);
    $code = (int) $e->getCode();
    if ($code === 2)      { fail_page(500, 'The configuration file was found, but it contains a typing error that PHP cannot read. Check for a missing quote, comma or semicolon. Every setting line ends with a comma, and the file ends with  ];'); }
    elseif ($code === 4)  { fail_page(500, 'The configuration file was found, but the server is not allowed to read it. In cPanel File Manager, right-click the file, choose Change Permissions, and set it to 644 (or 640).'); }
    elseif ($code === 3)  { fail_page(500, 'The configuration file was found, but it is not in the right format. The first line must be exactly  <?php  and the settings must be written as  return [ ... ];'); }
    else                  { fail_page(500, 'The configuration file was not found. Save it with exactly this name, edusmart-cms-config.php, in the folder that CONTAINS public_html (not inside public_html). On this server that folder is: ' . dirname($where) . ' . See step 1 of the setup guide.'); }
}
try { db(); }
catch (Throwable $e) {
    error_log('[edusmart-cms] setup: database connection failed: ' . $e->getMessage());
    fail_page(500, 'The website cannot connect to the database. In the configuration file, check db_name, db_user and db_pass: copy the exact names from cPanel (they start with your account prefix) and re-type the password.');
}

$token = (string) cfg('setup_token', '');
if ($token === '' || strlen($token) < 16) { fail_page(403, 'Setup is switched off. Add a setup_token of at least 16 characters to the configuration file to use it.'); }

$exists = false;
try { $r = row('SELECT COUNT(*) AS c FROM admins'); $exists = $r && (int) $r['c'] > 0; } catch (Throwable $e) { $exists = false; }   // table not created yet
if ($exists) { fail_page(403, 'Setup has already been completed. This page is now disabled.'); }

$error = ''; $done = false;
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    csrf_check();
    $tries = 0;
    try { install_schema(); $tries = rl_count('setup_fail', client_ip(), 900); } catch (Throwable $e) { throw $e; }
    $name = trim((string) ($_POST['name'] ?? '')); $email = strtolower(trim((string) ($_POST['email'] ?? ''))); $pass = (string) ($_POST['password'] ?? '');
    if ($tries >= 5) { $error = 'Too many attempts. Wait 15 minutes.'; }
    elseif (!hash_equals($token, (string) ($_POST['token'] ?? ''))) { rl_hit('setup_fail', client_ip()); $error = 'The setup token is not correct.'; }
    elseif ($name === '' || mb_strlen($name) > 120 || !filter_var($email, FILTER_VALIDATE_EMAIL)) { $error = 'Enter your name and a valid email.'; }
    elseif (mb_strlen($pass) < 12) { $error = 'Use a password of at least 12 characters.'; }
    elseif ($pass !== (string) ($_POST['password2'] ?? '')) { $error = 'The two passwords do not match.'; }
    else {
        q('INSERT INTO admins (email, name, password_hash, role, active, created_at) VALUES (?,?,?,?,1,?)', 'sssss', [$email, $name, password_hash($pass, PASSWORD_DEFAULT), 'admin', now_utc()])->close();
        audit('setup_admin_created', $email);
        $done = true;
    }
}

page_head('Setup');
if ($done) {
    echo '<section class="card narrow"><h1>Setup complete</h1><p>Your administrator account is ready. This page is now disabled.</p>'
       . '<p><strong>Next:</strong> open your configuration file and delete the <code>setup_token</code> line, then <a href="login.php">sign in</a>.</p></section>';
} else {
    echo '<section class="card narrow"><h1>First-time setup</h1><p>Create the administrator account. You need the setup token from your configuration file.</p>';
    if ($error) echo '<p class="err" role="alert">' . h($error) . '</p>';
    echo '<form method="post" autocomplete="off">' . csrf_field()
       . '<label>Setup token<input type="password" name="token" required maxlength="200" autocomplete="off"></label>'
       . '<label>Your name<input type="text" name="name" required maxlength="120"></label>'
       . '<label>Your email<input type="email" name="email" required maxlength="190"></label>'
       . '<label>Password (12 characters or more)<input type="password" name="password" required minlength="12" maxlength="200" autocomplete="new-password"></label>'
       . '<label>Repeat the password<input type="password" name="password2" required minlength="12" maxlength="200" autocomplete="new-password"></label>'
       . '<button class="btn" type="submit">Create administrator</button></form></section>';
}
page_foot();
