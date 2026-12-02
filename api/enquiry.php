<?php
/* Public endpoint: the website's forms send a copy of each enquiry here so it is stored in the inbox.
   It never blocks the visitor: the site still emails the enquiry through Formspree whatever happens here. */
define('EDU_CMS_PUBLIC', true);
require __DIR__ . '/../admin/inc/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function out(int $code, array $body): void { http_response_code($code); echo json_encode($body); exit; }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { header('Allow: POST'); out(405, ['ok' => false]); }

/* only accept posts that come from this website's own pages (blocks other sites from using the endpoint) */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $oh = parse_url($origin, PHP_URL_HOST) ?: '';
    $host = preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '');
    $strip = fn($x) => preg_replace('/^www\./i', '', strtolower($x));
    if ($strip($oh) !== $strip($host)) { out(403, ['ok' => false]); }
}

$raw = file_get_contents('php://input', false, null, 0, 40001);
if ($raw === false || strlen($raw) > 40000) { out(413, ['ok' => false]); }
$in = json_decode($raw, true);
if (!is_array($in)) { out(400, ['ok' => false]); }
$f = (isset($in['fields']) && is_array($in['fields'])) ? $in['fields'] : [];

function clean($v, int $max): string {
    if (is_array($v)) { $v = implode(', ', array_map('strval', array_filter($v, 'is_scalar'))); }
    $v = is_scalar($v) ? (string) $v : '';
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
    return trim(mb_substr($v, 0, $max));
}
function first(array $f, array $keys, int $max): string { foreach ($keys as $k) { if (isset($f[$k]) && clean($f[$k], $max) !== '') return clean($f[$k], $max); } return ''; }

if (clean($f['website'] ?? '', 50) !== '') { out(200, ['ok' => true]); }          // honeypot filled: pretend success, store nothing

$name  = first($f, ['name', 'fullname'], 190);
$email = first($f, ['email'], 190);
$org   = first($f, ['org', 'organisation', 'organization'], 190);
$phone = first($f, ['phone', 'tel'], 60);
$cat   = first($f, ['category', 'type'], 120);
$svc   = first($f, ['service', 'interest'], 190);
$subj  = first($f, ['subject', '_subject'], 255);
$msg   = clean($in['message'] ?? ($f['message'] ?? ''), 6000);
$src   = in_array($in['source'] ?? '', ['contact', 'quote', 'lead'], true) ? $in['source'] : 'contact';
$lang  = in_array($in['lang'] ?? '', ['en', 'fr', 'rw'], true) ? $in['lang'] : 'en';
$page  = clean($in['page'] ?? '', 255);

if ($name === '' || $msg === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) { out(422, ['ok' => false]); }

try {
    $ip = client_ip();
    if (rl_count('enq_ip', $ip, 3600) >= 8 || rl_count('enq_all', 'all', 3600) >= 300) { out(429, ['ok' => false]); }
    rl_hit('enq_ip', $ip); rl_hit('enq_all', 'all');

    $alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; $ref = '';
    for ($try = 0; $try < 5; $try++) {
        $ref = 'EDU-' . gmdate('ymd') . '-'; for ($i = 0; $i < 4; $i++) { $ref .= $alphabet[random_int(0, strlen($alphabet) - 1)]; }
        try {
            $t = now_utc();
            q('INSERT INTO enquiries (ref, created_at, updated_at, source, lang, name, org, email, phone, category, service, subject, message, page) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
              'ssssssssssssss', [$ref, $t, $t, $src, $lang, $name, $org ?: null, $email, $phone ?: null, $cat ?: null, $svc ?: null, $subj ?: null, $msg, $page ?: null])->close();
            out(200, ['ok' => true, 'ref' => $ref]);
        } catch (mysqli_sql_exception $e) { if ((int) $e->getCode() !== 1062) throw $e; }   // 1062 = duplicate reference: try another
    }
    out(500, ['ok' => false]);
} catch (Throwable $e) {
    error_log('[edusmart-cms] enquiry store failed: ' . get_class($e));
    out(500, ['ok' => false]);
}
