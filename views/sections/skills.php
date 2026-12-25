<?php
$groups = data_file('skills');
?>
<section id="skills" class="section">
  <div class="section-head">
    <h2><?= e(t('Keahlian')) ?></h2>
    <p><?= e(data_file('site')['skills_text']) ?></p>
  </div>
  <div class="skills">
  <?php foreach ($groups as $group): ?>
    <div class="skill-category">
      <h3><span class="disc"><?= icon($group['icon']) ?></span> <?= e($group['title']) ?></h3>
      <ul><?php foreach ($group['tools'] as $tool): ?><li class="tech-item"><?= tech_icon($tool) ?> <?= e($tool) ?></li> <?php endforeach; ?></ul>
    </div>
  <?php endforeach; ?>
  </div>
</section>
