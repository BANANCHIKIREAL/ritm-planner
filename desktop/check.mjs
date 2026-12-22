import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,readdir} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createServer} from '../server.mjs';

const exe=resolve(process.argv[2]);
const temp=await mkdtemp(join(tmpdir(),'ritm-qa-'));
console.log('QA',temp);
const main=join(temp,'main'),clean=join(temp,'start');
const read=dir=>readFile(join(dir,'planner.json'),'utf8').then(JSON.parse);
async function until(check,ms=10000){
  const end=Date.now()+ms;
  while(Date.now()<end){if(await check())return;await wait(80)}
  throw Error('Timed out: '+check);
}
async function launch(dir,run){
  const profile=join(temp,'profile');
  const args=['--user-data-dir='+profile,'--remote-debugging-port=0',...(dir===clean?['--clean']:[])];
  const env={...process.env,RITM_HOME:dir,RITM_TEST_HIDDEN:'1'};
  const child=spawn(exe,args,{windowsHide:true,env,stdio:['ignore','ignore','pipe']});
  let log='',browser,page;
  child.stderr.on('data',chunk=>{log+=chunk.toString()});
  try{
    await until(()=>child.exitCode!==null||log.includes('DevTools listening on'));
    const endpoint=log.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1];
    assert.ok(endpoint,log);
    browser=await chromium.connectOverCDP(endpoint,{timeout:10000});
    await until(()=>page=browser.contexts()[0].pages().find(p=>p.url().startsWith('ritm:')));
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>console.error('PAGE',e.message));
    page.on('console',msg=>{if(msg.type()==='error')console.error('CONSOLE',msg.text())});
    await page.waitForSelector('#plan');
    await page.evaluate(()=>document.fonts.ready);
    await run(page,{args,env});
    assert.equal(await page.locator('.save-error').count(),0);
    await page.evaluate(()=>window.close()).catch(()=>{});
    await until(()=>child.exitCode!==null,5000);
    assert.equal(child.exitCode,0);
    const geometry=JSON.parse(await readFile(join(profile,dir===clean?'Start':'Main','window.json'),'utf8'));
    assert.ok(geometry.width>0&&geometry.height>0);
  } catch(e){
    console.error(log.slice(-2000));
    if(page&&!page.isClosed())console.log((await page.locator('body').innerText().catch(()=>'' )).slice(0,500));
    throw e;
  } finally{
    if(child.exitCode===null)child.kill();
    await browser?.close().catch(()=>{});
  }
}
const button=(p,name)=>p.getByRole('button',{name,exact:true}).first();
const go=(p,id)=>p.locator('.nav-'+id).evaluate(el=>el.click());
async function compareWebsite(page){
  const server=createServer(main);
  await new Promise((ok,bad)=>server.once('error',bad).listen(0,'127.0.0.1',ok));
  let chrome;
  try{
    const {width,height,scale}=await page.evaluate(()=>({width:innerWidth,height:innerHeight,scale:devicePixelRatio}));
    chrome=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,ignoreDefaultArgs:['--hide-scrollbars'],args:['--force-device-scale-factor='+scale]});
    const ref=await chrome.newPage({viewport:{width,height},deviceScaleFactor:scale,locale:'ru-RU'});
    await ref.goto('http://127.0.0.1:'+server.address().port);
    await ref.waitForSelector('#plan');
    await ref.evaluate(()=>document.fonts.ready);
    await ref.waitForTimeout(1000);
    await ref.screenshot({path:join(temp,'website.png')});
    const measure=()=>Array.from(document.querySelectorAll('.sidebar, .sidebar nav, .nav-item, .plan, .task, .panel, .panel h2, .plan h1, .plan-bottom, .groups, .palette, .task-info, .task-copy, .add-task, .ring-layout, .rings'),el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return [el.tagName,el.getAttribute('class'),x,y,width,height];
    });
    const app=await page.evaluate(measure),web=await ref.evaluate(measure);
    assert.equal(app.length,web.length);
    assert.ok(app.length>20);
    const diff=app.map(([type,name,...dims],i)=>{
      assert.equal(type,web[i][0]);assert.equal(name,web[i][1]);
      return [name,Math.max(...dims.map((x,k)=>Math.abs(x-web[i][k+2])))];
    });
    console.log('Layout compared:',diff.length,'max difference in CSS px:',Math.max(...diff.map(v=>v[1])),diff.filter(v=>v[1]>1).slice(0,4));
  }finally{await chrome?.close();server.closeAllConnections();server.close()}
}
await launch(main,async(p,{args,env})=>{
  console.log(await p.title(),await p.evaluate(()=>({secure:isSecureContext,origin:location.origin,fonts:Array.from(document.fonts,f=>[f.family,f.status]),width:innerWidth,height:innerHeight})));
  await p.waitForTimeout(1100);
  await p.screenshot({path:join(temp,'today.png')});
  if(process.argv.includes('--compare'))await compareWebsite(p);
  const other=spawn(exe,args.filter(arg=>!arg.startsWith('--remote-debugging-port')),{env,windowsHide:true,stdio:'ignore'});
  try{await until(()=>other.exitCode!==null,5000)}finally{if(other.exitCode===null)other.kill()}
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.locator('.add-task').evaluate(el=>el.click());
  await p.getByPlaceholder('Что нужно сделать?').fill('Тест Windows');
  await p.locator('input[type=time]').fill('09:15');
  await button(p,'Добавить').evaluate(el=>el.click());
  await p.getByRole('checkbox',{name:'Выполнить — Тест Windows'}).evaluate(el=>el.click());
  await until(async()=>await read(main).then(d=>d.state.tasks.some(t=>t.title==='Тест Windows'&&t.done&&t.time==='09:15')).catch(()=>false));
  console.log('PASS single instance, creation, completion, saving');
  for(const id of ['week','diary','trackers','chat','ideas','goals','profile','today']){
    await go(p,id);
    await p.waitForSelector('.nav-'+id+'[aria-current=page]');
    assert.ok((await p.locator('main').innerText()).trim());
  }
  for(const [title,id] of [['Янтарь','amber'],['Бирюза','teal'],['Сирень','purple'],['Полярная ночь','navy'],['Ягодная','berry']]){
    await button(p,title).evaluate(el=>el.click());
    await p.waitForSelector('html[data-theme='+id+']');
    await until(async()=>(await read(main)).state.theme===id);
  }
  console.log('PASS eight sections and five themes');
});
await launch(main,async p=>{
  assert.equal(await p.locator('html').getAttribute('data-theme'),'berry');
  await p.getByRole('checkbox',{name:'Снять отметку — Тест Windows'}).waitFor();
  await button(p,'Подробнее о прогрессе').evaluate(el=>el.click());
  await p.locator('.modal-progress').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('.task-info').filter({hasText:'Тест Windows'}).evaluate(el=>el.click());
  await p.getByPlaceholder('Что нужно сделать?').fill('Завтрашнее дело');
  await button(p.locator('dialog'),'Завтра').evaluate(el=>el.click());
  await button(p,'Сохранить').evaluate(el=>el.click());
  await p.locator('.task-info').filter({hasText:'Завтрашнее дело'}).evaluate(el=>el.click());
  await button(p,'Удалить задачу').evaluate(el=>el.click());
  await button(p,'Удалить задачу').evaluate(el=>el.click());
  await until(async()=>!(await read(main)).state.tasks.some(t=>t.title==='Завтрашнее дело'||t.title==='Тест Windows'));
  await go(p,'profile');
  await button(p,'Настроить планер').evaluate(el=>el.click());
  await p.locator('.modal-customize').waitFor();
  await p.keyboard.press('Escape');
  console.log('PASS restart, progress dialog, edit, move, delete and settings');
  const session=await p.context().newCDPSession(p);
  await session.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:temp});
  await button(p,'Скачать копию').evaluate(el=>el.click());
  let backup;
  await until(async()=>backup=(await readdir(temp)).find(name=>name.endsWith('.json')),4000);
  assert.deepEqual(JSON.parse(await readFile(join(temp,backup),'utf8')),(await read(main)).state);
  await p.locator('input[type=file]').setInputFiles(join(temp,backup));
  await p.locator('.modal-restore').waitFor();
  await button(p,'Загрузить').evaluate(el=>el.click());
  await p.locator('#plan').waitFor();
  console.log('PASS backup and restore');
});
const before=await read(main);
await launch(clean,async p=>{
  await p.locator('.modal-guide').waitFor();
  await button(p,'Дальше').evaluate(el=>el.click());
  await button(p,'Дальше').evaluate(el=>el.click());
  await button(p,'Открыть планер').evaluate(el=>el.click());
  assert.equal(await p.locator('#plan .task').count(),0);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.locator('.add-task').evaluate(el=>el.click());
  await p.getByPlaceholder('Что нужно сделать?').fill('Без времени');
  await button(p,'Добавить').evaluate(el=>el.click());
  await until(async()=>await read(clean).then(d=>d.state.tasks.length===1&&d.state.guideDone).catch(()=>false));
});
await launch(clean,async p=>{
  assert.equal(await p.locator('dialog').count(),0);
  assert.equal(await p.locator('#plan .task').count(),1);
  assert.equal(await p.locator('.task-copy strong').innerText(),'Без времени');
});
assert.deepEqual(await read(main),before);
console.log('PASS clean profile, guide, untimed task, relaunch, isolation');

