"""Build the public page's icon sprites.
Usage: python scripts/build-sprite.py /path/to/node_modules
Needs lucide-static 0.460 (ISC) and simple-icons 11.14 (CC0).
Interface icons are inlined in the page; technology logos are a cached file.
"""
import re, sys
from pathlib import Path
modules = Path(sys.argv[1])
UI = {'arrow': 'arrow-up-right', 'down': 'arrow-down', 'close': 'x', 'left': 'chevron-left', 'right': 'chevron-right', 'trash': 'trash-2', 'chat': 'message-circle',
      'code': 'code-xml', 'external': 'external-link', 'doc': 'file-text', 'repo': 'folder-code', 'commit': 'git-commit-horizontal', 'chart': 'chart-column', 'grid': 'layout-grid',
      'campus': 'graduation-cap', 'pen': 'pen-line', 'health': 'heart-pulse', 'cube': 'box', 'reset': 'rotate-ccw', 'wave': 'hand', 'battery': 'battery-charging', 'temperature': 'thermometer', 'idea': 'lightbulb'}
UI |= {name: name for name in 'send mail sun zap cpu globe palette clapperboard wifi blocks flame messages-square film landmark search-check trophy medal award sparkles star school book-open pause play user activity database brush bot layers music languages monitor download sunrise sunset moon check target users cloud cloud-rain copy'.split()} | {'share': 'share-2'}
# Only the dashboard uses these.
ADMIN = {'show': 'eye', 'hide': 'eye-off', 'up': 'arrow-up', 'plus': 'plus', 'search': 'search', 'upload': 'upload', 'image': 'image', 'history': 'history', 'save': 'save', 'logout': 'log-out', 'settings': 'settings', 'inbox': 'inbox',
      'folder': 'folder', 'map': 'map-pinned', 'home': 'house', 'gauge': 'gauge', 'alert': 'triangle-alert', 'phone': 'smartphone', 'undo': 'undo-2', 'grip': 'grip-vertical', 'key': 'key-round', 'menu': 'menu', 'link': 'link'}
BRANDS = ['github', 'instagram', 'whatsapp', 'linkedin']
TECH = 'javascript typescript react nextdotjs php python supabase firebase cplusplus espressif threedotjs blender figma canva adobephotoshop adobeillustrator adobeaftereffects davinciresolve greensock'.split()

def lucide(name):
    return re.sub(r'\s+', ' ', re.search(r'<svg[^>]*>(.*)</svg>', (modules / f'lucide-static/icons/{name}.svg').read_text(), re.S).group(1)).strip()
def simple(name):
    return re.search(r'<path[^>]*/>', (modules / f'simple-icons/icons/{name}.svg').read_text()).group(0)

partial = Path('views/partials/icons.php')
logo = re.search(r'<symbol id="i-rv".*?</symbol>', partial.read_text(encoding='utf-8'), re.S).group(0)
out = ['<svg width="0" height="0" style="position:absolute" aria-hidden="true">', logo]
for key, name in UI.items():
    fill = 'currentColor' if key == 'star' else 'none'
    out.append(f'<symbol id="i-{key}" viewBox="0 0 24 24"><g fill="{fill}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{lucide(name)}</g></symbol>')
out += [f'<symbol id="i-{name}" viewBox="0 0 24 24"><g fill="currentColor">{simple(name)}</g></symbol>' for name in BRANDS] + ['</svg>']
partial.write_text('\n'.join(out) + '\n', encoding='utf-8', newline='\n')
shape = lambda key, name: f'<symbol id="i-{key}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{lucide(name)}</g></symbol>'
Path('views/partials/icons-admin.php').write_text('\n'.join(['<svg width="0" height="0" style="position:absolute" aria-hidden="true">', *[shape(k, n) for k, n in ADMIN.items()], '</svg>']) + '\n', encoding='utf-8', newline='\n')
Path('assets/img/tech.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg">\n' + '\n'.join(f'<symbol id="{n}" viewBox="0 0 24 24" fill="currentColor">{simple(n)}</symbol>' for n in TECH) + '\n</svg>\n', newline='\n')
print(len(UI) + len(BRANDS), 'interface icons,', len(TECH), 'technology logos')
