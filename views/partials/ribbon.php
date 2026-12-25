<?php $fields = data_file('site')['ribbon']; ?>
<div class="ribbon" data-track aria-hidden="true">
  <div><?php for ($i = 0; $i < 3; $i++) foreach ($fields as $f) echo '<span>' . icon($f['icon']) . e($f['label']) . '</span>'; ?></div>
</div>
