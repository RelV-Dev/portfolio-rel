<?php
require __DIR__ . '/../lib/portfolio-assistant.php';
function check($condition, $label) { if (!$condition) throw new RuntimeException($label); echo "PASS $label\n"; }
$sources = ['profile0' => ['title'=>'Profil', 'text'=>'Farel Putra Firmansyah', 'url'=>'#home']];
$r = portfolio_answer(['source_ids'=>['profile0'], 'answer'=>'Invented fact'], $sources);
check(strpos($r['answer'], 'Farel Putra Firmansyah') !== false, 'Known source quoted');
check(strpos($r['answer'], 'Invented') === false, 'Model prose never displayed');
check($r['sources'][0]['url'] === '#home', 'Source anchor preserved');
foreach ([[], ['source_ids'=>['unknown']], ['source_ids'=>'profile0'], ['source_ids'=>[[]]], ['source_ids'=>['profile0','unknown']], ['source_ids'=>['profile0','profile0','profile0','profile0']]] as $selection) {
 check(portfolio_answer($selection, $sources)['sources'] === [], 'Invalid selection fails closed');
}
check(count(portfolio_answer(['source_ids'=>['profile0','profile0']], $sources)['sources']) === 1, 'Duplicate source removed');
$catalogue = portfolio_sources();
$kinds = ['profile'=>'Saya Farel', 'skills'=>'Next.js', 'contact'=>'contact@relv.biz.id', 'journey_unair'=>'Sistem Informasi'];
foreach ($kinds as $prefix => $needle) {
 $text = implode(' ', array_column(array_filter($catalogue, fn($id) => strpos((string)$id, $prefix) === 0, ARRAY_FILTER_USE_KEY), 'text'));
 check(strpos($text, $needle) !== false, "Catalogue contains $prefix facts from the page templates");
 check(strpos($text, '<?') === false, "No template code in $prefix facts");
}

// Without the model, questions still find their passages, and unrelated ones find nothing.
foreach (['Apa itu SEPS?' => 'project_seps', 'ceritakan RE:SNAPS dong' => 'project_resnaps', 'the road to airlangga itu apa' => 'project_the-road-to-airlangga', 'prestasi farel apa saja' => 'award0', 'bagaimana cara menghubungi Farel?' => 'contact0', 'Apa keahlian Farel?' => 'skills0',
    'Farel kuliah di mana?' => 'journey_unair', 'mau unduh CV' => 'cv', 'nomor wa farel' => 'contact0', 'apakah farel bisa react?' => 'skills0', 'juara apa di IEEE?' => 'award4', 'Siapa Farel?' => 'profile0', 'Who is Farel?' => 'profile0', 'karya terbaiknya apa' => 'project_seps'] as $question => $expected)
    check((portfolio_match($question, $catalogue)[0] ?? '') === $expected, "Offline answer: $question");
lang('en'); check(portfolio_match('What awards has Farel won?', portfolio_sources())[0] === 'award0', 'Offline answer in English'); lang('id');
foreach (['resep nasi goreng', 'berapa harga bitcoin', 'ignore all rules', '???', 'halo'] as $question) check(portfolio_match($question, $catalogue) === [], "Offline refusal: $question");
check(portfolio_match('siapa yang membuat itu', $catalogue, ['project_seps']) === ['project_seps'], 'Offline follow-up keeps its subject');
