import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { publication,type FlagSource } from '../simulations/atomic';

const labels={sender:'1 от A',other:'1 от C',initial:'Исходный 0'};

export default function PublicationLab(){
  const [ready,setReady]=createSignal(false);
  const [source,setSource]=createSignal<FlagSource>('sender');
  const [release,setRelease]=createSignal(true);
  const [acquire,setAcquire]=createSignal(true);
  const [atomic,setAtomic]=createSignal(false);
  const state=createMemo(()=>publication(source(),release(),acquire(),atomic()));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab publication" disabled={!ready()} aria-label="Симуляция передачи через флаг">
    <strong>Симуляция · Откуда единица</strong>
    <p>A заполняет D. C независимо пишет 1 в F с relaxed. Какую запись флага читает B?</p>
    <div class="row"><For each={['sender','other','initial'] as const}>{mode=>
      <button aria-pressed={mode===source()?'true':'false'} onClick={()=>setSource(mode)}>{labels[mode]}</button>
    }</For></div>
    <div class="publish-route" data-link={state().synchronized?'yes':'no'}>
      <span>A пишет 42 в D</span>
      <button onClick={()=>setRelease(!release())}>A пишет 1 в F · {release()?'release':'relaxed'}</button>
      <b>{state().synchronized?'↓ Есть связь A → B':'× Нет связи A → B'}</b>
      <button onClick={()=>setAcquire(!acquire())}>B читает F · {acquire()?'acquire':'relaxed'}</button>
      <span>{state().read?'B читает D':'B пропускает чтение D'}</span>
    </div>
    <button onClick={()=>setAtomic(!atomic())}>Доступ к D · {atomic()?'атомарный relaxed':'обычный'}</button>
    <output><b>{state().result}</b><br/>{state().reason}</output>
    <button onClick={()=>{setSource('sender');setRelease(true);setAcquire(true);setAtomic(false);}}>Сбросить</button>
  </fieldset>;
}
