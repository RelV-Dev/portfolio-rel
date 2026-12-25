<?php
$cv = data_file('cv'); $site = data_file('site'); $photo = image_info($site['photo'] ?? null); $achievements = data_file('achievements'); $bySlug = array_column($projects, null, 'slug'); $cases = data_file('cases');
$file = 'files/cv-farel-putra-firmansyah' . (lang() === 'en' ? '-en' : '') . '.pdf';
$page = ['class' => 'summary-page', 'path' => ['id' => url('summary', '', 'id'), 'en' => url('summary', '', 'en')], 'type' => 'profile', 'card' => 'summary',
    'title' => t('Ringkasan untuk juri dan perekrut') . ' | Farel Putra Firmansyah',
    'description' => t('Farel Putra Firmansyah dalam satu halaman: prestasi dengan bukti, tiga karya terbaik, pengalaman memimpin, keahlian, dan CV yang bisa diunduh.')];
$page['graph'] = [person_node(), ['@type' => 'ProfilePage', 'url' => SITE . url('summary'), 'name' => $page['title'], 'inLanguage' => lang(), 'mainEntity' => ['@id' => SITE . '/#person']],
    breadcrumb_node([[t('Beranda'), url('home')], [t('Ringkasan'), url('summary')]])];
view('partials/open', compact('page'));
?>
<section class="brief-hero">
  <div class="brief-text">
    <h1>Farel Putra Firmansyah</h1>
    <p class="brief-headline"><?= e($cv['headline']) ?></p>
    <p><?= e($cv['profile']) ?></p>
    <div class="actions">
      <a class="button primary" href="<?= e(public_url($cv['cv_' . lang()] ?? '') ?: asset($file)) ?>" download><?= icon('download') ?> <?= e(t('Unduh CV (PDF)')) ?></a>
      <a class="button" href="mailto:<?= e($site['email']) ?>"><?= icon('mail') ?> <?= e($site['email']) ?></a>
      <a class="button" href="<?= e($site['linkedin']) ?>" target="_blank" rel="noopener noreferrer"><?= icon('linkedin') ?> LinkedIn</a>
      <button type="button" class="button" data-share><?= icon('share') ?> <?= e(t('Bagikan')) ?></button>
    </div>
  </div>
  <div class="brief-photo" data-loop><span class="rays" aria-hidden="true"></span><span class="sun" aria-hidden="true"></span><?php if ($photo): ?><img src="<?= e($photo['src']) ?>" width="<?= $photo['w'] ?>" height="<?= $photo['h'] ?>" alt="Farel Putra Firmansyah" fetchpriority="high"><?php else: ?><img src="<?= asset('img/farel-480.webp') ?>" srcset="<?= asset('img/farel-480.webp') ?> 480w, <?= asset('img/farel-894.webp') ?> 894w" sizes="(max-width: 860px) 60vw, 380px" width="480" height="553" alt="<?= e(t('Farel Putra Firmansyah mengenakan jaket hitam, kemeja putih, dan dasi')) ?>" fetchpriority="high"><?php endif; ?></div>
</section>
<dl class="brief-facts"><?php foreach ($cv['facts'] as $f): ?><div><dt><?= icon($f['icon']) ?> <?= e($f['label']) ?></dt><dd><?= e($f['value']) ?></dd></div><?php endforeach; ?></dl>

<section class="section">
  <h2><?= e(t('Tiga karya untuk dilihat dulu')) ?></h2>
  <ul class="brief-works">
  <?php foreach ($cv['works'] as $work): if (!$p = $bySlug[$work['slug']] ?? null) continue; ?>
    <li class="theme-<?= e($p['theme']) ?>"><a href="<?= url('works', $p['slug']) ?>">
      <span class="work-image" data-work="<?= e($p['slug']) ?>"><?php view('partials/work-image', ['p' => array_merge($p, ['alt' => ''])]); ?></span>
      <h3><?= e($p['title']) ?></h3>
      <p class="work-role"><?= icon('user') ?> <?= e($p['role']) ?></p>
      <p><?= e($work['why']) ?></p>
      <p class="work-proof"><?= icon('check') ?> <span><?= e($work['point']) ?></span></p>
      <span class="work-meta"><?= e(t('Baca ceritanya')) ?> <?= icon('right') ?></span>
    </a></li>
  <?php endforeach; ?>
  </ul>
</section>

<section class="brief-awards">
  <div class="section">
    <div class="section-head"><h2><?= e(t('Prestasi')) ?></h2><p><?= e(t('Tombol "Lihat bukti" membuka sertifikat atau foto penyerahannya. Bukti lainnya bisa diminta lewat email.')) ?></p></div>
    <ol>
    <?php foreach ($achievements as $a): ?>
      <li><span class="year"><?= e($a['year']) ?></span><strong><?= e($a['result']) ?></strong><div><h3><?= e($a['title']) ?></h3><p><?= e($a['by']) ?></p></div>
        <?php if (!empty($a['proof']) && public_url($a['proof'])): ?><?php view('partials/proof', ['a' => $a]); ?><?php endif; ?></li>
    <?php endforeach; ?>
    </ol>
  </div>
</section>

<section class="section brief-more">
  <div>
    <h2><?= e(t('Memimpin')) ?></h2>
    <ul class="lead-list"><?php foreach ($cv['leadership'] as $role): ?><li><span class="disc"><?= icon('users') ?></span><div><h3><?= e($role['title']) ?></h3><p><?= e($role['by']) ?>, <?= e($role['year']) ?></p></div></li><?php endforeach; ?></ul>
  </div>
  <div>
    <h2><?= e(t('Keahlian')) ?></h2>
    <dl class="skill-lines"><?php foreach (data_file('skills') as $group): ?><div><dt><?= icon($group['icon']) ?> <?= e($group['title']) ?></dt><dd><?= e(implode(', ', $group['tools'])) ?></dd></div><?php endforeach; ?></dl>
  </div>
</section>
<?php view('sections/contact'); view('partials/close', compact('page')); ?>
</body>
</html>
