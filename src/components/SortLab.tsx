import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { sortTrace,type Sort } from '../simulations/ordering';
import Playback from './Playback';

const cases=[
  {name:'4 по убыванию',keys:[4,3,2,1]},
  {name:'4 по возрастанию',keys:[1,2,3,4]},
  {name:'Равные ключи',keys:[3,1,3,2]},
  {name:'8 по убыванию',keys:[8,7,6,5,4,3,2,1]},
];
export default function SortLab() {
  const [ready,setReady]=createSignal(false);
  const [method,setMethod]=createSignal<Sort>('insert');
  const [example,setExample]=createSignal(0);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>sortTrace(cases[example()].keys,method()));
  const frame=()=>trace()[step()];
  const text=createMemo(()=>{
    if (!step()) return 'Исходный порядок. Числа над столбцами обозначают ключи.';
    const {begin,end}=frame();
    const action=method()==='insert'?'Вставка в префикс':'Слияние двух частей';
    return `${action}. Упорядочены позиции [${begin}, ${end}).`;
  });
  function reset() {
    play(false);
    seek(0);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab sort-lab" disabled={!ready()} aria-label="Симуляция сортировки">
    <strong>Симуляция · Ключи и перемещения</strong>
    <p>Сравните затраты на одни и те же записи. У какой сортировки меньше сравнений, у какой — записей в память?</p>
    <label>Начальный порядок
      <select value={String(example())} onChange={e=>{reset();setExample(Number(e.currentTarget.value));}}>
        <For each={cases}>{(item,i)=><option value={String(i())}>{item.name}</option>}</For>
      </select>
    </label>
    <div class="row">
      <button aria-pressed={method()==='insert'?'true':'false'} onClick={()=>{reset();setMethod('insert');}}>Вставки</button>
      <button aria-pressed={method()==='merge'?'true':'false'} onClick={()=>{reset();setMethod('merge');}}>Слияние</button>
    </div>
    <div class="slots">
      <For each={frame().items} keyed={false}>{(item,i)=>
        <span data-active={i>=frame().begin && i<frame().end?'true':undefined}>
          <b>{item().key}</b>
          <svg viewBox="0 0 16 80" aria-hidden="true">
            <rect x="0" width="16" y={80-item().key*10} height={item().key*10} rx="2"/>
          </svg>
          <small>№{item().id}</small>
        </span>
      }</For>
    </div>
    <small>Снизу исходные номера. Рамка отмечает обработанный на шаге диапазон. Одна запись данных занимает четыре байта.</small>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <output>Сравнений — {frame().comparisons} · Записей — {frame().writes}<br/>Записано — {frame().writes*4} Б</output>
    <p>{text()}</p>
    <button onClick={()=>{reset();setMethod('insert');setExample(0);}}>Сбросить</button>
  </fieldset>;
}
