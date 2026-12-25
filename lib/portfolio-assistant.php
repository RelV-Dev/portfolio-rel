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

/** Finds passages by their words, for when the language model can't be reached. Returns at most three source IDs. */
function portfolio_match(string $question, array $sources, array $previous = []): array {
    $words = fn(string $text) => array_values(array_unique(preg_split('/[^\p{L}\p{N}]+/u', str_replace([':', '-'], '', mb_strtolower($text)), -1, PREG_SPLIT_NO_EMPTY)));
    $asked = $words($question); if (!$asked) return [];
    $starting = fn(string $prefix, int $most = 3) => array_slice(array_values(array_filter(array_keys($sources), fn($id) => str_starts_with((string)$id, $prefix))), 0, $most);
    // A project named in the question wins.
    $plain = ' ' . implode(' ', $asked) . ' '; $named = [];
    foreach ($sources as $id => $source) {
        if (!str_starts_with((string)$id, 'project_')) continue;
        $title = $words($source['title']); $slug = explode('-', substr($id, 8));
        if ($title && (!array_diff($title, $asked) || !array_diff($slug, $asked) || str_contains($plain, ' ' . implode('', $title) . ' '))) $named[] = $id;
    }
    if ($named) return array_slice($named, 0, 3);
    if ($previous && array_intersect($asked, ['itu', 'ini', 'tersebut', 'it', 'that', 'this'])) return array_slice(array_values(array_filter($previous, fn($id) => isset($sources[$id]))), 0, 3);
    $topics = ['cv' => ['cv', 'resume', 'unduh', 'download'], 'contact' => ['kontak', 'hubungi', 'menghubungi', 'email', 'whatsapp', 'wa', 'nomor', 'telepon', 'phone', 'instagram', 'linkedin', 'github', 'contact', 'reach', 'hire'],
        'award' => ['prestasi', 'juara', 'lomba', 'penghargaan', 'mawapres', 'menang', 'award', 'awards', 'achievement', 'achievements', 'won', 'prize'],
        'skills' => ['keahlian', 'skill', 'skills', 'kemampuan', 'tools', 'teknologi', 'technology', 'technologies', 'bahasa'], 'journey_' => ['pendidikan', 'kuliah', 'sekolah', 'kampus', 'jurusan', 'organisasi', 'pengalaman', 'education', 'study', 'studies', 'school', 'university', 'experience'],
        'project_' => ['karya', 'proyek', 'project', 'projects', 'portofolio', 'portfolio', 'work'], 'profile' => ['siapa', 'profil', 'farel', 'relv', 'who', 'about', 'tentang']];
    // Then the most telling words: rare in the sources, longer than a few letters.
    $common = array_merge(array_merge(...array_values($topics)), ['yang', 'dengan', 'untuk', 'dari', 'pada', 'adalah', 'bagaimana', 'berapa', 'kapan', 'dimana', 'apakah', 'what', 'which', 'when', 'where', 'does', 'have', 'with', 'from', 'about', 'pernah', 'punya', 'saja', 'mana', 'apa', 'siapa', 'bisa', 'pakai', 'memakai', 'buat', 'membuat', 'dibuat', 'ada', 'dia', 'kamu', 'halo', 'hai', 'hello', 'tolong', 'dong', 'can', 'the', 'and', 'his', 'use', 'made', 'how', 'has', 'had', 'did', 'was', 'are', 'for', 'him', 'you', 'any', 'tell']);
    $score = [];
    foreach (array_diff($asked, $common) as $word) {
        if (mb_strlen($word) < 3 || is_numeric($word)) continue;
        $found = array_filter($sources, fn($source, $id) => !str_starts_with((string)$id, 'contact') && in_array($word, $words($source['text']), true), ARRAY_FILTER_USE_BOTH);
        foreach ($found as $id => $_) $score[$id] = ($score[$id] ?? 0) + 1 / count($found);
    }
    arsort($score); $best = $score ? max($score) : 0;
    if ($best >= .2) return array_slice(array_keys(array_filter($score, fn($value) => $value >= $best * .6)), 0, 3);
    foreach ($topics as $prefix => $terms) if (array_intersect($asked, $terms)) return $starting($prefix);
    return [];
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
