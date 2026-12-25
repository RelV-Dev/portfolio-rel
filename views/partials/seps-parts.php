<?php
// What is inside SEPS, one part per step. Facts come from the firmware's parts list.
$parts = [
    ['zap', 'Dilipat, digantung, dibuka', 'Tas kain ini terlipat saat dibawa. Begitu ada matahari, tinggal digantung dan dibuka.'],
    ['sun', 'Empat panel surya', 'Panel kecil sekitar 1 Wp duduk di balik jendela plastik. Bersama-sama mereka mengisi baterai sepanjang hari.'],
    ['battery', '20.000 mAh cadangan', 'Empat sel Li-Ion 5.000 mAh dipasang paralel. Tegangan penuhnya 4,2 V.'],
    ['activity', 'Dua indra', 'INA219 mengukur arus dan tegangan. DS18B20 menjaga suhu sel, supaya alat tahu kapan harus berhenti.'],
    ['cpu', 'Otaknya', 'ESP32 menghitung sisa baterai, lalu mengirim data lewat WiFi setiap 10 detik.'],
    ['music', 'Layar dan suara', 'Layar OLED menampilkan daya, baterai, dan suhu. Pengeras suara membacakan kondisinya.'],
    ['check', 'Utuh lagi', 'Matahari masuk lewat panel, tersimpan di baterai, lalu mengalir ke ponselmu.'],
];
?>
<section class="stage seps-parts" aria-labelledby="partsTitle">
  <div class="stage-view">
    <canvas aria-hidden="true"></canvas>
    <?php foreach ([['panel', 1, '4 × 1 Wp', 0, 0], ['pack', 2, '4 × 5.000 mAh', 0, -.85], ['sensor', 3, 'INA219', 0, -.55], ['probe', 3, 'DS18B20', 0, -.62], ['esp', 4, 'ESP32', 0, -1], ['oled', 5, 'OLED', 0, -.7], ['speaker', 5, 'MAX98357A', 0, -.68]] as [$part, $on, $label, $x, $y]): ?>
    <span class="stage-tag" data-part="<?= $part ?>" data-on="<?= $on ?>" data-x="<?= $x ?>" data-y="<?= $y ?>" aria-hidden="true"><?= $label === '4 × 5.000 mAh' && lang() === 'en' ? '4 × 5,000 mAh' : $label ?></span>
    <?php endforeach; ?>
  </div>
  <div class="stage-steps">
    <h2 id="partsTitle"><?= e(t('Bongkar SEPS')) ?></h2>
    <p class="stage-note"><?= e(t('Ilustrasi 3D. Letak dan ukuran komponennya disederhanakan. Seret untuk memutar.')) ?></p>
    <?php foreach ($parts as $i => [$name, $title, $text]): ?>
    <article class="stage-step" data-step="<?= $i ?>"><span class="disc"><?= icon($name) ?></span><h3><?= e(t($title)) ?></h3><p><?= e(t($text)) ?></p></article>
    <?php endforeach; ?>
  </div>
</section>
