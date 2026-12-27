import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { counterValues,relaxedPair } from '../simulations/atomic';

export default function RelaxedLab(){
  const [ready,setReady]=createSignal(false);
  const [first,setFirst]=createSignal(1);
  const [second,setSecond]=createSignal(2);
  const [linked,setLinked]=createSignal(false);
  const pair=createMemo(()=>relaxedPair(first(),second(),linked()));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab relaxed" disabled={!ready()} aria-label="Симуляция ослабленных чтений">
    <strong>Симуляция · Версии счётчика</strong>
    <p>Порядок записей слева направо. Может ли B прочитать сначала 4, потом 1?</p>
    <div class="slots"><For each={counterValues}>{(v,i)=>
      <span aria-current={i()===first()||i()===second()?'true':undefined}>
        <small>№ {i()}</small><b>{v}</b>
        <code>{first()===i()?'I':''}{first()===i()&&second()===i()?'+':''}{second()===i()?'II':''}</code>
      </span>
    }</For></div>
    <label>I · Источник первого чтения · № {first()}
      <input type="range" min="0" max="3" value={first()} onInput={e=>setFirst(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>II · Источник второго чтения · № {second()}
      <input type="range" min="0" max="3" value={second()} onInput={e=>setSecond(e.currentTarget.valueAsNumber)}/>
    </label>
    <button onClick={()=>setLinked(!linked())}>Связь от № 2 ко второму чтению · {linked()?'есть':'нет'}</button>
    <p>Первое → второе · <b>{counterValues[first()]} → {counterValues[second()]}</b><br/>
      Самый ранний источник II · № {pair().earliest}</p>
    <output>{pair().allowed?'Допустимо. ':'Исключено. '}{pair().message}</output>
    <button onClick={()=>{setFirst(1);setSecond(2);setLinked(false);}}>Сбросить</button>
  </fieldset>;
}
