<?php
/** Every Indonesian text on the English pages must have a translation, and both case-study files must match in shape. */
require __DIR__ . '/../lib/view.php';
require __DIR__ . '/../lib/portfolio-assistant.php';
lang('en');
$projects = data_file('projects'); $cases = data_file('cases');
ob_start();
view('home', ['projects' => $projects, 'achievements' => data_file('achievements'), 'journey' => data_file('journey'), 'gallery' => [['id' => 1, 'is_visible' => true, 'category' => 'awards', 'title' => 'x', 'sub_category' => 'x', 'description' => 'x', 'github_url' => 'https://a.b', 'live_url' => 'https://a.b', 'detail_url' => 'https://a.b']], 'galleryFailed' => true]);
foreach ($projects as $i => $p) view('project', ['p' => $p, 'case' => $cases[$p['slug']] ?? [], 'next' => $projects[($i + 1) % count($projects)]]);
foreach (['works', 'summary', 'cv'] as $page) view($page, ['projects' => $projects]);
view('not-found');
ob_end_clean();
portfolio_answer([], []); portfolio_answer(['source_ids' => ['x']], ['x' => ['title' => '', 'text' => 'x', 'url' => '']]);
$missing = array_keys($GLOBALS['untranslated'] ?? []);
// Texts written in JavaScript: t('...') in the scripts, and messages that the API returns.
$words = json_decode(file_get_contents(__DIR__ . '/../data/en.ui.json'), true); $used = [];
foreach ([...glob(__DIR__ . '/../assets/js/*.js'), __DIR__ . '/../github-scene.js'] as $file) {
    preg_match_all("/\\bt\\((?:\\w+ \\? )?'((?:[^'\\\\]|\\\\.)+)'(?: : '((?:[^'\\\\]|\\\\.)+)')?/", file_get_contents($file), $found);
    $used = [...$used, ...array_filter([...$found[1], ...$found[2]])];
}
foreach ([...glob(__DIR__ . '/../api/{chat,guestbook}.php', GLOB_BRACE), __DIR__ . '/../lib/api-common.php'] as $file) { preg_match_all("/'error'\\s*=>\\s*'([^']+)'/", file_get_contents($file), $found); $used = [...$used, ...$found[1]]; }
$missing = [...$missing, ...array_map(fn($text) => 'UI: ' . $text, array_values(array_filter(array_unique($used), fn($text) => !isset($words[$text]))))];
function shape($a, $b, string $at, array &$out): void {
    if (gettype($a) !== gettype($b)) { $out[] = "Case shape differs at $at"; return; }
    if (is_array($a)) foreach (array_unique([...array_keys($a), ...array_keys($b)]) as $k) shape($a[$k] ?? null, $b[$k] ?? null, "$at/$k", $out);
    elseif (preg_match('~/(icon|image|value)$|/swatches/\d+/hex$~', $at) && !str_contains((string)$a, ' ') && !preg_match('~^[\d,.]+$~', (string)$a) && $a !== $b) $out[] = "Case value differs at $at";
}
$read = fn($name) => is_file($f = __DIR__ . "/../data/$name.json") ? json_decode(file_get_contents($f), true) : [];
shape($read('cases'), $read('cases.en'), 'cases', $missing);
if ($missing) { echo json_encode($missing, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT), "\n"; exit(1); }
echo "PASS every page, script and API message has English text, and case studies match in both languages\n";
