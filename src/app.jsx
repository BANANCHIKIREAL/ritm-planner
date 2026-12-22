import React,{useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Activity,BookHeart,CalendarRange,Check,CircleUserRound,Goal,House,Lightbulb,Menu,MessageCircleMore,Palette as Colors,RotateCcw,X} from 'lucide-react';
import {Context,Brand,Card,Star,Atmosphere,Palette,Button,IconButton,usePlanner} from './ui.jsx';
import {dayKey,validDate,plus,stats,weekStats,SECTIONS,THEMES,finishTimer} from './core.mjs';
import {createStore,backup} from './store.mjs';
import {readLook} from './layout.mjs';
import {Today} from './today.jsx';
import {Week,Diary,Chat,Notes,Profile} from './pages.jsx';
import {TrackerPage} from './trackers.jsx';
import {Dialogs} from './dialogs.jsx';
import './styles.css';
const store=createStore();
const ids=['today','week','diary','trackers','chat','ideas','goals','profile'];
const icons=[House,CalendarRange,BookHeart,Activity,MessageCircleMore,Lightbulb,Goal,CircleUserRound];
const pages=[Today,Week,Diary,TrackerPage,Chat,Notes,Notes,Profile];
const pageId=()=>ids.includes(location.hash.slice(1))?location.hash.slice(1):'today';
function Sidebar(){
  const {s,page,go,open,today,theme}=usePlanner();
  return <>
    <Card tag="aside" className="sidebar">
      <img className="fir" src="/Fir.png" alt=""/>
      <button type="button" className="brand-btn" aria-label="Ритм · Сегодня" onClick={()=>go('today',today)}><Brand/></button>
      <nav aria-label="Разделы">{ids.map((key,i)=>{
        const Icon=icons[i];
        return <a key={key} href={'#'+key} className={'nav-item nav-'+key+(i>3?' extra-link':'')} title={SECTIONS[i]} aria-label={SECTIONS[i]} aria-current={page===key?'page':undefined}
          onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();go(key,key==='today'?today:undefined)}}>
          <span><Icon size={18}/></span><strong>{SECTIONS[i]}</strong>
        </a>;
      })}<button type="button" className="nav-item compact-more" aria-haspopup="dialog" aria-current={ids.indexOf(page)>3?'page':undefined} onClick={()=>open('more',{links:ids.slice(4).map((id,k)=>({id,Icon:icons[k+4],label:SECTIONS[k+4]}))})}><span><Menu size={18}/></span><strong>Ещё</strong></button></nav>
      <div className="sidebar-fill"/>
      <button type="button" className="wreath" onClick={()=>open('calendar')} title="Календарь" aria-label="Календарь"><i/><img src="/Wreath.png" alt=""/><em>{today.slice(0,4)}</em><Star size={9}/></button>
      <div className="sidebar-foot">
        {s.samples&&<button type="button" className="sample-toggle" title="Убрать примеры" aria-label="Убрать примеры" onClick={()=>open('samples')}><span>Примеры</span> <X size={13}/></button>}
        <Palette/>
        <IconButton className="theme-compact" label="Сменить тему" icon={Colors} onClick={e=>theme(null,e)}/>
      </div>
    </Card>
    <div className="mobile-top">
      <button type="button" aria-label="Ритм · Сегодня" onClick={()=>go('today',today)}><Brand/></button>
      {s.samples&&<button type="button" className="sample-toggle" onClick={()=>open('samples')}>Примеры <X size={13}/></button>}
      <IconButton label="Сменить тему" icon={Colors} onClick={e=>theme(null,e)}/>
    </div>
  </>;
}
function Errors({error,state}) {
  const {open}=usePlanner();
  if(!error)return null;
  const conflicted=error==='conflict';
  return <div className="save-error" role="alert">
    <span>{{conflict:'Данные уже изменились в другой вкладке. Ваши правки пока здесь.',save:'Не удалось сохранить. Проверьте, запущен ли сервер.',reload:'Не удалось открыть файл. Проверьте локальный сервер.',size:'Файл больше 16 МБ. Скачайте копию и уменьшите объём данных.',invalid:'Не удалось проверить данные планера.'}[error]}</span>
    <Button onClick={()=>backup(state)}>Скачать копию</Button>
    {conflicted?<Button onClick={()=>open('discard')}>Загрузить с диска</Button>:<Button icon={RotateCcw} onClick={store.retry}>Повторить</Button>}
  </div>;
}
function App({snap}) {
  const {s}=snap;
  const [page,setPage]=useState(pageId);
  const [today,setToday]=useState(dayKey);
  const [date,setRawDate]=useState(dayKey);
  const [dialog,setDialog]=useState(()=>snap.starter&&!s.guideDone?{type:'guide',key:'intro'}:null);
  const [notice,setNotice]=useState('');
  const timerRef=useRef(0);
  const nextScroll=useRef(null);
  const notify=useCallback(msg=>{
    clearTimeout(timerRef.current);
    setNotice(msg);
    timerRef.current=setTimeout(()=>setNotice(''),3000);
  },[]);
  const open=useCallback((type,props={})=>setDialog({type,...props,key:crypto.randomUUID()}),[]);
  const close=useCallback(()=>setDialog(null),[]);
  const change=store.change;
  const now=useMemo(()=>stats(s,date),[s,date]);
  const look=useMemo(()=>readLook(s),[s.look]);
  const week=useMemo(()=>weekStats(s,date),[s,date]);
  const Page=pages[ids.indexOf(page)];
  const setDate=useCallback(d=>{if(validDate(d))setRawDate(d)},[]);
  const motion=s.prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollTop=()=>window.scrollTo({top:0,behavior:motion?'smooth':'instant'});
  function go(name,day) {
    if(!ids.includes(name)) return;
    if(day)setDate(day);
    close();
    if(name!==page) {
      history.pushState(null,'','#'+name);
      setPage(name);
      window.scrollTo({top:0,behavior:'instant'});
    } else scrollTop();
  }
  function jump(id) {
    close();
    const target=document.getElementById(id);
    if(target) target.scrollIntoView({behavior:motion?'smooth':'instant',block:'center'});
    else {
      nextScroll.current=id;
      go(id==='plan'?'today':'trackers');
    }
  }
  function theme(id,event) {
    const keys=Object.keys(THEMES);
    id=id||keys[(keys.indexOf(s.theme)+1)%keys.length];
    if(s.theme===id)return;
    const apply=()=>change(data=>{data.theme=id});
    if(!motion||!document.startViewTransition||dialog)return apply();
    const rect=event.currentTarget.getBoundingClientRect();
    const root=document.documentElement;
    root.style.setProperty('--cx',Math.round(rect.left+rect.width/2)+'px');
    root.style.setProperty('--cy',Math.round(rect.top+rect.height/2)+'px');
    const t=document.startViewTransition(()=>flushSync(apply));
    t.ready.catch(()=>{});
  }
  function burst(ev){
    if(!motion||!ev?.currentTarget)return;
    const anchor=ev.currentTarget.getBoundingClientRect();
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5;
      const p=document.createElement('i');
      p.className='burst';
      p.style.left=anchor.left+anchor.width/2+'px';
      p.style.top=anchor.top+anchor.height/2+'px';
      const len=20+Math.random()*28;
      document.body.appendChild(p);
      const anim=p.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:1},{transform:'translate('+Math.cos(angle)*len+'px,'+Math.sin(angle)*len+'px) rotate(55deg) scale(1)',opacity:1,offset:.65},{transform:'translate('+Math.cos(angle)*len*1.2+'px,'+Math.sin(angle)*len*1.2+'px) scale(.2)',opacity:0}],{duration:490+Math.random()*270,easing:'ease-out'});
      anim.onfinish=anim.oncancel=()=>p.remove();
    }
  }
  function toggle(task,e) {
    if(!task.done)burst(e);
    change(data=>{const t=data.tasks.find(x=>x.id===task.id);if(t)t.done=!t.done});
  }
  useEffect(()=>{
    const nav=()=>{close();setPage(pageId());window.scrollTo({top:0,behavior:'instant'})};
    window.addEventListener('hashchange',nav);
    return ()=>window.removeEventListener('hashchange',nav);
  },[]);
  useEffect(()=>{
    document.title=SECTIONS[ids.indexOf(page)]+' · Ритм';
    if(nextScroll.current) {
      document.getElementById(nextScroll.current)?.scrollIntoView({block:'center'});
      nextScroll.current=null;
    }
  },[page]);
  useEffect(()=>{
    function checkDay(){
      const d=dayKey();
      if(d!==today){
        setToday(d);
        if(!dialog&&date===today)setDate(d);
      }
    }
    const int=setInterval(checkDay,15000);
    document.addEventListener('visibilitychange',checkDay);
    return ()=>{clearInterval(int);document.removeEventListener('visibilitychange',checkDay)};
  },[date,today,dialog]);
  useEffect(()=>{
    if(!s.timer?.until)return;
    const finish=()=>{
      if(Date.now()<s.timer.until)return;
      change(data=>finishTimer(data,Date.now()));
      notify('Растяжка завершена · минут в трекере спорта — '+(s.timer.minutes||10));
    };
    const id=setTimeout(finish,Math.max(0,s.timer.until-Date.now()+30));
    document.addEventListener('visibilitychange',finish);
    return ()=>{clearTimeout(id);document.removeEventListener('visibilitychange',finish)};
  },[s.timer?.until]);
  useLayoutEffect(()=>{
    document.documentElement.dataset.theme=s.theme;
    document.documentElement.dataset.motion=motion?'on':'off';
    document.documentElement.dataset.animation=look.animation;
  },[s.theme,motion,look.animation]);
  const ctx={s,look,now,week,change,open,close,notify,go,jump,theme,burst,toggle,page,date,today,setDate,motion,saving:snap.saving,discard:store.discard,starter:snap.starter};
  return <Context.Provider value={ctx}>
    <Atmosphere/>
    <div className="shell">
      <Sidebar/>
      <main className="content" key={page}><Page/></main>
    </div>
    {notice&&<div role="status" className="toast"><Check size={17}/>{notice}</div>}
    <Errors error={snap.error} state={s}/>
    {dialog&&<Dialogs key={dialog.key} dialog={dialog}/>}
  </Context.Provider>;
}
function Root(){
  const snap=useSyncExternalStore(store.subscribe,store.getSnapshot);
  if(!snap.ready)return <div className="boot"><Brand/>{snap.error&&<><p>Не удалось прочитать файл планера. Проверьте локальный сервер и файл planner.json.</p><Button onClick={store.retry}>Повторить</Button></>}</div>;
  return <App snap={snap}/>;
}
createRoot(document.getElementById('app')).render(<Root/>);
store.init();
import './responsive.css';
import './details.css';import './sections.css';
import './balance.css';
