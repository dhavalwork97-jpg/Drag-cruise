import os
import subprocess

js = subprocess.run([
    'npx', 'esbuild', 'src/game.js',
    '--bundle', '--format=esm', '--minify',
    '--loader:.glb=binary',
    '--external:three', '--external:three/addons/*'
], capture_output=True, text=True, check=True).stdout

h = open('src/page.html').read()
body_end = h.index('</body>')
head = h[:body_end]

c = 'https://cdn.jsdelivr.net/npm/three@0.185.0/'
imp = f'<script type="importmap">{{"imports":{{"three":"{c}build/three.module.min.js","three/addons/":"{c}examples/jsm/"}}}}</script>'

content = head + imp + '\n<script type="module">\n' + js.replace('</script', '<\\/script') + '</script>\n</body>\n</html>\n'

with open('index.html', 'w') as f:
    f.write(content)

os.makedirs('public', exist_ok=True)
with open('public/index.html', 'w') as f:
    f.write(content)

print("Successfully built index.html and public/index.html")

