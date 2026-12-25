<!DOCTYPE html>
<html lang="<?= lang() ?>"<?= empty($page['home']) ? '' : ' data-home' ?>>
<head>
<?php view('partials/head', compact('page')); ?>
</head>
<body<?= empty($page['class']) ? '' : ' class="' . e($page['class']) . '"' ?>>
<a class="skip-link" href="#<?= empty($page['home']) ? 'main' : 'home' ?>"><?= e(t('Lewati ke konten')) ?></a>
<?php view('partials/icons'); view('partials/nav', compact('page')); ?>
<?php if (!empty($page['home'])): ?><div class="curtain" aria-hidden="true"><i></i><svg viewBox="36 30 366 212"><use href="#i-rv"/></svg></div><?php endif; ?>
<main id="main" tabindex="-1">
