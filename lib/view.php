<?php
require_once __DIR__ . '/public-data.php';
require_once __DIR__ . '/site.php';
require_once __DIR__ . '/content.php';

function e($value): string { return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8'); }

/** Same-origin asset URL with a content hash, so browsers may cache it for a year. */
function asset(string $path): string {
    $hash = @md5_file(__DIR__ . '/../assets/' . $path);
    return '/assets/' . $path . ($hash ? '?v=' . substr($hash, 0, 8) : '');
}
function icon(string $name): string { return '<svg class="icon" aria-hidden="true"><use href="#i-' . preg_replace('/[^a-z0-9-]/', '', $name) . '"/></svg>'; }
/** Content in the current language: what the dashboard saved, or the file in data/. */
function data_file(string $name): array {
    static $cache = [];
    return $cache[$name . lang()] ??= stored_content($name) ?? content_file($name);
}
/** Long case studies have their own English file. */
function content_file(string $name): array {
    static $cache = [];
    $key = $name . lang();
    if (isset($cache[$key])) return $cache[$key];
    $file = __DIR__ . '/../data/' . $name;
    if (lang() === 'en' && is_file($file . '.en.json')) $data = json_decode((string)file_get_contents($file . '.en.json'), true);
    else $data = translate_all(json_decode((string)file_get_contents($file . '.json'), true));
    return $cache[$key] = is_array($data) ? $data : [];
}
function view(string $name, array $data = []): void {
    extract($data, EXTR_SKIP);
    require __DIR__ . '/../views/' . $name . '.php';
}
/** <img> with a small copy for phones when one exists. */
function picture($image, string $alt, string $sizes, string $attributes = 'loading="lazy" decoding="async"'): string {
    $info = image_info($image);
    if (!$info) return '';
    $set = $info['small'] ? ' srcset="' . e($info['small']) . ' 640w, ' . e($info['src']) . ' ' . $info['w'] . 'w" sizes="' . $sizes . '"' : '';
    return '<img src="' . e($info['src']) . '"' . $set . ' width="' . $info['w'] . '" height="' . $info['h'] . '" alt="' . e($alt) . '" ' . $attributes . '>';
}
/** Official logo for a technology, or a matching interface icon when it has none. */
function tech_icon(string $name): string {
    static $logos = ['JavaScript'=>'javascript', 'TypeScript'=>'typescript', 'React'=>'react', 'React Three Fiber'=>'react', 'Next.js'=>'nextdotjs', 'PHP'=>'php', 'Python'=>'python', 'Supabase'=>'supabase',
        'Firebase'=>'firebase', 'C++'=>'cplusplus', 'ESP32'=>'espressif', 'Three.js'=>'threedotjs', 'Blender'=>'blender', 'Figma'=>'figma', 'Canva'=>'canva', 'Photoshop'=>'adobephotoshop',
        'Illustrator'=>'adobeillustrator', 'After Effects'=>'adobeaftereffects', 'DaVinci Resolve'=>'davinciresolve', 'GSAP'=>'greensock'];
    static $icons = ['SQL'=>'database', 'Sensor IoT'=>'cpu', 'AI'=>'sparkles', 'Aplikasi web'=>'globe', 'Web app'=>'globe', 'IoT sensors'=>'cpu', 'Statistik'=>'chart', 'Statistics'=>'chart', 'Ibis Paint X'=>'brush', 'CapCut'=>'film', 'Remotion'=>'play'];
    if (isset($logos[$name])) return '<svg class="icon" aria-hidden="true"><use href="' . asset('img/tech.svg') . '#' . $logos[$name] . '"/></svg>';
    return icon($icons[$name] ?? 'code');
}
