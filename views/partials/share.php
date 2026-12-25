<?php /** Share dialog: a picture for Instagram, and the link for everywhere else. */
$address = SITE . $page['path'][lang()]; $picture = share_card('story', $page); $line = $page['title'] . "\n" . $address; ?>
<dialog id="shareDialog" class="share" aria-labelledby="shareTitle" data-title="<?= e($page['title']) ?>" data-url="<?= e($address) ?>" data-picture="<?= e($picture) ?>" data-file="relv-<?= e($page['card'] ?? 'home') ?>.jpg">
  <button type="button" class="modal-close" data-close aria-label="<?= e(t('Tutup')) ?>"><?= icon('close') ?></button>
  <img alt="<?= e(t('Kartu tegak untuk Instagram')) ?>" width="1080" height="1920" class="share-picture">
  <div class="share-ways">
    <h2 id="shareTitle"><?= e(t('Bagikan')) ?></h2>
    <p><?= e(t('Untuk Instagram pakai gambarnya. Di WhatsApp dan LinkedIn, kartu muncul sendiri dari tautannya.')) ?></p>
    <button type="button" class="button primary" data-way="picture" hidden><?= icon('instagram') ?> <?= e(t('Kirim gambar ke aplikasi')) ?></button>
    <a class="button" data-way="save" href="<?= e($picture) ?>" download="relv-<?= e($page['card'] ?? 'home') ?>.jpg"><?= icon('download') ?> <?= e(t('Simpan gambar')) ?></a>
    <a class="button" href="https://wa.me/?text=<?= e(rawurlencode($line)) ?>" target="_blank" rel="noopener noreferrer"><?= icon('whatsapp') ?> WhatsApp</a>
    <a class="button" href="https://www.linkedin.com/sharing/share-offsite/?url=<?= e(rawurlencode($address)) ?>" target="_blank" rel="noopener noreferrer"><?= icon('linkedin') ?> LinkedIn</a>
    <button type="button" class="button" data-way="copy"><?= icon('copy') ?> <span><?= e(t('Salin tautan')) ?></span></button>
    <p class="share-status" role="status"></p>
  </div>
</dialog>
