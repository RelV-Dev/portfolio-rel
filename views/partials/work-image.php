<?php /** Project picture, or a drawn cover for work without screenshots. */ ?>
<?php if (!empty($p['image'])): echo picture($p['image'], $p['alt'], $sizes ?? '(max-width: 860px) 92vw, 600px', $attributes ?? 'loading="lazy" decoding="async"');
elseif ($p['slug'] === 'design-system-btika'): ?><span class="cover swatch-cover" aria-hidden="true"><?php foreach (['#102f76', '#ebdec2', '#ffde59', '#ffbab2', '#050403', '#f1f26a'] as $colour): ?><i style="background:<?= $colour ?>"></i><?php endforeach; ?></span>
<?php else: ?><span class="cover" aria-hidden="true"><i class="rays"></i><span class="disc"><?= icon($p['icon']) ?></span></span>
<?php endif; ?>
