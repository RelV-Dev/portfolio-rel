<?php /** Local stand-in for the routes in vercel.json: php -S 127.0.0.1:8765 -t . tests/router.php */
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
if ($path !== '/' && is_file($_SERVER['DOCUMENT_ROOT'] . $path)) return false;
require $_SERVER['DOCUMENT_ROOT'] . '/api/index.php';
