<?php $hide = data_file('site')['hide'] ?? []; if (in_array('testimonials', $hide, true)) echo '<div hidden>'; ?>
<section id="testimonials" class="section">
  <div class="section-head"><h2><?= e(t('Pengalaman klien')) ?></h2></div>
  <div class="testimonials-grid-container">
    <div class="testimonials-grid" id="testimonialGrid"><p class="muted"><?= e(t('Memuat pengalaman klien…')) ?></p></div>
    <div class="pagination" id="testimonialPagination" role="group" aria-label="<?= e(t('Halaman pengalaman klien')) ?>"></div>
  </div>
  <div class="empty" id="testimonialEmpty" hidden></div>
</section>
<?php if (in_array('testimonials', $hide, true)) echo '</div>'; if (in_array('guestbook', $hide, true)) echo '<div hidden>'; ?>
<section id="guestbook" class="section guestbook">
  <div class="guestbook-head">
    <h2><?= e(t('Buku tamu')) ?></h2>
    <div class="actions">
      <button type="button" id="pauseGuestbook" class="button small" aria-pressed="false"><?= icon('pause') ?> <span><?= e(t('Jeda gerakan')) ?></span></button>
      <button type="button" id="openGuestbookModalBtn" class="button small primary"><?= icon('pen') ?> <?= e(t('Tulis pesan')) ?></button>
    </div>
  </div>
  <div class="guestbook-window" tabindex="0" role="region" aria-label="<?= e(t('Buku tamu')) ?>"><div class="guestbook-grid" id="guestbookGrid"></div></div>
  <div class="empty" id="guestbookEmpty" hidden></div>
</section>
<?php if (in_array('guestbook', $hide, true)) echo '</div>'; ?>
