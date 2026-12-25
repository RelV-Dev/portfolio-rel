<?php
/** Expects $page: title, description, path (language => address), graph, and optionally card (name of its share cards), image_alt, home. */
$home = !empty($page['home']);
$image = SITE . share_card('og', $page);
$verification = $home ? preg_replace('/[^A-Za-z0-9_-]/', '', (string)(data_file('site')['google_verification'] ?? '')) : '';
$here = SITE . $page['path'][lang()];
?>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= e($page['title']) ?></title>
<meta name="description" content="<?= e($page['description']) ?>">
<meta name="author" content="Farel Putra Firmansyah">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#12100D">
<link rel="canonical" href="<?= $here ?>">
<link rel="alternate" hreflang="id" href="<?= SITE . $page['path']['id'] ?>">
<link rel="alternate" hreflang="en" href="<?= SITE . $page['path']['en'] ?>">
<link rel="alternate" hreflang="x-default" href="<?= SITE . $page['path']['id'] ?>">
<?php if ($verification): ?><meta name="google-site-verification" content="<?= e($verification) ?>">
<?php endif; ?>
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="<?= asset('img/favicon.svg') ?>" type="image/svg+xml">
<link rel="apple-touch-icon" sizes="180x180" href="<?= asset('img/apple-touch-icon.png') ?>">
<meta property="og:locale" content="<?= lang() === 'en' ? 'en_US' : 'id_ID' ?>">
<meta property="og:locale:alternate" content="<?= lang() === 'en' ? 'id_ID' : 'en_US' ?>">
<meta property="og:site_name" content="RelV, Farel Putra Firmansyah">
<meta property="og:type" content="<?= $page['type'] ?? 'website' ?>">
<meta property="og:url" content="<?= $here ?>">
<meta property="og:title" content="<?= e($page['title']) ?>">
<meta property="og:description" content="<?= e($page['description']) ?>">
<meta property="og:image" content="<?= $image ?>">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="<?= e($page['image_alt'] ?? t('Farel Putra Firmansyah di depan matahari emas dengan latar maroon')) ?>">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image:alt" content="<?= e($page['image_alt'] ?? t('Farel Putra Firmansyah di depan matahari emas dengan latar maroon')) ?>">
<link rel="preload" href="/assets/fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="<?= asset('css/site.css') ?>">
<link rel="stylesheet" href="<?= asset('css/widgets.css') ?>">
<?php if (!$home): ?><link rel="stylesheet" href="<?= asset('css/pages.css') ?>"><?php endif; ?>
<link rel="stylesheet" href="<?= asset('css/stage.css') ?>">
<?php if (in_array('demos', $page['scripts'] ?? [], true)): ?><link rel="stylesheet" href="<?= asset('css/demos.css') ?>"><?php endif; ?>
<link rel="stylesheet" href="<?= asset('css/motion.css') ?>">
<script type="application/ld+json"><?= json_ld($page['graph']) ?></script>
<?php if (lang() === 'en'): ?><script type="application/json" id="words"><?= json_encode(json_decode((string)file_get_contents(__DIR__ . '/../../data/en.ui.json'), true), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?></script><?php endif; ?>
<script><?= file_get_contents(__DIR__ . '/../../assets/js/transitions.js') ?></script>
<?php foreach ($home ? ['site', 'motion', 'sound', 'sky', 'solar', 'weather', 'live', 'stage', 'journey', 'cursor', 'community', 'chat', 'github-loader'] : ['site', 'motion', 'sound', 'live', 'cursor', 'chat', ...$page['scripts'] ?? []] as $script): ?>
<script src="<?= asset("js/$script.js") ?>" defer></script>
<?php endforeach; ?>
<?php if ($home): ?><script src="/portfolio-ui.js" defer></script><?php endif; ?>
<script type="speculationrules">{"prefetch":[{"where":{"href_matches":["/karya*","/ringkasan","/en*"]},"eagerness":"moderate"}]}</script>
