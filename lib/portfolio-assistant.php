<?php
require_once __DIR__ . '/site.php';
/** Only owner-authored public page sections become assistant knowledge. */
function portfolio_sources(): array {
    require_once __DIR__ . '/view.php';
    ob_start(); view('sections/hero'); $html = ob_get_clean();
    $doc = new DOMDocument();
    @$doc->loadHTML('<?xml encoding="UTF-8">' . $html);
    $xpath = new DOMXPath($doc);
    $sources = [];
    $queries = [
        'profile' => ['//*[@id="home"]//h1 | //*[@id="home"]//*[contains(@class,"hero-description")]', t('Profil'), url('home', '#home')],
        'contact' => ['//*[@id="home"]//*[contains(@class,"social-links")]//a', t('Kontak'), url('home', '#contact')],
    ];
    foreach ($queries as $prefix => [$query, $title, $url]) {
        foreach ($xpath->query($query) as $i => $node) {
            $text = $prefix === 'contact' ? $node->getAttribute('aria-label') . ': ' . $node->getAttribute('href') : $node->textContent;
            $text = trim(preg_replace('/\s+/u', ' ', $text));
            if ($text !== '') $sources[$prefix . $i] = ['title' => $title, 'text' => $text, 'url' => $url];
        }
    }
    foreach (data_file('skills') as $i => $group) {
        $sources['skills' . $i] = ['title'=>t('Keahlian'), 'text'=>$group['title'] . ': ' . implode(', ', $group['tools']), 'url'=>url('home', '#skills')];
    }
    $cases = data_file('cases');
    foreach (data_file('projects') as $p) {
        $case = $cases[$p['slug']] ?? []; $status = ($p['status'] ?? '') ?: ($case['status'] ?? '');
        $facts = array_filter([$p['summary'], $case['lede'] ?? '', t('Peran') . ': ' . $p['role'] . '.', $status ? t('Status') . ': ' . $status . '.' : '', $p['links'] ? $p['links'][0]['label'] . ': ' . $p['links'][0]['url'] : '']);
        $sources['project_' . $p['slug']] = ['title' => $p['title'], 'text' => $p['title'] . ' (' . $p['kind'] . ', ' . $p['year'] . '). ' . implode(' ', $facts), 'url' => url('works', $p['slug'])];
    }
    foreach (data_file('achievements') as $i => $a) $sources['award' . $i] = ['title' => t('Prestasi'), 'text' => $a['result'] . ', ' . $a['title'] . ' (' . $a['year'] . '). ' . $a['by'] . '.', 'url' => url('home', '#achievements')];
    $sources['cv'] = ['title' => t('Ringkasan untuk juri dan perekrut'), 'text' => t('CV Farel bisa diunduh sebagai PDF di halaman ringkasan, bersama prestasi, bukti, dan tiga karya terbaik.'), 'url' => url('summary')];
    $journey = data_file('journey');
    foreach ($journey as $key => $entry) {
        $sources['journey_'.$key] = ['title'=>t('Pendidikan & pengalaman'), 'text'=>$entry['title'].' ('.$entry['year'].'): '.$entry['summary'], 'url'=>url('home', '#education')];
        foreach (array_merge($entry['achievements'] ?? [], $entry['orgs'] ?? [], array_column($entry['certs'] ?? [], 'title')) as $i => $text) {
            $sources['journey_detail_'.$key.'_'.$i] = ['title'=>$entry['title'], 'text'=>$entry['title'].' ('.$entry['year'].'): '.$text, 'url'=>url('home', '#education')];
        }
    }
    foreach (portfolio_gallery() ?? [] as $item) {
        $id = (int)$item['id'];
        $sources['gallery'.$id] = ['title'=>$item['title'], 'text'=>mb_substr(trim(strip_tags($item['title'].' — '.($item['description'] ?? ''))),0,1800), 'url'=>url('home', '#work-'.$id)];
    }
    return $sources;
}

function portfolio_answer(array $selection, array $sources): array {
    $ids = $selection['source_ids'] ?? [];
    if (!is_array($ids) || count($ids) > 3) $ids = [];
    $chosen = [];
    foreach ($ids as $id) {
        if (!is_string($id) || !isset($sources[$id])) return portfolio_answer([], []);
        $chosen[$id] = $sources[$id];
    }
    if (!$chosen) return ['answer' => t('Informasi itu belum tersedia di portofolio ini. Saya hanya dapat membantu tentang profil, proyek, prestasi, pendidikan, keahlian, dan kontak Farel.'), 'sources' => [], 'source_ids' => []];
    // Never display model prose: even an injected model response cannot introduce outside facts.
    return ['answer' => t('Berikut informasi yang tercantum di portofolio:') . "\n\n" . implode("\n\n", array_column($chosen, 'text')), 'source_ids' => array_keys($chosen), 'sources' => array_values(array_map(fn($s) => ['title' => $s['title'], 'url' => $s['url']], $chosen))];
}
