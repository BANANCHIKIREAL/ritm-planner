import { build } from 'esbuild';
import { mkdir, readdir, copyFile, readFile, writeFile } from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for (const name of await readdir('public')) await copyFile('public/'+name,'dist/'+name);
for(const subset of ['latin','cyrillic']) {
  await copyFile('node_modules/@fontsource-variable/manrope/files/manrope-'+subset+'-wght-normal.woff2','dist/manrope-'+subset+'.woff2');
  await copyFile('node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-'+subset+'-600-italic.woff2','dist/serif-'+subset+'.woff2');
}
await build({entryPoints:['src/app.jsx'],bundle:true,minify:true,format:'esm',jsx:'automatic',target:['chrome110','firefox115','safari16.4'],outdir:'dist',legalComments:'eof',external:['/*.woff2','/*.png','/*.svg'],logLevel:'info'});
const licenses=[];
for(const pkg of ['react','react-dom','scheduler','lucide-react','@fontsource-variable/manrope','@fontsource/cormorant-garamond','esbuild']) {
  const dir='node_modules/'+pkg;
  const filename=(await readdir(dir)).find(n=>/^license/i.test(n));
  if(!filename) throw Error('No license '+pkg);
  licenses.push(pkg+'\n'+await readFile(dir+'/'+filename,'utf8'));
}
await writeFile('LICENSES.txt',licenses.join('\n\n'));
