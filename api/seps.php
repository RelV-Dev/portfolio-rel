<?php
// GET: the latest reading for visitors. POST: the SEPS device reports one, in the format its firmware already sends.
require_once __DIR__ . '/../lib/api-common.php';
require_once __DIR__ . '/../lib/seps.php';
api_headers();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    header('Cache-Control: public, max-age=0, s-maxage=10');
    api_response(200, ['reading' => seps_latest()]);
}
$token = getenv('SEPS_DEVICE_TOKEN');
if (!$token) { error_log('Portfolio configuration missing: SEPS_DEVICE_TOKEN'); api_response(503, ['error' => 'Penerima data SEPS belum dikonfigurasi.', 'code' => 'configuration_missing']); }
$body = api_body();
if (!is_string($body['device_token'] ?? null) || !hash_equals($token, $body['device_token'])) api_response(401, ['error' => 'Token perangkat tidak cocok.']);
$reading = seps_reading($body);
if (!$reading) api_response(422, ['error' => 'Data sensor tidak lengkap atau di luar batas wajar.']);
[$status] = service_request('rpc/record_seps_reading', $reading);
if ($status < 200 || $status >= 300) { error_log('SEPS reading not stored: HTTP ' . $status); api_response(503, ['error' => 'Data belum tersimpan.']); }
api_response(200, ['success' => true]);
