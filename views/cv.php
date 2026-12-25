<?php /** Printable CV. scripts/build-cv.cjs turns this page into the PDFs in assets/files. */
$cv = data_file('cv'); $site = data_file('site'); $bySlug = array_column($projects, null, 'slug'); ?>
<!DOCTYPE html>
<html lang="<?= lang() ?>">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>CV Farel Putra Firmansyah</title>
<link rel="stylesheet" href="<?= asset('css/cv.css') ?>">
</head>
<body>
<?php view('partials/icons'); ?>
<main class="sheet">
  <header>
    <div class="photo"><?php $photo = image_info($site['photo'] ?? null) ?? ['src' => asset('img/farel-480.webp'), 'w' => 480, 'h' => 553]; ?><img src="<?= e($photo['src']) ?>" width="<?= $photo['w'] ?>" height="<?= $photo['h'] ?>" alt=""></div>
    <div><h1>Farel Putra Firmansyah</h1><p class="headline"><?= e($cv['headline']) ?></p>
      <ul class="contact"><li><?= icon('mail') ?> <a href="mailto:<?= e($site['email']) ?>"><?= e($site['email']) ?></a></li><li><?= icon('globe') ?> <a href="<?= SITE . url('home') ?>">relv.biz.id</a></li><li><?= icon('github') ?> <a href="<?= e($site['github']) ?>"><?= e(basename($site['github'])) ?></a></li><li><?= icon('linkedin') ?> <a href="<?= e($site['linkedin']) ?>"><?= e(basename($site['linkedin'])) ?></a></li></ul>
    </div>
  </header>
  <div class="columns">
    <div>
      <section><h2><?= e(t('Profil')) ?></h2><p><?= e($cv['profile']) ?></p></section>
      <section><h2><?= e(t('Karya pilihan')) ?></h2>
        <?php foreach ($cv['works'] as $work): if (!$p = $bySlug[$work['slug']] ?? null) continue; ?><article><h3><a href="<?= SITE . url('works', $p['slug']) ?>"><?= e($p['title']) ?></a> <span><?= e($p['kind']) ?>, <?= e($p['year']) ?></span></h3><p class="role"><?= e($p['role']) ?></p><p><?= e($work['why']) ?> <?= e($work['point']) ?></p></article><?php endforeach; ?>
      </section>
      <section><h2><?= e(t('Prestasi')) ?></h2>
        <ul class="awards"><?php foreach (data_file('achievements') as $a): ?><li><b><?= e($a['result']) ?></b><div><?= e($a['title']) ?><small><?= e($a['by']) ?></small></div><span><?= e($a['year']) ?></span></li><?php endforeach; ?></ul>
      </section>
    </div>
    <aside>
      <section><h2><?= e(t('Pendidikan')) ?></h2><?php foreach ($cv['education'] as $x): ?><article><h3><?= e($x['title']) ?></h3><p><?= e($x['by']) ?><br><?= e($x['year']) ?></p></article><?php endforeach; ?></section>
      <section><h2><?= e(t('Memimpin')) ?></h2><?php foreach ($cv['leadership'] as $x): ?><article><h3><?= e($x['title']) ?></h3><p><?= e($x['by']) ?><br><?= e($x['year']) ?></p></article><?php endforeach; ?></section>
      <section><h2><?= e(t('Keahlian')) ?></h2><?php foreach (data_file('skills') as $g): ?><article><h3><?= e($g['title']) ?></h3><p><?= e(implode(', ', $g['tools'])) ?></p></article><?php endforeach; ?></section>
    </aside>
  </div>
</main>
</body>
</html>
