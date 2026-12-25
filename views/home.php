<?php
$site = data_file('site');
$base = SITE . url('home');
$page = ['home' => true, 'path' => ['id' => url('home', '', 'id'), 'en' => url('home', '', 'en')],
    'title' => $site['title'],
    'description' => $site['description']];
$page['graph'] = array_merge([person_node(),
    ['@type' => 'WebSite', '@id' => SITE . '/#website', 'url' => SITE . '/', 'name' => 'RelV, Farel Putra Firmansyah', 'inLanguage' => ['id', 'en'], 'publisher' => ['@id' => SITE . '/#person']],
    ['@type' => 'ProfilePage', '@id' => $base . '#webpage', 'url' => $base, 'name' => $page['title'], 'inLanguage' => lang(), 'isPartOf' => ['@id' => SITE . '/#website'], 'mainEntity' => ['@id' => SITE . '/#person']],
], array_map('project_node', $projects));
// Parts the owner switched off stay in the page, hidden, because the scripts expect them.
$section = function (string $name, string $file, array $data = []) use ($site) {
    $hidden = in_array($name, $site['hide'] ?? [], true);
    if ($hidden) echo '<div hidden>';
    view($file, $data);
    if ($hidden) echo '</div>';
};
view('partials/open', compact('page'));
view('sections/hero');
$section('ribbon', 'partials/ribbon');
view('sections/projects', compact('projects'));
view('sections/achievements', compact('achievements'));
$section('archive', 'sections/archive', compact('gallery', 'galleryFailed'));
view('sections/journey', compact('journey'));
view('sections/skills');
$section('github', 'sections/github');
view('sections/clients');
view('sections/contact');
view('partials/close', compact('page'));
?>
<script type="application/json" id="journey-data"><?= json_encode($journey, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
</body>
</html>
