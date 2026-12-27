import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {requestIds,requestSignals,observationEnd,type RequestId} from '../simulations/diagnostics';

export default function TelemetryLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [id,setId]=createSignal<RequestId>('A');
  const [missing,setMissing]=createSignal(false);
  const data=createMemo(()=>requestSignals(id(),missing()));
  return <fieldset class="lab diagnostic telemetry" disabled={!ready()} aria-label="Симуляция наблюдений за запросами">
    <strong>Симуляция · Три запроса за {observationEnd} мс</strong>
    <p>Выберите запрос. Как изменится общая картина при потере одной записи трассы?</p>
    <div class="row"><For each={requestIds}>{name=>
      <button aria-pressed={id()===name?'true':'false'} onClick={()=>setId(name)}>Запрос {name}</button>
    }</For></div>
    <p>Журнал · время от старта в мс</p>
    <div class="log-strip"><For each={data().logs} keyed={false}>{log=>
      <span aria-current={log().id===id()?'true':undefined}>
        <b>{log().time} · {log().id}</b> {log().message}
      </span>
    }</For></div>
    <p>Метрики для всей группы</p>
    <div class="slots"><span><small>Всего</small><b>{data().count}</b></span>
      <span><small>Отказов</small><b>{data().errors}</b></span>
      <span><small>p50, мс</small><b>{data().p50}</b></span></div>
    <label><input type="checkbox" checked={missing()} onChange={e=>setMissing(e.currentTarget.checked)}/> Потерять интервал проверки</label>
    <p>Трасса {id()} · шкала от 0 до {observationEnd} мс</p>
    <For each={data().spans} keyed={false}>{(span,i)=>
      <div>
        <span>{i?'↳ ':''}{span().name} · {span().start}–{span().end} мс</span>
        <div class="resource-band"><span style={{left:span().start*100/observationEnd+'%',width:(span().end-span().start)*100/observationEnd+'%'}}/></div>
      </div>
    }</For>
    <output>Запрос {id()} · {data().duration} мс. {missing()?'Нет данных о перекрытии.':
      'Перекрытие · '+data().overlap+' мс. Хотя бы одна дочерняя операция шла в течение '+data().covered+' мс.'}</output>
    <button onClick={()=>{setId('A');setMissing(false);}}>Сбросить</button>
  </fieldset>;
}
