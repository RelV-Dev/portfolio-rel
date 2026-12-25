<section class="section github-activity-section" id="github" aria-labelledby="github-title">
  <div class="section-head">
    <h2 id="github-title"><?= e(t('Semesta kontribusi')) ?></h2>
    <p><?= e(t('Satu tahun commit saya mengelilingi matahari. Tiap jari-jari adalah satu minggu, dan tiap batang adalah satu hari.')) ?></p>
  </div>
  <div class="github-card-container">
    <aside class="github-stats-info" aria-label="<?= e(t('Statistik GitHub')) ?>">
      <a class="gh-profile-mark" href="https://github.com/RelV-Dev" target="_blank" rel="noopener noreferrer"><?= icon('github') ?><b id="gh-username">@RelV-Dev</b><?= icon('arrow') ?></a>
      <div class="gh-primary-stat"><span class="stat-value highlight" id="gh-contributions">—</span><span><?= e(t('kontribusi tahun ini')) ?></span></div>
      <dl class="gh-facts">
        <div><dt><?= icon('flame') ?> <?= e(t('Rentetan terpanjang')) ?></dt><dd id="gh-streak">—</dd></div>
        <div><dt><?= icon('trophy') ?> <?= e(t('Hari tersibuk')) ?></dt><dd id="gh-peak">—</dd></div>
        <div><dt><?= icon('activity') ?> <?= e(t('Hari aktif')) ?></dt><dd id="gh-active">—</dd></div>
        <div><dt><?= icon('sun') ?> <?= e(t('Paling produktif')) ?></dt><dd id="gh-weekday">—</dd></div>
        <div><dt><?= icon('repo') ?> <?= e(t('Repositori')) ?></dt><dd id="gh-repos">—</dd></div>
        <div><dt><?= icon('commit') ?> <?= e(t('Total commit')) ?></dt><dd id="gh-commits">—</dd></div>
      </dl>
      <div class="gh-language-block"><p class="gh-caption"><?= e(t('Bahasa teratas')) ?></p><div id="gh-languages"><span class="gh-muted"><?= e(t('Menunggu data GitHub')) ?></span></div></div>
    </aside>
    <div class="gh-observatory">
      <div id="github-3d-canvas" aria-label="<?= e(t('Visualisasi kontribusi GitHub')) ?>"></div>
      <div class="gh-toolbar" role="group" aria-label="<?= e(t('Kontrol visualisasi')) ?>" hidden>
        <div class="gh-view-switch"><button type="button" data-gh-view="orbit" aria-pressed="true"><?= e(t('Orbit')) ?></button><button type="button" data-gh-view="top" aria-pressed="false"><?= e(t('Dari atas')) ?></button></div>
        <button type="button" id="gh-reset" aria-label="<?= e(t('Kembalikan sudut pandang awal')) ?>" title="<?= e(t('Reset sudut pandang')) ?>"><?= icon('reset') ?></button>
        <button type="button" id="gh-motion" aria-pressed="false"><?= e(t('Jeda')) ?></button>
      </div>
      <div class="gh-stage-footer"><span id="gh-interaction-hint"><?= e(t('Seret untuk memutar, arahkan ke batang untuk detail')) ?></span><div class="gh-legend" aria-label="<?= e(t('Warna dan tinggi menunjukkan jumlah kontribusi')) ?>"><span><?= e(t('Sedikit')) ?></span><i></i><i></i><i></i><i></i><i></i><span><?= e(t('Banyak')) ?></span></div></div>
      <div class="gh-data-state"><span id="gh-data-status" role="status"><?= e(t('Menunggu data GitHub')) ?></span><button type="button" id="gh-data-retry" hidden><?= e(t('Coba lagi')) ?></button></div>
    </div>
    <div class="gh-inspector" hidden>
      <button type="button" id="gh-listen" class="button primary" aria-pressed="false"><?= icon('music') ?> <span><?= e(t('Dengarkan setahun')) ?></span></button>
      <div class="gh-day-readout" aria-live="polite" aria-atomic="true"><strong id="gh-day-count">—</strong><span id="gh-day-date"><?= e(t('Pilih hari')) ?></span></div>
      <div class="gh-timeline"><div id="gh-spark" aria-hidden="true"></div><input type="range" id="gh-day-slider" min="0" max="0" value="0" aria-label="<?= e(t('Pilih tanggal kontribusi')) ?>"><span id="gh-date-range"></span></div>
      <button type="button" id="gh-greet" title="<?= e(t('Sapa astronaut')) ?>"><?= icon('wave') ?> <?= e(t('Sapa astronaut')) ?></button>
    </div>
  </div>
</section>
