import {createSignal,createMemo,For,onSettled} from 'solid-js';
import {serviceWindow,type FinalReply} from '../simulations/architecture';

const replies={ok:'Успех',reject:'Отказ',duplicate:'Дубль'};
const marks={ok:'✓',reject:'×',duplicate:'2×',late:'>'};

export default function RequirementsLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [deadline,setDeadline]=createSignal(8);
  const [slow,setSlow]=createSignal(12);
  const [last,setLast]=createSignal<FinalReply>('ok');
  const result=createMemo(()=>serviceWindow(deadline(),slow(),last()));
  return <fieldset class="lab architecture" disabled={!ready()} aria-label="Симуляция окна запросов">
    <strong>Симуляция · Двадцать ответов</strong>
    <p>Что покажет p95 после быстрого отказа в конце окна?</p>
    <label>Срок · {deadline()} мс
      <input type="range" min="4" max="16" value={deadline()} onInput={e=>setDeadline(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Ответ № 19 · {slow()} мс
      <input type="range" min="4" max="16" value={slow()} onInput={e=>setSlow(e.currentTarget.valueAsNumber)}/>
    </label>
    <small>Ответ № 20</small>
    <div class="row"><For each={['ok','reject','duplicate'] as const}>{mode=>
      <button aria-pressed={last()===mode?'true':'false'} onClick={()=>setLast(mode)}>{replies[mode]}</button>
    }</For></div>
    <div class="window-grid"><For each={result().outcomes} keyed={false}>{(status,i)=>
      <span data-ok={status()==='ok'?'yes':'no'}><small>{i+1}</small><b>{result().times[i]} {marks[status()]}</b></span>
    }</For></div>
    <small>Время в мс · ✓ В срок · &gt; Поздно · × Отказ · 2× Дубль</small>
    <output>p95 · {result().p95} мс. В срок и без ошибки · {result().good} из 20. Цель {result().met?'выполнена':'не достигнута'}. {result().unique?'Дублей нет.':'Нарушена уникальность записи.'}</output>
    <button onClick={()=>{setLast('ok');setDeadline(8);setSlow(12);}}>Сбросить</button>
  </fieldset>;
}
