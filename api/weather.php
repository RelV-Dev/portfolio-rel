<?php
// The weather in Surabaya right now, for the sky behind the portrait. Asked from the server and cached,
// so visitors' addresses never reach the weather service. Data: Open-Meteo, CC BY 4.0.
require_once __DIR__ . '/../lib/api-common.php';
api_headers();
$request = curl_init('https://api.open-meteo.com/v1/forecast?latitude=-7.27&longitude=112.78&current=temperature_2m,cloud_cover,weather_code&timezone=Asia%2FJakarta');
curl_setopt_array($request, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 2, CURLOPT_TIMEOUT => 4]);
$body = curl_exec($request);
$status = curl_getinfo($request, CURLINFO_HTTP_CODE);
$now = $status === 200 ? (json_decode((string)$body, true)['current'] ?? null) : null;
if (!is_numeric($now['temperature_2m'] ?? null) || !is_numeric($now['weather_code'] ?? null)) {
    header('Cache-Control: public, max-age=0, s-maxage=120');
    api_response(200, ['weather' => null]);
}
header('Cache-Control: public, max-age=300, s-maxage=900, stale-while-revalidate=3600');
api_response(200, ['weather' => ['temperature' => round((float)$now['temperature_2m']), 'code' => (int)$now['weather_code'], 'cloud' => (int)($now['cloud_cover'] ?? 0)]]);
