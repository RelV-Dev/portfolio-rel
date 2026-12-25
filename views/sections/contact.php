<?php $site = data_file('site'); ?>
<section id="contact" class="contact" data-track="rise" data-loop>
  <div class="contact-sun" aria-hidden="true"><span class="rays"></span><span class="sun"></span></div>
  <div class="contact-inner">
    <h2><?= e($site['contact_title']) ?></h2>
    <p><?= e($site['contact_text']) ?></p>
    <div class="actions">
      <a class="button primary" href="mailto:<?= e($site['email']) ?>"><?= icon('mail') ?> <?= e($site['email']) ?></a>
      <a class="button" href="https://wa.me/<?= e($site['whatsapp']) ?>" target="_blank" rel="noopener noreferrer"><?= icon('whatsapp') ?> WhatsApp</a>
    </div>
  </div>
</section>
