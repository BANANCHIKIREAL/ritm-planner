import {app,BrowserWindow,dialog,Menu,nativeTheme,protocol,screen,session} from 'electron';
import {join} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {dataRoot} from '../server.mjs';
import {home,createHandler} from './bridge.mjs';

const starter=process.argv.includes('--clean');
const mac=process.platform==='darwin';
const testing=process.env.RITM_TEST_HIDDEN==='1'&&!!process.env.RITM_HOME&&app.commandLine.hasSwitch('remote-debugging-port');
const name=starter?'Ритм · С нуля':'Ритм';
const profile=join(app.getPath('userData'),starter?'Start':'Main');
const geometry=join(profile,'window.json');
const icon=join(import.meta.dirname,'ritm.ico');
app.setPath('userData',profile);
if(process.platform==='win32')app.setAppUserModelId(starter?'Ritm.Planner.Start':'Ritm.Planner');
app.commandLine.appendSwitch('lang','ru');
protocol.registerSchemesAsPrivileged([{scheme:'ritm',privileges:{
  standard:true,secure:true,supportFetchAPI:true,corsEnabled:true
}}]);
let main;
function bringForward(){
  if(testing||!main||main.isDestroyed())return;
  if(main.isMinimized())main.restore();
  main.show();
  main.focus();
}

function windowOptions(){
  if(testing)return {width:1440,height:860,useContentSize:true};
  const {width,height}=screen.getPrimaryDisplay().workAreaSize;
  try{
    const bounds=JSON.parse(readFileSync(geometry,'utf8'));
    if(['x','y','width','height'].every(k=>Number.isSafeInteger(bounds[k]))&&bounds.width>=385&&bounds.height>=450){
      const area=screen.getDisplayMatching(bounds).workArea;
      const w=Math.min(area.width,bounds.width),h=Math.min(area.height,bounds.height);
      return {width:w,height:h,x:Math.max(area.x,Math.min(bounds.x,area.x+area.width-w)),
        y:Math.max(area.y,Math.min(bounds.y,area.y+area.height-h)),maximized:!!bounds.maximized};
    }
  }catch{}
  return {width:Math.min(1536,width),height:Math.min(1000,height),maximized:width<1550||height<950};
}

function openPlanner(){
  const {maximized,...size}=windowOptions();
  const win=main=new BrowserWindow({...size,minWidth:385,minHeight:450,show:false,
    title:name,...(mac?{}:{icon}),backgroundColor:'#060a1c',autoHideMenuBar:true,
    webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,spellcheck:false,devTools:false,backgroundThrottling:!testing}
  });
  const wc=win.webContents;
  if(starter)win.on('page-title-updated',(event,title)=>{
    event.preventDefault();
    win.setTitle(title+' · С нуля');
  });
  wc.setWindowOpenHandler(()=>({action:'deny'}));
  wc.on('will-navigate',(e,url)=>{if(url.split('#')[0]!==home)e.preventDefault()});
  wc.on('will-attach-webview',e=>e.preventDefault());
  wc.on('context-menu',(_,params)=>{
    if(!params.isEditable&&!params.selectionText)return;
    const roles=params.isEditable?['undo','redo','cut','copy','paste','selectAll']:['copy','selectAll'];
    const labels={undo:'Отменить',redo:'Повторить',cut:'Вырезать',copy:'Копировать',paste:'Вставить',selectAll:'Выделить всё'};
    Menu.buildFromTemplate(roles.map(role=>({role,label:labels[role]}))).popup({window:win});
  });
  wc.on('before-input-event',(event,key)=>{
    if(key.type!=='keyDown'||key.isAutoRepeat)return;
    if(key.key==='F11')win.setFullScreen(!win.isFullScreen());
    else if(key.alt&&key.code==='ArrowLeft'&&wc.navigationHistory.canGoBack())wc.navigationHistory.goBack();
    else if(key.alt&&key.code==='ArrowRight'&&wc.navigationHistory.canGoForward())wc.navigationHistory.goForward();
    else if(key.control&&key.code==='KeyW')win.close();
    else if(key.control&&['Minus','Equal','Digit0','NumpadSubtract','NumpadAdd','Numpad0'].includes(key.code)){
      const delta=['Minus','NumpadSubtract'].includes(key.code)?-1:1;
      wc.setZoomLevel(key.code.endsWith('0')?0:Math.min(4,Math.max(-3,wc.getZoomLevel()+delta)));
    }else return;
    event.preventDefault();
  });
  // The existing site's beforeunload handler signals uncommitted edits.
  let retry=false;
  wc.on('will-prevent-unload',()=>{
    if(!retry){
      retry=true;
      setTimeout(()=>{if(!win.isDestroyed())win.close()},450);
      return;
    }
    retry=false;
    const answer=dialog.showMessageBoxSync(win,{type:'warning',title:name,
      message:'Остались несохранённые изменения',detail:'Можно вернуться в планер и сохранить копию.',
      buttons:['Вернуться','Выйти без сохранения'],defaultId:0,cancelId:0});
    if(answer===1)win.destroy();
  });
  function saveBounds(){
    if(win.isDestroyed()||win.isFullScreen()||win.isMinimized())return;
    try{writeFileSync(geometry,JSON.stringify({...win.getNormalBounds(),maximized:win.isMaximized()}))}catch{}
  }
  for(const event of ['moved','resized','maximize','unmaximize','close'])win.on(event,saveBounds);
  win.once('ready-to-show',()=>{
    if(maximized)win.maximize();
    if(!testing)win.show();
    saveBounds();
  });
  wc.on('render-process-gone',(_,details)=>{
    if(details.reason!=='clean-exit'&&!win.isDestroyed()){
      dialog.showErrorBox(name,'Окно планера было закрыто системой. Откройте приложение заново.');
      win.destroy();
    }
  });
  return win.loadURL(home);
}
function macMenu(){
  const companion=()=>{
    const other=spawn(process.execPath,starter?[]:['--clean'],{detached:true,stdio:'ignore'});
    other.on('error',e=>dialog.showErrorBox(name,e.message));
    other.unref();
  };
  return Menu.buildFromTemplate([
    {label:'Ритм',submenu:[{role:'about',label:'О приложении Ритм'},{type:'separator'},
      {label:starter?'Открыть основной планер':'Открыть планер «С нуля»',click:companion},
      {type:'separator'},{role:'hide',label:'Скрыть Ритм'},{role:'hideOthers',label:'Скрыть остальные'},
      {role:'unhide',label:'Показать все'},{type:'separator'},{role:'quit',label:'Завершить Ритм'}]},
    {label:'Правка',submenu:[{role:'undo',label:'Отменить'},{role:'redo',label:'Повторить'},{type:'separator'},
      {role:'cut',label:'Вырезать'},{role:'copy',label:'Копировать'},{role:'paste',label:'Вставить'},{role:'selectAll',label:'Выделить всё'}]},
    {label:'Вид',submenu:[{role:'zoomIn',label:'Увеличить'},{role:'zoomOut',label:'Уменьшить'},
      {role:'resetZoom',label:'Исходный масштаб'},{role:'togglefullscreen',label:'На весь экран'}]},
    {label:'Окно',submenu:[{role:'minimize',label:'Свернуть'},{role:'zoom',label:'Изменить размер'},{role:'close',label:'Закрыть'}]}
  ]);
}
if(!app.requestSingleInstanceLock())app.quit();
else{
  app.on('second-instance',bringForward);
  app.on('window-all-closed',()=>app.quit());
  app.whenReady().then(()=>{
    nativeTheme.themeSource='dark';
    Menu.setApplicationMenu(mac?macMenu():null);
    const ses=session.defaultSession;
    ses.setPermissionRequestHandler((_,__,respond)=>respond(false));
    ses.setPermissionCheckHandler(()=>false);
    ses.protocol.handle('ritm',createHandler(dataRoot,join(app.getAppPath(),'dist'),starter));
    return openPlanner();
  }).catch(e=>{
    dialog.showErrorBox(name,'Не удалось запустить планер. Распакуйте папку целиком.\n'+e.message);
    app.quit();
  });
}
