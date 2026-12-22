import {empty,examples,dayKey,validState,upgrade} from './core.mjs';
export function createStore() {
  let snapshot={s:null,ready:false,error:'',saving:false};
  const listeners=new Set();
  const update=patch=>{snapshot={...snapshot,...patch}; for(const call of listeners)call()};
  let revision=0,attempt=0,dirty=false,busy=false;
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('ritm-save'):null;
  const api='/api/planner';
  const session='ritm-pending';
  const get=async()=>{
    const res=await fetch(api,{headers:{'X-Ritm':'1'},cache:'no-store'});
    if(!res.ok) throw Error('load');
    const data=await res.json();
    upgrade(data.state);
    if(data.state&&!validState(data.state)) throw Error('load');
    return data;
  };
  function keep() {
    try {
      if(!dirty) sessionStorage.removeItem(session);
      else sessionStorage.setItem(session,JSON.stringify({rev:revision,state:snapshot.s}));
    } catch { /* A failed disk write is still visible in the UI. */ }
  }
  async function init(reset=false) {
    const seq=++attempt;
    try {
      const data=await get();
      if(seq!==attempt) return;
      if(!reset&&snapshot.ready&&(dirty||revision>=data.rev)) return;
      revision=data.rev;
      dirty=false;
      if(!reset&&!snapshot.ready) {
        let draft;
        try {draft=JSON.parse(sessionStorage.getItem(session))} catch {}
        if(validState(draft?.state)&&JSON.stringify(upgrade(draft.state))!==JSON.stringify(data.state)) {
          dirty=true;
          update({s:draft.state,starter:!!data.starter,ready:true,error:draft.rev!==revision?'conflict':''});
          if(draft.rev===revision) pump();
          return;
        }
      }
      keep();
      update({s:data.state||(data.starter?empty():examples(dayKey())),starter:!!data.starter,ready:true,error:'',saving:false});
    } catch { if(!snapshot.ready) update({error:'load'});else if(reset)update({error:'reload'}) }
  }
  async function pump() {
    if(busy||!dirty||snapshot.error) return;
    busy=true;
    update({saving:true});
    const target=snapshot.s;
    let reason='save';
    try {
      const res=await fetch(api,{method:'PUT',headers:{'X-Ritm':'1','Content-Type':'application/json'},body:JSON.stringify({rev:revision,state:target})});
      if(res.status===409) {
        const remote=await get();
        if(JSON.stringify(remote.state)!==JSON.stringify(target)) {
          reason='conflict';
          throw Error(reason);
        }
        revision=remote.rev;
      } else if(!res.ok) {
        reason=({413:'size',422:'invalid'})[res.status]||'save';
        throw Error(reason);
      } else {
        revision=(await res.json()).rev;
      }
      dirty=target!==snapshot.s;
      keep();
      channel?.postMessage(revision);
    } catch {
      keep();
      update({error:reason});
    } finally {
      busy=false;
      if(dirty&&!snapshot.error) pump(); else update({saving:false});
    }
  }
  function change(fn) {
    const s=structuredClone(snapshot.s);
    if(fn(s)===false) return;
    dirty=true;
    update({s});
    keep();
    pump();
  }
  async function retry() {
    if(!snapshot.ready) return init();
    if(snapshot.error==='reload')return init(true);
    if(snapshot.error==='conflict') return;
    update({error:''});
    pump();
  }
  if(channel) channel.onmessage=ev=>{if(ev.data>revision&&!dirty) init()};
  window.addEventListener('focus',()=>{if(snapshot.ready&&!dirty) init()});
  window.addEventListener('beforeunload',e=>{
    if(dirty) {keep();e.preventDefault();e.returnValue=''}
  });
  return {init,change,retry,discard:()=>init(true),subscribe:f=>{listeners.add(f);return()=>listeners.delete(f)},getSnapshot:()=>snapshot};
}
export function backup(s) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));
  const a=document.createElement('a');
  a.download='Ритм-'+dayKey()+'.json';
  a.href=url;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
