import assert from 'node:assert/strict';
import test from 'node:test';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtemp, readFile, readdir, writeFile, unlink, rmdir} from 'node:fs/promises';
import {fileStore,createServer} from '../server.mjs';
import {empty,examples} from '../src/core.mjs';

async function temporary(t){
  const dir=await mkdtemp(join(tmpdir(),'ritm-qa-'));
  t.after(async()=>{
    for (const name of ['planner.json','planner.json.bak'])await unlink(join(dir,name)).catch(e=>{if(e.code!=='ENOENT')throw e});
    await rmdir(dir);
  });
  return dir;
}
test('Атомарная запись, копия предыдущей версии и чтение после перезапуска',async t=>{
  const dir=await temporary(t),store=fileStore(dir);
  assert.deepEqual(await store.load(),{rev:0,state:null});
  const s=examples('2026-12-22');
  assert.deepEqual(await store.save(0,s),{rev:1});
  const saved=structuredClone(s);
  s.theme='berry';
  assert.deepEqual(await store.save(1,s),{rev:2});
  assert.deepEqual(await fileStore(dir).load(),{rev:2,state:s});
  assert.deepEqual(JSON.parse(await readFile(join(dir,'planner.json.bak'),'utf8')),{rev:1,state:saved});
  assert.deepEqual((await readdir(dir)).sort(),['planner.json','planner.json.bak']);
});
test('Две вкладки с одной ревизией не перезаписывают друг друга',async t=>{
  const dir=await temporary(t),store=fileStore(dir);
  const a=empty(),b=empty();a.theme='teal';b.theme='purple';
  const result=await Promise.all([store.save(0,a),store.save(0,b)]);
  assert.deepEqual(result,[{rev:1},{conflict:true,rev:1}]);
  assert.equal((await store.load()).state.theme,'teal');
  assert.deepEqual(await store.save(1,b),{rev:2});
  assert.equal((await store.load()).state.theme,'purple');
});
test('Ошибка формата не приводит к перезаписи корректного файла или повреждённого источника',async t=>{
  const dir=await temporary(t),store=fileStore(dir);
  const s=empty();
  await store.save(0,s);
  assert.deepEqual(await store.save(1,{schema:1}),{invalid:true});
  assert.deepEqual((await store.load()).state,s);
  await writeFile(join(dir,'planner.json'),'неполная запись');
  await assert.rejects(store.save(1,s));
  assert.equal(await readFile(join(dir,'planner.json'),'utf8'),'неполная запись');
  await writeFile(join(dir,'planner.json'),JSON.stringify({rev:1,state:s}));
  assert.equal((await store.save(1,s)).rev,2);
});
test('Сервер отдаёт локальные ресурсы и принимает проверенные изменения',async t=>{
  const dir=await temporary(t),app=createServer(dir);
  await new Promise((resolve,reject)=>app.once('error',reject).listen(0,'127.0.0.1',resolve));
  try {
    const origin='http://127.0.0.1:'+app.address().port;
    const api=origin+'/api/planner',headers={'X-Ritm':'1',Origin:origin,'Content-Type':'application/json'};
    const html=await fetch(origin+'/');
    assert.equal(html.status,200);
    assert.match(await html.text(),/Ритм/);
    for(const name of ['app.css','app.js','manrope-cyrillic.woff2','Fir.png','Wreath.png','Objects.png']) {
      assert.equal((await fetch(origin+'/'+name,{method:'HEAD'})).status,200);
    }
    assert.equal((await fetch(origin+'/planner.json')).status,404);
    assert.equal((await fetch(origin+'/server.mjs')).status,404);
    assert.equal((await fetch(api)).status,403);
    assert.equal((await fetch(api,{headers:{...headers,Origin:'https://example.org'}})).status,403);
    const write=(rev,state)=>fetch(api,{method:'PUT',headers,body:JSON.stringify({rev,state})});
    assert.equal((await write(0,{})).status,422);
    assert.equal((await write(0,empty())).status,200);
    assert.equal((await write(0,empty())).status,409);
    assert.deepEqual(await (await fetch(api,{headers})).json(),{rev:1,state:empty()});
  }finally{app.closeAllConnections();await new Promise(resolve=>app.close(resolve))}
});
