<?php
require_once __DIR__ . '/../lib/view.php';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
// One address per page: /karya/ moves to /karya.
if ($path !== '/' && str_ends_with($path, '/') && match_route(rtrim($path, '/'))) {
    header('Location: ' . rtrim($path, '/'), true, 308);
    exit;
}
header('X-Content-Type-Options: nosniff'); header('X-Frame-Options: SAMEORIGIN'); header('Referrer-Policy: strict-origin-when-cross-origin');
$route = match_route($path);
if ($path === '/dashboard' || $path === '/dashboard.html') {
    if ($path !== '/dashboard') { header('Location: /dashboard', true, 308); exit; }
    header('Cache-Control: no-store'); header('X-Robots-Tag: noindex'); header('X-Frame-Options: DENY'); header('Referrer-Policy: same-origin'); header('X-Content-Type-Options: nosniff');
    header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob: " . SUPABASE_URL . "; connect-src 'self' https://res.cloudinary.com " . SUPABASE_URL . "; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    view('dashboard');
    exit;
}
if (!$route) {
    // Unknown paths must not be indexed as copies of the homepage.
    lang(str_starts_with($path, '/en/') ? 'en' : 'id');
    http_response_code(404);
    header('X-Robots-Tag: noindex');
    view('not-found');
    exit;
}
[$language, $page, $slug] = $route;
lang($language);
// The CDN keeps a page for five minutes, so archive edits still appear quickly.
$projects = data_file('projects');
// A page made while the database was away is shown, but never kept.
header('Cache-Control: ' . (defined('PREVIEW') || !empty($GLOBALS['content_outage']) ? 'no-store' : 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400'));
if ($page === 'sitemap') { header('Content-Type: application/xml; charset=utf-8'); echo sitemap(); exit; }
if ($page === 'home') {
    $gallery = portfolio_gallery();
    if ($gallery === null) header('Cache-Control: no-store');
    view('home', ['projects' => $projects, 'achievements' => data_file('achievements'), 'journey' => data_file('journey'), 'gallery' => $gallery ?? [], 'galleryFailed' => $gallery === null]);
} elseif ($page === 'project') {
    $index = array_search($slug, array_column($projects, 'slug'), true);
    view('project', ['p' => $projects[$index], 'case' => data_file('cases')[$slug] ?? [], 'next' => $projects[($index + 1) % count($projects)]]);
} else {
    if ($page === 'cv') header('X-Robots-Tag: noindex');
    view($page, ['projects' => $projects]);
}
