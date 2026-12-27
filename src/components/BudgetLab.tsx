import {createSignal,createMemo,For,onSettled} from 'solid-js';
import {batchBudget} from '../simulations/architecture';

export default function BudgetLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [memory,setMemory]=createSignal(32);
  const [cpu,setCpu]=createSignal(11);
  const [deadline,setDeadline]=createSignal(7);
  const result=createMemo(()=>batchBudget(memory(),cpu(),deadline()));
  return <fieldset class="lab architecture" disabled={!ready()} aria-label="Симуляция бюджета партии">
    <strong>Симуляция · Два обработчика</strong>
    <p>Каждый запрос занимает 4 KiB и 2 мс на одном CPU. Какой предел помешает взять ещё один?</p>
    <label>Память с учётом базы 8 KiB · {memory()} KiB
      <input type="range" min="8" max="48" value={memory()} onInput={e=>setMemory(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Бюджет CPU · {cpu()} мс
      <input type="range" min="0" max="20" value={cpu()} onInput={e=>setCpu(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Срок · {deadline()} мс
      <input type="range" min="0" max="20" value={deadline()} onInput={e=>setDeadline(e.currentTarget.valueAsNumber)}/>
    </label>
    <small>Число запросов по каждому ограничению</small>
    <For each={['Память','CPU','Срок']}>{(name,i)=>
      <div class="budget-row" data-tight={result().limits[i()]===result().count?'yes':'no'}>
        <span>{name}</span><meter min="0" max="20" value={result().limits[i()]} aria-label={name}/><b>{result().limits[i()]} {result().limits[i()]===result().count?'↓':''}</b>
      </div>
    }</For>
    <small>↓ Ограничивает партию</small>
    <output>Помещается запросов · {result().count}. Занято {result().bytes/1024} KiB. Расход CPU · {result().spent} мс. Пройдёт {result().end} мс.</output>
    <button onClick={()=>{setMemory(32);setCpu(11);setDeadline(7);}}>Сбросить</button>
  </fieldset>;
}
