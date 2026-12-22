import React,{useState} from 'react';
import {ArrowDown,ArrowUp,CalendarPlus,Check,Footprints,LayoutGrid,Plus,RotateCcw,Sparkles,Star as Glyph} from 'lucide-react';
import {Button,Field,IconButton,Segments,Star,usePlanner} from './ui.jsx';
import {DEFAULT_CARDS,DEFAULT_LOOK,readLook} from './layout.mjs';

export function Customize(){
  const {s,change,notify,close}=usePlanner();
  const [draft,set]=useState(()=>readLook(s));
  const update=patch=>set({...draft,...patch});
  function move(i,j){
    const cards=draft.cards.slice();
    [cards[i],cards[j]]=[cards[j],cards[i]];
    update({cards});
  }
  function card(id,patch){update({cards:draft.cards.map(c=>c.id===id?{...c,...patch}:c)})}
  const reset=()=>set(readLook({}));
  return <form className="stack customize" onSubmit={e=>{
    e.preventDefault();
    if(draft.dayStart>=draft.eveningStart)return;
    change(data=>{data.look=draft});
    notify('Оформление сохранено');close();
  }}>
    <div className="form-grid">
      <Field label="Начало дня"><input type="time" required value={draft.dayStart} onChange={e=>update({dayStart:e.target.value})}/></Field>
      <Field label="Начало вечера"><input type="time" required value={draft.eveningStart} onChange={e=>update({eveningStart:e.target.value})}/></Field>
      <Field label="Растяжка · минуты"><input type="number" required min="1" max="60" value={draft.timer} onChange={e=>update({timer:+e.target.value})}/></Field>
      <Field label="Анимация"><select value={draft.animation} onChange={e=>update({animation:e.target.value})}><option value="calm">Спокойная</option><option value="normal">Обычная</option><option value="bright">Выразительная</option></select></Field>
    </div>
    {draft.dayStart>=draft.eveningStart&&<small className="warning">Вечер должен начинаться позже дня.</small>}
    <h3>Кольца</h3>
    {draft.rings.map((r,i)=><div className="row ring-setting" key={i}>
      <select aria-label={'Показатель кольца '+(i+1)} value={r.metric} onChange={e=>{const rings=draft.rings.map(x=>({...x}));const j=rings.findIndex(x=>x.metric===e.target.value);if(j>=0)rings[j].metric=r.metric;rings[i].metric=e.target.value;update({rings})}}>
        {Object.entries({plan:'План',steps:'Шаги',habits:'Привычки',pages:'Чтение',sport:'Спорт',sleep:'Сон'}).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select>
      <input type="color" aria-label={'Цвет кольца '+(i+1)} value={r.color||['#82baff','#55c9ff','#c096ff'][i]} onChange={e=>update({rings:draft.rings.map((x,j)=>j===i?{...x,color:e.target.value}:x)})}/>
    </div>)}
    <h3>Карточки на главной</h3>
    <div className="custom-cards">{draft.cards.map((c,i)=><div key={c.id} className="row">
      <input type="checkbox" checked={c.visible} aria-label={'Показывать '+DEFAULT_CARDS[c.id]} onChange={e=>card(c.id,{visible:e.target.checked})}/>
      <input aria-label={'Название · '+DEFAULT_CARDS[c.id]} maxLength={46} value={c.title} placeholder={DEFAULT_CARDS[c.id]} onChange={e=>card(c.id,{title:e.target.value})}/>
      <IconButton kind="bare" icon={ArrowUp} label={'Выше · '+DEFAULT_CARDS[c.id]} disabled={!i} onClick={()=>move(i,i-1)}/>
      <IconButton kind="bare" icon={ArrowDown} label={'Ниже · '+DEFAULT_CARDS[c.id]} disabled={i===draft.cards.length-1} onClick={()=>move(i,i+1)}/>
    </div>)}</div>
    <div className="between wrap"><Button icon={RotateCcw} onClick={reset}>Сбросить настройки</Button><Button kind="primary" type="submit" icon={Check} disabled={draft.dayStart>=draft.eveningStart}>Сохранить</Button></div>
  </form>;
}

const guide=[
  {title:'Добро пожаловать в Ритм',text:'Начните с одного дела на сегодня. Можно указать время или оставить задачу без привязки к часу.',Icon:CalendarPlus},
  {title:'Отмечайте, что сделано',text:'Галочка рядом с делом обновит прогресс в кольце. Нажмите на кольцо, чтобы увидеть детали.',Icon:Check},
  {title:'Соберите планер под себя',text:'В профиле можно сменить тему, настроить карточки и показатели. В «Целях» можно создать своё колесо баланса.',Icon:LayoutGrid},
];
export function Guide(){
  const {change,open,close,go}=usePlanner();
  const [index,set]=useState(0);
  const {title,text,Icon}=guide[index];
  function finish(add){change(s=>{s.guideDone=true});go('today');if(add)open('task');else close()}
  return <div className="stack guide">
    <div className="guide-symbol"><Icon size={35}/><Star size={16}/></div>
    <h3>{title}</h3><p>{text}</p>
    <div className="guide-steps" aria-label={'Шаг '+(index+1)+' из '+guide.length}>
      {guide.map((_,i)=><button type="button" key={i} aria-label={'Шаг '+(i+1)} aria-pressed={i===index} onClick={()=>set(i)}/>)}
    </div>
    <div className="between wrap">
      <Button kind="bare" onClick={()=>finish(false)}>{index===guide.length-1?'Открыть планер':'Пропустить'}</Button>
      {index<guide.length-1?<Button kind="primary" onClick={()=>set(index+1)}>Дальше</Button>:<Button kind="primary" icon={Plus} onClick={()=>finish(true)}>Первая задача</Button>}
    </div>
  </div>;
}
