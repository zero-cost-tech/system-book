import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { lowerBound } from '../simulations/ordering';
import Playback from './Playback';

const data=[1,3,3,5,7,9];

export default function SearchLab() {
  const [ready,setReady]=createSignal(false);
  const [target,setTarget]=createSignal(3);
  const [bug,setBug]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>lowerBound(data,target(),bug()));
  const current=()=>trace().steps[step()];
  const note=createMemo(()=>{
    const event=current();
    if (event) return `Середина — ${event.mid}. Сравните ${data[event.mid]} с ${target()}.`;
    const result=trace().result;
    if (result===undefined) return 'Нет продвижения. Левая граница опять совпала с серединой. Цикл остановлен.';
    if (result===data.length) return 'Все элементы меньше цели. Граница стоит за массивом.';
    return data[result]===target()?'Найдено первое совпадение.':'Точного совпадения нет. Найден первый больший элемент.';
  });
  const lo=()=>current()?.lo??trace().result??trace().steps.at(-1)!.lo;
  const hi=()=>current()?.hi??trace().result??trace().steps.at(-1)!.hi;
  function reset() {
    play(false);
    seek(0);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab search-lab" disabled={!ready()} aria-label="Симуляция двоичного поиска">
    <strong>Симуляция · Нижняя граница</strong>
    <p>Если совпадений два, как оставить первое среди возможных ответов?</p>
    <button aria-pressed={bug()?'true':'false'} onClick={()=>{reset();setBug(!bug());}}>
      {bug()?'С ошибкой · L ← m':'Правило · L ← m + 1'}
    </button>
    <label>Цель · {target()}
      <input type="range" min="0" max="10" value={target()} onInput={e=>{reset();setTarget(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="slots">
      <For each={data} keyed={false}>{(v,i)=>
        <span aria-current={(current()?.mid??(trace().result===undefined?lo():undefined))===i?'step':undefined} data-side={i<lo()?'low':i>=hi()?'high':undefined}>
          <small>{i}</small><b>{v()}</b><code>{i<lo()?'<':i>=hi()?'≥':'?'}</code>
        </span>
      }</For>
    </div>
    <small>Знак под числом показывает известное отношение к цели. В рамке середина оставшейся области.</small>
    <Playback step={step()} last={trace().steps.length} playing={playing()} seek={seek} play={play}/>
    <output>Сравнений — {step()} · [L, R) = [{lo()}, {hi()})</output>
    <p>{note()}</p>
    <button onClick={()=>{reset();setBug(false);setTarget(3);}}>Сбросить</button>
  </fieldset>;
}
