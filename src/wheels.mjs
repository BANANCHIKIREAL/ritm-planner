export const AREAS=['Здоровье','Отдых','Финансы','Отношения','Дом','Работа','Учёба','Творчество'];
export const TONES=['#45e1c8','#49b9ff','#8d8aff','#e48aff','#ff80ac','#ffac67','#fddd78','#91eb89','#67dcff','#769aff','#ff92df','#ff8d80'];
export const BASE={id:'base',name:'Колесо баланса',items:AREAS.map((label,i)=>({id:'a'+i,label,color:TONES[i],icon:i}))};
export function wheels(s){return [BASE,...(s.wheels||[])]}
export function getWheel(s,month,id=s.activeWheel) {
  const model=wheels(s).find(w=>w.id===id)||BASE;
  const values=model===BASE?(s.balance[month]?.values||Array(8).fill(0)):model.items.map(x=>model.months[month]?.[x.id]||0);
  const answered=values.filter(v=>v>0);
  const avg=answered.length?(answered.reduce((a,b)=>a+b,0)/answered.length).toLocaleString('ru-RU',{maximumFractionDigits:1}):'—';
  const weak=answered.length===values.length?values.indexOf(Math.min(...values)):-1;
  return {...model,month,values,avg,weak,filled:answered.length};
}
export function setRatings(s,id,month,values){
  if(id==='base')s.balance[month]={values:values.slice()};
  else {
    const m=s.wheels.find(w=>w.id===id);
    if(!m)return false;
    m.months[month]=Object.fromEntries(m.items.map((x,i)=>[x.id,values[i]||0]));
  }
  s.activeWheel=id;
}
export function setWheel(s,model,month,values){
  const list=s.wheels??=[];
  const i=list.findIndex(w=>w.id===model.id);
  const next={id:model.id,name:model.name.trim(),items:model.items.map(x=>({...x,label:x.label.trim()})),months:i<0?{}:list[i].months};
  if(i>=0)list[i]=next;else list.push(next);
  setRatings(s,next.id,month,values);
}
export function changeMonth(month,num) {
  const d=new Date(month+'-01T12:00:00');
  d.setMonth(d.getMonth()+num);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
}
export function validWheels(s){
  const safe=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!Object.hasOwn(Object.prototype,x);
  const text=x=>typeof x==='string'&&!!x.trim()&&x.length<=56;
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const arr=s.wheels??[];
  if(!Array.isArray(arr)||!(s.activeWheel==null||s.activeWheel==='base'||arr.some(w=>w?.id===s.activeWheel)))return false;
  const ids=new Set(['base']);
  for(const w of arr){
    if(!obj(w)||!safe(w.id)||ids.has(w.id)||!text(w.name)||!Array.isArray(w.items)||w.items.length<3||w.items.length>12||!obj(w.months))return false;
    ids.add(w.id);
    if(!w.items.every(i=>obj(i)&&text(i.label)&&safe(i.id)&&Number.isInteger(i.icon)&&i.icon>=0&&i.icon<12&&typeof i.color==='string'&&/^#[a-f0-9]{6}$/i.test(i.color)))return false;
    if(new Set(w.items.map(i=>i.id)).size!==w.items.length)return false;
    for(const [month,scores] of Object.entries(w.months)) {
      if(!/^[1-9]\d{3}-(0[1-9]|1[012])$/.test(month)||!obj(scores))return false;
      if(!Object.entries(scores).every(([k,v])=>safe(k)&&Number.isInteger(v)&&v>=0&&v<=10))return false;
    }
  }
  return true;
}
