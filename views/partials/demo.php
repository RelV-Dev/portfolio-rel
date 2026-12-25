<?php /** The try-it-yourself part of a project page. Expects $p. */
[$title, $intro] = DEMOS[$p['slug']]; $slug = $p['slug']; ?>
<section class="demo" data-demo="<?= e($slug) ?>" aria-labelledby="demoTitle">
  <div class="section">
    <div class="section-head"><h2 id="demoTitle"><?= e(t($title)) ?></h2><p><?= e(t($intro)) ?></p></div>
<?php if (in_array($slug, ['the-road-to-airlangga', 'lilin-jelantah', 'film-genre'], true)):
    $road = $slug === 'the-road-to-airlangga'; $address = $p['links'][0]['url'];
    $embed = $road ? $address : 'https://www.youtube-nocookie.com/embed/' . basename(parse_url($address, PHP_URL_PATH)) . '?autoplay=1&rel=0'; ?>
    <div class="player" data-embed="<?= e($embed) ?>" data-title="<?= e($p['title']) ?>">
      <button type="button" class="player-start"><?= picture($p['image'], '', '(max-width: 1240px) 92vw, 1240px') ?><span class="player-button"><?= icon('play') ?></span><strong><?= e(t($road ? 'Mulai perjalanannya' : 'Putar video')) ?></strong></button>
    </div>
    <div class="player-bar">
      <p><?= e(t($road ? 'Unduhannya besar, jadi lebih nyaman lewat Wi-Fi. Persiapan pertamanya bisa setengah menit atau lebih.' : 'Kalau videonya tidak tampil, buka langsung di YouTube.')) ?></p>
      <div class="actions"><button type="button" class="button small" data-full hidden><?= icon('monitor') ?> <?= e(t('Layar penuh')) ?></button><a class="button small" href="<?= e($address) ?>" target="_blank" rel="noopener noreferrer"><?= e(t('Buka di tab baru')) ?> <?= icon('external') ?></a></div>
    </div>
<?php elseif ($slug === 'resnaps'): ?>
    <div class="demo-grid three">
      <div class="demo-card qr-screen"><h3><?= icon('monitor') ?> <?= e(t('Layar panitia')) ?></h3><div class="qr" role="img" aria-label="<?= e(t('Kode QR yang terus berganti')) ?>"></div><div class="qr-time" aria-hidden="true"><i></i></div><p class="muted"><?= e(t('Aslinya berganti sekitar 30 detik. Di sini 10 detik supaya cepat terasa.')) ?></p></div>
      <div class="demo-card qr-phone"><h3><?= icon('user') ?> <?= e(t('Ponsel peserta')) ?></h3>
        <label><?= e(t('Nama')) ?> <select><?php foreach (['Alya', 'Bima', 'Citra', 'Dimas'] as $name): ?><option><?= $name ?></option><?php endforeach; ?></select></label>
        <div class="demo-buttons"><button type="button" class="button primary" data-do="scan"><?= icon('search-check') ?> <?= e(t('Pindai QR')) ?></button><button type="button" class="button" data-do="photo"><?= e(t('Foto kodenya')) ?></button><button type="button" class="button" data-do="send" hidden><?= icon('send') ?> <?= e(t('Kirim foto ke Bima')) ?></button></div>
        <div class="qr-photo" hidden></div><div class="ticket" hidden><strong></strong><button type="button" data-voucher><?= e(t('Makan')) ?></button><button type="button" data-voucher><?= e(t('Photobooth')) ?></button></div>
        <p class="demo-say" role="status"></p></div>
      <div class="demo-card"><h3><?= icon('activity') ?> <?= e(t('Dashboard')) ?></h3><p class="big-number"><b data-count-now>0</b> <?= e(t('dari 4 hadir')) ?></p><ol class="log"></ol></div>
    </div>
<?php elseif ($slug === 'ujiinaja'): ?>
    <div class="demo-grid wide">
      <div class="demo-card"><fieldset><legend><?= e(t('Apa yang ingin kamu tahu?')) ?></legend>
        <?php foreach ([['two', 'Apakah nilai dua kelas berbeda?'], ['pair', 'Apakah nilai naik setelah latihan?'], ['link', 'Apakah jam belajar terkait dengan nilai?']] as $i => [$value, $label]): ?><label class="choice"><input type="radio" name="question" value="<?= $value ?>"<?= $i ? '' : ' checked' ?>> <?= e(t($label)) ?></label><?php endforeach; ?></fieldset>
        <label class="slide"><span></span><input type="range" min="0" max="100" value="55"></label><p class="muted"><?= e(t('Titiknya juga bisa ditarik satu per satu.')) ?></p></div>
      <div class="demo-card"><h3 class="test-name"></h3><svg class="plot" viewBox="0 0 640 300" role="img"></svg><p class="demo-say" role="status"></p><dl class="mini"></dl></div>
    </div>
<?php elseif ($slug === 'mybtika'): ?>
    <div class="demo-card"><fieldset class="people"><legend><?= e(t('Tekan nama yang sedang pulang')) ?></legend><div></div></fieldset>
      <div class="table-scroll" tabindex="0" role="region" aria-label="<?= e(t('Jadwal piket contoh')) ?>"><table class="roster"><thead></thead><tbody></tbody></table></div>
      <div class="demo-buttons"><button type="button" class="button primary" data-do="deal"><?= icon('reset') ?> <?= e(t('Bagi ulang')) ?></button><p class="demo-say" role="status"></p></div></div>
<?php elseif ($slug === 'monitor-wifi-btika'): ?>
    <div class="demo-grid wide"><div class="demo-card building"><?php foreach ([5 => 3, 4 => 3, 3 => 3, 2 => 6, 1 => 1] as $floor => $points): ?><button type="button" aria-pressed="false" data-floor="<?= $floor ?>" data-points="<?= $points ?>"><strong><?= e(t('Lantai')) ?> <?= $floor ?></strong><span><?= str_repeat(icon('wifi'), $points) ?></span></button><?php endforeach; ?></div>
      <div class="demo-card"><h3><?= icon('chart') ?> <?= e(t('Dashboard')) ?></h3><p class="big-number"><b></b> <?= e(t('titik akses tersambung')) ?></p><p class="demo-say" role="status"></p><ol class="log"></ol></div></div>
<?php elseif ($slug === 'rujukcepat'): ?>
    <div class="demo-grid wide"><div class="demo-card"><fieldset><legend><?= e(t('Keluhan pasien contoh')) ?></legend>
      <?php foreach ([['Pingsan atau kejang', 45], ['Nyeri dada menjalar', 40], ['Sesak napas berat', 35], ['Demam 39°C ke atas', 30], ['Muntah berulang', 12], ['Batuk atau sesak ringan', 10], ['Usia 60 tahun ke atas', 15], ['Punya penyakit kronis', 15]] as $i => [$label, $weight]): ?><label class="choice"><input type="checkbox" value="<?= $weight ?>"<?= $i === 3 ? ' checked' : '' ?>> <span><?= e(t($label)) ?></span> <b>+<?= $weight ?></b></label><?php endforeach; ?></fieldset></div>
      <div class="demo-card triage"><p class="score"><b>0</b><span></span></p><div class="score-bar" aria-hidden="true"><i></i></div><h3><?= e(t('Antrean')) ?></h3><ol class="queue"></ol><p class="demo-say" role="status"></p></div></div>
<?php elseif ($slug === 'blockchain-anggaran'): ?>
    <ol class="chain"><?php foreach ([['Alat tulis', 1200000], ['Perbaikan atap', 8500000], ['Buku perpustakaan', 3400000], ['Lampu kelas', 2100000]] as $i => [$label, $amount]): ?><li class="demo-card"><h3><?= e(t('Blok')) ?> <?= $i + 1 ?></h3><label><?= e(t($label)) ?> (Rp)<input type="number" min="0" step="100000" value="<?= $amount ?>" inputmode="numeric"></label><p><?= e(t('Sidik jari')) ?> <code></code></p><p><?= e(t('Blok sebelumnya')) ?> <code></code></p></li><?php endforeach; ?></ol>
    <div class="demo-card verdict"><div class="validators" aria-hidden="true"><?php for ($i = 1; $i < 4; $i++): ?><span><?= icon('check') ?></span><?php endfor; ?></div><p class="demo-say" role="status"></p><button type="button" class="button primary" data-do="restore" hidden><?= icon('reset') ?> <?= e(t('Pulihkan dari salinan validator')) ?></button></div>
<?php elseif ($slug === 'design-system-btika'): ?>
    <div class="demo-grid wide"><div class="demo-card"><label><?= e(t('Judul')) ?><input type="text" maxlength="42" value="<?= e(t('Kerja bakti Minggu pagi')) ?>"></label>
      <fieldset><legend><?= e(t('Layout')) ?></legend><div class="demo-buttons"><?php foreach (['Blok', 'Bingkai', 'Belah'] as $i => $name): ?><button type="button" class="button small" data-layout="<?= $i ?>" aria-pressed="<?= $i ? 'false' : 'true' ?>"><?= e(t($name)) ?></button><?php endforeach; ?></div></fieldset>
      <fieldset><legend><?= e(t('Warna')) ?></legend><div class="demo-buttons palettes"><?php foreach ([['#102F76', '#FFDE59', '#EBDEC2'], ['#EBDEC2', '#102F76', '#FFBAB2'], ['#FFDE59', '#050403', '#102F76'], ['#050403', '#F1F26A', '#FFBAB2']] as $i => $set): ?><button type="button" data-colours="<?= implode(',', $set) ?>" aria-pressed="<?= $i ? 'false' : 'true' ?>" aria-label="<?= e(t('Kombinasi warna') . ' ' . ($i + 1)) ?>"><?php foreach ($set as $colour): ?><i style="background:<?= $colour ?>"></i><?php endforeach; ?></button><?php endforeach; ?></div></fieldset></div>
      <div class="poster-stage"><div class="poster" data-layout="0"><span class="poster-shape"></span><strong></strong><small>Asrama BTIKA</small></div></div></div>
<?php elseif ($slug === 'laksamanago'): ?>
    <div class="demo-grid wide"><div class="demo-card"><label><?= e(t('Nama')) ?><input type="text" maxlength="30" value="Rani"></label><label><?= e(t('Pertanyaanmu')) ?><textarea rows="4" maxlength="200"><?= e(t('Aku sering cemas sebelum ujian. Wajar tidak, ya?')) ?></textarea></label></div>
      <div class="demo-card letter"><h3><?= icon('messages-square') ?> <?= e(t('Yang dilihat konselor')) ?></h3><p class="letter-from"><span class="disc"><?= icon('user') ?></span> <strong><?= e(t('Anonim')) ?></strong></p><blockquote></blockquote><p class="muted"><?= e(t('Namanya tidak ikut terkirim.')) ?></p></div></div>
<?php elseif ($slug === 'seleksi-osis'): ?>
    <form class="demo-card check-form"><label><?= e(t('Nomor peserta')) ?><input name="number" inputmode="numeric" maxlength="3" required placeholder="024"></label><label><?= e(t('Tanggal lahir')) ?><input name="birth" type="date" required></label><button class="button primary"><?= icon('search-check') ?> <?= e(t('Cek hasil')) ?></button><p class="demo-say" role="status"></p></form>
<?php endif; ?>
  </div>
</section>
