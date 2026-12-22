import http from 'node:http';
import { readFile,open,mkdir,rename,unlink,copyFile } from 'node:fs/promises';
import { join,dirname,extname } from 'node:path';
import { homedir } from 'node:os';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validState } from './src/core.mjs';

const base=dirname(fileURLToPath(import.meta.url));
const starter=process.argv.includes('--clean');
const profile=process.platform==='darwin'?join(homedir(),'Library','Application Support'):process.env.LOCALAPPDATA||join(homedir(),'.local','share');
export const dataRoot=process.env.RITM_HOME||join(profile,starter?'RitmWebStart':'RitmWeb');
const maxSize=16*1024*1024;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ico':'image/x-icon'};
const security={
  'Cache-Control':'no-store',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; font-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'Cross-Origin-Resource-Policy':'same-origin'
};
export function fileStore(dir) {
  const path=join(dir,'planner.json');
  let tail=Promise.resolve();
  async function load() {
    let text;
    try {text=await readFile(path,'utf8')} catch(e) {
      if(e.code==='ENOENT') return {rev:0,state:null};
      throw e;
    }
    const data=JSON.parse(text);
    if(!validState(data.state)||!Number.isSafeInteger(data.rev)||data.rev<1) throw Error('Некорректный файл данных');
    return data;
  }
  async function commit(rev,state) {
    const current=await load();
    if(current.rev!==rev) return {conflict:true,rev:current.rev};
    if(!validState(state)) return {invalid:true};
    await mkdir(dir,{recursive:true});
    const tmp=join(dir,'.ritm-'+randomUUID()+'.tmp');
    try {
      const fh=await open(tmp,'wx',0o600);
      try {
        await fh.writeFile(JSON.stringify({rev:rev+1,state}));
        await fh.sync();
      } finally { await fh.close() }
      if(current.rev) await copyFile(path,path+'.bak');
      await rename(tmp,path);
      return {rev:rev+1};
    } finally { await unlink(tmp).catch(()=>{}) }
  }
  return {load,save(rev,state) {
    const next=tail.then(()=>commit(rev,state));
    tail=next.catch(()=>{});
    return next;
  }};
}
export function createServer(dir=dataRoot,dist=join(base,'dist'),clean=starter) {
  const store=fileStore(dir);
  return http.createServer(async(req,res)=>{
    const reply=(status,body,contentType='application/json; charset=utf-8')=>{
      res.writeHead(status,{...security,'Content-Type':contentType});
      res.end(req.method==='HEAD'?undefined:typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body));
    };
    try {
      const host=req.headers.host;
      const port=req.socket.localPort;
      if(!['localhost:'+port,'127.0.0.1:'+port,'[::1]:'+port].includes(host)) return reply(403,{});
      const origin='http://'+host;
      if(req.headers.origin&&req.headers.origin!==origin) return reply(403,{});
      const path=new URL(req.url,origin).pathname;
      if(path==='/api/planner') {
        if(req.headers['x-ritm']!=='1') return reply(403,{});
        if(req.method==='GET') {
          const data=await store.load();
          if(clean)data.starter=true;
          return reply(200,data);
        }
        if(req.method!=='PUT'||req.headers.origin!==origin||req.headers['content-type']!=='application/json') return reply(403,{});
        if(Number(req.headers['content-length'])>maxSize) return reply(413,{});
        const chunks=[];
        let n=0;
        for await(const buf of req) {
          n+=buf.length;
          if(n>maxSize) return reply(413,{});
          chunks.push(buf);
        }
        let data;
        try {data=JSON.parse(Buffer.concat(chunks).toString('utf8'))} catch {return reply(400,{})}
        if(!Number.isSafeInteger(data?.rev)||!data.state) return reply(400,{});
        const result=await store.save(data.rev,data.state);
        return reply(result.conflict?409:result.invalid?422:200,result);
      }
      if(req.method!=='GET'&&req.method!=='HEAD') return reply(405,{});
      const name=path==='/'?'index.html':path.slice(1);
      if(!/^[a-zA-Z0-9_.-]+$/.test(name)||!mime[extname(name)]) return reply(404,{});
      let file;
      try { file=await readFile(join(dist,name)) } catch {return reply(404,{})}
      reply(200,file,mime[extname(name)]);
    } catch(e) {
      console.error('Ритм:',e.code||e.message);
      reply(500,{});
    }
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const port=Number(process.env.RITM_PORT||(starter?5176:5174));
  const url='http://localhost:'+port+'/';
  const openPage=()=>{
    if(!process.argv.includes('--open'))return;
    const program=process.platform==='darwin'?'open':process.platform==='win32'?'explorer.exe':'xdg-open';
    const p=spawn(program,[url],{stdio:'ignore',windowsHide:true});
    p.on('error',()=>console.log('Откройте в браузере '+url));
    p.unref();
  };
  const app=createServer();
  app.once('error',async e=>{
    if(e.code==='EADDRINUSE'){
      try{
        const html=await (await fetch('http://127.0.0.1:'+port+'/',{redirect:'error',signal:AbortSignal.timeout(1600)})).text();
        if(html.includes('<title>Ритм · Планер</title>')){console.log('Ритм уже работает · '+url);openPage();return}
      }catch{}
    }
    console.error(e.code==='EADDRINUSE'?'Порт '+port+' занят другой программой.':e.message);
    process.exitCode=1;
  });
  app.listen(port,'127.0.0.1',()=>{console.log('Ритм   '+url+'\nДанные   '+dataRoot+'\nОстановить   Ctrl+C');openPage()});
}

