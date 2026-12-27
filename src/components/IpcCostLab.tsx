import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { ipcCostTrace,type ReceiverFailure } from '../simulations/ipc';
import { Timeline } from './Playback';

const labels={stream:'Поток',local:'Общая область → копия',direct:'Чтение на месте'};
const modes={none:'Без сбоя',before:'Сбой до обработки',after:'Сбой после обработки'};

export default function IpcCostLab(){
  const [ready,setReady]=createSignal(false);
  const [size,setSize]=createSignal(256);
  const [mode,setMode]=createSignal<ReceiverFailure>('none');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>ipcCostTrace(size(),mode()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab ipc-cost" disabled={!ready()} aria-label="Симуляция затрат на передачу одной записи">
    <strong>Симуляция · Когда место свободно?</strong>
    <p>Предскажите, где A начнёт следующую передачу, пока B ещё обрабатывает первую запись.</p>
    <div class="row"><For each={['none','before','after'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{modes[m]}</button>
    }</For></div>
    <label>Размер записи · {size()} Б
      <input type="range" min="64" max="4096" step="64" value={size()} onInput={e=>{rewind();setSize(e.currentTarget.valueAsNumber);}}/>
    </label>
    <p>Скопировано · шкала от 0 до {2*size()} Б</p>
    <For each={['stream','local','direct'] as const}>{key=>{
      const path=()=>current()[key];
      return <div class="copy-path">
        <b>{labels[key]}</b>
        <span data-busy={path().busy?'yes':undefined}>{path().busy?'Занято':'Свободно'}</span>
        <code>{path().copied} Б</code>
        <div aria-hidden="true"><div style={{transform:`scaleX(${path().copied/(2*size())})`}}/></div>
      </div>;
    }}</For>
    <p>Команда применена · <b>{current().applied?'да':'нет'}</b><br/>
      Квитанция у A · <b>{current().confirmed?'да':'нет'}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setSize(256);setMode('none');}}/>
  </fieldset>;
}
