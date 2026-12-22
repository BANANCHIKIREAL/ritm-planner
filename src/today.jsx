import React,{memo,useRef,useState} from 'react';
import {ArrowRight,ArrowUp,ArrowUpRight,CalendarCheck2,CheckCheck,ChevronDown,ChevronRight,ChevronUp,Clock3,CloudSun,Ellipsis,Flame,NotebookPen,Infinity as AnyTime,LayoutList,Lightbulb,Moon,Plus,Send,SlidersHorizontal,Snowflake,Sparkles,Sun,Sunrise,TimerReset,TrendingUp,Zap,Focus,BatteryMedium} from 'lucide-react';
import {Card,Star,Art,Dots,IconButton,Button,Trail,DateNav,Tick,Empty,CardHead,usePlanner} from './ui.jsx';
import {cap,fmt,dayKey,weekOf,groupAt,streak,parseQuick,makeTask,plus,GROUPS,daysText,percent,UNITS,countWith,updateEntry,WEEK,duration} from './core.mjs';
import {Trackers} from './trackers.jsx';
import {useTween} from './motion.jsx';

const groups=[Sunrise,Sun,Moon,AnyTime];
export function TaskRow({task:t,compact=false}) {
  const {open,toggle}=usePlanner();
  return <div className={'task '+(t.done?'checked ':'')+(compact?'compact':'')}>
    <button type="button" className="task-info" onClick={()=>open('task',{id:t.id})} title="Изменить задачу">
      <span className={'task-time '+(!t.time?'floating':'')}>{t.time?<Dots value={t.time} height={compact?12:14}/>:!compact&&<AnyTime size={19}/>}</span>
      <span className="node"><i/></span>
      <span className="task-copy"><strong>{t.title}</strong>{t.note&&!compact&&<small>{t.note}</small>}</span>
    </button>
    <Tick done={t.done} label={(t.done?'Снять отметку — ':'Выполнить — ')+t.title} onClick={e=>toggle(t,e)} small={compact}/>
  </div>;
}
function Plan() {
  const {open,now:{tasks,done},date,look}=usePlanner();
  const [hide,setHide]=useState(false);
  const hasTimed=tasks.some(t=>!t.done&&t.time);
  const hidden=hide&&done>0;
  const visible=tasks.filter(t=>!hidden||!t.done);
  return <Card className="plan" id="plan">
    <div className="plan-head">
      <h1>План на день</h1>
      <div className="row">
        {hasTimed&&<Button className="shift" kind="soft" icon={TimerReset} size={16} title="Сдвинуть задачи со временем" onClick={()=>open('shift')}>Сдвинуть</Button>}
        <IconButton className="add-task" icon={Plus} label="Добавить задачу" size={21} kind="primary" onClick={()=>open('task')}/>
      </div>
    </div>
    <DateNav/>
    <div className="groups" key={date}>
      {!tasks.length?<Empty icon={CalendarCheck2} title="День свободен" body="Начните с одного важного дела" action="Добавить задачу" onClick={()=>open('task')}/>:
        !visible.length?<Empty icon={CheckCheck} title="Все дела выполнены" action="Добавить задачу" onClick={()=>open('task')}/>:
        GROUPS.map((title,i)=>{
          const items=visible.filter(t=>groupAt(t.time,look)===i),Icon=groups[i];
          if(!items.length)return null;
          return <div className="group" key={title}>
            <button type="button" onClick={()=>open('task',{time:[look.dayStart>'09:00'?'09:00':'00:00',look.dayStart,look.eveningStart,''][i]})} title={'Добавить задачу · '+title} className="group-name"><Icon size={15}/>{title}<Plus size={13}/></button>
            {items.map(t=><TaskRow key={t.id} task={t}/>)}
          </div>;
        })}
    </div>
    <div className="plan-bottom">
      <button type="button" className="filter" onClick={()=>setHide(!hide)} disabled={!done} aria-pressed={hidden} title={hidden?'Показать выполненные':'Скрыть выполненные'}>
        <CheckCheck size={17}/> {hidden?'Показать готовые':'Готово'} <b>{done}</b>{hidden?<ChevronDown size={14}/>:<ChevronUp size={14}/>}
      </button>
      <Trail onClick={()=>open('closeDay')}>Итоги дня</Trail>
    </div>
  </Card>;
}
export function Orb({small=false}) {
  return <span className={'orb '+(small?'small':'')} aria-hidden="true">
    <span className="orb-light"/><Star size={small?22:32}/><Star size={small?8:11}/><Star size={small?6:7}/>
  </span>;
}
function Quick() {
  const {date,today,change,setDate,notify,open,go}=usePlanner();
  const [q,setQ]=useState('');
  const input=useRef();
  function pref(t){setQ(t); input.current.focus()}
  function submit(e) {
    e.preventDefault();
    const {title,time,date:when}=parseQuick(q,date,today);
    if(!title||!q.trim()) { open('task',{time,date:when});return }
    change(s=>{s.tasks.push(makeTask(title,when,time))});
    setQ('');
    if(when!==date)setDate(when);
    notify('В плане на '+fmt(when)+(time?' в '+time:'')+' · '+title);
  }
  return <Card className="quick">
    <div className="quick-intro"><button className="orb-link" title="Открыть чат" aria-label="Открыть чат" onClick={()=>go('chat')}><Orb/></button><div><h2>Быстрая запись</h2><p>Например, «Йога завтра в 13:00»</p></div></div>
    <form className="quick-input" onSubmit={submit}>
      <input type="text" value={q} aria-label="Быстрая запись" placeholder="Что запланировать?" maxLength={180} ref={input} onChange={e=>setQ(e.target.value)}/>
      <IconButton icon={ArrowUp} kind="shine" label={q.trim()?'Добавить в план':'Открыть новую задачу'} type="submit" size={20}/>
    </form>
    <div className="shortcuts">
      <button onClick={()=>open('note',{draft:q.trim(),onAdded:()=>setQ('')})}><NotebookPen size={13}/>Заметка</button>
      <button onClick={()=>pref(q.trim()?('Завтра '+q.trim().replace(/(^|\s)(сегодня|послезавтра|завтра)(?=\s|$)/iu,' ').trim()).slice(0,180):'Завтра в ')}>Завтра</button>
      <button onClick={()=>open('idea',{title:q.trim(),onAdded:()=>setQ('')})}><Lightbulb size={13}/>Идея</button>
    </div>
  </Card>;
}
export function useRingData(){
  const {s,now,look}=usePlanner();
  const values={
    plan:['План',now.rings[0],UNITS.plan],steps:['Шаги',now.rings[1],UNITS.steps],
    habits:['Привычки',now.rings[2],['привычка','привычки','привычек']],
    pages:['Чтение',[now.entry.pages||0,s.prefs.pages],UNITS.pages],
    sport:['Спорт',[now.entry.minutes||0,10],UNITS.minutes],
    sleep:['Сон',[duration(now.entry.bedtime,now.entry.wake),s.prefs.sleep*60],UNITS.minutes]
  };
  return look.rings.map(({metric,color})=>{
    const [label,pair,units]=values[metric];
    return {metric,color,label,pair,units,ratio:percent(...pair)};
  });
}
const display=n=>n.toLocaleString('ru-RU');
export const Rings=memo(function Rings({rings,display,selected=0,onSelect}) {
  const id=React.useId().replace(/[^a-z0-9]/ig,'')+'rg';
  const colors=[['#ffffff','var(--accent)'],['#acf9f9','#55c9ff'],['#fce2f7','var(--third)']];
  return <svg className="rings" viewBox="-110 -110 220 220" role="group" aria-label="Кольца прогресса">
    <defs>{colors.map(([a,b],k)=><linearGradient key={k} id={id+k} x1="0" x2="1" y1="0" y2="1"><stop stopColor={a}/><stop offset="1" stopColor={rings[k].color||b}/></linearGradient>)}</defs>
    {[98,80,62].map((radius,k)=>{
      const p=display[k], n=[46,38,30][k];
      return <g className={'track color'+k+(selected===k?' current':'')} key={k}
        style={rings[k].color?{'--ring':rings[k].color}:undefined} onClick={()=>onSelect(k)} role="button" tabIndex="0" aria-label={rings[k].label+' · '+rings[k].ratio+'%'} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(k)}}}>
        <circle r={radius} stroke="transparent" fill="none" strokeWidth="18"/>
        <circle className="ring-base" r={radius} stroke="currentColor" strokeWidth="11.5" fill="none"/>
        <circle className="ring-live" r={radius} pathLength="100" transform="rotate(-90)" stroke={'url(#'+id+k+')'} strokeWidth="11.5" strokeLinecap="round" strokeDasharray="100 100" strokeDashoffset={100-p} opacity={p?1:0} fill="none"/>
        {Array.from({length:n},(_,i)=><circle key={i} className="ring-scale" cx={Math.sin(i*2*Math.PI/n)*radius} cy={-Math.cos(i*2*Math.PI/n)*radius} r="2.1" fill="currentColor" opacity={i/n>p/100?.26:0}/>)}
        {p>0&&<g className="ring-tip" style={{transform:'rotate('+p*3.6+'deg)'}}><circle cy={-radius} r="6.6" fill={'url(#'+id+k+')'}/><circle cy={-radius} r="3.1" fill="#fff"/></g>}
      </g>;
    })}
  </svg>;
});
export function Progress(){
  const {open,motion}=usePlanner();
  const rings=useRingData();
  const labels=rings.map(r=>r.label);
  const [selected,select]=useState(0);
  const shown=useTween(rings.map(r=>r.ratio),motion,900,90);
  const n=Math.round(shown[selected]);
  function choose(i){
    select(i);
    open('progress',{selected:i});
  }
  const {pair,units}=rings[selected];
  const remaining=Math.max(0,pair[1]-pair[0]);
  const rest=remaining?'Осталось '+countWith(remaining,units):pair[1]?'Цель выполнена':'Пока нет записей';
  return <Card className="progress" id="rings">
    <CardHead title="День в кольцах"><IconButton icon={ArrowUpRight} label="Подробнее о прогрессе" onClick={()=>open('progress',{selected})}/></CardHead>
    <div className="ring-layout">
      <div className="rings-box">
        <Rings rings={rings} display={shown} selected={selected} onSelect={choose}/>
        <button type="button" className="ring-core" onClick={()=>open('progress',{selected})} aria-label={'Открыть · '+labels[selected]}><strong key={selected}>{n}<small>%</small></strong><span>{labels[selected]}</span></button>
      </div>
      <div className="legend">
        {labels.map((label,i)=>
          <button className={'legend-item color'+i} key={label} onClick={()=>choose(i)} onPointerEnter={e=>{if(e.pointerType==='mouse')select(i)}} onFocus={()=>select(i)} aria-pressed={selected===i}>
            <i style={rings[i].color?{background:rings[i].color}:undefined}/><span>{label}<small>{rings[i].pair.map(display).join(' из ')}</small></span><b>{rings[i].ratio}%</b><ChevronRight size={13}/></button>)}
      </div>
    </div>
    <button className="ring-next" onClick={()=>choose(selected)}><span><Star size={13}/>{rest}</span><ArrowRight size={16}/></button>
  </Card>;
}
function Sparkline({values}) {
  const id=React.useId();
  const pts=values.map((n,i)=>[i*24,38-30*n/100]);
  let path='M'+pts[0].join(' ');
  pts.slice(1).forEach(([x,y],i)=>{path+=' C'+(x-13)+' '+pts[i][1]+' '+(x-11)+' '+y+' '+x+' '+y});
  return <svg className="sparkline" viewBox="-4 -3 152 54" aria-hidden="true">
    <defs><linearGradient x1="0" x2="0" y1="0" y2="1" id={id}><stop stopColor="currentColor" stopOpacity=".44"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
    <path fill={'url(#'+id+')'} d={path+' V51 H0Z'}/>
    <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d={path}/>
    {pts.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={i===6?3.7:2.6} fill="white"/>)}
  </svg>;
}
export function StatBands() {
  const {date,s,week,go,open}=usePlanner();
  const run=streak(s,date);
  return <div className="bands">
    <Card tag="button" type="button" className="band band-streak" onClick={()=>open('streak')} aria-label={'Серия '+run+' '+daysText(run)}>
      <div><small><Flame size={15}/> Серия</small><strong><Dots value={run} height={28}/>{daysText(run)}</strong></div>
      <div className="run-dots">{Array.from({length:7},(_,i)=><span key={i} className={run>=7-i?'filled':''}>{i===6&&run>0?<Star size={17}/>:null}</span>)}</div>
    </Card>
    <Card tag="button" type="button" className="band band-week" onClick={()=>go('week')} aria-label={'Эта неделя '+week.ratio+'%'}>
      <div><small><TrendingUp size={16}/> Эта неделя</small><strong><Dots value={week.ratio} height={28}/>%</strong></div>
      <Sparkline values={week.all.map(x=>x.ratios[0])}/>
    </Card>
  </div>;
}
const scales=[
  ['energy','Энергия',Zap,['Без сил','Хватит на малое','Обычный ритм','Много сил','На подъёме']],
  ['focus','Фокус',Focus,['Сложно начать','Часто отвлекаюсь','Вхожу в ритм','Внимание в норме','Полное погружение']],
  ['fatigue','Усталость',BatteryMedium,['Совсем нет','Лёгкая','Ощутимая','Нужен перерыв','Пора отдыхать']]
];
export function CheckIn({diary=false}) {
  const {date,today,now:{entry},change,go}=usePlanner();
  return <Card className="checkin">
    <CardHead className="script" title={date===today?'Как я сегодня':'Как я · '+fmt(date)}>{!diary&&<Trail onClick={()=>go('diary')}>В дневник</Trail>}</CardHead>
    <div className="scales">{scales.map(([key,title,Icon,labels],idx)=>{
      const level=entry[key]||0;
      return <div key={key} className={'scale scale'+idx}>
        <div className="between"><strong><Icon size={16}/>{title}</strong><small>{level?level+' / 5':'— / 5'}</small></div>
        <p>{labels[level-1]||'Выберите уровень'}</p>
        <div className="scale-buttons" role="group" aria-label={title}>{labels.map((l,i)=>
          <button key={l} title={l} aria-label={title+' '+(i+1)+' из 5'} aria-pressed={i+1===level} className={level>i?'on':''}
            onClick={()=>change(s=>updateEntry(s,date,{[key]:level===i+1?null:i+1}))}>
              {Array.from({length:6},(_,i)=><i key={i}/>)}
          </button>)}</div>
      </div>;
    })}</div>
  </Card>;
}
export function Today(){
  return <>
    <div className="lead">
      <Plan/>
      <div className="lead-side"><Quick/><Progress/></div>
    </div>
    <StatBands/>
    <CheckIn/>
    <Trackers personal/>
  </>;
}
