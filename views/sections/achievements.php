<?php
$site = data_file('site');
$iconFor = fn($result) => [t('Juara 1') => 'trophy', t('Juara 2') => 'medal', t('Juara 3') => 'medal', t('Terpilih') => 'sparkles'][$result] ?? 'award';
$tally = array_count_values(array_column($achievements, 'result'));
?>
<section id="achievements" class="achievements">
  <div class="achievements-inner">
    <div class="achievements-side">
      <h2><?= e(t('Prestasi')) ?></h2>
      <p><?= e($site['achievements_text']) ?></p>
      <div class="cup" data-loop aria-hidden="true"><span class="rays"></span><span class="cup-disc"><?= icon('trophy') ?></span></div>
      <dl class="tally">
      <?php foreach (['Juara 1', 'Juara 2', 'Juara 3'] as $rank): ?><div><dt><?= e(t($rank)) ?></dt><dd data-count><?= $tally[t($rank)] ?? 0 ?></dd></div><?php endforeach; ?>
      </dl>
    </div>
    <ol class="achievement-list">
    <?php foreach ($achievements as $a): ?>
      <li><span class="disc"><?= icon($iconFor($a['result'])) ?></span><div><strong><?= e($a['result']) ?></strong><h3><?= e($a['title']) ?></h3><p><?= e($a['by']) ?></p><?php if (!empty($a['proof']) && public_url($a['proof'])) view('partials/proof', ['a' => $a]); ?></div><span class="year"><?= e($a['year']) ?></span></li>
    <?php endforeach; ?>
    </ol>
  </div>
</section>
