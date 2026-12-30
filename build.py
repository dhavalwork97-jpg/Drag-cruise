import subprocess,re
js=subprocess.run(['npx','esbuild','src/game.js','--bundle','--format=esm','--minify','--loader:.glb=binary','--external:three','--external:three/addons/*'],capture_output=True,text=True,check=True).stdout
h=open('src/page.html').read()
head=h[:h.index('<script')]
head=head.replace('#hud{','#hud{color:#fff;letter-spacing:.04em;text-shadow:0 1px 4px #000a;').replace('background:#8fd3f4;','background:#1b2438;').replace('background:#fff;padding','background:#fffd;padding')
c='https://cdn.jsdelivr.net/npm/three@0.185.0/'
imp='<script type="importmap">{"imports":{"three":"%sbuild/three.module.min.js","three/addons/":"%sexamples/jsm/"}}</script>'%(c,c)
head=head.replace('<button id="go">','<div id="cars"><button>Red coupe</button> <button>Raijin S92</button></div><button id="go">').replace('#msg button{','#msg #cars button{background:#dde3ea;color:#10304a;padding:8px 14px}#msg #cars button[aria-pressed=true]{background:#10304a;color:#fff}#msg button{')
open('index.html','w').write(head+imp+'\n<script type="module">\n'+js.replace('</script','<\\/script')+'</script>\n</body>\n</html>\n')
