<?php
$page = ['class' => 'works-page', 'card' => 'works', 'path' => ['id' => url('works', '', 'id'), 'en' => url('works', '', 'en')],
    'title' => t('Semua karya') . ' | Farel Putra Firmansyah',
    'description' => t('Karya Farel Putra Firmansyah: energi surya, aplikasi web, 3D interaktif, jaringan, animasi, dan desain. Lengkap dengan masalah, proses, dan peran.')];
$items = [];
foreach ($projects as $i => $p) $items[] = ['@type' => 'ListItem', 'position' => $i + 1, 'url' => SITE . url('works', $p['slug']), 'name' => $p['title']];
$page['graph'] = [person_node(), ['@type' => 'CollectionPage', 'url' => SITE . url('works'), 'name' => t('Semua karya'), 'inLanguage' => lang(), 'about' => ['@id' => SITE . '/#person'], 'mainEntity' => ['@type' => 'ItemList', 'itemListElement' => $items]],
    breadcrumb_node([[t('Beranda'), url('home')], [t('Karya'), url('works')]])];
view('partials/open', compact('page'));
?>
<section class="section works">
  <div class="section-head">
    <h1><?= e(t('Semua karya')) ?></h1>
    <p><?= e(t('Setiap karya punya cerita: masalah yang saya temui, cara saya mengerjakannya, dan apa yang akhirnya berjalan.')) ?></p>
  </div>
  <ul class="work-grid">
  <?php foreach ($projects as $i => $p): ?>
    <li class="work-card theme-<?= e($p['theme']) ?><?= empty($p['featured']) ? '' : ' large' ?>"><a href="<?= url('works', $p['slug']) ?>">
      <span class="work-image" data-work="<?= e($p['slug']) ?>"><?php view('partials/work-image', ['p' => array_merge($p, ['alt' => '']), 'attributes' => $i < 2 ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"']); ?></span>
      <h2><?= e($p['title']) ?></h2>
      <p><?= e($p['summary']) ?></p>
      <span class="work-meta"><?= e($p['kind']) ?>, <?= e($p['year']) ?> <?= icon('right') ?></span>
    </a></li>
  <?php endforeach; ?>
  </ul>
</section>
<?php view('partials/close', compact('page')); ?>
</body>
</html>
