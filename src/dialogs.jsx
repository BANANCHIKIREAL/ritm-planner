import React,{useState,useRef,useLayoutEffect,useEffect} from 'react';
import {AlarmClock,ArrowRight,ArrowUpRight,BookOpen,CalendarDays,Check,ChevronRight,Clock,Flame,Footprints,Heart,Minus,Pause,Pencil,Plus,RotateCcw,Trash2,X} from 'lucide-react';
import {AREAS,CHALLENGES,UNITS,active,cap,challengeStats,countWith,daysText,diffDays,duration,finished,fmt,makeTask,marked,moveBy,percent,plus,removeExamples,respond,shortDate,streak,toggleRoutine,total,uid,updateEntry,validDate,validTime} from './core.mjs';
import {Art,Button,Calendar,CardHead,Dots,Field,IconButton,Meter,Segments,Star,TextEntry,Tick,Trail,usePlanner} from './ui.jsx';
import {Rings,TaskRow,useRingData} from './today.jsx';
import {useTween} from './motion.jsx';
import {Customize,Guide} from './customize.jsx';
import {BalanceForm,WheelList,WheelBuilder} from './balance.jsx';

const titles={wheelList:'Мои колёса',wheelBuilder:'Создать колесо',task:'Новая задача',shift:'Сдвинуть задачи',closeDay:'Итоги дня',calendar:'Выбрать день',progress:'День в кольцах',streak:'Серия дней',samples:'Убрать примеры?',note:'Заметка дня',meals:'Дневник питания',idea:'Новая идея',goal:'Новая цель',habit:'Новая привычка',sleep:'Сон и отдых',counter:'Трекер',archived:'Архив привычек',challenge:'Новый челлендж',challenges:'Мои челленджи',balance:'Колесо баланса',medals:'Медали недели',stars:'Твои звёзды',clearChat:'Очистить чат?',askWeek:'Итоги недели',resetTimer:'Сбросить таймер?',restore:'Загрузить копию?',discard:'Открыть версию с диска?'};
function Actions({label='Сохранить',onDelete,remove='Удалить',disabled=false,children}) {
  const {close}=usePlanner();
  const [confirm,set]=useState(false);
  if(confirm)return <div className="stack danger-box">
    <strong>{remove}?</strong>
    <div className="row wrap"><Button kind="danger" icon={Trash2} onClick={()=>{onDelete();close()}}>{remove}</Button><Button onClick={()=>set(false)}>Отмена</Button></div>
  </div>;
  return <div className="form-actions">
    {onDelete&&<IconButton label={remove} icon={Trash2} kind="danger" onClick={()=>set(true)}/>}
    {children}<div className="grow"/><Button kind="bare" onClick={close}>Отмена</Button>
    <Button type="submit" kind="primary" icon={Check} disabled={disabled}>{label}</Button>
  </div>;
}
function DateInput({date,set,label='Дата'}){
  const {today}=usePlanner();
  return <Field label={label}><input required type="date" min="1000-01-01" max="9999-12-31" value={date} onChange={e=>set(e.target.value)}/></Field>;
}
function TaskForm({d}) {
  const {s,date,today,change,close,setDate,notify,go,page}=usePlanner();
  const original=s.tasks.find(t=>t.id===d.id);
  const [title,setTitle]=useState(original?.title??d.title??'');
  const [note,setNote]=useState(original?.note??d.note??'');
  const [time,setTime]=useState(d.preset?.time??original?.time??d.time??'');
  const [when,setWhen]=useState(d.preset?.date||original?.date||d.date||date);
  const [done,setDone]=useState(d.preset?.done??original?.done??false);
  function save(e){
    e.preventDefault();
    if(!title.trim()||!validDate(when)||time&&!validTime(time))return;
    const t=makeTask(title.trim(),when,time,note.trim(),done);
    change(data=>{
      if(original)data.tasks=data.tasks.map(v=>v.id===original.id?{...t,id:v.id}:v);
      else data.tasks.push(t);
      if(d.ideaId)data.ideas=data.ideas.filter(x=>x.id!==d.ideaId);
    });
    close();
    if(['ideas','goals','chat'].includes(page)||d.ideaId)go('today',when);
    else setDate(when);
    notify((original?'Сохранено · ':'В плане · ')+fmt(when)+(time?' в '+time:''));
  }
  return <form className="stack" onSubmit={save}>
    <Field label="Название"><input required maxLength={180} autoFocus placeholder="Что нужно сделать?" value={title} onChange={e=>setTitle(e.target.value)}/></Field>
    <div className="form-grid">
      <DateInput date={when} set={setWhen}/>
      <Field label="Время · необязательно"><div className="time-input"><input type="time" value={time} onChange={e=>setTime(e.target.value)}/>{time&&<IconButton kind="bare" label="Убрать время" icon={X} size={14} onClick={()=>setTime('')}/>}</div></Field>
    </div>
    <div className="shortcuts form-shortcuts">
      <button type="button" aria-pressed={when===today} onClick={()=>setWhen(today)}>Сегодня</button>
      <button type="button" aria-pressed={when===plus(today)} onClick={()=>setWhen(plus(today))}>Завтра</button>
      <button type="button" onClick={()=>setWhen(plus(today,2))}>Послезавтра</button>
    </div>
    <Field label="Подробности"><textarea placeholder="Добавьте место, ссылку или пояснение" rows={3} value={note} maxLength={6000} onChange={e=>setNote(e.target.value)}/></Field>
    <label className="check-label"><input type="checkbox" checked={done} onChange={e=>setDone(e.target.checked)}/>Выполнено</label>
    <Actions label={original?'Сохранить':'Добавить'} disabled={!title.trim()||!validDate(when)} onDelete={original?()=>{change(data=>{data.tasks=data.tasks.filter(t=>t.id!==original.id)});notify('Задача удалена')}:null} remove="Удалить задачу"/>
  </form>;
}
function Shift(){
  const {now:{tasks},date,change,notify,close}=usePlanner();
  const pending=tasks.filter(t=>!t.done&&t.time);
  const [minutes,setMinutes]=useState(15);
  const shifted=pending.map(t=>moveBy(t,Number(minutes)||0));
  const disabled=!Number(minutes)||Math.abs(Number(minutes))>1440||!Number.isInteger(+minutes)||!shifted.every(t=>validDate(t.date));
  return <form className="stack" onSubmit={e=>{
    e.preventDefault();if(disabled)return;
    change(data=>{data.tasks=data.tasks.map(t=>shifted.find(x=>x.id===t.id)??t)});
    notify('Сдвинуто задач · '+shifted.length);close();
  }}>
    <p>Изменится время оставшихся дел за {fmt(date)}. Для сдвига назад введите число со знаком минус.</p>
    <Field label="Минуты"><input required type="number" value={minutes} min="-1440" max="1440" onChange={e=>setMinutes(e.target.value)}/></Field>
    <Segments label="Сдвиг" value={+minutes} options={[-30,-15,15,30,60].map(n=>[n,(n>0?'+':'')+n])} onChange={setMinutes}/>
    <div className="line-list">{shifted.map((t,i)=><div key={t.id} className="between"><span>{t.title}</span><small>{pending[i].time} → {t.time}{t.date!==date?' · '+shortDate(t.date):''}</small></div>)}</div>
    <Actions label="Сдвинуть" disabled={disabled}/>
  </form>;
}
function DayEnd(){
  const {now:{done,tasks},date,change,setDate,notify,open,close}=usePlanner();
  const left=tasks.filter(t=>!t.done);
  const [selected,set]=useState(left.map(t=>t.id));
  const next=plus(date);
  function move(){
    change(s=>{for(const item of s.tasks)if(selected.includes(item.id)){item.date=next;item.sample=false}});
    setDate(next);close();notify('Перенесено на '+fmt(next)+' · '+selected.length);
  }
  return <div className="stack">
    <div><h3>{fmt(date)} · готово {done} из {tasks.length}</h3><Meter label="План" value={percent(done,tasks.length)}/></div>
    {left.length?<><p>Выберите, какие задачи перенести на {fmt(next)}. Остальные останутся на своей дате.</p>
      <div className="line-list">{left.map(t=><label className="check-label" key={t.id}><input type="checkbox" checked={selected.includes(t.id)} onChange={e=>set(e.target.checked?[...selected,t.id]:selected.filter(id=>id!==t.id))}/>{t.title}</label>)}</div>
    </>:<p>{tasks.length?'Весь план выполнен. Самое время оставить заметку.':'Задач на эту дату пока нет.'}</p>}
    <div className="between wrap"><Trail onClick={()=>open('note')}>Заметка дня</Trail>{left.length?<Button kind="primary" disabled={!selected.length||!validDate(next)} onClick={move}>Перенести · {selected.length}</Button>:<Button kind="primary" onClick={close}>Готово</Button>}</div>
  </div>;
}
function ProgressDetails({d}){
  const {now,s,date,open,jump,change,burst,motion}=usePlanner();
  const rings=useRingData();
  const shown=useTween(rings.map(r=>r.ratio),motion,760,65);
  const [n,set]=useState(d.selected||0);
  const labels=rings.map(r=>r.label);
  const ring=rings[n];
  return <div className="stack">
    <div className="rings-box modal-rings">
      <Rings selected={n} display={shown} rings={rings} onSelect={set}/>
      <div className="ring-core"><strong key={n}>{Math.round(shown[n])}<small>%</small></strong><span>{labels[n]}</span></div>
    </div>
    <Segments value={n} onChange={set} options={labels.map((l,i)=>[i,l])} label="Что показать"/>
    <div className="between"><strong>{labels[n]} · {fmt(date)}</strong><small>{ring.pair.join(' из ')}</small></div>
    {ring.metric==='plan'&&<><div>{now.tasks.map(t=><TaskRow compact task={t} key={t.id}/>)}</div><Button icon={Plus} kind="primary" onClick={()=>open('task')}>Добавить задачу</Button></>}
    {!['plan','habits'].includes(ring.metric)&&<><Meter label={ring.label} value={ring.ratio}/><p>{ring.ratio===100?'Цель достигнута!':'Осталось '+countWith(ring.pair[1]-ring.pair[0],ring.units)}</p><Button kind="primary" onClick={()=>ring.metric==='sleep'?open('sleep'):open('counter',{kind:ring.metric==='sport'?'minutes':ring.metric})}>Изменить запись</Button></>}
    {ring.metric==='habits'&&<>{now.habits.map(h=><div className="between" key={h.id}><button onClick={()=>open('habit',{id:h.id})}>{h.title}</button><Tick label={h.title} done={marked(s,date,h.id)} onClick={e=>{change(data=>toggleRoutine(data,'habits',h.id,date));burst(e)}}/></div>)}<Button kind="primary" icon={Plus} onClick={()=>open('habit')}>Добавить привычку</Button></>}
  </div>;
}
function CounterForm({kind,initial}) {
  const {s,date,now:{entry},change,close,notify}=usePlanner();
  const [val,set]=useState(initial??entry[kind]??0);
  const [goal,target]=useState(s.prefs[kind]||0);
  const limit={steps:999999,pages:9999,minutes:1440}[kind];
  return <form className="stack" onSubmit={e=>{
    e.preventDefault();
    change(data=>{
      if(entry[kind]!==+val)updateEntry(data,date,{[kind]:+val});
      if(kind!=='minutes')data.prefs[kind]=+goal;
    });
    notify('Сохранено · '+fmt(date));close();
  }}>
    <Field label={fmt(date)+' · '+{steps:'шаги',pages:'страницы',minutes:'минуты тренировки'}[kind]}><input autoFocus required type="number" min="0" max={limit} value={val} onChange={e=>set(e.target.value)}/></Field>
    <div className="shortcuts form-shortcuts">{({steps:[500,1000,2000],pages:[1,5,10],minutes:[5,15,30]})[kind].map(n=><button key={n} type="button" onClick={()=>set(Math.min(limit,Number(val)+n))}>+{n}</button>)}</div>
    {kind!=='minutes'&&<Field label="Ежедневная цель"><input required type="number" min={1} max={limit} value={goal} onChange={e=>target(e.target.value)}/></Field>}
    <Actions/>
  </form>;
}
function SleepForm(){
  const {now:{entry},date,change,close}=usePlanner();
  const [bed,setBed]=useState(entry.bedtime||'23:00'),[wake,setWake]=useState(entry.wake||'07:00');
  const minutes=duration(bed,wake);
  return <form className="stack" onSubmit={e=>{e.preventDefault();if(minutes){change(s=>updateEntry(s,date,{bedtime:bed,wake}));close()}}}>
    <div className="form-grid"><Field label="Легли спать"><input type="time" required value={bed} onChange={e=>setBed(e.target.value)}/></Field>
      <Field label="Проснулись"><input type="time" required value={wake} onChange={e=>setWake(e.target.value)}/></Field></div>
    <p>{fmt(date)} · {Math.floor(minutes/60)} ч {minutes%60} мин</p>
    <Actions disabled={!minutes} remove="Убрать запись" onDelete={entry.bedtime?()=>change(s=>updateEntry(s,date,{bedtime:'',wake:''})):null}/>
  </form>;
}
function EditItem({d}) {
  const {s,date,change,close,notify}=usePlanner();
  const goal=d.type==='goal',habit=d.type==='habit',key=goal?'goals':habit?'habits':'ideas';
  const orig=s[key].find(x=>x.id===d.id);
  const [title,setTitle]=useState(orig?.title||d.title||'');
  const [note,setNote]=useState(orig?.note||'');
  const [steps,setSteps]=useState(orig?.steps||[]);
  const [start,setStart]=useState(orig?.start||date);
  const [step,setStep]=useState('');
  const newStep=()=>({title:step.trim(),done:false,id:uid()});
  function save(e) {
    e.preventDefault();
    if(!title.trim())return;
    const t={title:title.trim(),note:note.trim(),id:orig?.id||uid()};
    if(goal) {
      t.steps=step.trim()?[...steps,newStep()]:steps;
      t.done=t.steps.length?t.steps.every(v=>v.done):orig?.done||false;
    }
    if(habit)Object.assign(t,{start,time:'',icon:0,...(orig?.end?{end:orig.end}:{})});
    change(data=>{
      if(orig)data[key]=data[key].map(x=>x.id===orig.id?t:x);
      else data[key].unshift(t);
    });
    d.onAdded?.();close();notify('Сохранено');
  }
  return <form className="stack" onSubmit={save}>
    <Field label="Название"><input required autoFocus maxLength={180} value={title} onChange={e=>setTitle(e.target.value)} placeholder={goal?'Чего хочется достичь?':habit?'Например, прогулка':'О чём подумали?'}/></Field>
    {habit?<><DateInput date={start} set={setStart} label="Дата начала"/><p>Ежедневная отметка появится с выбранной даты. Архив скроет привычку с {fmt(date)}, сохранив историю.</p></>:
      <Field label="Подробности"><textarea rows={3} maxLength={6000} value={note} onChange={e=>setNote(e.target.value)}/></Field>}
    {goal&&<>
      <strong>Шаги к цели</strong>
      {steps.map((st,i)=><div className="row" key={st.id}><input maxLength="180" required aria-label={'Шаг '+(i+1)} value={st.title} onChange={e=>setSteps(steps.map(t=>t.id===st.id?{...t,title:e.target.value}:t))}/><IconButton icon={X} label="Убрать шаг" onClick={()=>setSteps(steps.filter(t=>t.id!==st.id))}/></div>)}
      <div className="row"><input maxLength={180} aria-label="Новый шаг" placeholder="Следующий шаг" value={step} onChange={e=>setStep(e.target.value)}/><IconButton icon={Plus} disabled={!step.trim()} label="Добавить шаг" onClick={()=>{setSteps([...steps,newStep()]);setStep('')}}/></div>
    </>}
    <Actions disabled={!title.trim()||steps.some(t=>!t.title.trim())||habit&&(!validDate(start)||orig?.end&&start>=orig.end)} remove={habit?'В архив':goal?'Удалить цель':'Удалить идею'} onDelete={!orig?null:()=>change(data=>{
      if(habit){const h=data.habits.find(x=>x.id===orig.id);h.end=date;h.sample=false}
      else data[key]=data[key].filter(x=>x.id!==orig.id);
    })}/>
  </form>;
}
function Challenge(){
  const {date,s,change,close,notify}=usePlanner();
  const [start,setStart]=useState(date),[kind,setKind]=useState('plan'),[target,setTarget]=useState(1),[len,setLen]=useState(7);
  return <form className="stack" onSubmit={e=>{
    e.preventDefault();
    change(data=>{data.challenges.unshift({id:uid(),start,length:len,target:+target,kind})});notify('Челлендж начат');close();
  }}>
    <Field label="Трекер"><select value={kind} onChange={e=>{setKind(e.target.value);setTarget(({plan:1,steps:s.prefs.steps,pages:s.prefs.pages,minutes:10})[e.target.value])}}>{Object.entries(CHALLENGES).map(([k,title])=><option value={k} key={k}>{title}</option>)}</select></Field>
    <Field label={'За день · '+UNITS[kind][2]}><input type="number" required min={1} max={{steps:999999,plan:999,pages:9999,minutes:1440}[kind]} value={target} onChange={e=>setTarget(e.target.value)}/></Field>
    <DateInput date={start} set={setStart} label="Начать"/>
    <Segments label="Длительность" value={len} onChange={setLen} options={[5,7,14,30].map(n=>[n,n+' дн.'])}/>
    <Actions label="Начать"/>
  </form>;
}
function Challenges(){
  const {s,change,go,open}=usePlanner();
  const [confirm,set]=useState('');
  return <div className="stack">
    {s.challenges.map(c=>{
      const days=challengeStats(s,c);
      return <div key={c.id} className="stack">
        <div className="between"><strong>{CHALLENGES[c.kind]} · {days.filter(d=>d.met).length} из {days.length}</strong><IconButton icon={Trash2} label="Убрать челлендж" onClick={()=>set(c.id)}/></div>
        {confirm===c.id&&<div className="row"><Button kind="danger" onClick={()=>{change(d=>{d.challenges=d.challenges.filter(v=>v.id!==c.id)});set('')}}>Удалить челлендж</Button><Button onClick={()=>set('')}>Отмена</Button></div>}
        <p>{countWith(c.target,UNITS[c.kind])} в день · {shortDate(c.start)} — {shortDate(days.at(-1).date)}</p>
        <div className="challenge-days">{days.map(d=><button key={d.date} title={fmt(d.date)+' · '+d.value} className={d.met?'ok':''} onClick={()=>go('today',d.date)}>{+d.date.slice(-2)}</button>)}</div>
      </div>;
    })}
    <Button icon={Plus} onClick={()=>open('challenge')}>Добавить</Button>
  </div>;
}
function Information({d}) {
  const {s,date,now,week,open,change,go,close,discard,notify,setDate,today}=usePlanner();
  function confirm(text,action,label,kind='primary'){
    return <div className="stack"><p>{text}</p><div className="between wrap"><Button onClick={close}>Отмена</Button><Button kind={kind} onClick={()=>{action();close()}}>{label}</Button></div></div>;
  }
  switch(d.type){
    case 'samples':return confirm('Исчезнут демонстрационные задачи и показатели. Ваши новые и отредактированные записи останутся.',()=>{change(removeExamples);notify('Примеры убраны')},'Убрать примеры');
    case 'askWeek':return confirm(respond(s,'Как прошла неделя?',date,today),()=>go('diary'),'Открыть дневник');
    case 'discard':return confirm('Несохранённые изменения этой вкладки исчезнут. Скачайте копию перед продолжением.',()=>discard(),'Загрузить с диска','danger');
    case 'restore':return confirm('Текущие данные заменятся содержимым файла. '+(d.old?'Из старой версии будут загружены только задачи и тема. ':'')+'Задач в копии — '+d.state.tasks.length+'.',()=>{change(data=>{Object.assign(data,structuredClone(d.state))});go('today',today)},'Загрузить','danger');
    case 'clearChat':return confirm('Исчезнет история сообщений. Созданные задачи останутся в плане.',()=>change(data=>{data.chat=[]}),'Очистить чат','danger');
    case 'resetTimer':return confirm('Текущее время не будет добавлено в спорт.',()=>change(data=>{data.timer=null}),'Сбросить');
    case 'more':return <div className="more-links">{d.links.map(({id,Icon,label})=><a href={'#'+id} key={id} onClick={e=>{e.preventDefault();go(id)}}><Icon size={24}/>{label}</a>)}</div>;
    case 'calendar':return <Calendar initial={date} onPick={d=>{setDate(d);close()}}/>;
    case 'note':case 'meals':return <TextEntry initial={[now.entry[d.type],d.draft].filter(Boolean).join('\n')} max={d.type==='note'?30000:6000} placeholder={d.type==='note'?'Что запомнилось?':'Что ели сегодня?'} label={titles[d.type]} save={text=>{change(s=>updateEntry(s,date,{[d.type]:text}));d.onAdded?.();close();notify('Запись сохранена')}}/>;
    case 'streak':{
      const n=streak(s,date);
      return <div className="stack"><h3>{n} {daysText(n)} подряд</h3><p>В серию входят дни хотя бы с одной выполненной задачей, считая назад от {fmt(date)}.</p>
        <div className="challenge-days">{Array.from({length:14},(_,i)=>{const d=plus(date,i-13);return <button key={d} className={s.tasks.some(t=>t.done&&t.date===d)?'ok':''} onClick={()=>go('today',d)} title={fmt(d)}>{+d.slice(-2)}</button>})}</div><Button onClick={()=>go('week')}>Открыть неделю</Button></div>;
    }
    case 'stars':return <div className="stack"><div className="between"><Dots value={now.stars} height={42}/><Art size={96} idx={8}/></div><p>По одной звезде за каждое выполненное дело, каждую отмеченную привычку и каждую полную тысячу шагов.</p>{['Задачи','Привычки','Тысячи шагов'].map((name,i)=><div className="between" key={name}>{name}<strong>+{[now.done,now.taken,Math.floor((now.entry.steps||0)/1000)][i]}</strong></div>)}</div>;
    case 'medals':return <div className="stack">{week.achievements.map(([title,text,won,idx])=><div className="row award" key={title}><Art idx={idx} size={44}/><div><strong>{title}</strong><p>{text}</p></div>{won&&<Check size={19}/>}</div>)}</div>;
    case 'archived':return <div className="stack">{s.habits.filter(h=>h.end).map(h=><div className="between" key={h.id}><span>{h.title}</span><Button icon={RotateCcw} onClick={()=>{change(data=>{const r=data.habits.find(x=>x.id===h.id);delete r.end;r.start=r.start>date?date:r.start});close()}}>Вернуть</Button></div>)}</div>;
  }
}
const forms={task:TaskForm,shift:Shift,closeDay:DayEnd,progress:ProgressDetails,idea:EditItem,goal:EditItem,habit:EditItem,sleep:SleepForm,challenge:Challenge,challenges:Challenges,balance:BalanceForm,wheelList:WheelList,wheelBuilder:WheelBuilder};
export function Dialogs({dialog:d}){
  const {close}=usePlanner();
  const box=useRef(null);
  const title=(d.id?{task:'Изменить задачу',goal:'Изменить цель',idea:'Изменить идею',habit:'Изменить привычку'}[d.type]:null)||(d.kind?{steps:'Шаги',pages:'Чтение',minutes:'Спорт'}[d.kind]:null)||titles[d.type];
  useLayoutEffect(()=>{
    const el=box.current;
    const prev=document.activeElement;
    el.showModal();
    const first=el.querySelector('input:not([type=checkbox]):not([type=file]),textarea,select');
    if(first){first.focus();if(first.type==='text' || first.type==='number')first.select()}
    return ()=>{el.close();if(prev?.isConnected)prev.focus({preventScroll:true})};
  },[]);
  const Body={customize:Customize,guide:Guide}[d.type]||forms[d.type]||Information;
  return <dialog ref={box} className={'modal modal-'+d.type} aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===box.current){const r=box.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
    <div className="modal-top between"><h2 id="dialog-title">{{guide:'Первые шаги',customize:'Настроить планер',more:'Ещё разделы'}[d.type]||(d.type==='wheelBuilder'&&d.id&&d.id!=='base'?'Настроить колесо':title)}</h2><IconButton icon={X} label="Закрыть" onClick={close}/></div>
    {d.type==='counter'?<CounterForm kind={d.kind} initial={d.initial}/>:<Body d={d}/>}
  </dialog>;
}

