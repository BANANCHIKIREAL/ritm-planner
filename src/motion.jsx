import {useLayoutEffect,useRef,useState} from 'react';
export function useTween(values,motion=true,speed=720,stagger=35) {
  const mounted=useRef(false), key=values.join('|');
  const [display,set]=useState(()=>motion?values.map(()=>0):values);
  const latest=useRef(display);
  useLayoutEffect(()=>{
    const initial=!mounted.current;
    const from=values.map((_,i)=>latest.current[i]||0);
    mounted.current=true;
    const push=v=>{latest.current=v;set(v)};
    if(!motion||document.hidden||from.every((n,i)=>n===values[i])){push(values);return}
    const len=initial?speed*1.25:speed;
    const start=performance.now();
    let frame;
    function step(now) {
      let complete=true;
      const next=values.map((value,i)=>{
        const p=Math.max(0,Math.min(1,(now-start-(initial?i*stagger:0))/len));
        if(p<1)complete=false;
        const k=initial?1-Math.pow(1-p,3.6):1-Math.pow(1-p,3);
        return p===1?value:from[i]+(value-from[i])*k;
      });
      push(next);
      if(!complete) frame=requestAnimationFrame(step);
    }
    frame=requestAnimationFrame(step);
    return ()=>cancelAnimationFrame(frame);
  },[key,motion,speed,stagger]);
  return motion&&display.length===values.length?display:values;
}
