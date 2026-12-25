</main>
<?php view('partials/footer'); if (!empty($page['home'])) view('partials/dialogs'); view('partials/chat'); view('partials/share', compact('page')); ?>
<?php if (empty($page['home'])): ?>
<div class="modal image-viewer" id="lightboxFullImg" role="dialog" aria-label="<?= e(t('Pratinjau gambar')) ?>"><img alt="" id="fullImgSrc"></div>
<?php endif; ?>
