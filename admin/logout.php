<?php
require __DIR__ . '/inc/bootstrap.php';
send_admin_headers();
start_admin_session();
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    csrf_check();
    if (!empty($_SESSION['admin_id'])) { audit('logout'); }
    $_SESSION = [];
    if (ini_get('session.use_cookies')) { $p = session_get_cookie_params(); setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Lax']); }
    session_destroy();
}
header('Location: login.php');
