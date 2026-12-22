import React,{useId,useState,useRef,useEffect} from 'react';
import {Activity,Archive,BookOpen,BriefcaseBusiness,Check,ChevronDown,ChevronLeft,ChevronRight,CirclePlus,CloudMoon,Coffee,Compass,Feather,Flower2,GraduationCap,Heart,HeartPulse,House,Landmark,Music2,Orbit,Palette,Pencil,Plus,SlidersHorizontal,Sparkles,Star as StarIcon,Sun,Trash2,Wallet,X} from 'lucide-react';
import {Card,CardHead,IconButton,Button,Field,Star,Trail,usePlanner} from './ui.jsx';
import {TONES,BASE,wheels,getWheel,setWheel,setRatings,changeMonth} from './wheels.mjs';
import {cap,fmt,uid,validDate} from './core.mjs';
import {useTween} from './motion.jsx';
const icons=[HeartPulse,CloudMoon,Wallet,Heart,House,BriefcaseBusiness,GraduationCap,Palette,Music2,Compass,Flower2,StarIcon];
const ideas=['Прогуляться в парке','Запланировать вечер отдыха','Подвести итоги расходов','Связаться с близкими','Разобрать вещи дома','Выбрать рабочий приоритет','Посмотреть урок','Выделить время на творчество'];
const dateLabel=m=>cap(fmt(m+'-01',{month:'long',year:'numeric'}).replace(' г.',''));
const pt=(deg,r)=>[Math.sin(deg*Math.PI/180)*r,-Math.cos(deg*Math.PI/180)*r];
const xy=(deg,r)=>pt(deg,r).map(v=>v.toFixed(2)).join(' ');
function sector(width,inner,outer,round=5) {
  const c=Math.min(round,(outer-inner)*.42),a=width/2-1.7;
  const u=a-c/inner*57.296,v=a-c/outer*57.296;
  return 'M'+xy(-a,inner+c)+' L'+xy(-a,outer-c)+' Q'+xy(-a,outer)+' '+xy(-v,outer)+' A'+outer+' '+outer+' 0 0 1 '+xy(v,outer)+' Q'+xy(a,outer)+' '+xy(a,outer-c)+' L'+xy(a,inner+c)+' Q'+xy(a,inner)+' '+xy(u,inner)+' A'+inner+' '+inner+' 0 0 0 '+xy(-u,inner)+' Q'+xy(-a,inner)+' '+xy(-a,inner+c)+'Z';
}
function arc(a,r) {return 'M'+xy(-a,r)+' A'+r+' '+r+' 0 0 1 '+xy(a,r)}
export function Wheel({model,active=-1,focus,onPick,mini=false,edit=false}) {
  const {motion}=usePlanner();
  const id='bl'+useId().replace(/[^a-z0-9]/gi,'');
  const values=useTween(model.values,motion,edit?320:680,42);
  const n=values.length, w=360/n;
  const selected=active>=0?model.items[active]:null;
  const readout=selected&&!edit?(model.values[active]||'—'):model.avg;
  return <div className={'orbit-wheel '+(mini?'mini-wheel':'')} style={{'--highlight':selected?.color||'var(--accent)'}}>
    <svg viewBox={mini?'-150 -150 300 300':'-179 -179 358 358'} aria-label={model.name} role={onPick?'group':'img'} onMouseLeave={()=>focus?.(-1)}>
      <defs>
        <radialGradient id={id+'gem'} cx=".35" cy=".16" r=".88"><stop stopColor="var(--highlight)" stopOpacity=".42"/><stop offset=".57" stopColor="var(--card-top)" stopOpacity=".89"/><stop offset="1" stopColor="var(--night)" stopOpacity=".86"/></radialGradient>
        <linearGradient id={id+'sheen'} x1="0" y1="0" x2=".1" y2="1"><stop stopColor="#fff" stopOpacity=".43"/><stop offset=".32" stopColor="#fff" stopOpacity=".04"/><stop offset="1" stopColor="#232160" stopOpacity=".35"/></linearGradient>
        {model.items.map((item,i)=><linearGradient key={item.id} id={id+i} x1=".92" y1=".12" x2=".1" y2="1">
          <stop stopColor={item.color}/><stop offset=".59" stopColor={item.color} stopOpacity=".84"/><stop offset="1" stopColor={model.items[(i+1)%n].color} stopOpacity=".58"/>
        </linearGradient>)}
      </defs>
      <circle r="139" className="orbit-rail" strokeWidth="1.1" fill="none"/>
      {!mini&&<g className="spark-orbit" fill="#fff">
        <circle r="2.4" cy="-139"/><circle r="1.5" cy="139" opacity=".85"/>
        <path d="M-4 -139L-22 -137" stroke="#fff" strokeLinecap="round" strokeDasharray="1.5 4" strokeOpacity=".6"/>
      </g>}
      {model.items.map((item,i)=>{
        const r=62+7.35*(values[i]||0), a=i*w, [ix,iy]=pt(a,159),Icon=icons[item.icon];
        const interactive=onPick?{role:'button',tabIndex:0,'aria-label':item.label+' · '+(model.values[i]||0)+' из 10',onMouseEnter:()=>focus?.(i),onFocus:()=>focus?.(i),onBlur:()=>focus?.(-1),onClick:()=>onPick(i),onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onPick(i)}}}:{};
        return <g key={item.id} {...interactive} className={'orbit-slice '+(active===i?'chosen':'')} style={{'--hue':item.color}}>
          <g transform={'rotate('+a+')'}>
            <path d={sector(w,58,135.5,8)} className="slice-empty" fill={item.color} stroke={item.color} strokeWidth=".8"/>
            {[2,4,6,8].map(v=><path key={v} d={arc(w/2-2.7,62+7.35*v)} stroke={item.color} strokeWidth=".9" opacity=".21" fill="none"/>)}
            {r>62&&<>
              <path className="slice-blur" d={sector(w,58,r,7)} fill={item.color}/>
              <path className="slice-fill" d={sector(w,58,r,7)} fill={'url(#'+id+i+')'} stroke={item.color} strokeWidth=".8"/>
              <path d={sector(w,58,r,7)} fill={'url(#'+id+'sheen)'}/>
              <path d={arc(w/2-6,r-2)} stroke="#fff" strokeOpacity=".56" strokeWidth="1.65" strokeLinecap="round" fill="none"/>
            </>}
            <path d={sector(w,55,141,2)} fill="transparent"/>
          </g>
          {!mini&&<g transform={'translate('+ix+' '+iy+')'}>
            <circle className="orbit-icon-bg" fill={item.color} r="15.5"/>
            <Icon x="-9" y="-9" width="18" height="18" stroke={item.color} strokeWidth={2.1}/>
          </g>}
        </g>;
      })}
      <g className="wheel-center">
        <circle r="52" fill={'url(#'+id+'gem)'} stroke="var(--highlight)" strokeOpacity=".64" strokeWidth="1.1"/>
        <path d={arc(48,49)} stroke="#fff" strokeOpacity=".54" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
        <path d="M0 -40 Q1 -33 8 -32 Q1 -31 0 -24 Q-1 -31 -8 -32 Q-1 -33 0 -40" fill="var(--highlight)"/>
        <text textAnchor="middle" y={mini?14:10} fontWeight="780" fontSize={mini?41:33} fill="#fff" letterSpacing="-1.4">{readout}</text>
        {!mini&&<text textAnchor="middle" y="30" fontSize="13.3" fontWeight="650" fill="var(--light)">из 10</text>}
      </g>
    </svg>
  </div>;
}
function Priorities({m}){
  const {open}=usePlanner();
  const i=m.weak;
  return i<0?<button className="wheel-prompt" onClick={()=>open('balance',{id:m.id,month:m.month})}><Star size={16}/><span>Оценено сфер · {m.filled} из {m.items.length}</span><span>Продолжить</span><ChevronRight size={14}/></button>:
    <button className="wheel-prompt" onClick={()=>open('task',{title:m.id==='base'?ideas[i]:'Уделить время · '+m.items[i].label,note:m.name+' · '+m.items[i].label})}>
      <Star size={16}/><span>В фокусе · {m.items[i].label}</span><span>В план</span><Plus size={15}/>
    </button>;
}
export function BalancePreview({large=false}) {
  const {s,date,open}=usePlanner();
  const [active,focus]=useState(-1);
  const [override,set]=useState('');
  const month=large&&override||date.slice(0,7);
  const m=getWheel(s,month);
  const edit=index=>open('balance',{id:m.id,index,month});
  if(!large)return <Card className="track-tile balance-new">
    <CardHead title={m.name}><IconButton label="Открыть колесо" icon={SlidersHorizontal} kind="bare" onClick={()=>edit()}/></CardHead>
    <button className="wheel-summary" onClick={()=>edit()} aria-label={'Открыть · '+m.name}><Wheel model={m} mini/>
      <span><b>{m.filled?'Баланс · '+m.avg+' из 10':'Оцените свои сферы'}</b><small>{m.weak>=0?'В фокусе · '+m.items[m.weak].label:m.filled+' из '+m.items.length+' сфер'}</small></span>
    </button>
    <Trail onClick={()=>open('wheelList',{month})}>Мои колёса</Trail>
  </Card>;
  return <Card className="wheel-hero" id="balance">
    <span className="wheel-haze"/>
    <Wheel model={m} active={active} focus={focus} onPick={edit}/>
    <div className="wheel-body">
      <div className="between wheel-title">
        <h2><button type="button" className="wheel-chooser" aria-label={'Выбрать колесо · '+m.name} onClick={()=>open('wheelList',{month})}>{m.name}<ChevronDown size={17}/></button></h2>
        <IconButton label={m.id==='base'?'Создать на основе этого колеса':'Настроить колесо'} icon={Pencil} onClick={()=>open('wheelBuilder',{id:m.id,month})}/>
      </div>
      <div className="wheel-month">
        <IconButton icon={ChevronLeft} size={16} label="Предыдущий месяц" kind="bare" disabled={!validDate(changeMonth(month,-1)+'-01')} onClick={()=>set(changeMonth(month,-1))}/>
        <span>{dateLabel(month)}</span>
        <IconButton icon={ChevronRight} size={16} label="Следующий месяц" kind="bare" disabled={!validDate(changeMonth(month,1)+'-01')} onClick={()=>set(changeMonth(month,1))}/>
        {month!==date.slice(0,7)&&<button onClick={()=>set('')}>Вернуться</button>}
      </div>
      <div className="wheel-metrics" onMouseLeave={()=>focus(-1)}>
        {m.items.map(({id,label,color,icon},i)=>{
          const Icon=icons[icon];
          return <button key={id} onFocus={()=>focus(i)} onBlur={()=>focus(-1)} onMouseEnter={()=>focus(i)} onClick={()=>edit(i)} className={'area-meter '+(active===i?'active':'')} style={{'--tone':color,'--to':m.items[(i+1)%m.items.length].color,'--amt':m.values[i]*10+'%'}}>
            <i><Icon size={17}/></i><span>{label}</span><b>{m.values[i]||'—'}</b><em><u/></em>
          </button>;
        })}
      </div>
      <div className="wheel-actions"><Priorities m={m}/><Button kind="primary" icon={SlidersHorizontal} onClick={()=>edit()}>Оценки</Button></div>
    </div>
  </Card>;
}
export function BalanceForm({d}){
  const {s,change,close,open,notify,date}=usePlanner();
  const m=getWheel(s,d.month||date.slice(0,7),d.id);
  const [v,set]=useState(m.values),[active,focus]=useState(d.index??-1);
  const refs=useRef([]);
  const live=preview(m,v);
  useEffect(()=>{if(d.index!=null)refs.current[d.index]?.focus()},[d.index]);
  function save(){change(data=>setRatings(data,m.id,m.month,v));close();notify('Оценки сохранены · '+dateLabel(m.month))}
  return <div className="stack wheel-form">
    <div className="wheel-edit">
      <div className="wheel-left">
        <Wheel model={live} active={active} focus={focus} onPick={i=>{focus(i);refs.current[i]?.focus()}} edit/>
        <strong>{m.name}</strong><p>{dateLabel(m.month)} · {live.filled} из {m.items.length} сфер</p>
      </div>
      <div className="area-sliders">
        {m.items.map(({label,id,color,icon},i)=>{
          const Icon=icons[icon];
          return <label key={id} className={'area-slider '+(active===i?'active':'')} style={{'--tone':color,'--to':m.items[(i+1)%m.items.length].color,'--amt':v[i]*10+'%'}}>
            <Icon size={17}/><span>{label}</span><b>{v[i]||'—'}</b>
            <input ref={el=>refs.current[i]=el} type="range" aria-label={label} min="0" max="10" value={v[i]} onFocus={()=>focus(i)} onChange={e=>{focus(i);set(v.map((old,k)=>k===i?+e.target.value:old))}}/>
          </label>;
        })}
      </div>
    </div>
    <p>Оцените сферы от 1 до 10. Ноль убирает оценку из среднего.</p>
    <div className="between wrap"><Trail onClick={()=>open('wheelList',{month:m.month})}>Мои колёса</Trail><Button icon={Check} kind="primary" onClick={save}>Сохранить оценки</Button></div>
  </div>;
}
function preview(model,values) {
  const answered=values.filter(n=>n>0),n=answered.length;
  return {...model,values,filled:n,avg:n?(answered.reduce((sum,x)=>sum+x,0)/n).toLocaleString('ru-RU',{maximumFractionDigits:1}):'—'};
}
export function WheelList({d}){
  const {s,change,open,close,notify}=usePlanner();
  const [remove,ask]=useState('');
  return <div className="stack">
    {wheels(s).map(w=>{
      const active=(s.activeWheel||'base')===w.id;
      return <div key={w.id} className={'wheel-list-item '+(active?'active':'')}>
        <button className="select-wheel" type="button" onClick={()=>{change(data=>{data.activeWheel=w.id});close();notify('Выбрано · '+w.name)}}>
          <Wheel mini model={getWheel(s,d.month,w.id)}/><strong>{w.name}</strong>{active&&<Check size={16}/>}
        </button>
        <IconButton icon={Pencil} label={w.id==='base'?'Создать по образцу':'Изменить · '+w.name} onClick={()=>open('wheelBuilder',{month:d.month,id:w.id})}/>
        {w.id!=='base'&&<IconButton icon={Trash2} label={'Удалить · '+w.name} onClick={()=>ask(w.id)}/>}
        {remove===w.id&&<div className="stack delete-wheel">
          <p>Удалить «{w.name}» со всеми оценками за прошлые месяцы?</p>
          <div className="row"><Button onClick={()=>ask('')}>Отмена</Button><Button kind="danger" onClick={()=>{change(data=>{data.wheels=data.wheels.filter(x=>x.id!==w.id);if(active)data.activeWheel='base'});ask('')}}>Удалить колесо</Button></div>
        </div>}
      </div>;
    })}
    <Button icon={Plus} kind="primary" onClick={()=>open('wheelBuilder',{month:d.month})}>Создать колесо</Button>
  </div>;
}
function newItem(i){return {id:uid(),label:'',color:TONES[i%TONES.length],icon:i%icons.length}}
export function WheelBuilder({d}){
  const {s,open,date,change,close,notify}=usePlanner();
  const month=d.month||date.slice(0,7),base=d.id?getWheel(s,month,d.id):null;
  const original=base&&base.id!=='base'?base:null;
  const [name,setName]=useState(original?.name||'');
  const [items,itemsSet]=useState(()=>base?base.items.map((x,i)=>({...x,score:original?base.values[i]:0})):Array.from({length:4},(_,i)=>({...newItem(i),score:0})));
  const [pick,select]=useState(-1);
  const [removed,confirm]=useState(false);
  const labels=items.map(x=>x.label.trim().toLowerCase());
  const dup=new Set(labels.filter(Boolean)).size!==labels.filter(Boolean).length;
  const repeat=wheels(s).some(w=>w.id!==original?.id&&w.name.toLowerCase()===name.trim().toLowerCase());
  const complete=labels.every(Boolean)&&!!name.trim()&&!dup&&!repeat;
  const setItem=(i,patch)=>itemsSet(current=>current.map((x,j)=>i===j?{...x,...patch}:x));
  function save(e) {
    e.preventDefault();
    if(!complete)return;
    if(original&&!removed&&original.items.some(o=>!items.some(x=>x.id===o.id))){confirm(true);return}
    const model={id:original?.id||uid(),name,items:items.map(({score,...it})=>it)};
    change(data=>setWheel(data,model,month,items.map(x=>x.score)));
    close();notify(original?'Колесо обновлено':'Создано · '+name.trim());
  }
  const model=preview({name:name||'Моё колесо',items},items.map(x=>x.score));
  return <form className="stack builder" onSubmit={save}>
    <div className="wheel-build-head">
      <Wheel model={model} mini edit/>
      <div><Field label="Название колеса"><input value={name} required maxLength={52} placeholder="Например, мой проект" onChange={e=>setName(e.target.value)}/></Field><small>{dateLabel(month)} · от 3 до 12 сфер</small></div>
    </div>
    <div className="builder-hint"><span>Значок и название</span><span>Оценка</span></div>
    <div className="builder-rows">
      {items.map((it,i)=>{
        const Icon=icons[it.icon];
        return <div className="builder-part" key={it.id} style={{'--tone':it.color}}>
          <div className="builder-line">
            <button type="button" className="icon-choice" title="Выбрать значок и цвет" aria-label={'Цвет и значок · '+(i+1)} aria-expanded={pick===i} onClick={()=>select(pick===i?-1:i)}><Icon size={18}/></button>
            <input aria-label={'Сфера '+(i+1)} value={it.label} required maxLength={32} placeholder={'Сфера '+(i+1)} onChange={e=>setItem(i,{label:e.target.value})}/>
            <select aria-label={'Оценка '+(i+1)} value={it.score} onChange={e=>setItem(i,{score:+e.target.value})}>{Array.from({length:11},(_,n)=><option key={n} value={n}>{n||'—'}</option>)}</select>
            <IconButton kind="bare" disabled={items.length<=3} label={'Убрать сферу '+(i+1)} icon={X} onClick={()=>{itemsSet(items.filter(x=>x.id!==it.id));select(-1);confirm(false)}}/>
          </div>
          {pick===i&&<div className="wheel-options">
            <div>{TONES.map((c,k)=><button aria-label={'Цвет '+(k+1)} type="button" key={c} style={{background:c}} aria-pressed={c===it.color} onClick={()=>setItem(i,{color:c})}>{c===it.color&&<Check size={14}/>}</button>)}<label className="color-pick"><Palette size={17}/><input type="color" aria-label="Другой цвет" value={it.color} onChange={e=>setItem(i,{color:e.target.value})}/></label></div>
            <div>{icons.map((Glyph,k)=><button type="button" aria-label={'Значок '+(k+1)} aria-pressed={it.icon===k} key={k} onClick={()=>setItem(i,{icon:k})}><Glyph size={17}/></button>)}</div>
          </div>}
        </div>;
      })}
    </div>
    <div className="between"><Button icon={Plus} disabled={items.length===12} onClick={()=>{itemsSet([...items,{...newItem(items.length),score:0}]);select(-1)}}>Сфера</Button><small>{items.length} / 12</small></div>
    <small>Нажмите на цветной значок, чтобы выбрать цвет и символ. Оценки можно поставить позже.</small>
    {(dup||repeat)&&<p className="warning">{dup?'У сфер должны быть разные названия.':'Колесо с таким названием уже есть.'}</p>}
    {removed&&<p className="warning">Убранные сферы исчезнут из колеса за все месяцы. Подтвердите изменение.</p>}
    <div className="form-actions"><Button kind="bare" onClick={close}>Отмена</Button><Button kind="primary" type="submit" disabled={!complete} icon={Check}>{original?(removed?'Подтвердить':'Сохранить'):'Создать колесо'}</Button></div>
  </form>;
}
