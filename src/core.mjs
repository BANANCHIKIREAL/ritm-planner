export const THEMES = {
  navy: ['Полярная ночь','#6faaff'], amber: ['Янтарь','#ffbd62'], teal: ['Бирюза','#4be0ca'],
  purple: ['Сирень','#b493ff'], berry: ['Ягодная','#ff82b1']
};
export const GROUPS = ['Утро','День','Вечер','В любое время'];
export const SECTIONS = ['Сегодня','Неделя','Дневник','Трекеры','Чат','Идеи','Цели','Профиль'];
import {validWheels} from './wheels.mjs';
export {AREAS} from './wheels.mjs';
export const CHALLENGES = {plan:'Задачи',steps:'Шаги',pages:'Чтение',minutes:'Движение'};
export const UNITS = {plan:['задача','задачи','задач'],steps:['шаг','шага','шагов'],pages:['страница','страницы','страниц'],minutes:['минута','минуты','минут']};
export const WEEK = ['пн','вт','ср','чт','пт','сб','вс'];
export const pad = value=>String(value).padStart(2,'0');
export const asDate = day=>new Date(day+'T12:00:00');
export const dayKey = (d=new Date())=>String(d.getFullYear()).padStart(4,'0')+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const validDate = d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d===dayKey(asDate(d))&&d>='1000-01-01'&&d<='9999-12-31';
export const validTime = t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
export function plus(day,n=1) {
  const d=asDate(day);
  d.setDate(d.getDate()+n);
  return dayKey(d);
}
export const diffDays = (d1,d2)=>Math.round((asDate(d1)-asDate(d2))/86400000);
export const monday = d=>plus(d,-((asDate(d).getDay()+6)%7));
export const weekOf = d=>WEEK.map((_,i)=>plus(monday(d),i));
export const fmt = (day,opts={day:'numeric',month:'long'})=>asDate(day).toLocaleDateString('ru-RU',opts);
export const weekday = d=>fmt(d,{weekday:'long'});
export const cap = s=>s ? s[0].toUpperCase()+s.slice(1):'';
export const shortDate = d=>fmt(d,{day:'numeric',month:'short'}).replace('.','');
export const groupAt = (time,look)=>!time?3:time<(look?.dayStart||'12:00')?0:time<(look?.eveningStart||'18:00')?1:2;
export const timeMinutes = time=>+time.slice(0,2)*60+Number(time.slice(3,5));
export const toClock = n=>pad(Math.floor(n/60))+':'+pad(n%60);
export const duration = (from,to)=>from&&to?(timeMinutes(to)+1440-timeMinutes(from))%1440:0;
export function plural(n,words) {
  return words[n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2];
}
export const daysText = n=>plural(n,['день','дня','дней']);
export const countWith = (n,words)=>n+' '+plural(n,words);
export const total = arr=>arr.reduce((v,n)=>v+n,0);
export const percent = (count,max)=>!max||count<=0?0:count>=max?100:Math.min(99,Math.round(count*100/max));
export const uid = ()=>crypto.randomUUID();
export const active = (r,day)=>r.start<=day&&(!r.end||r.end>day);
export const byTime = (a,b)=>(a.time||'99').localeCompare(b.time||'99');
export const onDate = (s,date)=>s.tasks.filter(t=>t.date===date).sort(byTime);
export const finished = tasks=>tasks.filter(t=>t.done).length;
export const marked = (s,d,id)=>!!s.days[d]?.checks?.[id];
export function stats(s,date) {
  const tasks=onDate(s,date), done=finished(tasks), entry=s.days[date]||{};
  const habits=s.habits.filter(r=>active(r,date));
  const taken=habits.filter(r=>marked(s,date,r.id)).length;
  const rings=[[done,tasks.length],[entry.steps||0,s.prefs.steps],[taken,habits.length]];
  return {tasks,done,entry,habits,taken,rings,ratios:rings.map(r=>percent(...r)),stars:done+taken+Math.floor((entry.steps||0)/1000)};
}
export function weekStats(s,date) {
  const days=weekOf(date);
  const tasks=s.tasks.filter(t=>days.includes(t.date));
  const done=finished(tasks);
  const all=days.map(d=>stats(s,d));
  const workouts=all.filter(v=>v.entry.minutes>0).length;
  const achievements=[
    ['План выполнен','Закрыть все задачи хотя бы одного дня',all.some(v=>v.done&&v.done===v.tasks.length),8],
    ['Весь день пешком','Достичь дневной цели по шагам',all.some(v=>v.entry.steps>=s.prefs.steps),6],
    ['Книжный вечер','Выполнить дневную цель чтения',all.some(v=>v.entry.pages>=s.prefs.pages),5],
    ['В движении','Набрать нужное число тренировочных дней за неделю',workouts>=s.prefs.workouts,3],
    ['Постоянство','Выполнить все привычки в три разных дня',all.filter(v=>v.taken&&v.taken===v.habits.length).length>=3,7]
  ];
  return {days,done,count:tasks.length,ratio:percent(done,tasks.length),all,workouts,achievements};
}
export function streak(s,day,routine) {
  const done=routine?null:new Set(s.tasks.filter(t=>t.done).map(t=>t.date));
  let n=0;
  while (routine?active(routine,day)&&marked(s,day,routine.id):done.has(day)) {
    n++; day=plus(day,-1);
  }
  return n;
}
export function challengeStats(s,c) {
  return Array.from({length:c.length},(_,i)=>{
    const d=plus(c.start,i), {done,entry}=stats(s,d);
    const val=({plan:done})[c.kind]??entry[c.kind]??0;
    return {date:d,value:val,met:val>=c.target};
  });
}
export function moveBy(task,m) {
  const next=timeMinutes(task.time)+m;
  return {...task,date:plus(task.date,Math.floor(next/1440)),time:toClock((next%1440+1440)%1440),sample:false};
}
export function empty() {
  return {schema:1,theme:'navy',samples:false,tasks:[],days:{},habits:[],chat:[],ideas:[],goals:[],challenges:[],balance:{},timer:null,
    prefs:{name:'',motion:true,pages:30,steps:10000,workouts:4,sleep:8}};
}
export const makeTask = (title,date,time='',note='',done=false)=>({title,date,time,note,done,id:uid()});
export function examples(date) {
  const s=empty();
  s.samples=true;
  const sample=t=>({...t,sample:true});
  const add=(title,h,note,done,d=date)=>s.tasks.push(sample(makeTask(title,d,h,note,done)));
  add('Утренняя растяжка','07:30','',true);
  add('Завтрак и кофе','08:15','',true);
  add('Разобрать почту','09:00','',true);
  add('Йога','13:00','В студии на набережной',false);
  add('Урок испанского','17:30','Онлайн · 45 минут',false);
  add('Ужин с друзьями','20:00','Забронировать столик у окна',false);
  add('Выбрать подарки к Новому году','','',false);
  const routine=(title,idx,time='')=>sample({id:uid(),title,icon:idx,start:plus(date,-13),time});
  s.habits=[routine('Зарядка',0),routine('Без сладкого',1),routine('Прогулка на свежем воздухе',2)];
  for(let i=0;i<12;i++) {
    const d=plus(date,-i);
    if(i) {
      add('Завтрак','08:00','',true,d);
      add('Прогулка','15:00','',i%4!==1,d);
      add('Время для книги','21:30','',i%3!==1,d);
    }
    const entry={
      energy:i?3:4,focus:i?4:3,fatigue:2,mood:i?3:4,
      minutes:i%2===0?15:0,steps:i?5250+i*970:7200,pages:i?15+i*4:28,bedtime:'23:15',wake:'07:00',
      meals:i?'':'Овсянка с ягодами, кофе',
      checks:Object.fromEntries([...s.habits.slice(0,i%3===1?3:2)].map(r=>[r.id,'sample'])),
    };
    entry.samples=Object.keys(entry).filter(k=>!['checks'].includes(k));
    s.days[d]=entry;
  }
  add('Купить билеты на каток','12:00','',false,plus(date));
  add('Вечерняя прогулка','19:00','',false,plus(date));
  s.ideas=['Сходить на рождественскую ярмарку','Собрать плейлист для зимних прогулок'].map(title=>sample({id:uid(),title,note:''}));
  s.goals=[sample({id:uid(),title:'Прочитать три книги',steps:['Выбрать книги','Найти время в расписании','Поделиться впечатлениями'].map((title,i)=>({id:uid(),title,done:!i})),done:false,note:''})];
  s.balance[date.slice(0,7)]={values:[7,5,7,9,6,8,4,7],sample:true};
  return s;
}
export function removeExamples(s) {
  for(const key of ['tasks','ideas','goals','habits']) s[key]=s[key].filter(t=>!t.sample);
  for(const [date,e] of Object.entries(s.days)) {
    for(const key of e.samples||[]) delete e[key];
    delete e.samples;
    if(e.checks) for(const [id,value] of Object.entries(e.checks)) if(value==='sample') delete e.checks[id];
    if(!Object.keys(e.checks||{}).length&&Object.keys(e).every(k=>['checks'].includes(k))) delete s.days[date];
  }
  for(const [m,v] of Object.entries(s.balance)) if(v.sample) delete s.balance[m];
  s.samples=false;
}
export function updateEntry(s,date,patch) {
  const entry=s.days[date]??={};
  if(entry.samples) entry.samples=entry.samples.filter(k=>!Object.hasOwn(patch,k));
  Object.assign(entry,patch);
}
export function toggleRoutine(s,key,id,date) {
  const r=s[key].find(item=>item.id===id);
  if(!r||!active(r,date)) return;
  const e=s.days[date]??={};
  const checks=e.checks??={};
  if(checks[id]) delete checks[id]; else checks[id]=true;
  r.sample=false;
}
export function finishTimer(s,now) {
  if(!s.timer?.until||s.timer.until>now) return false;
  const d=s.timer.date;
  updateEntry(s,d,{minutes:Math.min(1440,(s.days[d]?.minutes||0)+(s.timer.minutes||10))});
  s.timer=null;
  return true;
}
export function parseQuick(text,anchor=dayKey(),today=dayKey()) {
  let title=text.trim().replace(/^(?:добавь|добавить|запиши|записать|напомни)(?:\s+задачу)?[,:]?\s+/iu,'');
  let date=anchor, time='';
  title=title.replace(/(^|\s)(?:на\s+)?(послезавтра|завтра|сегодня)(?:[,.]|(?=\s|$))/iu,(_,space,day)=>{
    date=plus(today,['сегодня','завтра','послезавтра'].indexOf(day.toLowerCase()));
    return space;
  });
  title=title.replace(/(^|\s)(?:(?:в|к)\s+([01]?\d|2[0-3])(?:[:.]([0-5]\d))?|([01]?\d|2[0-3])[:.]([0-5]\d))(?=\s|,|$)/iu,(_,space,h,m,h2,m2)=>{
    time=pad(h||h2)+':'+(m||m2||'00');
    return space;
  });
  title=title.replace(/^[\s,.–—:-]+|[\s,]+$/g,'').replace(/\s+/g,' ');
  return {title:cap(title),time,date};
}
export function respond(s,text,date,today=dayKey()) {
  const q=text.trim().toLowerCase();
  const when=q.includes('послезавтра')?plus(today,2):q.includes('завтра')?plus(today):q.includes('сегодня')?today:date;
  if(/^(?:добавь|добавить|запиши|записать|напомни)[\s,:]/u.test(q)) {
    const t=parseQuick(text,date,today);
    if(!t.title||t.title.length>180) return 'Укажи короткое название. Например, «Добавь завтра в 19:00 прогулку».';
    s.tasks.push(makeTask(t.title,t.date,t.time));
    return 'В плане на '+fmt(t.date)+(t.time?' в '+t.time:'')+' — «'+t.title+'».';
  }
  if(q.includes('недел')) {
    const w=weekStats(s,when);
    return 'За неделю с '+shortDate(w.days[0])+' по '+shortDate(w.days[6])+' выполнено '+w.done+' из '+w.count+' задач ('+w.ratio+'%). Дней с тренировками — '+w.workouts+'. Прочитано '+countWith(total(w.all.map(a=>a.entry.pages||0)),UNITS.pages)+'.';
  }
  if(/шаг[иао]?/u.test(q)) {
    const n=s.days[when]?.steps||0;
    return fmt(when)+' — '+n+' из '+s.prefs.steps+' шагов. '+(n>=s.prefs.steps?'Цель достигнута.':'Осталось '+countWith(s.prefs.steps-n,UNITS.steps)+'.');
  }
  if(/план|сегодня|завтра|задач|расписан/u.test(q)) {
    const {tasks,done}=stats(s,when);
    return 'На '+fmt(when)+(tasks.length?' выполнено '+done+' из '+tasks.length+'.\n'+tasks.map(t=>(t.done?'✓ ':'○ ')+(t.time?t.time+'  ':'')+t.title).join('\n'):' пока нет задач.');
  }
  return 'Я понимаю команды «План на сегодня», «Как прошла неделя?», «Сколько шагов?» и «Добавь завтра в 19:00 прогулку».';
}
const isObj=x=>typeof x==='object'&&x!==null&&!Array.isArray(x);
const str=(x,n=200)=>typeof x==='string'&&x.length<=n;
const integer=(x,low,high)=>Number.isInteger(x)&&x>=low&&x<=high;
const isId=x=>str(x,80)&&/^[a-z0-9_-]+$/i.test(x)&&!Object.hasOwn(Object.prototype,x);
const entries=(obj,check)=>isObj(obj)&&Object.entries(obj).every(([k,v])=>check(k,v));
const named=x=>isObj(x)&&isId(x.id)&&str(x.title,180)&&x.title.trim().length>0&&str(x.note??'',6000);
const arrayOf=(items,check)=>Array.isArray(items)&&items.every(check);
const routine=x=>named(x)&&validDate(x.start)&&(!x.end||validDate(x.end))&&(!x.time||validTime(x.time))&&integer(x.icon,0,2)&&(!x.photo||str(x.photo,300000)&&/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(x.photo));
export const LIMITS={steps:[1,999999],pages:[1,9999],workouts:[1,7],sleep:[1,24]};
export function validState(s) {
  if(!isObj(s)||s.schema!==1||!Object.hasOwn(THEMES,s.theme)||typeof s.samples!=='boolean'||!validWheels(s)) return false;
  const p=s.prefs;
  if(!isObj(p)||!str(p.name,70)||typeof p.motion!=='boolean'||!Object.entries(LIMITS).every(([k,r])=>integer(p[k],...r))) return false;
  const ok=arrayOf(s.tasks,t=>named(t)&&validDate(t.date)&&(!t.time||validTime(t.time))&&typeof t.done==='boolean')
    &&arrayOf(s.habits,routine)&&arrayOf(s.ideas,named)
    &&arrayOf(s.goals,g=>named(g)&&typeof g.done==='boolean'&&arrayOf(g.steps,t=>named(t)&&typeof t.done==='boolean'))
    &&arrayOf(s.chat,x=>isObj(x)&&str(x.ask,500)&&str(x.reply,1000000)&&(!x.actions||arrayOf(x.actions,a=>isObj(a)&&str(a.label,300)&&['go','task','new','metric'].includes(a.type)&&str(a.title??'',180)&&(a.type!=='metric'||['steps','pages','minutes'].includes(a.kind)&&integer(a.value,0,999999)))))
    &&arrayOf(s.challenges,c=>isObj(c)&&isId(c.id)&&Object.hasOwn(CHALLENGES,c.kind)&&validDate(c.start)&&integer(c.length,1,60)&&integer(c.target,1,999999))
    &&entries(s.balance,(k,v)=>validDate(k+'-01')&&isObj(v)&&arrayOf(v.values,x=>integer(x,0,10))&&v.values.length===8)
    &&entries(s.days,(k,v)=>validDate(k)&&isObj(v)&&str(v.note??'',30000)&&str(v.meals??'',6000)
      &&integer(v.steps??0,0,999999)&&integer(v.minutes??0,0,1440)&&integer(v.pages??0,0,9999)
      &&['energy','fatigue','focus','mood'].every(f=>v[f]==null||integer(v[f],1,5))
      &&['bedtime','wake'].every(f=>!v[f]||validTime(v[f]))
      &&entries(v.checks||{},(id,val)=>isId(id)&&[true,'sample'].includes(val))
      &&arrayOf(v.samples||[],x=>['steps','minutes','pages','energy','focus','fatigue','mood','wake','bedtime','meals','note'].includes(x)))
    &&(s.timer===null||isObj(s.timer)&&validDate(s.timer.date)&&integer(s.timer.minutes??10,1,60)&&integer(s.timer.remaining,0,(s.timer.minutes??10)*60000)&&(!s.timer.until||integer(s.timer.until,1,9e15)));
  if(!ok) return false;
  const ids=[...s.tasks,...s.habits,...s.ideas,...s.goals,...s.challenges].map(t=>t.id);
  return new Set(ids).size===ids.length;
}
export function upgrade(s) {
  if(!s || !s.vitamins) return s;
  const old=new Set(s.vitamins.map(r=>r.id));
  delete s.vitamins;
  delete s.prefs.glasses;
  for(const entry of Object.values(s.days)) {
    delete entry.drinks;
    if(entry.checks)for(const id of old) delete entry.checks[id];
  }
  for(const t of s.tasks) if(t.sample&&t.title==='Завтрак и витамины')t.title='Завтрак и кофе';
  return s;
}
export function readBackup(raw) {
  const s=raw?.state??raw;
  if(validState(s)) return upgrade(s);
  if(!isObj(s)||s.schema||!Array.isArray(s.tasks)||!str(s.theme)) throw Error('Файл не похож на резервную копию Ритма.');
  const out=empty();
  if(Object.hasOwn(THEMES,s.theme)) out.theme=s.theme;
  out.tasks=s.tasks.map(t=>{
    if(!str(t?.title,180)||!validDate(t.date)||typeof t.done!=='boolean') throw Error('В списке задач есть повреждённые записи.');
    return makeTask(t.title,t.date,t.time?.slice(0,5)||'',t.note||'',t.done);
  });
  if(!validState(out)) throw Error('Проверьте время и названия задач.');
  return out;
}
