<?php $site = data_file('site'); $chat = 'https://wa.me/' . $site['whatsapp'] . '?text=' . rawurlencode($site['whatsapp_text']);
$photo = image_info($site['photo'] ?? null); $slugs = array_column(data_file('projects'), 'slug'); ?>
<section id="home" class="hero" tabindex="-1">
  <div class="hero-text">
    <h1><span class="line"><span>Farel Putra</span></span> <span class="line"><span>Firmansyah</span></span></h1>
    <p class="hero-description"><?= e($site['intro']) ?></p>
    <div class="actions">
      <a class="button primary" href="#featured"><?= e(t('Lihat karya')) ?> <?= icon('down') ?></a>
      <a class="button" href="<?= url('summary') ?>"><?= icon('doc') ?> <?= e(t('Ringkasan 2 menit')) ?></a>
    </div>
    <div class="social-links">
      <a href="<?= e($site['github']) ?>" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><?= icon('github') ?></a>
      <a href="<?= e($site['instagram']) ?>" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><?= icon('instagram') ?></a>
      <a href="<?= e($chat) ?>" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><?= icon('whatsapp') ?></a>
      <a href="mailto:<?= e($site['email']) ?>" aria-label="Email"><?= icon('mail') ?></a>
    </div>
  </div>
  <div class="hero-portrait" data-loop>
    <span class="rings" aria-hidden="true"></span>
    <div class="panel" aria-hidden="true"><span class="rays"></span><span class="sun"></span></div>
    <canvas class="orbit-back" aria-hidden="true"></canvas>
    <canvas class="orbit-front" aria-hidden="true"></canvas>
    <nav class="orbit" aria-label="<?= e(t('Pintasan bidang karya')) ?>">
      <?php foreach (array_slice($site['orbit'], 0, 6) as $o): $target = in_array($o['target'], ['skills', 'achievements', 'education', 'gallery', 'github', 'contact', ...$slugs], true) ? $o['target'] : 'featured'; ?>
      <a class="planet" href="#<?= e($target) ?>"><b class="shade"></b><?= icon($o['icon']) ?><span><?= e($o['label']) ?></span></a>
      <?php endforeach; ?>
    </nav>
    <div class="portrait"><?php if ($photo): ?><img src="<?= e($photo['src']) ?>" width="<?= $photo['w'] ?>" height="<?= $photo['h'] ?>" alt="Farel Putra Firmansyah" fetchpriority="high"><?php else: ?><img src="<?= asset('img/farel-894.webp') ?>" srcset="<?= asset('img/farel-480.webp') ?> 480w, <?= asset('img/farel-894.webp') ?> 894w" sizes="(max-width: 860px) 78vw, 460px" width="894" height="1030" alt="<?= e(t('Farel Putra Firmansyah mengenakan jaket hitam, kemeja putih, dan dasi')) ?>" fetchpriority="high"><?php endif; ?></div>
    <div class="hero-chips">
      <button type="button" id="skyToggle" class="sky-toggle" hidden><?= icon('sun') ?> <span></span></button>
      <button type="button" id="weatherChip" class="weather-chip" hidden></button>
    </div>
    <a class="seps-pill" href="<?= url('works', 'seps') ?>" data-live="pill" hidden><?= icon('zap') ?> <span></span></a>
    <button type="button" id="motionToggle" class="motion-toggle" aria-pressed="false" aria-label="<?= e(t('Jeda animasi halaman')) ?>" title="<?= e(t('Jeda animasi')) ?>"><?= icon('pause') ?></button>
  </div>
</section>
