<?php
/* Shared core for the enquiries inbox: configuration, database, sessions, CSRF, rate limits, security headers.
   This file is not meant to be opened in a browser (see admin/inc/.htaccess). */
if (!defined('EDU_CMS_PUBLIC')) { define('EDU_CMS_PUBLIC', false); }
define('EDU_CMS', true);

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
ini_set('display_errors', '0');
ini_set('log_errors', '1');

/* ---------- configuration: lives OUTSIDE the public folder, one level above public_html ---------- */
/** Places the configuration file may be, most likely first. None of them is inside public_html. */
function edu_config_candidates(): array {
    $c = [];
    if (getenv('EDU_CMS_CONFIG')) { $c[] = getenv('EDU_CMS_CONFIG'); }
    if (!empty($_SERVER['DOCUMENT_ROOT'])) { $c[] = dirname(rtrim($_SERVER['DOCUMENT_ROOT'], '/')) . '/edusmart-cms-config.php'; }
    $c[] = dirname(__DIR__, 3) . '/edusmart-cms-config.php';          // admin/inc -> admin -> public_html -> its parent
    return array_values(array_unique($c));
}
/** Codes: 1 = file not found, 2 = file has a typing error, 3 = file does not return a settings list, 4 = file exists but cannot be read */
function edu_config(): array {
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    $path = null;
    foreach (edu_config_candidates() as $p) { if (is_file($p)) { $path = $p; break; } }
    if ($path === null) { throw new RuntimeException('config file missing', 1); }
    if (!is_readable($path)) { throw new RuntimeException('config file not readable', 4); }
    // Anything the file prints (for example text outside the <?php tags) is caught and thrown away, never sent to the browser.
    ob_start();
    try { $cfg = require $path; }
    catch (ParseError $e) { ob_end_clean(); $cfg = null; throw new RuntimeException('config file has a syntax error', 2); }
    catch (Throwable $e) { ob_end_clean(); $cfg = null; throw $e; }
    $printed = ob_get_clean();
    if ($printed !== '' || !is_array($cfg)) { $cfg = null; throw new RuntimeException('config file does not return a list of settings', 3); }
    return $cfg;
}
function cfg(string $k, $default = null) { $c = edu_config(); return $c[$k] ?? $default; }

date_default_timezone_set('UTC');           // everything is stored in UTC and shown in Africa/Kigali
function now_utc(): string { return gmdate('Y-m-d H:i:s'); }
function show_time(?string $utc): string {
    if (!$utc) return '';
    try { $d = new DateTime($utc, new DateTimeZone('UTC')); $d->setTimezone(new DateTimeZone(cfg('timezone', 'Africa/Kigali'))); return $d->format('d M Y, H:i'); }
    catch (Throwable $e) { return $utc; }
}

/* ---------- database ---------- */
function db(): mysqli {
    static $m = null;
    if ($m) return $m;
    $m = new mysqli(cfg('db_host', 'localhost'), cfg('db_user'), cfg('db_pass'), cfg('db_name'), (int) cfg('db_port', 3306));
    $m->set_charset('utf8mb4');
    $m->query("SET time_zone = '+00:00'");
    return $m;
}
/** Run a prepared statement. $types like 'ssi'. Returns the statement (already executed). */
function q(string $sql, string $types = '', array $params = []): mysqli_stmt {
    $st = db()->prepare($sql);
    if ($types !== '') { $st->bind_param($types, ...$params); }
    $st->execute();
    return $st;
}
function rows(string $sql, string $types = '', array $params = []): array {
    $st = q($sql, $types, $params); $r = $st->get_result(); $out = $r ? $r->fetch_all(MYSQLI_ASSOC) : []; $st->close(); return $out;
}
function row(string $sql, string $types = '', array $params = []): ?array { $r = rows($sql, $types, $params); return $r[0] ?? null; }

function install_schema(): void {
    $t = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $d = db();
    $d->query("CREATE TABLE IF NOT EXISTS admins (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, email VARCHAR(190) NOT NULL UNIQUE, name VARCHAR(120) NOT NULL,
        password_hash VARCHAR(255) NOT NULL, role ENUM('admin','editor','enquiry_manager') NOT NULL DEFAULT 'admin',
        active TINYINT(1) NOT NULL DEFAULT 1, created_at DATETIME NOT NULL, last_login DATETIME NULL) $t");
    $d->query("CREATE TABLE IF NOT EXISTS enquiries (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, ref VARCHAR(24) NOT NULL UNIQUE, created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL,
        source VARCHAR(20) NOT NULL, lang VARCHAR(5) NOT NULL DEFAULT 'en', name VARCHAR(190) NOT NULL, org VARCHAR(190) NULL,
        email VARCHAR(190) NOT NULL, phone VARCHAR(60) NULL, category VARCHAR(120) NULL, service VARCHAR(190) NULL, subject VARCHAR(255) NULL,
        message TEXT NOT NULL, page VARCHAR(255) NULL,
        status ENUM('new','under_review','contacted','proposal_requested','proposal_submitted','won','lost','archived') NOT NULL DEFAULT 'new',
        KEY idx_status (status), KEY idx_created (created_at), KEY idx_email (email)) $t");
    $d->query("CREATE TABLE IF NOT EXISTS enquiry_notes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, enquiry_id INT UNSIGNED NOT NULL, admin_id INT UNSIGNED NOT NULL,
        note TEXT NOT NULL, created_at DATETIME NOT NULL, KEY idx_enq (enquiry_id),
        CONSTRAINT fk_note_enq FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
        CONSTRAINT fk_note_admin FOREIGN KEY (admin_id) REFERENCES admins(id)) $t");
    $d->query("CREATE TABLE IF NOT EXISTS rate_limits (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, bucket VARCHAR(40) NOT NULL, k VARCHAR(190) NOT NULL, created_at DATETIME NOT NULL,
        KEY idx_rl (bucket, k, created_at)) $t");
    $d->query("CREATE TABLE IF NOT EXISTS audit_log (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, created_at DATETIME NOT NULL, admin_id INT UNSIGNED NULL,
        action VARCHAR(60) NOT NULL, detail VARCHAR(255) NULL, ip VARCHAR(45) NULL) $t");
}

/* ---------- small helpers ---------- */
function h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function client_ip(): string { $ip = $_SERVER['REMOTE_ADDR'] ?? ''; return filter_var($ip, FILTER_VALIDATE_IP) ? $ip : '0.0.0.0'; }
function is_https(): bool { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (int) ($_SERVER['SERVER_PORT'] ?? 0) === 443; }
function audit(string $action, ?string $detail = null, ?int $adminId = null): void {
    try { q('INSERT INTO audit_log (created_at, admin_id, action, detail, ip) VALUES (?,?,?,?,?)', 'sisss', [now_utc(), $adminId ?? ($_SESSION['admin_id'] ?? null), $action, $detail !== null ? mb_substr($detail, 0, 250) : null, client_ip()])->close(); } catch (Throwable $e) { error_log('audit failed'); }
}

/* ---------- rate limiting (stored in the database, so it works on shared hosting) ---------- */
function rl_count(string $bucket, string $key, int $seconds): int {
    $r = row('SELECT COUNT(*) AS c FROM rate_limits WHERE bucket=? AND k=? AND created_at > ?', 'sss', [$bucket, $key, gmdate('Y-m-d H:i:s', time() - $seconds)]);
    return (int) ($r['c'] ?? 0);
}
function rl_hit(string $bucket, string $key): void {
    q('INSERT INTO rate_limits (bucket, k, created_at) VALUES (?,?,?)', 'sss', [$bucket, mb_substr($key, 0, 190), now_utc()])->close();
    if (random_int(1, 50) === 1) { q('DELETE FROM rate_limits WHERE created_at < ?', 's', [gmdate('Y-m-d H:i:s', time() - 86400)])->close(); }
}

/* ---------- admin pages only: headers, session, CSRF ---------- */
function send_admin_headers(): void {
    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    header('Cache-Control: no-store');
    header("Content-Security-Policy: default-src 'none'; style-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    header('X-Robots-Tag: noindex, nofollow');
    if (is_https()) { header('Strict-Transport-Security: max-age=31536000'); }
}
function start_admin_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_name('edu_admin');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/admin/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
    $now = time();
    if (isset($_SESSION['last']) && ($now - $_SESSION['last'] > 3600 || $now - ($_SESSION['born'] ?? $now) > 43200)) {   // 1 h idle or 12 h total
        $_SESSION = []; session_destroy(); session_start();
    }
    $_SESSION['last'] = $now; $_SESSION['born'] = $_SESSION['born'] ?? $now;
}
function csrf_token(): string { if (empty($_SESSION['csrf'])) { $_SESSION['csrf'] = bin2hex(random_bytes(32)); } return $_SESSION['csrf']; }
function csrf_field(): string { return '<input type="hidden" name="csrf" value="' . h(csrf_token()) . '">'; }
function csrf_check(): void {
    $ok = isset($_POST['csrf'], $_SESSION['csrf']) && is_string($_POST['csrf']) && hash_equals($_SESSION['csrf'], $_POST['csrf']);
    if (!$ok) { http_response_code(400); exit('Request not accepted. Go back, reload the page and try again.'); }
}
function current_admin(): ?array {
    if (empty($_SESSION['admin_id'])) return null;
    static $a = false; if ($a !== false) return $a;
    $a = row('SELECT id, email, name, role, active FROM admins WHERE id=?', 'i', [(int) $_SESSION['admin_id']]);
    if (!$a || !$a['active']) { $a = null; $_SESSION = []; }
    return $a;
}
function require_login(): array {
    $a = current_admin();
    if (!$a) { header('Location: login.php'); exit; }
    return $a;
}
function fail_page(int $code, string $msg): void { http_response_code($code); exit('<!doctype html><meta charset="utf-8"><title>Error</title><p>' . h($msg) . '</p>'); }

/* Anything unexpected: log it, show nothing technical. */
set_exception_handler(function (Throwable $e) {
    error_log('[edusmart-cms] ' . get_class($e) . ': ' . $e->getMessage());
    if (!headers_sent()) { http_response_code(500); }
    echo EDU_CMS_PUBLIC ? '' : '<!doctype html><meta charset="utf-8"><title>Error</title><p>Something went wrong. Please try again later.</p>';
});
