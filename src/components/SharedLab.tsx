import { createMemo,createSignal,onSettled } from 'solid-js';
import { sharedTrace } from '../simulations/ipc';
import { Timeline } from './Playback';

export default function SharedLab(){
  const [ready,setReady]=createSignal(false);
  const [early,setEarly]=createSignal(false);
  const [overwrite,setOverwrite]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>sharedTrace(early(),overwrite()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab shared-map" disabled={!ready()} aria-label="Симуляция общей области">
    <strong>Симуляция · Одно место на двоих</strong>
    <p>A передаёт 42, затем 99. Когда можно убрать имя и когда можно записать второе число?</p>
    <div class="row">
      <button onClick={()=>{rewind();setEarly(!early());}}>Убрать имя · {early()?'до открытия B':'после открытия B'}</button>
      <button disabled={early()} onClick={()=>{rewind();setOverwrite(!overwrite());}}>Занято · {overwrite()?'перезаписать':'ждать'}</button>
    </div>
    <p>Имя · <b>{current().named?'/box':'удалено'}</b></p>
    <div class="slots">
      <span aria-current={current().mappedA?'true':undefined}><b>A</b><code>{current().mappedA?'4096 ↓':'—'}</code></span>
      <span aria-current={current().mappedB?'true':undefined}><b>B</b><code>{current().mappedB?'8192 ↓':'—'}</code></span>
    </div>
    <div class="page-state" data-filled={current().full?'yes':undefined}>
      <b>{!current().alive?'Объект уничтожен':current().full?'Занято':'Свободно'}</b><br/>
      Байт данных · {current().alive?current().stored:'—'}
    </div>
    <small>Числа над ячейкой — виртуальные адреса начала отображений в байтах. Тире — отображения нет.</small>
    <p>Первое число у B · <b>{current().read??'—'}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setEarly(false);setOverwrite(false);}}/>
  </fieldset>;
}
