import React,{useState,useRef,useEffect} from 'react';
import {ArrowRight,ArrowUp,ArrowUpRight,BookHeart,CalendarCheck,CalendarPlus,Check,ChevronRight,ChevronLeft,Clock,CloudSun,Download,FileJson,Goal,Heart,Lightbulb,MessageCircleMore,NotebookPen,Pencil,Plus,ShieldCheck,Sparkles,Snowflake,Star,Trash2,Upload} from 'lucide-react';
import {Art,Button,Card,CardHead,DateNav,Dots,Empty,Field,IconButton,Meter,PageHead,Palette,Segments,Tick,Trail,usePlanner} from './ui.jsx';
import {TaskRow,CheckIn,Orb} from './today.jsx';
import {WEEK,LIMITS,cap,fmt,shortDate,weekday,plus,percent,updateEntry,readBackup,respond,finished,uid,dayKey,THEMES} from './core.mjs';
import {backup} from './store.mjs';
import {answer} from './assistant.mjs';
import {validDate,validTime} from './core.mjs';
import {Mood} from './trackers.jsx';
import {BalancePreview} from './balance.jsx';

export function Week(){
  const {s,date,week,today,open,go,setDate}=usePlanner();
  return <>
    <PageHead title="Неделя" dates step={7} actions={<Button kind="primary" icon={Plus} onClick={()=>open('task')}>Задача</Button>}/>
    <Card className="week-stats">
      <div className="summary-numbers">
        <div><strong><Dots value={week.ratio} height={33}/>%</strong><p>План на неделю</p></div>
        <div><strong>{week.done} <small>из {week.count}</small></strong><p>Готовые задачи</p></div>
        <div><strong>{week.workouts} <small>из {s.prefs.workouts}</small></strong><p>Дни спорта</p></div>
      </div>
      <div className="week-chart">{week.all.map((d,i)=>
        <button type="button" aria-label={fmt(week.days[i])+' · '+d.ratios[0]+'%'} aria-pressed={week.days[i]===date} key={i} onClick={()=>setDate(week.days[i])}>
          <i><b style={{height:d.ratios[0]+'%'}}/></i>{WEEK[i]}
        </button>)}</div>
    </Card>
    <div className="week-grid">
      {week.days.map((day,i)=>{
        const v=week.all[i];
        return <Card className={'day-card '+(date===day?'selected':'')} key={day}>
          <div className="between"><button className="date-link" onClick={()=>go('today',day)}><strong>{cap(weekday(day))}</strong><span>{fmt(day)}{day===today?' · сегодня':''}</span></button>
            <IconButton icon={Plus} label={'Добавить задачу на '+fmt(day)} onClick={()=>open('task',{date:day})}/></div>
          <div className="between day-meter"><Meter label="Выполнено" value={v.ratios[0]}/><small>{v.done} из {v.tasks.length}</small></div>
          {v.tasks.length?v.tasks.map(t=><TaskRow compact task={t} key={t.id}/>):<button className="day-free" onClick={()=>open('task',{date:day})}>День свободен <Plus size={15}/></button>}
          <Trail onClick={()=>go('today',day)}>Открыть день</Trail>
        </Card>;
      })}
      <Card className="week-review luminous"><Orb/><h2>Как прошла неделя?</h2><p>Посмотрите итоги и сохраните важные мысли в дневник.</p><Button onClick={()=>open('askWeek')} icon={MessageCircleMore}>Подвести итоги</Button></Card>
    </div>
  </>;
}

export function Diary(){
  const {s,date,now:{entry},setDate,change,saving}=usePlanner();
  const history=Object.entries(s.days).filter(([,d])=>d.note?.trim()).sort(([a],[b])=>b.localeCompare(a));
  return <>
    <PageHead title="Дневник" dates/>
    <div className="two diary">
      <Card className="paper">
        <CardHead className="script" title={cap(weekday(date))+', '+fmt(date)}/>
        <textarea aria-label="Заметка дня" rows={10} maxLength={30000} value={entry.note||''} placeholder="Что запомнилось? Что хочется оставить в этом дне?" onChange={e=>change(s=>updateEntry(s,date,{note:e.target.value}))}/>
        <div className="between"><small>{saving?'Сохранение…':'Автосохранение'}</small><small>{(entry.note||'').length} / 30 000</small></div>
      </Card>
      <div className="stack"><Mood/>
      <Card className="history">
        <CardHead icon={BookHeart} title="Записи"/>
        {!history.length?<p>Здесь появятся дни, в которые вы оставили заметку.</p>:<div>{history.map(([d,v])=>
          <button key={d} aria-pressed={d===date} onClick={()=>setDate(d)}><strong>{fmt(d,{day:'numeric',month:'long',year:'numeric'})}</strong><small>{v.note}</small></button>)}</div>}
      </Card></div>
    </div>
    <CheckIn diary/>
  </>;
}

export function Chat(){
  const {s,today,date,change,open,go,setDate,notify}=usePlanner();
  const [q,setQ]=useState('');
  const log=useRef(null);
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[s.chat.length]);
  function send(msg){
    const ask=msg.trim();
    if(!ask)return;
    change(data=>{data.chat.push(answer(data,ask,date,today))});
    setQ('');
  }
  function perform(a) {
    const day=validDate(a.date)?a.date:date;
    if(a.type==='go')return go(a.page,day);
    if(a.type==='new')return open('task',{date:day,time:validTime(a.time)?a.time:'',title:a.title||''});
    if(a.type==='metric'){setDate(day);return open('counter',{kind:a.kind,initial:a.value})}
    if(a.type==='task') {
      const t=s.tasks.find(t=>t.id===a.taskId);
      if(!t){notify('Этой задачи уже нет в плане');return}
      open('task',{id:t.id,preset:{date:validDate(a.date)?day:t.date,time:validTime(a.time)?a.time:t.time,done:a.done===true||t.done}});
    }
  }
  return <>
    <PageHead title="Чат" sub="Помощник работает на этом компьютере" actions={<div className="row"><Button icon={Sparkles} onClick={()=>send('Что ты умеешь?')}>Возможности</Button><IconButton kind="bare" icon={Trash2} label="Очистить чат" disabled={!s.chat.length} onClick={()=>open('clearChat')}/></div>}/>
    <Card className="chat-card">
      <div className="chat-intro"><Orb/><div><h2>Ритм</h2><p>Локальный помощник · {fmt(date)}</p></div></div>
      <div className="chat-log" role="log" ref={log}>
        <p className="bubble">Привет{s.prefs.name?', '+s.prefs.name:''}! Найду свободное время, помогу передвинуть задачу или спланировать день. Например, «Завтра в 9:30 созвон».</p>
        {s.chat.map((m,i)=><React.Fragment key={i}><p className="bubble ask">{m.ask}</p><div className="bubble reply"><p>{m.reply}</p>
          {m.actions?.length>0&&<div className="reply-actions">{m.actions.map((a,i)=><button key={i} onClick={()=>perform(a)}>{a.label}<ArrowUpRight size={14}/></button>)}</div>}</div></React.Fragment>)}
      </div>
      <div className="shortcuts">{['Что дальше?','План на сегодня','Когда я свободен завтра?','Что осталось на этой неделе?','Как прошла неделя?'].map(msg=><button key={msg} onClick={()=>send(msg)}>{msg}</button>)}</div>
      <form className="quick-input" onSubmit={e=>{e.preventDefault();send(q)}}><input aria-label="Сообщение" placeholder="Спросите о плане или запишите дело…" maxLength={500} value={q} onChange={e=>setQ(e.target.value)}/><IconButton icon={ArrowUp} label="Отправить" type="submit" kind="shine" disabled={!q.trim()}/></form>
    </Card>
  </>;
}

export function Notes(){
  const {s,page,open,change,burst}=usePlanner();
  const goals=page==='goals';
  const [filter,set]=useState('all');
  const [query,search]=useState('');
  const key=goals?'goal':'idea', title=goals?'Цели':'Идеи';
  const add=()=>open(key);
  const items=s[page].filter(t=>(filter==='all'||t.done===(filter==='done'))&&(t.title+' '+t.note).toLowerCase().includes(query.trim().toLowerCase()));
  function toggle(t,e,step) {
    if(!(step||t).done)burst(e);
    change(data=>{
      const obj=data.goals.find(x=>x.id===t.id);
      if(!obj)return false;
      if(step) {
        const part=obj.steps.find(x=>x.id===step.id);
        part.done=!part.done;
        obj.done=obj.steps.every(p=>p.done);
      } else {
        obj.done=!obj.done;
        for(const part of obj.steps)part.done=obj.done;
      }
      obj.sample=false;
    });
  }
  return <>
    <PageHead title={title} actions={<>{goals&&<Button icon={Plus} onClick={()=>open("wheelBuilder")}>Создать колесо</Button>}<Button kind="primary" icon={Plus} onClick={add}>{goals?'Новая цель':'Новая идея'}</Button></>}/>
    {goals&&<BalancePreview large/>}
    {(s[page].length>0||query)&&<div className="between wrap notes-tools">
      {goals&&<Segments label="Статус целей" options={[[ 'all','Все'],['active','В работе'],['done','Готово']]} value={filter} onChange={set}/>}
      <input type="search" value={query} onChange={e=>search(e.target.value)} aria-label="Поиск" placeholder={goals?'Найти цель…':'Найти идею…'}/>
    </div>}
    {!items.length?<Card><Empty icon={goals?Goal:Lightbulb} title={s[page].length?'Ничего не найдено':goals?'К чему хочется прийти?':'Какая мысль пришла в голову?'} action={goals?'Новая цель':'Записать идею'} onClick={add}/></Card>:
      <div className="notes-grid">{items.map(t=>
        <Card key={t.id} className="note-card">
          <div className="between"><div className="row">{goals?<Tick done={t.done} label={t.title} onClick={e=>toggle(t,e)}/>:<Lightbulb size={20}/>}<h2 className={t.done?'cross':''}>{t.title}</h2></div><IconButton icon={Pencil} label={'Изменить · '+t.title} onClick={()=>open(key,{id:t.id})}/></div>
          {t.note&&<p>{t.note}</p>}
          {goals&&t.steps.length>0&&<>
            <div className="between day-meter"><Meter label="Готовность цели" value={percent(finished(t.steps),t.steps.length)}/><small>{finished(t.steps)} из {t.steps.length}</small></div>
            <div className="steps-list">{t.steps.map(st=><div className="row" key={st.id}>
              <Tick small done={st.done} label={st.title} onClick={e=>toggle(t,e,st)}/>
              <span className={st.done?'cross':''}>{st.title}</span>
              {!st.done&&<IconButton icon={CalendarPlus} kind="bare" label={'В план · '+st.title} onClick={()=>open('task',{title:st.title,note:t.title})}/>}
            </div>)}</div>
          </>}
          <div className="grow"/>
          <Trail onClick={()=>open('task',{title:t.title,note:t.note,ideaId:goals?null:t.id})}>{goals?'Добавить в план':'Перенести в план'}</Trail>
        </Card>
      )}</div>}
  </>;
}

const settings={steps:'Шаги в день',pages:'Страницы в день',workouts:'Дни спорта в неделю',sleep:'Часы сна'};
function Prefs() {
  const {s,change,notify}=usePlanner();
  const [v,set]=useState(s.prefs);
  const edit=(key,value)=>set({...v,[key]:value});
  const save=e=>{
    e.preventDefault();
    const p={name:v.name.trim()};
    for(const k of Object.keys(LIMITS))p[k]=Number(v[k]);
    change(data=>Object.assign(data.prefs,p));
    notify('Настройки сохранены');
  };
  return <Card tag="form" className="stack" onSubmit={save}>
    <CardHead title="Мои ориентиры" icon={Goal}/>
    <Field label="Имя"><input value={v.name} maxLength={70} onChange={e=>edit('name',e.target.value)} placeholder="Как вас зовут?"/></Field>
    <div className="form-grid">
      {Object.entries(LIMITS).map(([k,[min,max]])=><Field key={k} label={settings[k]}><input required type="number" min={min} max={max} value={v[k]} onChange={e=>edit(k,e.target.value)}/></Field>)}
    </div>
    <Button kind="primary" icon={Check} type="submit">Сохранить</Button>
  </Card>;
}
export function Profile(){
  const {s,change,open,notify}=usePlanner();
  const file=useRef();
  const [error,setError]=useState('');
  async function load(ev){
    const f=ev.target.files[0]; ev.target.value='';
    if(!f)return;
    try {
      if(f.size>16*1024*1024)throw Error('Размер файла превышает 16 МБ.');
      const raw=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
      const state=readBackup(raw);
      setError('');
      open('restore',{state,old:!raw.schema&&!raw.state});
    }catch(e){setError(e instanceof SyntaxError?'Не удалось прочитать JSON.':e.message)}
  }
  return <>
    <PageHead title="Профиль" sub={s.prefs.name||'Личные настройки'}/>
    <div className="two profile">
      <Prefs key={s.prefs.name+Object.keys(LIMITS).map(k=>s.prefs[k]).join('/')}/>
      <div className="stack">
        <Card>
          <CardHead title="Оформление" icon={Snowflake}/>
          <Palette wide/>
          <Trail onClick={()=>open('customize')}>Настроить планер</Trail>
          <div className="between switch-row"><div><strong>Анимация</strong><p>Снег, мерцание и смена темы</p></div>
            <button role="switch" aria-checked={s.prefs.motion} aria-label="Анимация" className="switch" onClick={()=>change(data=>{data.prefs.motion=!data.prefs.motion})}><i/></button>
          </div>
        </Card>
        <Card className="storage">
          <CardHead title="Данные" icon={FileJson}/>
          <p>Записи хранятся на этом компьютере. Путь к файлу показан в терминале при запуске.</p>
          <div className="row wrap"><Button icon={Download} onClick={()=>backup(s)}>Скачать копию</Button><Button icon={Upload} onClick={()=>file.current.click()}>Загрузить JSON</Button></div>
          <input type="file" ref={file} hidden accept=".json,application/json" onChange={load}/>
          {error&&<p className="warning" role="alert">{error}</p>}
          {s.samples&&<Trail onClick={()=>open('samples')}>Убрать примеры</Trail>}
          <Trail onClick={()=>open('guide')}>Гид по планеру</Trail>
        </Card>
      </div>
    </div>
  </>;
}

