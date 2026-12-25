<?php $other = lang() === 'en' ? 'id' : 'en'; $links = ['#featured' => 'Karya', '#achievements' => 'Prestasi', '#education' => 'Perjalanan', '#skills' => 'Keahlian', '#contact' => 'Kontak'];
$path = $page['path'][lang()]; ?>
<header class="site-header">
  <a href="<?= url('home') ?>" class="logo" aria-label="<?= e(t('RelV, beranda')) ?>"><svg viewBox="0 0 366 212" aria-hidden="true"><use href="#i-rv"/></svg></a>
  <a class="language" href="<?= $page['path'][$other] ?>" hreflang="<?= $other ?>" lang="<?= $other ?>" aria-label="<?= $other === 'en' ? 'EN, read this page in English' : 'ID, baca halaman ini dalam bahasa Indonesia' ?>"><?= icon('languages') ?> <?= strtoupper($other) ?></a>
  <button type="button" id="soundToggle" class="sound-toggle" aria-pressed="false" aria-label="<?= e(t('Nyalakan suara')) ?>"><i aria-hidden="true"><b></b><b></b><b></b><b></b></i><span aria-hidden="true"><?= e(t('Suara')) ?></span></button>
  <nav aria-label="<?= e(t('Navigasi utama')) ?>">
    <button class="menu-toggle" type="button" aria-label="<?= e(t('Buka menu')) ?>" aria-expanded="false" aria-controls="primaryNav"><span></span><span></span></button>
    <ul class="nav-links" id="primaryNav">
      <?php foreach ($links as $anchor => $label): $works = $anchor === '#featured' && empty($page['home']); ?>
      <li><a href="<?= empty($page['home']) ? ($works ? url('works') : url('home', $anchor)) : $anchor ?>"<?= $works && str_starts_with($path, url('works')) ? ' aria-current="' . ($path === url('works') ? 'page' : 'true') . '"' : '' ?>><?= e(t($label)) ?></a></li>
      <?php endforeach; ?>
      <li><a href="<?= url('summary') ?>"<?= $path === url('summary') ? ' aria-current="page"' : '' ?>><?= e(t('Ringkasan')) ?></a></li>
    </ul>
  </nav>
  <span class="sun-path" aria-hidden="true"><i></i></span>
</header>
