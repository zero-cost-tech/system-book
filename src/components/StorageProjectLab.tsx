import {createSignal,createMemo,For,Show} from 'solid-js';
import {storageRun,schedules} from '../simulations/capstones';
import {createTimeline,Timeline} from './Playback';

export default function StorageProjectLab(){
  const [order,setOrder]=createSignal('ABAB');
  const [grouped,setGrouped]=createSignal(true);
  const [early,setEarly]=createSignal(true);
  const [off,setOff]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>storageRun(order(),grouped(),early()));
  const current=()=>trace()[step()];
  const previous=()=>off()?current():trace()[Math.max(0,step()-1)];
  const labels={queue:'Очередь',buffer:'Буфер',stable:'Носитель',ack:'Ответы'};
  function value(key:keyof typeof labels){
    return off()&&(key==='queue'||key==='buffer')?'':current()[key];
  }
  return <fieldset class="lab architecture project" disabled={!ready()} aria-label="Симуляция устойчивой очереди">
    <strong>Проект · Подтверждение записи</strong>
    <p>На каком шаге отключение питания потеряет уже подтверждённые данные?</p>
    <label>Расписание <select disabled={off()} value={order()} onChange={e=>{rewind();setOrder(e.currentTarget.value);}}>
      <For each={schedules}>{id=><option value={id}>{id}</option>}</For>
    </select></label>
    <label><input type="checkbox" disabled={off()} checked={grouped()} onChange={e=>{rewind();setGrouped(e.currentTarget.checked);}}/>Одна общая фиксация</label>
    <label><input type="checkbox" disabled={off()} checked={early()} onChange={e=>{rewind();setEarly(e.currentTarget.checked);}}/>Подтвердить до фиксации</label>
    <div class="slots">
      <span><small>Шаг</small><b>{step()}</b></span>
      <span><small>Такты</small><b>{current().ticks}</b></span>
      <span><small>Фиксации</small><b>{current().flushes}</b></span>
    </div>
    <For each={['queue','buffer','stable','ack'] as const}>{key=>
      <div class="io-record journal-record" aria-current={value(key)!==previous()[key]?'step':undefined}>
        <span>{labels[key]}</span><code>{value(key)||'—'}</code>
      </div>
    }</For>
    <output>{!off()?current().event:current().lost?
      'Сбой стёр уже подтверждённые записи · '+current().lost+'.':'После сбоя все подтверждения подкреплены данными.'}</output>
    <button onClick={()=>{play(false);setOff(!off());}}>{off()?'Вернуться к шагу':'Отключить питание'}</button>
    <Show when={!off()}>
      <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
        reset={()=>{setOrder('ABAB');setEarly(true);setGrouped(true);}}/>
    </Show>
  </fieldset>;
}
