import {createMemo,createSignal,For} from 'solid-js';
import {callEvents} from '../simulations/diagnostics';
import {createTimeline,Timeline} from './Playback';

export default function TracingLab(){
  const [limit,setLimit]=createSignal(2);
  const [linked,setLinked]=createSignal(true);
  const [empty,setEmpty]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>callEvents(limit(),empty(),linked()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab diagnostic calls" disabled={!ready()} aria-label="Симуляция сопоставления системных вызовов">
    <strong>Симуляция · Два потока, два запроса</strong>
    <p>Какие возвраты относятся к A? Будет ли ноль в конце означать то же, что и EAGAIN?</p>
    <label>Поток 7 принимает до {limit()} Б
      <input type="range" min="1" max="4" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label><input type="checkbox" checked={empty()} onChange={e=>{rewind();setEmpty(e.currentTarget.checked);}}/> Поток 7 получает конец без данных</label>
    <label><input type="checkbox" checked={linked()} onChange={e=>setLinked(e.currentTarget.checked)}/> Сопоставить с журналом приложения</label>
    <p>{linked()?'A · поток 7, fd 3. B · поток 8, fd 4.':'Связь запросов с потоками неизвестна.'}</p>
    <small>Время · запрос · поток / fd · итог приёма</small>
    <div class="call-grid"><For each={trace().slice(1)} keyed={false}>{(s,i)=>
      <div aria-current={i+1===step()?'step':undefined}>
        <span>{s().time} мс</span>
        <span>{s().request??'?'}</span>
        <span>{s().tid} / {s().fd}</span>
        <b>{i>=step()?'…':s().result==='EAGAIN'?'EAGAIN':s().result+' Б'}</b>
      </div>
    }</For></div>
    <p>Счётчики потока 7</p>
    <div class="slots">
      <span><small>Возвраты</small><b>{frame().calls}</b></span>
      <span><small>Байты</small><b>{frame().bytes}</b></span>
    </div>
    <output>Получено для A · {frame().attributed===null?'неизвестно':frame().attributed+' Б'}. {step()===0?'Начало наблюдения.':
      frame().tid===8?'Другой поток не меняет счётчики потока 7.':frame().result==='0'?'Достигнут конец передачи на fd 3.':
      frame().result==='EAGAIN'?'Пока нет данных. Вызов завершился.':'К сумме прибавляем фактически полученные байты.'}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setLimit(2);setLinked(true);setEmpty(false);}}/>
  </fieldset>;
}
