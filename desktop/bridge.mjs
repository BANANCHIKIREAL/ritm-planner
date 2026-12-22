import {readFile} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {fileStore} from '../server.mjs';

export const home='ritm://planner/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ico':'image/x-icon'};
const limit=16*1024*1024;
const headers={
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'",
  'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'
};
function reply(status,data={}) {
  return Response.json(data,{status,headers});
}

// Keep the browser's relative URLs, but never open a network listener in Windows.
export function createHandler(root,dist,starter) {
  const store=fileStore(root);
  return async request=>{
    try {
      if(!request.url.startsWith(home))return reply(403);
      const {pathname}=new URL(request.url);
      const {method}=request;
      if(pathname==='/api/planner'){
        if(request.headers.get('X-Ritm')!=='1')return reply(403);
        const origin=request.headers.get('Origin');
        if(origin&&origin!==home.slice(0,-1))return reply(403);
        if(method==='GET'){
          const data=await store.load();
          if(starter)data.starter=true;
          return reply(200,data);
        }
        if(method!=='PUT'||request.headers.get('Content-Type')!=='application/json')return reply(403);
        if(Number(request.headers.get('Content-Length'))>limit)return reply(413);
        const bytes=await request.arrayBuffer();
        if(bytes.byteLength>limit)return reply(413);
        let data;
        try{data=JSON.parse(new TextDecoder().decode(bytes))}catch{return reply(400)}
        if(!Number.isSafeInteger(data?.rev)||!data.state)return reply(400);
        const result=await store.save(data.rev,data.state);
        return reply(result.conflict?409:result.invalid?422:200,result);
      }
      if(method!=='GET'&&method!=='HEAD')return reply(405);
      const name=pathname==='/'?'index.html':pathname.slice(1);
      const mime=types[extname(name)];
      if(!/^[a-zA-Z0-9_.-]+$/.test(name)||!mime)return reply(404);
      const bytes=await readFile(join(dist,name));
      return new Response(method==='HEAD'?null:bytes,{headers:{...headers,'Content-Type':mime}});
    } catch(error) {
      return reply(error.code==='ENOENT'?404:500);
    }
  };
}
