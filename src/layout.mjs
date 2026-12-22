export const DEFAULT_CARDS={
  mood:'Настроение',steps:'Шаги',pages:'Чтение',habits:'Привычки',sleep:'Сон и отдых',
  sport:'Спорт',food:'Питание',challenge:'Челленджи',balance:'Колесо баланса',
  medals:'Медали недели',note:'Заметка дня',stars:'Твои звёзды',timer:'Растяжка'
};
export const DEFAULT_LOOK={dayStart:'12:00',eveningStart:'18:00',timer:10,animation:'normal',
  rings:['plan','steps','habits'].map(metric=>({metric,color:''})),
  cards:Object.keys(DEFAULT_CARDS).map(id=>({id,title:'',visible:true}))};
const clock=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const metrics=['plan','steps','habits','pages','sport','sleep'];
export function readLook({look}){
  const base=structuredClone(DEFAULT_LOOK);
  if(!look)return base;
  if(clock(look.dayStart)&&clock(look.eveningStart)&&look.dayStart<look.eveningStart){
    base.dayStart=look.dayStart;base.eveningStart=look.eveningStart;
  }
  if(Number.isInteger(look.timer)&&look.timer>=1&&look.timer<=60)base.timer=look.timer;
  if(['calm','normal','bright'].includes(look.animation))base.animation=look.animation;
  if(Array.isArray(look.cards)){
    const defaults=new Map(base.cards.map(c=>[c.id,c]));
    const entries=[];
    for(const row of look.cards){
      if(!defaults.has(row?.id))continue;
      entries.push({id:row.id,title:typeof row.title==='string'?row.title.slice(0,46):'',visible:row.visible!==false});
      defaults.delete(row.id);
    }
    base.cards=[...entries,...defaults.values()];
  }
  if(Array.isArray(look.rings)&&look.rings.length===3&&new Set(look.rings.map(r=>r?.metric)).size===3&&look.rings.every(r=>metrics.includes(r?.metric))){
    base.rings=look.rings.map(r=>({metric:r.metric,color:/^#[a-f0-9]{6}$/i.test(r.color)?r.color:''}));
  }
  return base;
}
