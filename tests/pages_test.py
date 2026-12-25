"""Every address, in both languages. Run against php -S 127.0.0.1:8765; set PHP_BIN to also test the SEPS receiver."""
import json, os, re, subprocess, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
BASE = 'http://127.0.0.1:8765'; SITE = 'https://relv.biz.id'
class Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None
opener = urllib.request.build_opener(Stay)
def get(path, base=BASE, data=None):
    req = urllib.request.Request(base + path, data=data, headers={'Content-Type': 'application/json'} if data else {})
    try: r = opener.open(req, timeout=30)
    except urllib.error.HTTPError as e: r = e
    return r.status, r.headers, r.read().decode('utf-8')
slugs = [p['slug'] for p in json.load(open('data/projects.json', encoding='utf-8'))]
pairs = [('/', '/en'), ('/karya', '/en/work'), ('/ringkasan', '/en/summary')] + [(f'/karya/{s}', f'/en/work/{s}') for s in slugs]
pages = [(p, lang, pair) for pair in pairs for p, lang in zip(pair, ('id', 'en'))]
full = lambda p: SITE + p
titles, assets, cards = {}, set(), []
def jpeg_size(file):
    data = open(file, 'rb').read(); at = 2
    while data[at + 1] not in (0xC0, 0xC2): at += 2 + int.from_bytes(data[at + 2:at + 4], 'big')
    return int.from_bytes(data[at + 7:at + 9], 'big'), int.from_bytes(data[at + 5:at + 7], 'big')
def check(item):
    path, lang, (idp, enp) = item
    status, headers, html = get(path)
    assert status == 200, (path, status)
    assert f'<html lang="{lang}"' in html, path
    assert re.search(r'<link rel="canonical" href="([^"]+)"', html)[1] == full(path), path
    alternates = dict(re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"', html))
    assert alternates == {'id': full(idp), 'en': full(enp), 'x-default': full(idp)}, (path, alternates)
    assert len(re.findall(r'<h1[ >]', html)) == 1, (path, 'h1')
    title = re.search(r'<title>(.*?)</title>', html)[1]; description = re.search(r'<meta name="description" content="([^"]+)"', html)[1]
    assert title not in titles, (path, 'title repeats', titles.get(title)); titles[title] = path
    assert 50 <= len(description) <= 220, (path, len(description))
    # Share cards: a small enough 1200 x 630 JPEG for links, and a 1080 x 1920 one for Instagram, in the page's language.
    card = re.search(r'<meta property="og:image" content="([^"]+)"', html)[1]; story = re.search(r'data-picture="([^"]+)"', html)[1]
    for address, size in ((card[len(SITE):], (1200, 630)), (story, (1080, 1920))):
        file = '.' + address.split('?')[0]; assert jpeg_size(file) == size and os.path.getsize(file) < 300_000, (path, file); assert ('-en.jpg' in file) == (lang == 'en'), (path, file)
    cards.append(card); assert len(title) <= 72, (path, len(title))
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S): assert json.loads(block)['@context'] == 'https://schema.org'
    assert all('alt=' in tag for tag in re.findall(r'<img[^>]*>', html)), path
    assert 'noindex' not in html and not re.search(r'(Warning|Notice|Fatal error|Deprecated)</b>:', html), path
    ids = re.findall(r'\sid="([^"]+)"', html); assert len(ids) == len(set(ids)), (path, 'duplicate id', {i for i in ids if ids.count(i) > 1})
    assets.update(a.split('?')[0] for a in re.findall(r'(?:src|href)="(/assets/[^"]+)"', html))
    assets.update(u.split()[0].split('?')[0] for s in re.findall(r'srcset="([^"]+)"', html) for u in s.split(','))
    return {l.split('#')[0] for l in re.findall(r'href="(/[^"/][^"]*|/)"', html) if not l.startswith('/assets')}
with ThreadPoolExecutor(4) as pool:
    links = set().union(*pool.map(check, pages)) - {'/favicon.ico'}
    assert len(set(cards)) == len(pages), 'Every page has its own share card'
    known = {p for p, *_ in pages} | {'/cv', '/en/cv'}
    assert links <= known, ('unknown internal links', links - known)
    for a in assets: assert os.path.isfile('.' + a), ('missing file', a)
    for path in ('/karya/tidak-ada', '/en/karya', '/work/seps', '/en/work/nope', '/karya/seps/x', '/%3Cscript%3E'):
        status, headers, html = get(path); assert status == 404 and headers['X-Robots-Tag'] == 'noindex', (path, status)
    status, headers, _ = get('/karya/seps/'); assert (status, headers['Location']) == (308, '/karya/seps')
    for path in ('/cv', '/en/cv'): assert get(path)[1]['X-Robots-Tag'] == 'noindex'
    for path in [p for p, lang, _ in pages if lang == 'en' and p != '/en'] + ['/en/cv']:  # the homepage archive stays in its original language
        text = re.sub(r'<(script|style)[\s\S]*?</\1>|<[^>]+>', ' ', get(path)[2])
        left = re.findall(r'[^.]{0,40}\b(?:yang|dan|dengan|untuk|dari|atau|adalah|karya|proyek)\b[^.]{0,40}', text, re.I)
        assert not left, (path, left[:3])
    status, headers, xml = get('/sitemap.xml')
    assert 'xml' in headers['Content-Type'] and set(re.findall(r'<loc>([^<]+)</loc>', xml)) == {full(p) for p, *_ in pages}
    assert get('/api/seps.php')[0] == 200
print(f'PASS {len(pages)} pages in two languages, {len(assets)} files, internal links, 404, redirect and sitemap')
if os.environ.get('PHP_BIN'):
    env = {k: v for k, v in os.environ.items() if k != 'SUPABASE_SERVICE_ROLE_KEY'} | {'SEPS_DEVICE_TOKEN': 'test-token'}
    server = subprocess.Popen([os.environ['PHP_BIN'], '-S', '127.0.0.1:8767', '-t', '.'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1); post = lambda **b: get('/api/seps.php', 'http://127.0.0.1:8767', json.dumps(b).encode())[0]
        good = dict(voltage=4.1, current=500, power=2050, temperature=31.5, soc_pct=80, local_ip='x')
        assert post(**good) == 401 and post(device_token='wrong', **good) == 401
        assert post(device_token='test-token', **{**good, 'voltage': 'x'}) == 422 and post(device_token='test-token', **{**good, 'temperature': 900}) == 422
        assert post(device_token='test-token', **good) == 503, 'Without a database key nothing is stored'
        print('PASS SEPS receiver: token, value limits, fails closed')
    finally: server.terminate()
