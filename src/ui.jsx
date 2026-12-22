import React,{createContext,memo,useContext,useId,useMemo,useState} from 'react';
import {ArrowRight,CalendarDays,Check,ChevronLeft,ChevronRight,ChevronDown,Plus,ArrowUpRight, X} from 'lucide-react';
import {THEMES,fmt,cap,plus,validDate,weekOf,monday,asDate,dayKey,WEEK,pad} from './core.mjs';
export const Context=createContext(null);
export const usePlanner=()=>useContext(Context);

const font={
  0:[14,17,17,17,17,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],
  ':':[0,0,1,0,1,0,0],'.':[0,0,0,0,0,0,1],'-':[0,0,0,7,0,0,0],
  ' ':[0,0,0,0,0,0,0],'%':[17,1,2,4,8,16,17],'/':[1,1,2,4,8,16,16]
};
export const Dots=memo(function Dots({value,height=22,className=''}) {
  const text=String(value);
  const cells=[];
  let x=0;
  for(const ch of text) {
    const width=':.'.includes(ch)?1:ch==='-'?3:ch===' '?2:5;
    const matrix=font[ch]||font[' '];
    matrix.forEach((bits,y)=>{
      for(let i=0;i<width;i++) if(bits&(1<<(width-i-1))) cells.push(<circle key={cells.length} cx={x+i+.5} cy={y+.5} r=".415"/>);
    });
    x+=width+1;
  }
  return <svg className={'dots '+className} viewBox={'0 0 '+(x-1)+' 7'} height={height} width={height*(x-1)/7} role="img" aria-label={text} fill="currentColor">{cells}</svg>;
});
function rand(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
export const Snow=memo(function Snow() {
  const id=useId().replace(/[^a-zA-Z0-9]/g,'')+'snow';
  const {edge,deep,specks}=useMemo(()=>{
    const r=rand([...id].reduce((v,c)=>31*v+c.charCodeAt(0),723));
    let top='M 0 12 Q 10 3 36 3', bottom='M 0 12 Q 12 6 36 8', small=[];
    for(let x=36;x<956;) {
      const w=Math.min(964-x,18+r()*75),h=2.5+r()*2.3;
      top+=' Q '+(x+w*.52)+' '+(r()*4-1)+' '+(x+w)+' '+h;
      bottom+=' Q '+(x+w*.5)+' '+(7+r()*5)+' '+(x+w)+' '+(h+3+r()*1.5);
      x+=w;
    }
    for(let k=0;k<85;k++) small.push(<ellipse key={k} cx={24+950*r()} cy={2+7*r()} rx={.8+r()*1.7} ry={.35+r()*.95} opacity={r()*.72}/>);
    return {edge:top+' Q 989 3 1000 12 L1000 20 H0Z',deep:bottom+' Q 986 6 1000 12 L1000 0 H0Z',specks:small};
  },[id]);
  return <svg className="snow-cap" viewBox="0 0 1000 18" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#e2edff"/><stop offset=".35" stopColor="white"/><stop offset=".74" stopColor="#cedeff"/><stop offset="1" stopColor="#819edb"/>
    </linearGradient><clipPath id={id+'c'}><path d={deep}/></clipPath></defs>
    <path clipPath={'url(#'+id+'c)'} d={edge} fill={'url(#'+id+')'}/><g fill="#fff">{specks}</g></svg>;
});
export const Atmosphere=memo(function Atmosphere() {
  const r=rand(416);
  return <div className="atmosphere" aria-hidden="true">
    <div className="aurora"></div>
    {Array.from({length:94},(_,i)=>{
      const size=i%11===1?7+r()*4:1+r()*2.4;
      return <i key={i} className={i%11===1?'glint':'flake'} style={{left:r()*100+'%',top:r()*100+'%',width:size,height:size,'--delay':-r()*24+'s','--speed':(16+r()*19)+'s','--alpha':.23+r()*.6}}/>;
    })}
  </div>;
});
export function Star({size=20,className=''}) {
  return <svg width={size} height={size} className={'star '+className} viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
    <path d="M20 0C22.7 13.9 25.5 17.4 40 20 25.3 22.7 22.6 25.6 20 40 17.3 25.6 14.2 22.5 0 20 14.7 17 17.1 14.7 20 0Z"/></svg>;
}
export function Brand(){
  return <div className="brand"><i><Star size={34}/><Star size={11}/></i><span>Ритм</span></div>;
}
export function Art({idx,size=48,className=''}) {
  return <span aria-hidden="true" className={'art '+className} style={{width:size,height:size,backgroundPosition:(idx%3*50)+'% '+(Math.floor(idx/3)*50)+'%'}}/>;
}
export function Card({children,className='',snow=true,tag:Tag='section',...props}) {
  return <Tag className={'panel '+className} {...props}>{snow&&<Snow/>}{children}</Tag>;
}
export function Button({className='',icon:Icon,children,size=17,kind='',...props}) {
  return <button type="button" className={['btn',kind,children?'':'icon-only',className].join(' ')} {...props}>{Icon&&<Icon size={size}/>}{children}</button>;
}
export function IconButton({icon,label,...props}) {
  return <Button icon={icon} aria-label={label} title={label} {...props}/>;
}
export function CardHead({icon:Icon,title,children,sub,className=''}) {
  const custom=useContext(CardTitle);
  title=custom||title;
  return <div className={'card-head '+className}><div><h2>{Icon&&<Icon size={20}/>} {title}</h2>{sub&&<p>{sub}</p>}</div>{children}</div>;
}
export const CardTitle=createContext('');
export function Trail({children,onClick,className='',arrow=true,...props}){
  return <button type="button" className={'trail '+className} onClick={onClick} {...props}>{children}{arrow&&<ChevronRight size={15}/>}</button>;
}
export function Tick({done,onClick,label,small=false,disabled=false}) {
  return <button type="button" className={'tick '+(done?'done ':'')+(small?'small':'')} role="checkbox" aria-checked={!!done} aria-label={label} title={label} disabled={disabled} onClick={onClick}><span>{done&&<Check strokeWidth={3} size={small?12:15}/>}</span></button>;
}
export function Palette({wide=false}) {
  const {s,theme}=usePlanner();
  return <div className={'palette '+(wide?'wide':'')} role="group" aria-label="Цветовая тема">
    {Object.entries(THEMES).map(([id,[name,color]])=>
      <button key={id} aria-label={name} title={name} type="button" onClick={e=>theme(id,e)} aria-pressed={s.theme===id} style={{'--dot':color}}>
        <i>{s.theme===id&&<Check size={wide?17:11} strokeWidth={3}/>}</i>{wide&&<span>{name}</span>}
      </button>)}
  </div>;
}
export function DateNav({step=1,full=false}) {
  const {date,setDate,today,open}=usePlanner();
  const w=weekOf(date);
  const title=step===7?fmt(w[0],{day:'numeric',month: w[0].slice(5,7)!==w[6].slice(5,7)?'short':undefined})+' – '+fmt(w[6]):cap(fmt(date,{weekday:'short',day:'numeric',month:'long'}));
  const displayedYear=step===7?w[6].slice(0,4):date.slice(0,4);
  return <div className={'date-nav '+(full?'full':'')}>
    <IconButton label={step===7?'Предыдущая неделя':'Предыдущий день'} icon={ChevronLeft} kind="bare" disabled={!validDate(plus(date,-step))} onClick={()=>setDate(plus(date,-step))}/>
    <button className="date-value" title="Открыть календарь" type="button" onClick={()=>open('calendar')}><span>{title}{displayedYear!==today.slice(0,4)&&' '+displayedYear}</span><ChevronDown size={13}/></button>
    <IconButton label={step===7?'Следующая неделя':'Следующий день'} icon={ChevronRight} kind="bare" disabled={!validDate(plus(date,step))} onClick={()=>setDate(plus(date,step))}/>
    {date!==today&&<button className="back-today" onClick={()=>setDate(today)}>К сегодня</button>}
  </div>;
}
export function PageHead({title,dates=false,actions,step=1,sub}) {
  return <Card className="page-header">
    <div><h1>{title}</h1>{sub&&<p>{sub}</p>}</div>
    {dates&&<DateNav step={step} full/>}
    {actions&&<div className="row">{actions}</div>}
  </Card>;
}
export function Calendar({initial,onPick}) {
  const {s,today}=usePlanner();
  const [month,setMonth]=useState(initial.slice(0,7)+'-01');
  const start=monday(month);
  const days=Array.from({length:42},(_,i)=>plus(start,i));
  function turn(n) {
    const d=asDate(month);
    d.setMonth(d.getMonth()+n);
    if(validDate(dayKey(d)))setMonth(dayKey(d));
  }
  return <div className="calendar">
    <div className="between"><IconButton icon={ChevronLeft} label="Предыдущий месяц" onClick={()=>turn(-1)}/>
      <strong>{cap(fmt(month,{month:'long',year:'numeric'}).replace(' г.',''))}</strong>
      <IconButton icon={ChevronRight} label="Следующий месяц" onClick={()=>turn(1)}/></div>
    <div className="calendar-days">
      {WEEK.map(k=><span key={k}>{k}</span>)}
      {days.map(d=><button key={d} type="button" disabled={!validDate(d)} className={(initial===d?'active ':'')+(d===today?'today ':'')+(d.slice(0,7)!==month.slice(0,7)?'off':'')} aria-label={fmt(d)} onClick={()=>onPick(d)}>
        {Number(d.slice(-2))}{s.tasks.some(t=>t.date===d)&&<i/>}
      </button>)}
    </div>
    <Button icon={CalendarDays} kind="soft" onClick={()=>onPick(today)}>К сегодня</Button>
  </div>;
}
export function Meter({value,label}) {
  return <div className="meter" aria-label={label} aria-valuenow={value} aria-valuemin="0" aria-valuemax="100" role="progressbar"><i style={{width:value+'%'}}/></div>;
}
export function Empty({icon:Icon=Star,title,body,action,onClick}) {
  return <div className="empty"><div><Icon size={30}/></div><h3>{title}</h3>{body&&<p>{body}</p>}{action&&<Button kind="primary" icon={Plus} onClick={onClick}>{action}</Button>}</div>;
}
export function Segments({value,options,onChange,label}) {
  return <div role="group" aria-label={label} className="segments">{options.map(([v,name])=><button type="button" key={v} onClick={()=>onChange(v)} aria-pressed={value===v}>{name}</button>)}</div>;
}
export function MenuLink({icon:Icon,title,sub,onClick}) {
  return <button type="button" className="menu-link" onClick={onClick}><Icon size={20}/><div><strong>{title}</strong>{sub&&<p>{sub}</p>}</div><ArrowUpRight size={17}/></button>;
}
export function Field({label,children,help}) {
  return <label className="field"><span>{label}</span>{children}{help&&<small>{help}</small>}</label>;
}
export function TextEntry({initial='',save,placeholder,max=30000,rows=9,label='Запись'}) {
  const [text,set]=useState(initial);
  return <form className="stack" onSubmit={e=>{e.preventDefault();save(text.trim())}}>
    <textarea aria-label={label} autoFocus placeholder={placeholder} value={text} rows={rows} maxLength={max} onChange={e=>set(e.target.value)}/>
    <div className="between"><small>{text.length} / {max}</small><Button type="submit" kind="primary" icon={Check}>Сохранить</Button></div>
  </form>;
}
