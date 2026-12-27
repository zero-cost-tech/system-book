import {createSignal,For,onSettled} from 'solid-js';
import {pidViews,processLabels,visiblePid} from '../simulations/virtualization';

export default function NamespaceLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [view,setView]=createSignal(0);
  const [target,setTarget]=createSignal(2);
  const result=()=>visiblePid(view(),target());
  return <fieldset class="lab isolation namespaces" disabled={!ready()} aria-label="Симуляция пространств PID">
    <strong>Симуляция · Чей номер 7</strong>
    <p>Выберите наблюдателя и процесс. Сохранится ли PID при смене точки наблюдения?</p>
    <small>Наблюдатель</small>
    <div class="row"><For each={pidViews}>{(v,i)=>
      <button aria-pressed={view()===i()?'true':'false'} onClick={()=>setView(i())}>{v.name}</button>
    }</For></div>
    <small>Все процессы модели · PID у наблюдателя</small>
    <div class="cut-list"><For each={processLabels}>{(name,i)=>
      <button aria-pressed={target()===i()?'true':'false'} onClick={()=>setTarget(i())}>
        {name}<b>{pidViews[view()].ids[i()]??'Не виден'}</b>
      </button>
    }</For></div>
    <output>Видно процессов · {result().visible} из 5. {processLabels[target()]} · {result().pid===null?'из этого пространства нет PID.':'PID '+result().pid+'. Права на действие проверяют отдельно.'}</output>
    <button onClick={()=>{setView(0);setTarget(2);}}>Сбросить</button>
  </fieldset>;
}
