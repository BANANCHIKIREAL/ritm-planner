import {packager} from '@electron/packager';
import {extractFile} from '@electron/asar';
import {flipFuses,FuseV1Options as F,FuseVersion} from '@electron/fuses';
import {Resvg} from '@resvg/resvg-js';
import {cp,mkdir,readFile,readdir,symlink,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join,dirname,resolve} from 'node:path';
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';

const here=import.meta.dirname,root=dirname(here);
const out=resolve(process.argv[2]||join(here,'release-'+Date.now()));
const stage=join(out,'stage'),icons=join(out,'Ritm.iconset');
const require=createRequire(import.meta.url);
const version=require('./package.json').version;
const electronVersion=require('electron/package.json').version;
const run=(cmd,...args)=>execFileSync(cmd,args,{stdio:'inherit'});
if(process.platform!=='darwin')throw Error('Run on macOS');
await mkdir(join(stage,'desktop'),{recursive:true});
await mkdir(icons,{recursive:true});
const svg=await readFile(join(root,'public','star.svg'));
for(const size of [16,32,128,256,512]){
  for(const scale of [1,2]){
    const png=new Resvg(svg,{fitTo:{mode:'width',value:size*scale}}).render().asPng();
    await writeFile(join(icons,'icon_'+size+'x'+size+(scale===2?'@2x':'')+'.png'),png);
  }
}
const icon=join(out,'Ritm.icns');
run('iconutil','-c','icns','-o',icon,icons);
await writeFile(join(stage,'package.json'),JSON.stringify({name:'ritm-planner',productName:'Ритм',version,type:'module',main:'desktop/main.mjs'}));
for(const file of ['dist','src/core.mjs','src/wheels.mjs','server.mjs','desktop/main.mjs','desktop/bridge.mjs','LICENSES.txt']){
  await cp(join(root,file),join(stage,file),{recursive:true});
}
async function build(arch){
  const [folder]=await packager({dir:stage,out:join(out,'packages'),platform:'darwin',arch,name:'Ritm',icon,
    appBundleId:'com.bananchikireal.ritm',appCategoryType:'public.app-category.productivity',
    appVersion:version,electronVersion,asar:true,prune:false,asarIntegrityDigest:false,
    osxUniversal:{mergeASARs:true},darwinDarkModeSupport:true,extendInfo:{CFBundleDisplayName:'Ритм'}});
  const bundle=join(folder,'Ritm.app');
  const exe=join(bundle,'Contents/MacOS/Ritm');
  const archive=join(bundle,'Contents/Resources/app.asar');
  for(const file of await readdir(join(root,'dist'))){
    assert.ok(extractFile(archive,'dist/'+file).equals(await readFile(join(root,'dist',file))),file);
  }
  await flipFuses(bundle,{version:FuseVersion.V1,[F.RunAsNode]:false,[F.EnableNodeOptionsEnvironmentVariable]:false,
    [F.EnableNodeCliInspectArguments]:false,[F.OnlyLoadAppFromAsar]:true,[F.GrantFileProtocolExtraPrivileges]:false});
  run('codesign','--force','--deep','--sign','-','--timestamp=none',bundle);
  run('codesign','--verify','--deep','--strict','--verbose=2',bundle);
  run('lipo','-archs',exe);
  run('lipo',exe,'-verify_arch',...(arch==='universal'?['arm64','x86_64']:[arch==='arm64'?'arm64':'x86_64']));
  const prefix=join(out,'Ritm-macOS-'+arch);
  run('ditto','-c','-k','--keepParent',bundle,prefix+'.zip');
  const image=join(out,'image-'+arch);
  await mkdir(image);
  run('ditto',bundle,join(image,'Ritm.app'));
  await symlink('/Applications',join(image,'Applications'));
  try{
    run('hdiutil','create','-volname','Ритм','-srcfolder',image,'-format','UDZO',prefix+'.dmg');
    run('hdiutil','verify',prefix+'.dmg');
  }catch(e){console.warn('DMG unavailable, ZIP is ready:',e.message)}
  if(arch==='universal'||arch===process.arch)await writeFile(join(out,'executable.txt'),exe);
}
try{await build('universal')}catch(error){
  console.warn('Universal build failed, packaging native and alternate architectures separately.',error);
  await build(process.arch);
  await build(process.arch==='arm64'?'x64':'arm64');
}
