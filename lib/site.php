<?php
const SITE = 'https://relv.biz.id';
/** Page names in the address bar, per language. English pages live under /en. */
const PAGES = ['works' => ['id' => 'karya', 'en' => 'work'], 'summary' => ['id' => 'ringkasan', 'en' => 'summary'], 'cv' => ['id' => 'cv', 'en' => 'cv']];

/** Current language. Call with a value once per request to set it. */
function lang(?string $set = null): string {
    static $lang = 'id';
    if ($set !== null) $lang = $set === 'en' ? 'en' : 'id';
    return $lang;
}
function dictionary(): array {
    static $words = null;
    return $words ??= json_decode((string)file_get_contents(__DIR__ . '/../data/en.json'), true) ?: [];
}
/** Indonesian is the source text. English comes from data/en.json, and missing entries stay Indonesian. */
function t(string $text): string {
    if (lang() === 'id' || $text === '') return $text;
    if (!isset(dictionary()[$text])) $GLOBALS['untranslated'][$text] = true;
    return dictionary()[$text] ?? $text;
}
function translate_all($value, string $key = '') {
    if (is_array($value)) { foreach ($value as $k => $v) $value[$k] = translate_all($v, is_int($k) ? $key : $k); return $value; }
    return is_string($value) && !in_array($key, PLAIN_KEYS, true) ? t($value) : $value;
}
/** Address of a page: url('home', '#skills'), url('works'), url('works', 'seps'), url('summary'). */
function url(string $page, string $detail = '', ?string $lang = null): string {
    $lang ??= lang(); $root = $lang === 'en' ? '/en' : '';
    if ($page === 'home') return ($root ?: '/') . $detail;
    return $root . '/' . PAGES[$page][$lang] . ($detail !== '' ? '/' . $detail : '');
}
/** Turns a request path into [language, page, project slug], or null when nothing lives there. */
function match_route(string $path): ?array {
    if ($path === '/api/index.php') $path = '/';
    if ($path === '/sitemap.xml') return ['id', 'sitemap', ''];
    $parts = $path === '/' ? [] : explode('/', substr($path, 1));
    $lang = 'id';
    if (($parts[0] ?? '') === 'en') { $lang = 'en'; array_shift($parts); }
    if (!$parts) return [$lang, 'home', ''];
    foreach (PAGES as $page => $names) {
        if ($parts[0] !== $names[$lang]) continue;
        if (count($parts) === 1) return [$lang, $page, ''];
        if ($page === 'works' && count($parts) === 2 && in_array($parts[1], array_column(data_file('projects'), 'slug'), true)) return [$lang, 'project', $parts[1]];
    }
    return null;
}
function sitemap(): string {
    $pages = [['home', ''], ['works', ''], ['summary', '']];
    foreach (data_file('projects') as $project) $pages[] = ['works', $project['slug']];
    $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' . "\n";
    foreach ($pages as [$page, $detail]) foreach (['id', 'en'] as $lang) {
        $xml .= '  <url><loc>' . SITE . url($page, $detail, $lang) . '</loc>';
        foreach (['id', 'en'] as $other) $xml .= '<xhtml:link rel="alternate" hreflang="' . $other . '" href="' . SITE . url($page, $detail, $other) . '"/>';
        $xml .= "</url>\n";
    }
    return $xml . '</urlset>' . "\n";
}
/** Full address for a path of this site; uploads already have one. */
function absolute_url(string $address): string { return str_starts_with($address, '/') ? SITE . strtok($address, '?') : $address; }
/** schema.org description of the page being shown. */
function json_ld(array $graph): string {
    return json_encode(['@context' => 'https://schema.org', '@graph' => $graph], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_INVALID_UTF8_SUBSTITUTE);
}
function person_node(): array {
    return ['@type' => 'Person', '@id' => SITE . '/#person', 'name' => 'Farel Putra Firmansyah', 'alternateName' => 'RelV', 'url' => SITE . '/', 'image' => SITE . '/assets/img/og.jpg',
        'affiliation' => ['@type' => 'CollegeOrUniversity', 'name' => 'Universitas Airlangga'], 'alumniOf' => ['@type' => 'HighSchool', 'name' => 'SMA Negeri 3 Pati'],
        'sameAs' => array_values(array_filter(array_map(fn($name) => public_url(data_file('site')[$name] ?? ''), ['github', 'instagram', 'linkedin']))),
        'award' => array_map(fn($a) => $a['result'] . ' ' . $a['title'] . ' (' . $a['year'] . ')', data_file('achievements'))];
}
function breadcrumb_node(array $trail): array {
    $items = [];
    foreach ($trail as $i => [$name, $path]) $items[] = ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $name, 'item' => SITE . $path];
    return ['@type' => 'BreadcrumbList', 'itemListElement' => $items];
}
function project_node(array $project): array {
    $path = url('works', $project['slug']);
    $node = ['@type' => 'CreativeWork', '@id' => SITE . $path . '#work', 'url' => SITE . $path, 'name' => $project['title'], 'description' => $project['summary'], 'genre' => $project['kind'],
        'dateCreated' => substr($project['year'], 0, 4), 'inLanguage' => lang(), 'creator' => ['@id' => SITE . '/#person']];
    if ($image = image_info($project['image'] ?? null)) $node['image'] = absolute_url($image['src']);
    if (!empty($project['stack'])) $node['keywords'] = implode(', ', $project['stack']);
    return $node;
}
