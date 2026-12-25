<?php
/** Shows the admin a page with unsaved content. Nothing is stored. */
require_once __DIR__ . '/../lib/view.php';
function refuse(int $status, string $message): void { http_response_code($status); header('Content-Type: text/plain; charset=utf-8'); echo $message; exit; }
header('Cache-Control: no-store'); header('X-Robots-Tag: noindex'); header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') refuse(405, 'Metode tidak didukung.');
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0 || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin') refuse(403, 'Permintaan tidak diizinkan.');
$token = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
if (!preg_match('/^[A-Za-z0-9._-]{20,8192}$/', $token)) refuse(401, 'Masuk dulu.');
$ch = curl_init(SUPABASE_URL . '/rest/v1/rpc/is_portfolio_admin');
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_TIMEOUT => 6, CURLOPT_HTTPHEADER => ['apikey: ' . SUPABASE_KEY, 'Authorization: Bearer ' . $token]]);
$raw = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
if ($status !== 200 || json_decode((string)$raw) !== true) refuse(403, 'Akun ini bukan admin.');
$raw = file_get_contents('php://input', false, null, 0, 1500001);
$body = strlen($raw) > 1500000 ? null : json_decode($raw, true);
if (!is_array($body) || !in_array($body['name'] ?? '', DOCUMENTS, true) || !is_array($body['value'] ?? null) || !preg_match('#^/[a-z0-9/-]*$#', $body['path'] ?? '')) refuse(400, 'Isi pratinjau tidak valid.');
$GLOBALS['site_content'] = [$body['name'] => $body['value']] + site_content();
define('PREVIEW', true);
$_SERVER['REQUEST_URI'] = $body['path'];
require __DIR__ . '/index.php';
