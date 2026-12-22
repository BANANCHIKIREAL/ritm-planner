import test from 'node:test';
import assert from 'node:assert/strict';
import {THEMES,empty,examples,validState,readBackup,removeExamples,dayKey,weekOf,plus,validDate,validTime,makeTask,moveBy,groupAt,percent,parseQuick,respond,duration,finishTimer,stats,weekStats,streak,challengeStats,toggleRoutine,marked,updateEntry,active,daysText} from '../src/core.mjs';

const date='2026-12-22';
test('Примеры за 22 декабря и все пять тем проходят проверку формата',()=>{
  const s=examples(date);
  assert.deepEqual(stats(s,date).ratios,[43,72,67]);
  assert.equal(streak(s,date),12);
  assert.equal(Object.keys(THEMES).length,5);
  assert.equal(s.theme,'navy');
  for(const theme of Object.keys(THEMES)) {
    s.theme=theme;
    assert.deepEqual(readBackup(JSON.parse(JSON.stringify(s))),s);
  }
  assert.doesNotMatch(JSON.stringify(s),/стакан|витамин|drinks|vitamins|glasses/i);
});
test('Локальный календарь, переход через год и високосный день',()=>{
  assert.equal(dayKey(new Date(2026,11,31,23,50)),'2026-12-31');
  assert.equal(plus('2026-12-31'),'2027-01-01');
  assert.equal(plus('2024-03-01',-1),'2024-02-29');
  assert.deepEqual(weekOf('2027-01-03'),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
  assert.equal(validDate('2027-02-29'),false);
  assert.equal(validTime('24:00'),false);
  assert.equal(validTime('00:00'),true);
});
test('Сортировка, границы групп и отсутствие времени',()=>{
  const s=empty();
  s.tasks=['','12:00','11:59','18:00','00:00','17:59'].map(t=>makeTask('Тест',date,t));
  const times=stats(s,date).tasks.map(t=>t.time);
  assert.deepEqual(times,['00:00','11:59','12:00','17:59','18:00','']);
  assert.deepEqual(times.map(groupAt),[0,0,1,1,2,3]);
  assert.deepEqual(stats(s,plus(date)).ratios,[0,0,0]);
});
test('Сдвиг вперёд и назад меняет дату ровно на полночь',()=>{
  const t=makeTask('Прогулка','2026-12-31','23:40');
  const moved=moveBy(t,20);
  assert.equal(moved.time,'00:00');
  assert.equal(moved.date,'2027-01-01');
  assert.equal(moveBy(moved,-20).time,t.time);
  assert.equal(moveBy(moved,-20).date,t.date);
  assert.equal(moveBy(moved,1440).time,'00:00');
});
test('Быстрый ввод разбирает дату и часы без изменения исходного названия',()=>{
  for(const [text,title,d,time] of [
    ['Завтра в 9 йога','Йога',plus(date),'09:00'],
    ['на послезавтра в 09:30 Концерт','Концерт',plus(date,2),'09:30'],
    ['Купить вещи','Купить вещи',plus(date,-2),''],
    ['проект 17:30','Проект',plus(date,-2),'17:30'],
    ['запиши на сегодня, к 18:00 проверку 2','Проверку 2',date,'18:00'],
    ['Встреча сегодня в 00:00','Встреча',date,'00:00'],
    ['Второй завтрак','Второй завтрак',plus(date,-2),'']
  ]) assert.deepEqual(parseQuick(text,plus(date,-2),date),{title,date:d,time});
});
test('Чат создаёт задачу одной командой и затем показывает её',()=>{
  const s=empty();
  assert.match(respond(s,'Добавь завтра в 19:00 прогулку',date,date),/19:00/);
  assert.match(respond(s,'План на завтра',date,date),/Прогулку/);
  assert.match(respond(s,'Сколько шагов?',date,date),/10000/);
  assert.match(respond(s,'Как прошла неделя?',date,date),/0 из 1/);
  assert.equal(s.tasks.length,1);
});
test('Выполнение, перенос и удаление пересчитывают день и неделю',()=>{
  const s=empty();
  s.tasks.push(makeTask('А',date,'10:30'),makeTask('Б',date));
  s.tasks[0].done=true;
  assert.equal(stats(s,date).ratios[0],50);
  s.tasks[1].date=plus(date);
  assert.equal(stats(s,date).ratios[0],100);
  assert.equal(stats(s,plus(date)).ratios[0],0);
  assert.equal(weekStats(s,date).ratio,50);
  s.tasks.splice(0,1);
  assert.equal(weekStats(s,date).ratio,0);
  assert.equal(streak(s,date),0);
});
test('Прогресс различает почти готовую и выполненную цель',()=>{
  assert.equal(percent(3,7),43);
  assert.equal(percent(9999,10000),99);
  assert.equal(percent(10000,10000),100);
  assert.equal(percent(20000,10000),100);
  assert.equal(percent(0,0),0);
});
test('История привычек не пропадает после архивации',()=>{
  const s=empty(),h={id:'h1',title:'Книга',icon:1,start:date,time:''};
  s.habits.push(h);
  toggleRoutine(s,'habits',h.id,plus(date,-1));
  assert.equal(marked(s,plus(date,-1),h.id),false);
  toggleRoutine(s,'habits',h.id,date);
  toggleRoutine(s,'habits',h.id,plus(date));
  assert.equal(streak(s,plus(date),h),2);
  h.end=plus(date,2);
  assert.equal(active(h,plus(date,2)),false);
  assert.equal(stats(s,date).ratios[2],100);
  assert.equal(stats(s,h.end).habits.length,0);
  assert.equal(validState(s),true);
});
test('Удаление примеров сохраняет собственные записи и изменённые показатели',()=>{
  const s=examples(date);
  const edited=s.tasks[1];
  edited.title='Мой завтрак';
  edited.sample=false;
  s.tasks.push(makeTask('Свой план',date));
  updateEntry(s,date,{note:'Текст',steps:9450});
  toggleRoutine(s,'habits',s.habits[2].id,date);
  removeExamples(s);
  assert.equal(s.tasks.length,2);
  assert.deepEqual(s.tasks.map(t=>t.title),['Мой завтрак','Свой план']);
  assert.equal(s.days[date].note,'Текст');
  assert.equal(s.days[date].steps,9450);
  assert.equal(s.days[date].pages,undefined);
  assert.equal(s.habits.length,1);
  assert.deepEqual(stats(s,date).ratios,[50,95,100]);
  assert.equal(validState(s),true);
  const fresh=examples(date);removeExamples(fresh);assert.deepEqual(fresh,empty());
});
test('Сон через полночь и обратный отсчёт, зачисляемый один раз',()=>{
  assert.equal(duration('23:35','07:55'),500);
  assert.equal(duration('01:00','08:00'),420);
  const s=empty();
  s.timer={date,remaining:600000,until:1000000};
  updateEntry(s,date,{minutes:30});
  assert.equal(finishTimer(s,999999),false);
  assert.equal(finishTimer(s,1000000),true);
  assert.equal(finishTimer(s,1100000),false);
  assert.equal(s.days[date].minutes,40);
  assert.equal(s.timer,null);
});
test('Челленджи используют записи трекеров и дают медали за достижения',()=>{
  const s=empty(),c={kind:'pages',start:date,length:5,target:30};
  updateEntry(s,date,{pages:29});
  assert.equal(challengeStats(s,c)[0].met,false);
  updateEntry(s,date,{pages:30,steps:10001});
  assert.equal(challengeStats(s,c)[0].met,true);
  assert.equal(weekStats(s,date).achievements.filter(a=>a[2]).length,2);
  assert.deepEqual([1,2,5,11,21,111].map(daysText),['день','дня','дней','дней','день','дней']);
});
test('Импорт старых задач и отказ при повреждённом JSON',()=>{
  const s=readBackup({tasks:[{title:'Задача',date,time:'09:45:00',done:true}],theme:'teal'});
  assert.equal(s.tasks[0].time,'09:45');
  assert.equal(s.theme,'teal');
  for(const fn of [
    x=>{x.tasks[0].date='2026-04-31'},x=>x.tasks.push(x.tasks[0]),x=>{x.prefs.pages=-2},
    x=>{x.theme='bad'},x=>{x.days[date]={steps:9999999}},x=>{x.chat=[{reply:null}]}
  ]) {const next=structuredClone(s);fn(next);assert.equal(validState(next),false);assert.throws(()=>readBackup(next))}
});
