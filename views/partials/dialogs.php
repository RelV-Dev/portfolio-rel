<div class="modal" id="guestbookModalOverlay">
  <div class="modal-card narrow">
    <button type="button" class="modal-close" id="closeGuestbookModalBtn"><?= icon('close') ?></button>
    <h2><?= e(t('Tulis pesan')) ?></h2>
    <p class="muted"><?= e(t('Pesan tampil setelah saya setujui.')) ?></p>
    <form id="guestbookForm">
      <div class="honeypot" aria-hidden="true"><label>Website<input id="guestbookWebsite" tabindex="-1" autocomplete="off"></label></div>
      <label for="guestbookName"><?= e(t('Nama')) ?></label>
      <input type="text" id="guestbookName" maxlength="30" required autocomplete="name">
      <span class="label" id="ratingLabel"><?= e(t('Rating')) ?></span>
      <div class="stars" id="starRatingWrapper" role="group" aria-labelledby="ratingLabel">
        <?php for ($i = 1; $i <= 5; $i++): ?><button type="button" class="star-btn" data-value="<?= $i ?>" aria-label="<?= e(t('Rating')) . ' ' . $i ?>/5"><?= icon('star') ?></button><?php endfor; ?>
      </div>
      <input type="hidden" id="guestbookRating" value="5">
      <label for="guestbookMessage"><?= e(t('Pesan (maksimal 200 karakter)')) ?></label>
      <textarea id="guestbookMessage" maxlength="200" rows="4" required></textarea>
      <button type="submit" class="button primary" id="guestbookSubmitBtn"><?= e(t('Kirim pesan')) ?></button>
    </form>
  </div>
</div>
<div class="modal" id="lightboxOverlay">
  <div class="modal-card">
    <button type="button" class="modal-close" id="lightboxClose"><?= icon('close') ?></button>
    <h2 id="lightboxTitle"><?= e(t('Detail proyek')) ?></h2>
    <div id="lightboxBody"></div>
  </div>
</div>
<div class="modal" id="journeyModal" hidden>
  <div class="modal-card">
    <button type="button" class="modal-close" id="journeyModalClose"><?= icon('close') ?></button>
    <span class="journey-year" id="journeyModalYear"></span>
    <h2 id="journeyModalTitle"></h2>
    <div id="journeyModalBody"></div>
  </div>
</div>
<div class="modal image-viewer" id="lightboxFullImg"><img alt="<?= e(t('Pratinjau ukuran penuh')) ?>" id="fullImgSrc"></div>
<div id="toastContainer" role="status" aria-live="polite"></div>
