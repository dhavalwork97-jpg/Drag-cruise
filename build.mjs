import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const result=await build({
  entryPoints:['src/game.js'], bundle:true, format:'esm', minify:true,
  loader:{'.glb':'binary'}, write:false
});
const page=await readFile('src/page.html','utf8');
const script=result.outputFiles[0].text.replaceAll('</script','<\\/script');
const html=page.slice(0,page.indexOf('</body>'))+
  '<script type="module">\n'+script+'\n</script>\n</body>\n</html>\n';
await mkdir('public',{recursive:true});
await Promise.all(['index.html','public/index.html'].map(path=>writeFile(path,html)));
console.log('Built index.html and public/index.html');
