"""Pack src/ and the sprites into one page, dist/index.html, and make the offline website in dist/site/"""
import base64, json, glob, os, re, sys, hashlib, shutil
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
uri = lambda p, m: f'data:{m};base64,' + base64.b64encode(open(os.path.join(R, p), 'rb').read()).decode()
name = lambda f: os.path.basename(f)[:-4]
def page(test=''):
    css = rd('src/style.css').replace('/*{{FONT}}*/', uri('src/jersey-15-latin-400-normal.woff2', 'font/woff2'))
    assets = {name(f): uri(f, 'image/png') for f in sorted(glob.glob(os.path.join(R, 'build/*.png')))}
    sounds = {name(f): uri(f, 'audio/wav') for f in sorted(glob.glob(os.path.join(R, 'src/sounds/*.wav')))}
    js = "'use strict';\n{\n" + '\n'.join(rd(f'src/{f}.js') for f in ('core', 'art', 'art2', 'story', 'story2', 'world', 'dungeons', 'light', 'sound', 'game', 'battle', 'battle2', 'quests', 'ui')) + '\n}'
    return rd('src/index.html').replace('/*{{CSS}}*/', css).replace('/*{{ASSETS}}*/', 'const ASSETS=' + json.dumps(assets) + ';\nconst SOUNDS=' + json.dumps(sounds)).replace('/*{{JS}}*/', js.replace('/*{{TEST}}*/', test))
def put(p, s):
    p = os.path.join(R, p); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(s)
html = page(); put('dist/index.html', html); print(len(html))
if len(sys.argv) > 1: open(sys.argv[2], 'w', encoding='utf-8').write(page(open(sys.argv[1]).read()))   # test build with a hook file

out = os.path.join(R, 'dist/site'); shutil.rmtree(out, ignore_errors=True); shutil.copytree(os.path.join(R, 'site'), out)
head = '''<meta name="robots" content="noindex">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="theme-color" content="#1c1226">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Cuddle Quest">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<script>window.OFFLINE = true; if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});</script>
'''
site = re.sub(r'<meta name="claude:search"[^>]*>\n', '', html).replace('<style>', head + '<style>', 1)
put('dist/site/index.html', site)
put('dist/site/sw.js', rd('site/sw.js').replace('{{VERSION}}', hashlib.sha256((site + rd('site/manifest.webmanifest')).encode()).hexdigest()[:12]))
put('dist/site/.nojekyll', '')
