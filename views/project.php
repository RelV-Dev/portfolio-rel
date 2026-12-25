<?php
require_once __DIR__ . '/../lib/demos.php';
$path = ['id' => url('works', $p['slug'], 'id'), 'en' => url('works', $p['slug'], 'en')];
$lede = ($case['lede'] ?? '') ?: $p['summary'];
$status = ($p['status'] ?? '') ?: ($case['status'] ?? '');
$page = ['scripts' => $p['slug'] === 'seps' ? ['stage', 'seps-3d'] : (isset(DEMOS[$p['slug']]) ? ['demos'] : []), 'class' => 'case-page theme-' . $p['theme'], 'path' => $path, 'type' => 'article',
    'title' => $p['title'] . ', ' . $p['kind'] . ' | Farel Putra Firmansyah', 'description' => trim($p['title'] . ': ' . $lede . (mb_strlen($p['title'] . $lede . $p['summary']) < 170 && $lede !== $p['summary'] ? ' ' . $p['summary'] : '')),
    'graph' => [person_node(), project_node($p), breadcrumb_node([[t('Beranda'), url('home')], [t('Karya'), url('works')], [$p['title'], $path[lang()]]])]];
$share = 'img/og-' . $p['slug'] . (lang() === 'en' ? '-en' : '') . '.jpg';
if (is_file(__DIR__ . '/../assets/' . $share)) $page['image'] = asset($share);
$page['image_alt'] = $p['title'] . '. ' . $lede;
$isFeatured = !empty($p['featured']);
// Small photos would blur at full width, so they stand beside the title instead.
$size = image_info($p['image'] ?? null);
$beside = !$size || $size['w'] < 900;
view('partials/open', compact('page'));
?>
<article class="case">
  <header class="case-hero<?= $beside ? ' beside' : '' ?>"<?= $size ? ' style="--ratio:' . round($size['w'] / $size['h'], 3) . '"' : '' ?>>
    <div class="case-inner">
      <nav class="crumbs" aria-label="<?= e(t('Posisi halaman')) ?>"><a href="<?= url('home') ?>"><?= e(t('Beranda')) ?></a> <?= icon('right') ?> <a href="<?= url('works') ?>"><?= e(t('Karya')) ?></a></nav>
      <div class="case-title">
        <h1><?= e($p['title']) ?></h1>
        <?php if ($isFeatured && !$beside) view('partials/motif', ['slug' => $p['slug'], 'icon' => $p['icon'] ?? 'repo']); ?>
      </div>
      <p class="case-lede"><?= e($lede) ?></p>
      <dl class="case-facts">
        <div><dt><?= icon('user') ?> <?= e(t('Peran')) ?></dt><dd><?= e($p['role']) ?></dd></div>
        <div><dt><?= icon($p['icon'] ?? 'repo') ?> <?= e(t('Bidang')) ?></dt><dd><?= e($p['kind']) ?></dd></div>
        <div><dt><?= icon('sun') ?> <?= e(t('Tahun')) ?></dt><dd><?= e($p['year']) ?></dd></div>
        <?php if ($status): ?><div><dt><?= icon('activity') ?> <?= e(t('Status')) ?></dt><dd><?= e($status) ?></dd></div><?php endif; ?>
      </dl>
      <?php if ($p['links']): ?><div class="actions"><?php foreach ($p['links'] as $l): ?><a class="button solid" href="<?= e(public_url($l['url'])) ?>" target="_blank" rel="noopener noreferrer"><?= e($l['label']) ?> <?= icon('arrow') ?></a><?php endforeach; ?></div><?php endif; ?>
    </div>
    <div class="case-image" data-work="<?= e($p['slug']) ?>"><?php view('partials/work-image', ['p' => $p, 'sizes' => '(max-width: 1240px) 92vw, 1100px', 'attributes' => 'fetchpriority="high" decoding="async"']); ?></div>
    <button type="button" id="motionToggle" class="motion-toggle" aria-pressed="false" aria-label="<?= e(t('Jeda animasi halaman')) ?>" title="<?= e(t('Jeda animasi')) ?>"><?= icon('pause') ?></button>
  </header>

  <?php if ($p['slug'] === 'seps'): ?>
  <section class="live-panel section" data-live="panel">
    <noscript><style>.live-panel{display:none}</style></noscript>
    <h2><?= e(t('Satu hari bersama SEPS')) ?></h2>
    <p class="live-state"><span></span></p>
    <dl>
      <div><dt><?= icon('zap') ?> <?= e(t('Daya')) ?></dt><dd data-value="power"></dd></div>
      <div><dt><?= icon('battery') ?> <?= e(t('Baterai')) ?></dt><dd data-value="battery"></dd></div>
      <div><dt><?= icon('temperature') ?> <?= e(t('Suhu')) ?></dt><dd data-value="temperature"></dd></div>
      <div><dt><?= icon('activity') ?> <?= e(t('Tegangan')) ?></dt><dd data-value="voltage"></dd></div>
    </dl>
    <div class="day">
      <p class="day-now"><b></b> <span></span> <button type="button" class="button small" hidden><?= icon('reset') ?> <?= e(t('Kembali ke jam sekarang')) ?></button></p>
      <div class="day-chart">
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><path class="area"/><path class="area past"/><path class="line" vector-effect="non-scaling-stroke"/></svg>
        <i class="day-sun" aria-hidden="true"></i>
        <input type="range" min="0" max="1439" step="5" aria-label="<?= e(t('Pilih jam simulasi')) ?>">
      </div>
      <p class="day-hours" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></p>
      <p class="day-help"><?= e(t('Geser jamnya untuk melihat daya panel dan isi baterai sepanjang hari.')) ?></p>
    </div>
  </section>
  <?php endif; ?>

  <?php if (!empty($case['problem'])): ?>
  <section class="section case-problem">
    <h2><?= e(t('Masalahnya')) ?></h2>
    <div><?php foreach ($case['problem'] as $text): ?><p><?= e($text) ?></p><?php endforeach; ?></div>
  </section>
  <?php endif; ?>

  <?php if (!empty($case['process'])): ?>
  <section class="section case-process">
    <h2><?= e(t('Prosesnya')) ?></h2>
    <ol class="steps" data-track="fill">
      <?php foreach ($case['process'] as $i => $step): ?>
      <li><span class="step-dot" aria-hidden="true"><?= $i + 1 ?></span><p class="step-when"><?= e($step['when']) ?></p><h3><?= e($step['title']) ?></h3><p><?= e($step['text']) ?></p></li>
      <?php endforeach; ?>
    </ol>
  </section>
  <?php endif; ?>

  <?php if ($p['slug'] === 'seps') view('partials/seps-parts'); if (isset(DEMOS[$p['slug']])) view('partials/demo', ['p' => $p]); ?>
  <?php if (!empty($case['how']['flow'])): ?>
  <section class="case-how" data-loop>
    <div class="section">
      <div class="section-head"><h2><?= e(t('Cara kerjanya')) ?></h2><p><?= e($case['how']['intro']) ?></p></div>
      <ol class="flow" style="--n:<?= count($case['how']['flow']) ?>">
        <?php foreach ($case['how']['flow'] as $node): ?><li><span class="disc"><?= icon($node['icon']) ?></span><h3><?= e($node['title']) ?></h3><p><?= e($node['text']) ?></p></li><?php endforeach; ?>
      </ol>
    </div>
  </section>
  <?php endif; ?>

  <?php if (!empty($case['swatches'])): ?>
  <section class="section"><h2><?= e(t('Warnanya')) ?></h2>
    <ul class="swatches"><?php foreach ($case['swatches'] as $colour): if (!preg_match('/^#[0-9a-f]{6}$/i', $colour['hex'])) continue; ?><li><i style="background:<?= e($colour['hex']) ?>"></i><strong><?= e($colour['name']) ?></strong><span><?= e($colour['hex']) ?></span></li><?php endforeach; ?></ul>
  </section>
  <?php endif; ?>

  <?php if (!empty($case['gallery'])): $case['gallery'] = array_filter($case['gallery'], fn($shot) => image_info($shot['image'] ?? null)); $count = min(4, count($case['gallery'])); ?>
  <section class="section case-gallery">
    <h2><?= e(t('Dari dekat')) ?></h2>
    <?php if (!empty($case['galleryNote'])): ?><p class="muted"><?= e($case['galleryNote']) ?></p><?php endif; ?>
    <div class="shots shots-<?= $count ?>">
      <?php foreach ($case['gallery'] as $shot): $shot += ['alt' => '', 'caption' => '']; $file = e(image_info($shot['image'])['src']); ?>
      <figure><button type="button" data-full-image="<?= $file ?>" data-alt="<?= e($shot['alt']) ?>" aria-label="<?= e(t('Perbesar gambar') . ': ' . $shot['alt']) ?>"><?= picture($shot['image'], $shot['alt'], '600px') ?></button><figcaption><?= e($shot['caption']) ?></figcaption></figure>
      <?php endforeach; ?>
    </div>
    <?php if (!empty($case['credit'])): ?><p class="muted credit"><?= e($case['credit']) ?></p><?php endif; ?>
  </section>
  <?php endif; ?>

  <?php if (!empty($case['results'])): ?>
  <section class="case-results">
    <div class="section">
      <h2><?= e(t('Hasilnya')) ?></h2>
      <dl class="figures"><?php foreach ($case['results'] as $r): ?><div><dt><?= e($r['label']) ?></dt><dd><?= e($r['value']) ?></dd></div><?php endforeach; ?></dl>
      <?php if (!empty($case['chart']['bars'])): $top = max(array_map('floatval', array_column($case['chart']['bars'], 'value')) ?: [1]) ?: 1; ?>
      <figure class="bars">
        <figcaption><strong><?= e($case['chart']['title'] ?? '') ?></strong><span><?= e($case['chart']['note'] ?? '') ?></span></figcaption>
        <ul><?php foreach ($case['chart']['bars'] as $bar): ?><li<?= empty($bar['best']) ? '' : ' class="best"' ?> style="--w:<?= round((float)$bar['value'] / $top, 4) ?>"><span><?= e($bar['label']) ?></span><i aria-hidden="true"></i><b><?= e(($bar['text'] ?? '') ?: ($bar['value'] ?? '')) ?></b></li><?php endforeach; ?></ul>
      </figure>
      <?php endif; ?>
    </div>
  </section>
  <?php endif; ?>

  <section class="section case-role">
    <div>
      <h2><?= e(t('Peran saya')) ?></h2>
      <ul class="ticks"><?php foreach (($case['role'] ?? []) ?: [$p['role']] as $item): ?><li><?= icon('check') ?> <?= e($item) ?></li><?php endforeach; ?></ul>
    </div>
    <?php if (!empty($p['stack'])): ?>
    <div>
      <h2><?= e(t('Alatnya')) ?></h2>
      <ul class="tools"><?php foreach ($p['stack'] as $tech): ?><li class="tech-item"><?= tech_icon($tech) ?> <?= e(t($tech)) ?></li><?php endforeach; ?></ul>
    </div>
    <?php endif; ?>
  </section>

  <?php if (!empty($case['lesson'])): ?>
  <section class="section case-lesson"><?= icon('idea') ?><div><h2><?= e(t('Yang saya pelajari')) ?></h2><p><?= e($case['lesson']) ?></p></div></section>
  <?php endif; ?>
</article>
<?php if ($next['slug'] !== $p['slug']): ?>
<a class="next-work theme-<?= e($next['theme']) ?>" href="<?= url('works', $next['slug']) ?>">
  <span class="next-text"><span><?= e(t('Karya berikutnya')) ?></span><strong><?= e($next['title']) ?></strong><span><?= e($next['kind']) ?> <?= icon('right') ?></span></span>
  <span class="next-image" data-work="<?= e($next['slug']) ?>"><?php view('partials/work-image', ['p' => array_merge($next, ['alt' => ''])]); ?></span>
</a>
<?php endif; view('partials/close', compact('page')); ?>
</body>
</html>
