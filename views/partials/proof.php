<?php /** Button that opens the proof of an award: a picture on the page, or a PDF in its own tab. */
$label = t('Lihat bukti') . ': ' . $a['title'];
if (is_pdf($a['proof'])): ?><a class="button small proof-button" href="<?= e($a['proof']) ?>" target="_blank" rel="noopener noreferrer" aria-label="<?= e($label) ?>"><?= icon('award') ?> <?= e(t('Lihat bukti')) ?></a>
<?php else: ?><button type="button" class="button small proof-button" data-full-image="<?= e($a['proof']) ?>" data-alt="<?= e(t('Bukti prestasi') . ': ' . $a['title']) ?>" aria-label="<?= e($label) ?>"><?= icon('award') ?> <?= e(t('Lihat bukti')) ?></button>
<?php endif; ?>
