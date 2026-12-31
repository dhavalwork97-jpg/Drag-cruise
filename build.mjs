import { build } from 'esbuild';
import { readFile, writeFile, copyFile, mkdir } from 'node:fs/promises';

const result = await build({
  entryPoints: ['src/game.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false
});
const page = await readFile('src/page.html', 'utf8');
const script = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = page.slice(0, page.indexOf('</body>')) +
  '<script type="module">\n' + script + '\n</script>\n</body>\n</html>\n';
await mkdir('public', { recursive: true });
await Promise.all([
  writeFile('index.html', html),
  writeFile('public/index.html', html),
  copyFile('src/raijin.glb', 'raijin.glb'),
  copyFile('src/raijin.glb', 'public/raijin.glb')
]);
console.log('Built index.html, public/index.html, and copied raijin.glb assets');
