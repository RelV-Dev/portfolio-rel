<?php /* Small animated drawings that show what each featured project does. */ ?>
<div class="motif motif-<?= e($slug) ?>" data-loop aria-hidden="true">
<?php if ($slug === 'seps'): ?>
  <svg viewBox="0 0 120 120"><g class="m-spin"><circle cx="86" cy="32" r="11" fill="currentColor"/><path d="M86 10v7M86 47v7M64 32h7M101 32h7M70.5 16.500l5 5M96.5 42.500l5 5M101.5 16.500l-5 5M75.5 42.500l-5 5"/></g><path d="M12 98 30 58h58L70 98ZM31.3 98l18-40M50.7 98l18-40M21 78h58"/><g class="m-cells" fill="currentColor" stroke="none"><path d="M23 76 30 60h17l-7 16Z"/><path d="M42 76l7-16h17l-7 16Z"/><path d="M61 76l7-16h17l-7 16Z"/><path d="M14 96l7-16h17l-7 16Z"/><path d="M33 96l7-16h17l-7 16Z"/><path d="M52 96l7-16h17l-7 16Z"/></g><path d="M41 98v10M30 108h22"/></svg>
<?php elseif ($slug === 'the-road-to-airlangga'): ?>
  <div class="cube"><i></i><i></i><i></i><i></i><i></i><i></i></div>
<?php elseif ($slug === 'mybtika'): ?>
  <svg viewBox="0 0 120 120"><path d="M8 108h104M22 108V42l38-24 38 24v66M52 108V88h16v20"/><g class="m-windows" fill="currentColor" stroke="none"><?php foreach ([50, 68] as $y) foreach ([32, 47, 63, 78] as $x) echo "<rect x=\"$x\" y=\"$y\" width=\"10\" height=\"11\" rx=\"1\"/>"; ?><circle cx="60" cy="35" r="5"/></g></svg>
<?php elseif ($slug === 'resnaps'): ?>
  <svg viewBox="0 0 120 120"><circle class="m-timer" cx="60" cy="60" r="56" pathLength="100"/><path d="M28 28h20v20H28ZM72 28h20v20H72ZM28 72h20v20H28Z"/><g class="m-qr" fill="currentColor" stroke="none"><rect x="34" y="34" width="8" height="8"/><rect x="78" y="34" width="8" height="8"/><rect x="34" y="78" width="8" height="8"/><?php foreach ([[54,27],[60,35],[54,43],[27,54],[35,60],[43,54],[54,54],[62,62],[70,54],[78,60],[86,54],[54,70],[62,78],[54,86],[72,72],[80,80],[88,72],[72,88],[88,88]] as [$x, $y]) echo "<rect x=\"$x\" y=\"$y\" width=\"7\" height=\"7\"/>"; ?></g></svg>
<?php elseif ($slug === 'ujiinaja'): ?>
  <svg viewBox="0 0 120 120"><path d="M10 104h100"/><g class="m-bars" fill="currentColor" stroke="none"><?php foreach ([14, 34, 58, 70, 58, 34, 14] as $i => $h) echo '<rect x="' . (15 + $i * 13) . '" y="' . (102 - $h) . '" width="9" height="' . $h . '"/>'; ?></g><path class="m-curve" pathLength="100" d="M10 96c22 0 26-74 50-74s28 74 50 74"/></svg>
<?php else: ?>
  <span class="disc motif-disc"><?= icon($icon) ?></span>
<?php endif; ?>
</div>
