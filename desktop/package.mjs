import {cp,mkdir,readFile,writeFile,readdir,rename} from 'node:fs/promises';
import {join,dirname,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createPackage,extractFile} from '@electron/asar';
import {Resvg} from '@resvg/resvg-js';
import {flipFuses,FuseV1Options as F,FuseVersion} from '@electron/fuses';
import {rcedit} from 'rcedit';
import {strict as assert} from 'node:assert';

if(process.platform!=='win32'||process.arch!=='x64')throw Error('Use Windows x64');
const here=import.meta.dirname,root=dirname(here);
const out=resolve(process.argv[2]||join(here,'release-'+Date.now()));
const app=join(out,'Ritm'),stage=join(out,'stage');
const electron=dirname(createRequire(import.meta.url)('electron'));
const ico=join(stage,'desktop','ritm.ico');
const exe=join(app,'Ritm.exe');
const nsis=process.env.MAKENSIS||'makensis.exe';
function compile(name){
  execFileSync(nsis,['/V2','/INPUTCHARSET','UTF8','/DOUT='+out,join(here,name+'.nsi')],{cwd:out,stdio:'inherit'});
}
await mkdir(out,{recursive:true});
await mkdir(app);
await mkdir(join(stage,'desktop'),{recursive:true});
await cp(electron,app,{recursive:true,filter:p=>!p.endsWith('default_app.asar')&&(!p.endsWith('.pak')||!p.includes('locales')||/(ru|en-US)\.pak$/.test(p))});
await rename(join(app,'electron.exe'),exe);
const svg=await readFile(join(root,'public','star.svg'));
const sizes=[16,20,24,32,40,48,64,96,128,256];
const head=Buffer.alloc(6+16*sizes.length),images=[head];
head.writeUInt16LE(1,2);
head.writeUInt16LE(sizes.length,4);
let offset=head.length;
for(const [i,size] of sizes.entries()){
  const png=new Resvg(svg,{fitTo:{mode:'width',value:size}}).render().asPng();
  const p=6+i*16;
  head[p]=head[p+1]=size%256;
  head.writeUInt16LE(1,p+4);
  head.writeUInt16LE(32,p+6);
  head.writeUInt32LE(png.length,p+8);
  head.writeUInt32LE(offset,p+12);
  images.push(png);
  offset+=png.length;
}
await writeFile(ico,Buffer.concat(images));
await rcedit(exe,{icon:ico,'version-string':{ProductName:'Ритм',CompanyName:'Ритм',FileDescription:'Ритм · Планер',InternalName:'Ritm',OriginalFilename:'Ritm.exe',LegalCopyright:'Ритм • Electron contributors'},'file-version':'1.0.0','product-version':'1.0.0'});
await flipFuses(exe,{version:FuseVersion.V1,[F.RunAsNode]:false,[F.EnableNodeOptionsEnvironmentVariable]:false,[F.EnableNodeCliInspectArguments]:false,[F.OnlyLoadAppFromAsar]:true,[F.GrantFileProtocolExtraPrivileges]:false});
const metadata={name:'ritm-planner',productName:'Ритм',version:'1.0.0',type:'module',main:'desktop/main.mjs'};
await writeFile(join(stage,'package.json'),JSON.stringify(metadata));
for(const path of ['dist','server.mjs','src/core.mjs','src/wheels.mjs','desktop/bridge.mjs','desktop/main.mjs']){
  await cp(join(root,path),join(stage,path),{recursive:true});
}
const archive=join(app,'resources','app.asar');
await createPackage(stage,archive);
const assets=await readdir(join(root,'dist'));
for(const file of assets){
  assert.ok(extractFile(archive,'dist/'+file).equals(await readFile(join(root,'dist',file))),file);
}
console.log('Verified identical web assets:',assets.length);
await cp(join(root,'LICENSES.txt'),join(app,'LICENSES.txt'));
await cp(join(here,'Windows.txt'),join(app,'Windows.txt'));
compile('starter');
const files=await readdir(app,{recursive:true,withFileTypes:true});
const deletes=files.filter(f=>f.isFile()).map(f=>'Delete "$INSTDIR'+join(f.parentPath,f.name).slice(app.length)+'"');
await writeFile(join(out,'uninstall-files.nsh'),deletes.join('\r\n')+'\r\n');
if(!process.argv.includes('--skip-installer'))compile('installer');
execFileSync('tar.exe',['-a','-cf',join(out,'Ritm-Windows.zip'),'Ritm'],{cwd:out,stdio:'inherit'});
console.log(out);
