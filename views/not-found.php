<!DOCTYPE html>
<html lang="<?= lang() ?>">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e(t('Halaman tidak ditemukan')) ?> | RelV</title>
<link rel="stylesheet" href="<?= asset('css/site.css') ?>">
</head>
<body class="not-found">
<main><h1><?= e(t('Halaman tidak ditemukan')) ?></h1><p><?= e(t('Alamatnya mungkin salah ketik atau sudah dipindahkan.')) ?></p><div class="actions"><a class="button primary" href="<?= url('home') ?>"><?= e(t('Kembali ke portofolio')) ?></a><a class="button" href="<?= url('works') ?>"><?= e(t('Semua karya')) ?></a></div></main>
</body>
</html>
