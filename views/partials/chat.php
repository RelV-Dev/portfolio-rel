<div class="chat-widget" id="chatWidgetContainer">
  <div class="chat-window" id="chatWindow" role="dialog" aria-label="<?= e(t('Asisten portofolio Farel')) ?>" inert>
    <div class="chat-header">
      <div><strong><?= e(t('Asisten Farel')) ?></strong><span class="chat-status"><span class="status-dot" id="statusDot"></span><span id="statusText"><?= e(t('Menghubungkan…')) ?></span></span></div>
      <button type="button" id="newChatBtn" aria-label="<?= e(t('Hapus riwayat percakapan')) ?>"><?= icon('trash') ?></button>
      <button type="button" id="chatCloseBtn" aria-label="<?= e(t('Tutup asisten')) ?>"><?= icon('close') ?></button>
    </div>
    <div class="chat-messages" id="chatMessages" role="log" aria-live="polite" aria-relevant="additions" data-avatar="<?= asset('img/avatar.webp') ?>"></div>
    <div class="typing-indicator" id="typingIndicator" aria-hidden="true"><span></span><span></span><span></span></div>
    <?php $places = [];
    foreach (data_file('projects') as $p) $places[] = ['title' => $p['title'], 'names' => [$p['title'], str_replace('-', ' ', $p['slug'])], 'url' => url('works', $p['slug'])];
    foreach (['#achievements' => ['Prestasi', 'penghargaan', 'awards'], '#education' => ['Perjalanan', 'pendidikan', 'journey', 'education'], '#skills' => ['Keahlian', 'skill', 'skills'], '#contact' => ['Kontak', 'contact'], '#gallery' => ['Arsip', 'sertifikat', 'certificates', 'archive'], '#github' => ['GitHub', 'commit', 'semesta']] as $anchor => $names) $places[] = ['title' => t($names[0]), 'names' => [t($names[0]), ...$names], 'url' => url('home', $anchor)];
    $places[] = ['title' => t('Semua karya'), 'names' => [t('Semua karya'), 'semua proyek', 'daftar karya', 'karya', 'proyek', 'all work', 'projects'], 'url' => url('works')];
    $places[] = ['title' => t('Ringkasan'), 'names' => [t('Ringkasan'), 'cv', 'resume', 'juri', 'perekrut', 'recruiter', 'summary'], 'url' => url('summary')]; ?>
    <script type="application/json" id="places"><?= json_encode($places, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
    <div class="chat-prompts" role="group" aria-label="<?= e(t('Contoh pertanyaan')) ?>">
      <button type="button" data-chat-question="<?= e(t('Apa keahlian Farel?')) ?>"><?= icon('layers') ?> <?= e(t('Keahlian')) ?></button>
      <button type="button" data-chat-question="<?= e(t('Apa proyek Farel?')) ?>"><?= icon('repo') ?> <?= e(t('Proyek')) ?></button>
      <button type="button" data-chat-question="<?= e(t('Bagaimana menghubungi Farel?')) ?>"><?= icon('mail') ?> <?= e(t('Kontak')) ?></button>
    </div>
    <form id="chatForm">
      <input type="text" id="chatInput" aria-label="<?= e(t('Pertanyaan tentang portofolio')) ?>" maxlength="1000" placeholder="<?= e(t('Tanya tentang Farel')) ?>" autocomplete="off">
      <button type="submit" id="chatSendBtn" aria-label="<?= e(t('Kirim pesan')) ?>"><?= icon('send') ?></button>
    </form>
  </div>
  <button type="button" class="chat-toggle" id="chatToggleBtn" aria-label="<?= e(t('Buka asisten portofolio')) ?>" aria-controls="chatWindow" aria-expanded="false"><?= icon('bot') ?></button>
</div>
