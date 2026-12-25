<?php
/**
 * Editable content. The dashboard stores one document per part of the site in Supabase (table site_content);
 * the files in data/ are the starting point and the fallback.
 * In a document, a text with a translation is {"id": "...", "en": "..."}; a plain string has no translation yet.
 */
require_once __DIR__ . '/../config.php';
const DOCUMENTS = ['projects', 'achievements', 'journey', 'skills', 'cv', 'site'];
/** Keys whose value is the same in every language. */
const PLAIN_KEYS = ['slug', 'icon', 'image', 'theme', 'url', 'stack', 'tools', 'proof', 'email', 'whatsapp', 'github', 'instagram', 'linkedin', 'target', 'city', 'hex', 'key', 'photo', 'cv_id', 'cv_en', 'src', 'small', 'hide', 'google_verification'];
/** Places the journey map can show: x, y, then where the name goes. */
const MAP_CITIES = ['Pati' => [357, 202, 0, -16, 'middle'], 'Surabaya' => [642, 289, 16, 5, 'start'], 'Yogyakarta' => [245, 378, 0, 28, 'middle'], 'Malang' => [620, 403, 0, 26, 'middle'],
    'Semarang' => [254, 239, 0, -16, 'middle'], 'Kudus' => [324, 210, -14, 5, 'end'], 'Solo' => [320, 340, 0, 26, 'middle'], 'Madiun' => [437, 350, 0, 26, 'middle'], 'Kediri' => [520, 382, 0, 26, 'middle'], 'Jember' => [800, 441, 0, 26, 'middle']];

/** Asks the database once per request. Empty when the table does not exist yet, so the files are used. */
function site_content(): array {
    if (isset($GLOBALS['site_content'])) return $GLOBALS['site_content'];
    $ch = curl_init(SUPABASE_URL . '/rest/v1/rpc/public_site_content');
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 2, CURLOPT_TIMEOUT => 4, CURLOPT_HTTPHEADER => ['apikey: ' . SUPABASE_KEY, 'Authorization: Bearer ' . SUPABASE_KEY]]);
    $raw = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $documents = $status === 200 ? json_decode((string)$raw, true) : [];
    // 404 means the migration has not run. Anything else is an outage: show the files, but let nobody keep that copy.
    $GLOBALS['content_outage'] = $status !== 404 && ($status !== 200 || !is_array($documents));
    return $GLOBALS['site_content'] = is_array($documents) ? $documents : [];
}
/** Picks one language out of a document. */
function localize($value, string $key = '') {
    if (is_array($value)) {
        if (array_key_exists('id', $value) && !array_diff(array_keys($value), ['id', 'en'])) return lang() === 'en' ? (($value['en'] ?? '') ?: t((string)$value['id'])) : (string)$value['id'];
        foreach ($value as $k => $v) $value[$k] = localize($v, is_int($k) ? $key : $k);
        return $value;
    }
    return is_string($value) && !in_array($key, PLAIN_KEYS, true) ? t($value) : $value;
}
/** Content written in the dashboard, shaped like the matching file, or null when that part was never saved. */
function stored_content(string $name): ?array {
    $document = site_content()[$name === 'cases' ? 'projects' : $name] ?? null;
    if (!is_array($document)) return null;
    $value = localize($document);
    if ($name === 'cases') return array_column($value, 'case', 'slug');
    if ($name === 'journey') return array_map(fn($stage) => array_diff_key($stage, ['key' => 1]), array_column($value, null, 'key'));
    if ($name !== 'projects') return $value;
    foreach ($value as &$p) {
        unset($p['case']);
        $p += ['kind' => '', 'year' => '', 'role' => '', 'summary' => '', 'theme' => 'dark', 'links' => [], 'stack' => [], 'alt' => ''];
        $p['icon'] = ($p['icon'] ?? '') ?: 'repo';
        $p['links'] = array_values(array_filter($p['links'], fn($l) => public_url($l['url'] ?? '') !== ''));
    }
    return $value;
}
/** The files in the shape the dashboard edits: both languages side by side. */
function content_defaults(): array {
    $before = lang(); $read = [];
    foreach (['id', 'en'] as $language) { lang($language); foreach ([...DOCUMENTS, 'cases'] as $name) $read[$language][$name] = content_file($name); }
    lang($before);
    $pair = function ($id, $en, string $key = '') use (&$pair) {
        if (is_array($id)) { $out = []; foreach ($id as $k => $v) $out[$k] = $pair($v, $en[$k] ?? null, is_int($k) ? $key : $k); return $out; }
        return is_string($id) && $id !== '' && is_string($en) && !in_array($key, PLAIN_KEYS, true) ? ['id' => $id, 'en' => $en] : $id;
    };
    $out = [];
    foreach ([...DOCUMENTS, 'cases'] as $name) $out[$name] = $pair($read['id'][$name], $read['en'][$name]);
    foreach ($out['projects'] as &$project) {
        $case = $out['cases'][$project['slug']] ?? [];
        if (empty($project['status']) && !empty($case['status'])) $project['status'] = $case['status'];
        unset($case['status']);
        $project['case'] = $case ?: (object)[];
    }
    unset($project, $out['cases']);
    $out['journey'] = array_map(fn($key, $stage) => ['key' => $key] + $stage, array_keys($out['journey']), $out['journey']);
    return $out;
}
/** Certificates are pictures shown on the page, or PDF files that open in their own tab. */
function is_pdf(string $address): bool { return (bool)preg_match('/\.pdf$/i', (string)parse_url($address, PHP_URL_PATH)); }
/** Address and size of a picture: a file in assets/img, or an upload {src, small, w, h}. */
function image_info($image): ?array {
    if (is_array($image)) {
        $src = public_url($image['src'] ?? ''); if ($src === '') return null;
        return ['src' => $src, 'small' => public_url($image['small'] ?? ''), 'w' => max(1, (int)($image['w'] ?? 1200)), 'h' => max(1, (int)($image['h'] ?? 750))];
    }
    if (!is_string($image) || !preg_match('/^[a-z0-9-]+$/', $image)) return null;
    $folder = __DIR__ . '/../assets/img/' . $image; $size = @getimagesize($folder . '.webp');
    return $size ? ['src' => asset("img/$image.webp"), 'small' => is_file($folder . '-sm.webp') ? asset("img/$image-sm.webp") : '', 'w' => $size[0], 'h' => $size[1]] : null;
}
/** Roads between the stops of the journey, bending to alternate sides so they stay apart. */
function map_roads(array $stops): array {
    $roads = [];
    for ($i = 1; $i < count($stops); $i++) {
        [$ax, $ay] = MAP_CITIES[$stops[$i - 1]['city']]; [$bx, $by] = MAP_CITIES[$stops[$i]['city']];
        $bend = ($i % 2 ? .2 : -.2) * ($bx < $ax ? -1 : 1);
        $roads[] = sprintf('M%d %dQ%d %d %d %d', $ax, $ay, ($ax + $bx) / 2 - ($by - $ay) * $bend, ($ay + $by) / 2 + ($bx - $ax) * $bend, $bx, $by);
    }
    return $roads;
}
