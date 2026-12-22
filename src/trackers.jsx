import {BalancePreview} from './balance.jsx';
import React,{useEffect,useState} from 'react';
import {Activity,AlarmClock,ArrowUpRight,BookOpen,CalendarDays,Check,ChevronRight,Cloud,CloudLightning,CloudRain,CloudSun,Dumbbell,Flame,Footprints,Heart,HeartHandshake,ListChecks,Minus,Moon,NotebookPen,Pause,Pencil,Play,Plus,RotateCcw,Scale,Sparkles,Star as SmallStar,Sun,Trophy,Utensils,Wind} from 'lucide-react';
import {Art,Button,Card,CardHead,CardTitle,Dots,Empty,IconButton,Meter,PageHead,Star,Tick,Trail,usePlanner} from './ui.jsx';
import {AREAS,CHALLENGES,UNITS,WEEK,active,challengeStats,countWith,daysText,duration,fmt,marked,pad,percent,plus,shortDate,streak,toggleRoutine,total,updateEntry} from './core.mjs';
const moods=['Тяжело','Грустно','Спокойно','Хорошо','Отлично'];
const weather=[CloudLightning,CloudRain,Cloud,CloudSun,Sun];
export function Mood() {
  const {date,now:{entry},change,burst}=usePlanner();
  return <Card className="track-tile mood" id="mood"><CardHead title="Настроение" icon={CloudSun}/>
    <div className="weather">{weather.map((Icon,i)=><button key={i} className={'weather-'+i} onClick={e=>{change(s=>updateEntry(s,date,{mood:entry.mood===i+1?null:i+1}));burst(e)}} aria-pressed={entry.mood===i+1} title={moods[i]} aria-label={moods[i]}><Icon size={29}/></button>)}</div>
    <p className="foot">{moods[entry.mood-1]||'Как проходит день?'}</p>
  </Card>;
}
function Counter({kind}) {
  const {date,now:{entry},change,open,s,burst}=usePlanner();
  const steps=kind==='steps',value=entry[kind]||0,limit=steps?999999:9999;
  const delta=steps?500:1,target=s.prefs[kind];
  const title=steps?'Шаги':'Чтение';
  const alter=(e,n)=>{
    const next=Math.max(0,Math.min(limit,value+n));
    change(data=>updateEntry(data,date,{[kind]:next}));
    if(value<target&&next>=target)burst(e);
  };
  return <Card className="track-tile counter" id={kind}>
    <CardHead title={title} icon={steps?Footprints:BookOpen}><IconButton icon={Pencil} label={'Изменить · '+title} kind="bare" onClick={()=>open('counter',{kind})}/></CardHead>
    <div className="counter-line">
      <IconButton label={'Уменьшить на '+delta} disabled={!value} icon={Minus} onClick={e=>alter(e,-delta)}/>
      <button type="button" aria-label={'Указать число · '+title} onClick={()=>open('counter',{kind})}><Dots value={value} height={32}/><small>из {countWith(target,UNITS[kind])}</small></button>
      <IconButton label={'Увеличить на '+delta} disabled={value>=limit} icon={Plus} onClick={e=>alter(e,delta)}/>
    </div>
    <Meter label={title} value={percent(value,target)}/>
    <p className="foot">{target>value?'До цели '+countWith(target-value,UNITS[kind]):'Цель достигнута!'}</p>
  </Card>;
}
function Sleep() {
  const {now:{entry},s,open}=usePlanner();
  const minutes=duration(entry.bedtime,entry.wake);
  const p=percent(minutes,s.prefs.sleep*60);
  return <Card className="track-tile sleep" id="sleep">
    <CardHead title="Сон и отдых" icon={Moon}><IconButton icon={Pencil} kind="bare" label="Изменить сон" onClick={()=>open('sleep')}/></CardHead>
    <button className="sleep-gauge" onClick={()=>open('sleep')} aria-label="Время сна">
      <svg viewBox="-100 -100 200 118" aria-hidden="true">
        {Array.from({length:41},(_,i)=><path key={i} d={'M0 -91V'+(i%5?-81:-75)} stroke={i*2.5<=p&&p?'var(--accent)':'var(--line)'} strokeWidth="3.5" strokeLinecap="round" transform={'rotate('+(i*4.5-90)+')'}/>)}
      </svg>
      <Art idx={4} size={48}/>
      <strong>{minutes?Math.floor(minutes/60)+' ч '+pad(minutes%60)+' мин':'Указать сон'}</strong>
    </button>
    <button className="foot sleep-log" onClick={()=>open('sleep')}>{minutes?entry.bedtime+' — '+entry.wake:'Время отбоя и подъёма'} <ChevronRight size={14}/></button>
  </Card>;
}
function Sport(){
  const {week,s,now:{entry},date,setDate,open}=usePlanner();
  return <Card className="track-tile sport" id="sport">
    <CardHead title="Спорт" icon={Dumbbell}><IconButton kind="bare" icon={Pencil} label="Записать тренировку" onClick={()=>open('counter',{kind:'minutes'})}/></CardHead>
    <button className="sport-value" onClick={()=>open('counter',{kind:'minutes'})}><Art size={75} idx={3}/><span><Dots value={entry.minutes||0} height={30}/><small>минут за день</small></span></button>
    <div className="week-toggles">{week.days.map((d,i)=><button aria-label={'Спорт · '+fmt(d)} title={fmt(d)} key={d} aria-current={d===date?'date':undefined} className={week.all[i].entry.minutes?'on':''} onClick={()=>{setDate(d);open('counter',{kind:'minutes'})}}>{WEEK[i]}</button>)}</div>
    <p className="foot">{week.workouts} из {s.prefs.workouts} дней за неделю</p>
  </Card>;
}
function Food(){
  const {open,now:{entry}}=usePlanner();
  return <Card className="track-tile food">
    <CardHead title="Питание" icon={Utensils}><IconButton kind="bare" icon={Pencil} label="Записать приём пищи" onClick={()=>open('meals')}/></CardHead>
    <button type="button" className="food-copy" onClick={()=>open('meals')}>{entry.meals||'Что было на завтрак, обед и ужин?'}</button>
    <Trail onClick={()=>open('meals')}>Дневник питания</Trail>
  </Card>;
}
function Habits(){
  const {s,week,date,now:{habits,taken},open,change,burst}=usePlanner();
  function mark(item,d,e) {
    if(!marked(s,d,item.id))burst(e);
    change(data=>toggleRoutine(data,'habits',item.id,d));
  }
  return <Card className="habits" id="habits">
    <CardHead title="Привычки" icon={ListChecks} sub={habits.length?'Выполнено за день · '+taken+' из '+habits.length:''}><div className="row">{s.habits.some(h=>h.end)&&<Trail onClick={()=>open('archived')}>Архив</Trail>}<IconButton kind="primary" icon={Plus} label="Добавить привычку" onClick={()=>open('habit')}/></div></CardHead>
    {habits.length?<div className="habit-table">
      <div className="habit-row habit-head"><span>Привычка</span><span>Серия</span>{week.days.map((d,i)=><span className={d===date?'current-day':''} key={d}>{WEEK[i]} <b>{+d.slice(-2)}</b></span>)}</div>
      {habits.map(h=>{
        const n=streak(s,date,h);
        return <div key={h.id} className="habit-row">
          <button className="habit-name" onClick={()=>open('habit',{id:h.id})}>{h.title}<Pencil size={13}/></button>
          <span className="habit-run"><Flame size={14}/>{n} {daysText(n)}</span>
          {week.days.map(d=><div key={d} className={d===date?'current-day':''}><Tick disabled={!active(h,d)} label={h.title+' · '+fmt(d)} done={marked(s,d,h.id)} onClick={e=>mark(h,d,e)}/></div>)}
        </div>;
      })}
    </div>:<Empty icon={ListChecks} title="Начните с одной привычки" action="Добавить привычку" onClick={()=>open('habit')}/>}
  </Card>;
}
function ChallengeTile(){
  const {s,date,open}=usePlanner();
  const c=s.challenges.find(c=>c.start<=date&&plus(c.start,c.length)>date)||s.challenges[0];
  const current=c&&challengeStats(s,c).filter(d=>d.met).length;
  return <Card className="track-tile challenge">
    <CardHead title="Челленджи" icon={Sparkles}><IconButton icon={Plus} label="Добавить челлендж" kind="bare" onClick={()=>open('challenge')}/></CardHead>
    {c?<><h3>{CHALLENGES[c.kind]} · {current} из {c.length}</h3><Meter label="Выполнение челленджа" value={percent(current,c.length)}/><Trail onClick={()=>open('challenges')}>Мои челленджи</Trail></>:<>
      <p>Выберите цель на 5, 7, 14 или 30 дней и следите за серией.</p><Button kind="primary" onClick={()=>open('challenge')}>Выбрать челлендж</Button>
    </>}
  </Card>;
}
function Medals(){
  const {week,open}=usePlanner();
  return <Card className="track-tile medals">
    <CardHead title="Медали недели" icon={Trophy}><b>{week.achievements.filter(a=>a[2]).length} / 5</b></CardHead>
    <div className="medals-row">
      {week.achievements.map(([title,,won,idx])=><button key={title} title={title} aria-label={title} onClick={()=>open('medals')} className={won?'won':''}><Art idx={idx} size={40}/></button>)}
    </div>
    <Trail onClick={()=>open('medals')}>Все медали</Trail>
  </Card>;
}
function Timer(){
  const {s,date,change,open,look}=usePlanner();
  const [now,setNow]=useState(Date.now);
  const running=!!s.timer?.until;
  useEffect(()=>{
    if(!running)return;
    const id=setInterval(()=>setNow(Date.now()),300);
    return ()=>clearInterval(id);
  },[running]);
  const minutes=s.timer?s.timer.minutes||10:look.timer;
  const length=minutes*60000;
  const left=running?Math.max(0,s.timer.until-now):s.timer?.remaining??length;
  const n=Math.ceil(left/1000);
  function toggle(){
    const current=Date.now();
    setNow(current);
    change(data=>{
      const t=data.timer??={date,minutes,remaining:length};
      if(t.until){t.remaining=Math.max(0,t.until-current);t.until=null}
      else t.until=current+t.remaining;
    });
  }
  return <Card className="track-tile timer" id="stretch">
    <CardHead title="Растяжка" icon={Wind}><IconButton icon={RotateCcw} label="Сбросить таймер" kind="bare" disabled={!s.timer} onClick={()=>open('resetTimer')}/></CardHead>
    <div className="between"><Dots value={pad(Math.floor(n/60))+':'+pad(n%60)} height={31}/><IconButton icon={running?Pause:Play} label={running?'Пауза':'Начать растяжку'} onClick={toggle} kind="primary"/></div>
    <Meter label="Таймер" value={percent(length-left,length)}/>
    <p>Добавится в спорт · {minutes} мин{s.timer?.date&&s.timer.date!==date?' за '+fmt(s.timer.date):''}.</p>
  </Card>;
}
function Note(){
  const {now:{entry},go,open}=usePlanner();
  return <Card className="track-tile mini-note">
    <CardHead title="Заметка дня" icon={NotebookPen}><IconButton icon={Pencil} label="Изменить заметку дня" kind="bare" onClick={()=>open('note')}/></CardHead>
    <button type="button" className="food-copy" onClick={()=>open('note')}>{entry.note||'Что хочется запомнить об этом дне?'}</button>
    <Trail onClick={()=>go('diary')}>Открыть дневник</Trail>
  </Card>;
}
function Stars(){
  const {now:{stars},open}=usePlanner();
  return <Card tag="button" type="button" className="track-tile star-tile luminous" onClick={()=>open('stars')}>
    <CardHead title="Твои звёзды" icon={SmallStar}><ArrowUpRight size={18}/></CardHead>
    <div className="star-value"><Dots value={stars} height={38}/><Art idx={8} size={106}/></div>
    <p>За дела, шаги и привычки</p>
  </Card>;
}
const Steps=()=> <Counter kind="steps"/>;
const Pages=()=> <Counter kind="pages"/>;
const trackerCards={mood:Mood,steps:Steps,pages:Pages,habits:Habits,sleep:Sleep,sport:Sport,food:Food,challenge:ChallengeTile,balance:BalancePreview,medals:Medals,note:Note,stars:Stars,timer:Timer};
export function Trackers({personal=false}){
  const {look}=usePlanner();
  if(personal){
    return <div className="tiles layout-tiles">{look.cards.filter(c=>c.visible).map(({id,title})=>{
      const Panel=trackerCards[id];
      return <CardTitle.Provider key={id} value={title.trim()}><Panel/></CardTitle.Provider>;
    })}</div>;
  }
  return <>
    <div className="tiles"><Mood/><Counter kind="steps"/><Counter kind="pages"/></div>
    <Habits/>
    <div className="tiles">
      <Sleep/><Sport/><Food/>
      <ChallengeTile/><BalancePreview/><Medals/>
      <Note/><Stars/><Timer/>
    </div>
  </>;
}
export function TrackerPage(){
  return <><PageHead title="Трекеры" dates/><Trackers/></>;
}

