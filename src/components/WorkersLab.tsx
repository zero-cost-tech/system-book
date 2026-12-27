import {createMemo,createSignal,For} from 'solid-js';
import {workerSchedule} from '../simulations/architecture';
import {createTimeline,Timeline} from './Playback';

export default function WorkersLab(){
  const [shared,setShared]=createSignal(false);
  const [slots,setSlots]=createSignal(3);
  const [slow,setSlow]=createSignal(3);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const schedule=createMemo(()=>workerSchedule(shared(),slots(),slow()));
  const frame=()=>schedule().frames[step()];
  return <fieldset class="lab architecture" disabled={!ready()} aria-label="Симуляция распределения работ">
    <strong>Симуляция · Шесть запросов сразу</strong>
    <p>Вход 1, 2, 3, 4 из А и 5, 6 из Б. Что произойдёт с запросом 4?</p>
    <label>Мест · {2*slots()} · {shared()?'на всех':'по '+slots()+' на станцию'}
      <input type="range" min="1" max="4" value={slots()} onInput={e=>{rewind();setSlots(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Работа № 1 · {slow()} мс
      <input type="range" min="1" max="4" value={slow()} onInput={e=>{rewind();setSlow(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label><input type="checkbox" checked={shared()} onChange={e=>{rewind();setShared(e.currentTarget.checked);}}/>Общая очередь</label>
    <table class="reader-grid">
      <thead><tr><th scope="col">мс</th><For each={schedule().frames} keyed={false}>{(f,i)=>
        <th scope="col" aria-current={step()===i?'step':undefined}>{f().time}</th>
      }</For></tr></thead>
      <tbody><For each={[0,1]}>{lane=>
        <tr><th scope="row">П{lane+1}</th><For each={schedule().frames} keyed={false}>{(f,i)=>
          <td aria-current={step()===i?'step':undefined}>{i>step()?'·':f().busy[lane]??'—'}</td>
        }</For></tr>
      }</For></tbody>
    </table>
    <small>Номер работы с начала интервала · — Свободен · Точка — впереди</small>
    <output>Время · {step()} мс. Ждут · {frame().waiting}. Завершено · {frame().done}. Отказ · {schedule().rejected.join(', ')||'нет'}.</output>
    <Timeline step={step()} last={schedule().end} playing={playing()} seek={seek} play={play}
      reset={()=>{setSlots(3);setSlow(3);setShared(false);}}/>
  </fieldset>;
}
