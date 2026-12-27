import {createMemo,createSignal,For} from 'solid-js';
import {nestedTrace,machineFrames} from '../simulations/virtualization';
import {walk,type Space} from '../simulations/paging';
import {createTimeline,Timeline} from './Playback';

export default function NestedLab(){
  const [space,setSpace]=createSignal<Space>('P');
  const [address,setAddress]=createSignal(17);
  const [warm,setWarm]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>nestedTrace(space(),address(),warm()));
  const frame=()=>trace()[step()];
  const guest=()=>walk(space(),address()).frame;
  return <fieldset class="lab isolation" disabled={!ready()} aria-label="Симуляция двух этапов преобразования">
    <strong>Симуляция · Две таблицы</strong>
    <p>Какая часть адреса сохранится? На каком этапе может не оказаться записи?</p>
    <div class="row"><For each={['P','Q'] as const}>{s=>
      <button aria-pressed={space()===s?'true':'false'} onClick={()=>{rewind();setSpace(s);}}>Процесс {s}</button>
    }</For></div>
    <label>Адрес гостя · {address()}
      <input type="range" min="0" max="255" value={address()} onInput={e=>{rewind();setAddress(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label><input type="checkbox" checked={warm()} onChange={e=>{rewind();setWarm(e.currentTarget.checked);}}/> Повтор после успешного перевода</label>
    <div class="io-record" aria-current={frame().stage==='guest'?'step':undefined}>
      Страница {frame().page} → кадр гостя {guest()??'—'}. Смещение · {frame().offset} Б
    </div>
    <small>Кадр гостя сверху, кадр хоста снизу</small>
    <div class="packet-cells"><For each={machineFrames} keyed={false}>{(value,i)=>
      <span aria-current={frame().stage==='host'&&guest()===i?'step':undefined}><small>{i}</small>{value()??'—'}</span>
    }</For></div>
    <div class="slots">
      <span><small>GVA</small><b>{address()}</b></span>
      <span><small>GPA</small><b>{frame().gpa??'—'}</b></span>
      <span><small>HPA</small><b>{frame().hpa??'—'}</b></span>
    </div>
    <output>{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setSpace('P');setAddress(17);setWarm(false);}}/>
  </fieldset>;
}
