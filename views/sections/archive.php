<section id="gallery" class="section">
  <div class="section-head">
    <h2><?= e(t('Arsip & sertifikat')) ?></h2>
    <p><?= e(data_file('site')['archive_text']) ?></p>
  </div>
  <?php if ($galleryFailed): ?><p class="notice" role="status"><?= e(t('Arsip belum berhasil dimuat.')) ?> <a href="<?= url('home', '#gallery') ?>"><?= e(t('Coba lagi')) ?></a></p><?php endif; ?>
  <div class="gallery-nav" role="group" aria-label="<?= e(t('Saring arsip')) ?>">
    <button type="button" class="filter-btn active" aria-pressed="true" data-filter="all"><?= icon('grid') ?> <?= e(t('Semua')) ?></button>
    <button type="button" class="filter-btn" aria-pressed="false" data-filter="awards"><?= icon('trophy') ?> <?= e(t('Prestasi')) ?></button>
    <button type="button" class="filter-btn" aria-pressed="false" data-filter="certificates"><?= icon('award') ?> <?= e(t('Sertifikat')) ?></button>
    <button type="button" class="filter-btn" aria-pressed="false" data-filter="projects"><?= icon('repo') ?> <?= e(t('Proyek')) ?></button>
  </div>
  <div class="gallery-grid">
  <?php foreach ($gallery as $item): if (!$item['is_visible']) continue;
    $categoryIcon = ['projects' => 'repo', 'awards' => 'trophy'][$item['category']] ?? 'award';
    $image = public_url($item['image_url'] ?? '');
    // Ask Cloudinary for a card-sized copy instead of the original upload.
    $thumb = preg_replace('#(res\.cloudinary\.com/[^/]+/image/upload/)(v\d+/)#', '$1c_limit,w_640,q_auto,f_auto/$2', $image);
    $links = array_filter(['Kode' => public_url($item['github_url'] ?? ''), 'Demo' => public_url($item['live_url'] ?? ''), 'Lihat dokumen' => public_url($item['detail_url'] ?? '')]); ?>
    <article class="gallery-card" id="work-<?= (int)$item['id'] ?>" data-category="<?= e($item['category']) ?>">
      <div class="gallery-image"><?php if ($image): ?><img loading="lazy" decoding="async" src="<?= e($thumb) ?>" alt=""><?php else: ?><span class="no-image" aria-hidden="true"><i class="rays"></i><span class="disc"><?= icon($categoryIcon) ?></span></span><?php endif; ?></div>
      <p class="project-kind"><?= icon($categoryIcon) ?> <?= e($item['sub_category']) ?></p>
      <h3><?= e($item['title']) ?></h3>
      <p><?= e($item['description']) ?></p>
      <?php foreach ($links as $label => $url): ?><a class="text-link" href="<?= e($url) ?>" target="_blank" rel="noopener noreferrer" aria-label="<?= e(t($label) . ': ' . $item['title']) ?>"><?= icon(['Kode' => 'code', 'Demo' => 'external'][$label] ?? 'doc') ?> <?= e(t($label)) ?></a><?php endforeach; ?>
    </article>
  <?php endforeach; ?>
  </div>
  <div class="pagination" id="galleryPagination" role="group" aria-label="<?= e(t('Halaman arsip')) ?>"></div>
</section>
