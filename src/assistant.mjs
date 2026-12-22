import {active,cap,fmt,dayKey,shortDate,weekday,weekOf,validDate,validTime,plus,asDate,percent,marked,makeTask,onDate,stats,weekStats,countWith,UNITS,toClock,timeMinutes,pad,parseQuick,respond,uid} from './core.mjs';

const dow=['понедельник','вторник','среду','четверг','пятницу','субботу','воскресенье'];
const months=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const periods={morning:[7,12,'утром'],noon:[12,18,'днём'],evening:[18,22,'вечером'],all:[8,22,'']};
const fold=s=>s.toLowerCase().replaceAll('ё','е').trim();
const getPeriod=t=>/утр(о|а|ом)/.test(t)?'morning':/вечер/.test(t)?'evening':/днем|после обеда/.test(t)?'noon':'all';
const dayLabel=d=>cap(weekday(d))+', '+fmt(d);
export function extractDate(text,anchor,today=dayKey()) {
  let date=anchor,explicit=false,invalid=false;
  let source=text;
  const mark=(d,part)=>{
    explicit=true;
    if(validDate(d))date=d;else invalid=true;
    source=source.replace(part,' ');
  };
  const q=fold(text);
  let m;
  if(m=q.match(/(?:^|\s)(?:на\s+)?(послезавтра|завтра|сегодня|позавчера|вчера)(?=$|[ ?!.,])/u)){
    mark(plus(today,{послезавтра:2,завтра:1,сегодня:0,позавчера:-2,вчера:-1}[m[1]]),text.slice(m.index,m.index+m[0].length));
  }else if(m=q.match(/через\s+(\d{1,3})\s+(?:дня|день|дней|сутки|суток|недел[июь])/u)){
    mark(plus(today,+m[1]*(m[0].includes('недел')?7:1)),text.slice(m.index,m.index+m[0].length));
  }else if(m=q.match(/(?:^|\s)(?:(?:во?|на)\s+)?(?:следующ(?:ий|ую|ее)\s+|эту\s+|этот\s+)?(понедельник|вторник|сред[ау]|четверг|пятниц[ау]|суббот[ау]|воскресенье|пн|вт|ср|чт|пт|сб|вс)(?=$|[\s,!?.])/u)){
    const name=m[1].replace(/а$/,'у'),i=name.length===2?['пн','вт','ср','чт','пт','сб','вс'].indexOf(name):dow.indexOf(name);
    const d=weekOf(today)[i];
    mark(d<today||m[0].includes('следующ')?plus(d,7):d,text.slice(m.index,m.index+m[0].length));
  }else if(m=q.match(/(?:^|\s)(?:на\s+)?(\d{1,2})(?:[./](\d{1,2})(?:[./](\d{4}))?|\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)(?:\s+(\d{4}))?)(?=$|[ ,!?])/u)){
    const end='-'+pad(m[2]?+m[2]:months.indexOf(m[4])+1)+'-'+pad(+m[1]);
    const year=m[3]||m[5];
    let y=year||today.slice(0,4);
    if(!year&&y+end<today)y=Number(y)+1;
    mark(y+end,text.slice(m.index,m.index+m[0].length));
  }
  return {date,text:source.trim(),explicit,invalid};
}
function parseWhen(text,anchor,today,now) {
  let {date,text:phrase,explicit,invalid}=extractDate(text,anchor,today);
  let time='';
  phrase=phrase.replace(/(?:^|\s)через\s+(?:(\d{1,3})\s*)?(час(?:а|ов)?|мин(?:уты|уту|ут|\.)?)(?=$|[ ,!?])/iu,(_,n,unit)=>{
    const mins=now+(Number(n)||1)*(/час/i.test(unit)?60:1);
    if(!explicit)date=plus(today,Math.floor(mins/1440));
    explicit=true;time=toClock(mins%1440);return ' ';
  });
  phrase=phrase.replace(/(?:^|\s)(?:(?:на|в|к)\s+([01]?\d|2[0-3])(?:[:.]([0-5]\d))?(?:\s+час(?:а|ов)?)?|([01]?\d|2[0-3]):([0-5]\d))(?=$|[ ,!?])/iu,(_,hr,min,h2,m2)=>{
    let h=Number(hr??h2);
    if(h>0&&h<12&&/вечера|вечером|дня/i.test(phrase))h+=12;
    time=pad(h)+':'+(min||m2||'00');return ' ';
  });
  if(time)phrase=phrase.replace(/(?:^|\s)(?:утра|вечера|вечером|утром|дня)(?=$|\s)/iu,' ');
  if(/(?:^|\s)\d{1,2}:\d{2}/.test(phrase))invalid=true;
  return {date,time,explicit,invalid,text:phrase.replace(/\s+/g,' ').replace(/^[\s,.–—:-]+|[\s,.!?]+$/g,'')};
}
function cleanLabel(text) {
  return cap(text.replace(/^(?:задачу|задача|дело|мне|в план|в список|в расписание|про|что нужно|пожалуйста)[,:]?\s+/iu,'').replace(/^(?:задачу|про|мне)\s+/iu,'').trim());
}
function words(text) {
  return fold(text).replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(/\s+/u)
    .filter(w=>!['задачу','задача','пожалуйста','на','в','с','дело','как','готово','выполнено','мне','готовой','выполненной','готовым','из','плана','расписания','привычку','это','и','у','я','уже'].includes(w))
    .map(w=>w.length<4?w:w.replace(/(?:ами|ями|его|ого|ая|ое|ой|ий|ую|ые|ие|ов|ем|ом|ам|ах|ям|[аеёиоуыюяь])$/u,''));
}
function taskMatches(s,query,from,context) {
  if(/^(его|ее|её|эту|ней|их|то же|последн[юя]ю|это|это дело|эту задачу)$/iu.test(query.trim())&&context?.taskId)return s.tasks.filter(t=>t.id===context.taskId);
  const list=words(query);
  if(!list.length)return [];
  const scored=s.tasks.map(t=>{
    const labels=words(t.title);
    let score=list.filter(w=>labels.some(n=>n===w||w.length>=4&&n.startsWith(w))).length/list.length;
    if(fold(t.title)===fold(query)||labels.join(' ')===list.join(' '))score+=.5;
    return {t,score};
  }).filter(x=>x.score>=.74).sort((a,b)=>b.score-a.score||Number(b.t.date===from)-Number(a.t.date===from)||Number(a.t.done)-Number(b.t.done)||a.t.date.localeCompare(b.t.date));
  if(!scored.length)return [];
  return scored.filter(x=>x.score===scored[0].score).map(x=>x.t).slice(0,7);
}
export function freeTimes(tasks,start,end,duration=30) {
  const spans=tasks.filter(t=>!t.done&&t.time).map(t=>{
    const at=timeMinutes(t.time);
    const m=(t.note||'').match(/(\d{1,3})\s*(?:мин|минут)/iu);
    return [at,at+(m?+m[1]:60),!m];
  }).sort((a,b)=>a[0]-b[0]);
  const gaps=[];
  let pos=start,assumed=false;
  for(const [a,b,guess] of spans){
    if(b<=start||a>=end)continue;
    if(guess)assumed=true;
    if(a-pos>=duration)gaps.push([pos,a]);
    pos=Math.max(pos,b);
  }
  if(end-pos>=duration)gaps.push([pos,end]);
  return {gaps,assumed};
}
const dayAction=(date,label='Открыть план')=>({type:'go',page:'today',date,label});
const taskAction=(t,label=t.title)=>({type:'task',taskId:t.id,label});
const listLines=list=>list.slice(0,10).map(t=>(t.done?'✓ ':'• ')+(t.time?t.time+'  ':'')+t.title).join('\n')+(list.length>10?'\nИ ещё '+(list.length-10):'');
export function answer(s,request,anchor,today=dayKey(),now=new Date().getHours()*60+new Date().getMinutes()){
  const ask=request.trim(), q=fold(ask),ctx=s.chat.at(-1)?.context||{};
  const a=parseWhen(ask,anchor,today,now);
  let d=a.date;
  if(!a.explicit&&/^(а |и |там |тогда|туда|что еще|что дальше|свободно|когда еще)/u.test(q)&&validDate(ctx.date)) d=ctx.date;
  if(/^(а |и )/u.test(q)&&a.explicit&&ctx.intent==='free'&&/^(а|и|а утром|а вечером|а днем|и утром|и вечером)$/u.test(fold(a.text)))a.followFree=true;
  const result=(reply,actions=[],extra={})=>({ask,reply,actions,context:{date:d,...extra}});
  const go=dayAction(d);
  if(a.invalid||!validDate(d))return result('Не получилось разобрать дату или время. Попробуйте «завтра в 09:30» или «25 декабря в 18:00».');
  const state=stats(s,d),name=s.prefs.name?', '+s.prefs.name:'';
  if(/^(привет|здравствуй|доброе утро|добрый (день|вечер)|хай|здарова|ку)[.!\s]*$/u.test(q)){
    const left=state.tasks.length-state.done;
    return result('Привет'+name+'! '+(left?'На '+fmt(d)+' осталось '+countWith(left,UNITS.plan)+'. Давайте выберем, с чего начать.':'План на '+fmt(d)+' свободен. Могу подобрать время или записать новое дело.'),[go,{type:'new',date:d,label:'Новая задача'}]);
  }
  if(/(?:что ты умеешь|как пользоваться|помощь|команды|кто ты|что умеешь)/u.test(q)){
    return result('Я работаю с вашим локальным планером. Вот несколько примеров.\n\n• Завтра в 9:30 созвон\n• Когда я свободен в пятницу?\n• Перенеси йогу на субботу в 15:00\n• Отметь йогу как выполненную\n• Что осталось на этой неделе?\n• Запиши идею сделать фотокнигу\n• Сколько шагов осталось до цели?');
  }
  if(/^(?:спасибо|благодарю|ок|хорошо)[!.\s]*$/u.test(q))return result('Пожалуйста! Если понадобится, покажу план или найду свободное время.',[go]);
  const memo=ask.match(/^(?:(?:добавь|запиши|сохрани|создай|новая)\s+)?(иде[яю]|цель|заметк[уа]|привычк[ау])(?:\s+|:\s*)(.+)$/iu);
  if(memo){
    const kind=fold(memo[1]),type=kind.startsWith('иде')?'idea':kind.startsWith('замет')?'note':kind.startsWith('прив')?'habit':'goal';
    const title=cap(memo[2].trim());
    if(type==='note'){const note=[s.days[d]?.note,title].filter(Boolean).join('\n');if(note.length>30000)return result('В заметке мало места. Откройте дневник и сократите текст.',[{type:'go',page:'diary',date:d,label:'В дневник'}]);(s.days[d]??={}).note=note}
    else if(title.length<=180) {
      const base={id:uid(),title,note:''};
      if(type==='habit')s.habits.unshift({...base,start:d,icon:0,time:''});
      if(type==='idea')s.ideas.unshift(base);
      if(type==='goal')s.goals.unshift({...base,steps:[],done:false});
    }else return result('Название длиннее 180 знаков. Сократите его и попробуйте ещё раз.');
    const page={note:'diary',idea:'ideas',goal:'goals',habit:'trackers'}[type];
    return result('Сохранено в разделе «'+{idea:'Идеи',goal:'Цели',note:'Дневник',habit:'Трекеры'}[type]+'».',[{type:'go',page,date:d,label:'Открыть'}]);
  }
  const edit=q.match(/^(?:пожалуйста,? )?(перенеси|перенести|переставь|передвинь|сдвинь|измени|отметь|заверши|закрой|выполни|удали|убери|отмени)\s+/u);
  if(edit) {
    const changeTime=/^перен|перестав|передвин|сдвин/.test(edit[1]);
    const done=/отметь|заверши|закрой|выполни/.test(edit[1]);
    const query=fold(a.text).replace(edit[0],'').replace(/(?:как\s+)?(?:выполнен[а-я]*|готов[а-я]*)$/u,'').trim();
    const matches=taskMatches(s,query,anchor,ctx);
    if(!matches.length)return result('Не нашёл подходящую задачу. Укажите её название из плана.',[dayAction(anchor)]);
    const targets=matches.map(t=>{
      const action=taskAction(t,shortDate(t.date)+(t.time?' · '+t.time:'')+' · '+t.title);
      if(changeTime&&a.explicit)action.date=d;
      if(changeTime&&a.time)action.time=a.time;
      if(done)action.done=true;
      return action;
    });
    if(matches.length>1)return result('Нашёл несколько задач. Выберите нужную, затем проверьте изменения и нажмите «Сохранить».',targets);
    const t=matches[0];
    return result(changeTime?'Перенести «'+t.title+'» на '+fmt(targets[0].date||t.date)+((a.time||t.time)?' в '+(a.time||t.time):'')+'? Проверьте дату и сохраните.':done?'Отметить «'+t.title+'» выполненной?':'Откройте задачу, чтобы изменить её или подтвердить удаление.',[{...targets[0],label:changeTime?'Проверить перенос':done?'Подтвердить в задаче':'Открыть задачу'}],{taskId:t.id});
  }
  const add=/^(?:добавь|добавить|запиши|записать|напомни|запланируй|создай|поставь|нужно|надо|хочу|запланировать|внеси|задача|дело)(?:[\s,:]|$)/u.test(q);
  if(add||a.time&&!/[?]|^что|^где|^когда|свобод|занят|есть ли/u.test(q)) {
    const title=cleanLabel(a.text.replace(/^(?:добавь|добавить|запиши|записать|напомни|запланируй|создай|поставь|нужно|надо|хочу|запланировать|внеси|задача|дело)[,:\s]*/iu,''));
    if(!title||title.length>180)return result('Напишите короткое название дела или откройте форму.',[{type:'new',date:d,time:a.time,label:'Новая задача'}]);
    const same=state.tasks.find(t=>fold(t.title)===fold(title)&&t.time===a.time);
    if(same)return result('Такая задача уже есть в плане на '+fmt(d)+'.',[taskAction(same,'Изменить задачу'),go],{taskId:same.id});
    const conflict=state.tasks.find(t=>!t.done&&a.time&&t.time===a.time);
    if(conflict)return result('На '+a.time+' уже запланировано «'+conflict.title+'». Выберите другое время или подтвердите добавление в форме.',[{type:'new',date:d,time:a.time,title,label:'Проверить время'},go]);
    const task=makeTask(title,d,a.time);
    s.tasks.push(task);
    return result('В плане на '+fmt(d)+(a.time?' в '+a.time:'')+' — «'+task.title+'».',[go,taskAction(task,'Изменить')],{taskId:task.id,intent:'new'});
  }
  if(/свобод|окно|втисну|сколько времени|когда (могу|можно)|найди время|в какое время|занят/.test(q)||a.followFree){
    const part=getPeriod(q);
    const period=part==='all'&&a.followFree?ctx.period||'all':part;
    const [from,to,title]=periods[period]||periods.all;
    const requested=q.match(/(?:на|хотя бы)\s+(\d+)\s*(мин|час)/u);
    const min=requested?Number(requested[1])*(requested[2]==='час'?60:1):30;
    const lo=Math.max(from*60,d===today?Math.ceil(now/5)*5:0);
    const {gaps,assumed}=freeTimes(state.tasks,lo,to*60,min);
    const info=dayLabel(d)+(title?' · '+title:'');
    return result(info+'. '+(gaps.length?'Свободные промежутки по плану\n'+gaps.map(([a,b])=>'• '+toClock(a)+' – '+toClock(b)).join('\n'):'Нет свободных промежутков от '+min+' мин в выбранное время.')+(assumed?'\n\nНа дела без указанной длительности я отвёл по часу.':'')+(state.tasks.some(t=>!t.time&&!t.done)?'\nЗадачи без времени не занимают интервал.':''),[...gaps.slice(0,3).map(([a])=>({type:'new',date:d,time:toClock(a),label:'+ в '+toClock(a)})),go],{intent:'free',period});
  }
  if(/недел/.test(q)){
    const ref=plus(d,q.includes('следующ')?7:/прошл|предыду/.test(q)?-7:0);
    const w=weekStats(s,ref),target={type:'go',date:ref,page:'week',label:'Открыть неделю'};
    if(/остал|незаверш|оставш|вперед|не сделал|не успе/.test(q)) {
      const pending=w.days.map((day,i)=>({day,list:w.all[i].tasks.filter(t=>!t.done)})).filter(x=>x.list.length);
      const n=w.count-w.done;
      return result(n?'Осталось '+countWith(n,UNITS.plan)+' за неделю.\n\n'+pending.map(x=>dayLabel(x.day)+'\n'+listLines(x.list)).join('\n\n'):'На эту неделю незавершённых дел нет.',[target]);
    }
    return result(respond(s,'Как прошла неделя?',ref,today),[target]);
  }
  const amount=q.match(/(\d[\d ]*)\s*(шаг|страниц|минут)/u);
  if(amount&&!q.includes('?')&&!/сколько/.test(q)){
    const kind={шаг:'steps',страниц:'pages',минут:'minutes'}[amount[2]];
    const value=Number(amount[1].replaceAll(' ',''));
    if(value<={steps:999999,pages:9999,minutes:1440}[kind])return result('Записать '+countWith(value,UNITS[kind])+' за '+fmt(d)+'?',[{type:'metric',date:d,kind,value,label:'Проверить запись'}]);
  }
  if(/шаг|страниц|чте[нм]|прочитал|тренир|спорт|привыч/.test(q)){
    const action={type:'go',page:'trackers',date:d,label:'К трекерам'};
    if(/привыч/.test(q))return result('Привычки · '+fmt(d)+'\n'+(state.habits.map(r=>(marked(s,d,r.id)?'✓ ':'○ ')+r.title).join('\n')||'Пока нет привычек.'),[action]);
    if(/тренир|спорт/.test(q))return result(fmt(d)+' в спорте отмечено '+(state.entry.minutes||0)+' мин. За неделю активных дней — '+weekStats(s,d).workouts+' из '+s.prefs.workouts+'.',[action]);
    const key=q.includes('шаг')?'steps':'pages',n=state.entry[key]||0,goal=s.prefs[key];
    return result(fmt(d)+' — '+n+' из '+countWith(goal,UNITS[key])+' ('+percent(n,goal)+'%). '+(n>=goal?'Цель достигнута!':'До цели '+countWith(goal-n,UNITS[key])+'.'),[action]);
  }
  if(/цел[ьи]|иде[ияю]|колес|баланс/.test(q)){
    const key=q.includes('иде')?'ideas':'goals',list=s[key].filter(v=>!v.done);
    return result(list.length?list.slice(0,10).map(t=>'• '+t.title).join('\n'):'Этот список пока пуст.',[{type:'go',page:key,label:key==='goals'?'К целям':'К идеям'}]);
  }
  if(/дальше|следующ|с чего|сначала|ближайш|чем занять|сейчас|посоветуй/.test(q)) {
    const list=state.tasks.filter(t=>!t.done);
    const t=list.find(t=>t.time&&(d!==today||timeMinutes(t.time)>=now))||list.find(t=>!t.time)||list[0];
    if(!t)return result('На '+fmt(d)+' не осталось открытых задач. Можно отдохнуть или сделать запись о дне.',[go,{type:'go',page:'diary',date:d,label:'В дневник'}]);
    return result((t.time&&d===today&&timeMinutes(t.time)<now?'Из незакрытых дел осталось':'Можно начать с задачи')+' «'+t.title+'»'+(t.time?' · '+t.time:'')+'.'+(t.note?'\n'+t.note:''),[taskAction(t,'Открыть задачу'),go],{taskId:t.id});
  }
  if(a.explicit||/дел[ао]?|план|задач|расписан|утром|вечером|днем|остал|готово|выполн/.test(q)){
    const [low,high,when]=periods[getPeriod(q)];
    const filtered=state.tasks.filter(t=>(!when||t.time&&timeMinutes(t.time)>=low*60&&timeMinutes(t.time)<high*60)&&(!/остал|не сделан/.test(q)||!t.done));
    return result(dayLabel(d)+(when?' · '+when:'')+'. '+(filtered.length?'За день выполнено '+state.done+' из '+state.tasks.length+'.\n'+listLines(filtered):'Задач по этому запросу нет.'),[go,{type:'new',date:d,label:'Добавить задачу'}],{intent:'plan'});
  }
  const matches=taskMatches(s,q,d,ctx);
  if(matches.length)return result('В плане есть совпадения.',matches.map(t=>taskAction(t,shortDate(t.date)+' · '+t.title)));
  return result('Я помогаю с планом, трекерами и заметками. Не понял, что сделать с этим текстом. Записать его как задачу?',[{type:'new',date:d,title:ask.slice(0,180),label:'Проверить задачу'},go]);
}
