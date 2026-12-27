import {createMemo,createSignal,For} from 'solid-js';
import {stackTrace,type Interference} from '../simulations/nonblocking';
import {createTimeline,Timeline} from './Playback';

const cases={none:'Нет действий',pop:'Снять A',reuse:'Снять A, B и вернуть A'};
export default function StackCasLab(){
  const [mode,setMode]=createSignal<Interference>('reuse');
  const [tagged,setTagged]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>stackTrace(mode(),tagged()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab parallel" disabled={!ready()} aria-label="Симуляция снятия вершины стека">
    <strong>Симуляция · Ссылка из прошлого</strong>
    <p>Поток 1 хочет снять A. Что попадёт на вершину после его CAS?</p>
    <small>Действия потока 2 между чтением и CAS</small>
    <div class="row"><For each={['none','pop','reuse'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{cases[m]}</button>
    }</For></div>
    <label><input type="checkbox" checked={tagged()} onChange={e=>{rewind();setTagged(e.currentTarget.checked);}}/> Сравнивать также версию</label>
    <small>Стек от вершины · изменения {frame().version}</small>
    <div class="slots linked-nodes"><For each={[0,1,2]}>{i=>
      <span aria-current={i===0?'true':undefined}><b>{frame().stack[i]??'·'}</b><small>{i===0?'Вершина':frame().stack[i]?'Узел':'—'}</small></span>
    }</For></div>
    <div class="io-record">Ожидает · {frame().expected}{tagged()?' / '+frame().saved:''} → ставит {frame().next}</div>
    <div class="io-record">CAS потока 1 · {frame().success===null?'—':frame().success?'успех':'отказ'}</div>
    <output>{frame().corrupt?'Нарушение. ':''}{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setMode('reuse');setTagged(false);}}/>
  </fieldset>;
}
