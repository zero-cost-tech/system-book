import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {redesignTrial} from '../simulations/architecture';

const longest=redesignTrial(4,false).pairs.total;

export default function RedesignLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [count,setCount]=createSignal(4);
  const [duplicate,setDuplicate]=createSignal(false);
  const result=createMemo(()=>redesignTrial(count(),duplicate()));
  const delta=()=>result().pairs.total-result().table.total;
  return <fieldset class="lab architecture" disabled={!ready()} aria-label="Симуляция сравнения профилей">
    <strong>Симуляция · Цена проверки</strong>
    <p>Сколько тактов нужно сэкономить на поиске, чтобы окупить очистку таблицы?</p>
    <label>Пар в пакете · {count()}
      <input type="range" min="2" max="4" value={count()} onInput={e=>setCount(e.currentTarget.valueAsNumber)}/>
    </label>
    <label><input type="checkbox" checked={duplicate()} onChange={e=>setDuplicate(e.currentTarget.checked)}/>Последний номер повторяет первый</label>
    <p>Датчики · {result().ids.join(' → ')}</p>
    <For each={['pairs','table'] as const}>{key=>{
      const profile=()=>result()[key];
      return <div class="trial">
        <b>{key==='pairs'?'Попарно':'Таблица'} · {profile().total} такт. · {profile().accepted?'Приём':'Отказ'}</b>
        <div aria-hidden="true"><For each={['fixed','setup','scan'] as const}>{part=>
          <i class={part} style={{width:profile()[part]*100/longest+'%'}}/>
        }</For></div>
        <small>Основа {profile().fixed} · Очистка {profile().setup} · Поиск {profile().scan}</small>
      </div>;
    }}</For>
    <output>{delta()>0?'Таблица дешевле':delta()<0?'Попарный поиск дешевле':'Равная цена'}. Разница в тактах · {Math.abs(delta())}. {result().pairs.accepted===result().table.accepted?'Результаты совпали.':'Расхождение результатов.'}</output>
    <button onClick={()=>{setCount(4);setDuplicate(false);}}>Сбросить</button>
  </fieldset>;
}
