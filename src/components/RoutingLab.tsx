import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { routeTrace } from '../simulations/network';
import { Timeline } from './Playback';

export default function RoutingLab(){
  const [ready,setReady]=createSignal(false);
  const [last,setLast]=createSignal(97);
  const [fallback,setFallback]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const model=createMemo(()=>routeTrace(last(),fallback()));
  const current=()=>model().trace[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab routes" disabled={!ready()} aria-label="Симуляция поиска маршрута">
    <strong>Симуляция · Какой шлюз выберем?</strong>
    <p>Найдите все совпадения. Зависит ли ответ от того, в каком порядке они встретятся?</p>
    <button onClick={()=>{rewind();setFallback(!fallback());}}>Маршрут /0 · {fallback()?'есть':'нет'}</button>
    <label>Назначение · {model().destination}
      <input type="range" min="1" max="254" value={last()} onInput={e=>{rewind();setLast(e.currentTarget.valueAsNumber);}}/>
    </label>
    <For each={model().rows}>{(row,i)=>
      <div class="route-entry" aria-current={current().active===i()?'step':undefined}>
        <code>{row.prefix}</code><span>→ {row.gateway}</span>
        <b>{step()<=i()?'Ещё не проверен':current().best===i()?'✓ Лучший':row.matches?'Совпал, короче':'Нет совпадения'}</b>
      </div>
    }</For>
    <p>Шлюз · <b>{current().gateway??'не выбран'}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={model().trace.length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setLast(97);setFallback(true);}}/>
  </fieldset>;
}
