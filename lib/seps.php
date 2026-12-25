<?php
/** Keeps only the values visitors may see. Network address, signal and device token never leave this function. */
function seps_reading(array $body): ?array {
    $limits = ['voltage' => [0, 30], 'current' => [-20000, 20000], 'power' => [0, 100000], 'temperature' => [-20, 120]];
    foreach ($limits as $name => [$low, $high]) {
        $value = $body[$name] ?? null;
        if (!is_int($value) && !is_float($value) || $value < $low || $value > $high) return null;
    }
    $battery = $body['soc_pct'] ?? null;
    if (!is_int($battery) && !is_float($battery) || $battery < 0 || $battery > 100) $battery = null;
    return ['p_voltage' => $body['voltage'], 'p_current' => $body['current'], 'p_power' => $body['power'], 'p_temperature' => $body['temperature'], 'p_battery' => $battery];
}
function seps_latest(): ?array {
    $ch = curl_init(SUPABASE_URL . '/rest/v1/seps_live?select=*&limit=1');
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 2, CURLOPT_TIMEOUT => 4, CURLOPT_HTTPHEADER => ['apikey: ' . SUPABASE_KEY, 'Authorization: Bearer ' . SUPABASE_KEY]]);
    $raw = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $row = $status === 200 ? (json_decode($raw ?: '', true)[0] ?? null) : null;
    if (!is_array($row)) return null;
    return ['voltage_v' => (float)$row['voltage_v'], 'current_ma' => (float)$row['current_ma'], 'power_mw' => (float)$row['power_mw'], 'temperature_c' => (float)$row['temperature_c'],
        'battery_pct' => $row['battery_pct'] === null ? null : (float)$row['battery_pct'], 'age_seconds' => max(0, time() - strtotime($row['recorded_at']))];
}
