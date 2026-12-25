<?php /** Private dashboard. Everything it shows is loaded after sign-in, and the database decides who may read it. */
preg_match_all('/<symbol id="i-([a-z0-9-]+)"/', (string)file_get_contents(__DIR__ . '/partials/icons.php'), $symbols);
$plain = ['rv', 'arrow', 'down', 'close', 'left', 'right', 'trash', 'send', 'reset', 'pause', 'external', 'download', 'languages'];
$images = [];
foreach (glob(__DIR__ . '/../assets/img/*.webp') as $file) { $name = basename($file, '.webp'); if (!preg_match('/^(avatar|farel-\d+)$|-sm$/', $name)) $images[] = $name; }
$boot = ['url' => SUPABASE_URL, 'key' => SUPABASE_KEY, 'defaults' => content_defaults(), 'icons' => array_values(array_diff($symbols[1], $plain)), 'images' => $images, 'cities' => array_keys(MAP_CITIES)];
?>
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#12100D">
<title>Dashboard RelV</title>
<link rel="icon" href="<?= asset('img/favicon.svg') ?>" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="<?= asset('css/site.css') ?>"><link rel="stylesheet" href="<?= asset('css/dashboard.css') ?>">
<script type="application/json" id="boot"><?= json_encode($boot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<script src="<?= asset('js/supabase-2.121.0.js') ?>" defer></script>
<script src="<?= asset('js/dashboard-forms.js') ?>" defer></script>
<script src="<?= asset('js/dashboard.js') ?>" defer></script>
</head>
<body class="dash">
<?php view('partials/icons'); view('partials/icons-admin'); ?>
<noscript><p class="dash-note">Dashboard membutuhkan JavaScript.</p></noscript>
<main id="login" class="login" hidden>
  <div class="login-sky" aria-hidden="true"><span class="rays"></span><span class="sun"></span></div>
  <form id="loginForm" class="login-form">
    <svg class="login-logo" viewBox="0 0 366 212" aria-hidden="true"><use href="#i-rv"/></svg>
    <h1>Masuk ke dashboard</h1>
    <p>Atur karya, prestasi, sertifikat, dan semua isi situsmu.</p>
    <label for="loginEmail">Email</label><input id="loginEmail" type="email" autocomplete="username" required>
    <label for="loginPassword">Kata sandi</label><input id="loginPassword" type="password" autocomplete="current-password" required>
    <p class="field-error" id="loginError" role="alert"></p>
    <button class="button primary" type="submit"><?= icon('key') ?> <span>Masuk</span></button>
    <a class="text-link" href="/">Kembali ke situs</a>
  </form>
</main>
<div id="app" class="app" hidden>
  <a class="skip-link" href="#main">Langsung ke isi</a>
  <header class="dash-bar">
    <button type="button" id="menuButton" class="icon-button" aria-label="Buka menu" aria-expanded="false" aria-controls="side"><?= icon('menu') ?></button>
    <a href="#/" class="logo" aria-label="Dashboard, ringkasan"><svg viewBox="0 0 366 212" aria-hidden="true"><use href="#i-rv"/></svg></a>
  </header>
  <nav id="side" class="side" aria-label="Menu dashboard"></nav>
  <main id="main" class="dash-main" tabindex="-1"></main>
</div>
<dialog id="ask" class="ask"></dialog>
<dialog id="preview" class="preview" aria-label="Pratinjau halaman"></dialog>
<div id="toasts" class="toasts" role="status" aria-live="polite"></div>
</body>
</html>
