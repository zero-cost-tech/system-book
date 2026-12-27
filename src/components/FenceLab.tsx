import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { storeTraces } from '../simulations/atomic';
import { Timeline } from './Playback';

export default function FenceLab(){
  const [ready,setReady]=createSignal(false);
  const [a,setA]=createSignal(false);
  const [b,setB]=createSignal(false);
  const [pair,setPair]=createSignal('00');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const traces=createMemo(()=>storeTraces(a(),b()));
  const selected=()=>traces().get(pair());
  function rewind(){play(false);seek(0);}
  function reset(){rewind();setPair('00');setA(false);setB(false);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab fences" disabled={!ready()} aria-label="Симуляция двух буферов x86-TSO">
    <strong>Симуляция · Два буфера x86-TSO</strong>
    <p>A пишет X, читает Y. B пишет Y, читает X. Найдётся ли история для выбранной пары чтений A и B?</p>
    <div class="row">
      <button onClick={()=>{rewind();setA(!a());}}>MFENCE у A · {a()?'есть':'нет'}</button>
      <button onClick={()=>{rewind();setB(!b());}}>MFENCE у B · {b()?'есть':'нет'}</button>
    </div>
    <p>Искомая пара · сначала A, затем B</p>
    <div class="row"><For each={['00','01','10','11']}>{p=>
      <button aria-pressed={pair()===p?'true':'false'} onClick={()=>{rewind();setPair(p);}}>{p}</button>
    }</For></div>
    <Show when={selected()} fallback={<>
      <output>Такой истории нет. Оба потока обязаны вывести запись до чтения. Хотя бы один увидит чужую единицу.</output>
      <button onClick={reset}>Сбросить</button>
    </>}>{trace=>{
      const current=()=>trace()[step()];
      return <>
        <div class="slots"><For each={['A','B'] as const}>{name=>
          <span aria-current={current()[name].pending?'true':undefined}>
            <b>Буфер {name}</b>
            <code>{current()[name].pending?(name==='A'?'X = 1':'Y = 1'):'пуст'}</code>
          </span>
        }</For></div>
        <div class="common">Общая память<br/>X = {current().A.shared} · Y = {current().B.shared}</div>
        <div class="slots">
          <span>Чтение A<b>{current().A.read??'—'}</b></span>
          <span>Чтение B<b>{current().B.read??'—'}</b></span>
        </div>
        <output>Шаг {step()} · {current().message}</output>
        <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play} reset={reset}/>
      </>;
    }}</Show>
  </fieldset>;
}
