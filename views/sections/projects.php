<?php
$site = data_file('site');
$featured = array_filter($projects, fn($p) => !empty($p['featured']));
$others = array_filter($projects, fn($p) => empty($p['featured']));
?>
<section id="featured" class="section">
  <div class="section-head">
    <h2><?= e(t('Karya pilihan')) ?></h2>
    <p><?= e($site['featured_text']) ?></p>
  </div>
  <div class="projects">
  <?php foreach ($featured as $p): $path = url('works', $p['slug']); ?>
    <article class="project theme-<?= e($p['theme']) ?> <?= e($p['slug']) ?>" id="<?= e($p['slug']) ?>">
      <a class="project-image" href="<?= $path ?>" data-work="<?= e($p['slug']) ?>" tabindex="-1" aria-hidden="true"<?= in_array($p['slug'], ['seps', 'the-road-to-airlangga'], true) ? ' data-track="photo"' : '' ?>><?php view('partials/work-image', ['p' => $p]); ?></a>
      <div class="project-body">
        <?php view('partials/motif', ['slug' => $p['slug'], 'icon' => $p['icon'] ?? 'repo']); ?>
        <p class="project-kind"><?= e($p['kind']) ?>, <?= e($p['year']) ?></p>
        <h3><?= e($p['title']) ?></h3>
        <p><?= e($p['summary']) ?></p>
        <dl>
          <div><dt><?= icon('user') ?> <?= e(t('Peran')) ?></dt><dd><?= e($p['role']) ?></dd></div>
          <?php if (!empty($p['status'])): ?><div><dt><?= icon('activity') ?> <?= e(t('Status')) ?></dt><dd><?= e($p['status']) ?></dd></div><?php endif; ?>
        </dl>
        <ul class="chips" aria-label="<?= e(t('Teknologi')) ?>"><?php foreach ($p['stack'] as $tech): ?><li><?= tech_icon($tech) ?> <?= e(t($tech)) ?></li><?php endforeach; ?></ul>
        <div class="actions">
          <a class="button solid" href="<?= $path ?>" aria-label="<?= e(t('Baca ceritanya') . ': ' . $p['title']) ?>"><?= e(t('Baca ceritanya')) ?> <?= icon('right') ?></a>
          <?php foreach ($p['links'] as $l): ?><a class="button line" href="<?= e(public_url($l['url'])) ?>" target="_blank" rel="noopener noreferrer"><?= e($l['label']) ?> <?= icon('arrow') ?></a><?php endforeach; ?>
        </div>
      </div>
    </article>
  <?php endforeach; ?>
  </div>

  <h3 class="list-title"><?= e(t('Karya lain')) ?></h3>
  <ul class="project-list">
  <?php foreach ($others as $p): ?>
    <li id="<?= e($p['slug']) ?>">
      <span class="disc"><?= icon($p['icon']) ?></span>
      <h4><a href="<?= url('works', $p['slug']) ?>"><?= e($p['title']) ?></a></h4>
      <p><?= e($p['summary']) ?></p>
      <p class="project-meta"><?= e($p['kind']) ?><br><?= e($p['role']) ?>, <?= e($p['year']) ?></p>
      <span class="text-link" aria-hidden="true"><?= icon('right') ?></span>
    </li>
  <?php endforeach; ?>
  </ul>
</section>
