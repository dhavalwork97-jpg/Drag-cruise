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

with open('index.html', 'w') as f:
    f.write(head + imp + '\n<script type="module">\n' + js.replace('</script', '<\\/script') + '</script>\n</body>\n</html>\n')
print("Successfully built index.html")
