<footer class="site-footer">
  <svg class="footer-logo" viewBox="0 0 366 212" role="img" aria-label="RelV"><use href="#i-rv"/></svg>
  <p>Farel Putra Firmansyah<br><?= e(data_file('site')['place']) ?></p>
  <ul class="footer-links">
    <li><a href="<?= url('works') ?>"><?= e(t('Semua karya')) ?></a></li>
    <li><a href="<?= url('summary') ?>"><?= e(t('Ringkasan untuk juri dan perekrut')) ?></a></li>
    <li><button type="button" data-share><?= icon('share') ?> <?= e(t('Bagikan halaman ini')) ?></button></li>
  </ul>
  <p class="credits"><?= e(t('Data cuaca')) ?> <a href="https://open-meteo.com/" rel="noopener noreferrer" target="_blank">Open-Meteo</a> (CC BY 4.0), <?= e(t('peta')) ?> <a href="https://www.naturalearthdata.com/" rel="noopener noreferrer" target="_blank">Natural Earth</a></p>
  <p class="copyright">&copy; <?= date('Y') ?> RelV</p>
</footer>
