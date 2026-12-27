import {createMemo,createSignal,For} from 'solid-js';
import {cancelTrace,type CancelMode} from '../simulations/async-io';
import {createTimeline,Timeline} from './Playback';

const labels={won:'Отменено',busy:'Выполняется',late:'Уже завершено'};
export default function CancelLab(){
  const [mode,setMode]=createSignal<CancelMode>('busy');
  const [first,setFirst]=createSignal(false);
  const trace=createMemo(()=>cancelTrace(mode(),first()));
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const current=()=>trace()[step()];
  return <fieldset class="lab async-io cancel" disabled={!ready()} aria-label="Симуляция отмены чтения">
    <strong>Симуляция · Позднее завершение</strong>
    <p>Клиент перестал ждать. На каком шаге можно снова выдать буфер из пула?</p>
    <div class="row"><For each={['busy','late','won'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <label><input type="checkbox" checked={first()} onChange={e=>{rewind();setFirst(e.currentTarget.checked);}}/> Сначала разобрать результат чтения</label>
    <div class="io-record" aria-current={current().active===17?'step':undefined}>
      <b>17 · Чтение</b><code>{current().read}</code>
    </div>
    <div class="io-record" aria-current={current().active===91?'step':undefined}>
      <b>91 · Отмена</b><code>{current().cancel}</code>
    </div>
    <div class="slots">
      <span aria-current={current().expired?'step':undefined}><small>Срок</small><b>{current().expired?'истёк':'идёт'}</b></span>
      <span aria-current={current().released?'step':undefined}><small>Буфер</small><b>{current().released?'свободен':'занят'}</b></span>
    </div>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setMode('busy');setFirst(false);}}/>
  </fieldset>;
}
