import {createMemo,createSignal,For} from 'solid-js';
import {epochTrace} from '../simulations/nonblocking';
import {createTimeline,Timeline} from './Playback';

export default function EpochLab(){
  const [hold,setHold]=createSignal(3);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>epochTrace(hold()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab parallel" disabled={!ready()} aria-label="Симуляция освобождения по эпохам">
    <strong>Симуляция · Пять удалений</strong>
    <p>Когда освободится первый узел? Сколько останется в памяти к концу?</p>
    <label>Раундов чтения в 0 · {hold()}
      <input type="range" min="0" max="5" value={hold()} onInput={e=>{rewind();setHold(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="slots">
      <span><small>Раунд</small><b>{frame().round}</b></span>
      <span><small>Эпоха</small><b>{frame().epoch}</b></span>
      <span aria-current={frame().active?'true':undefined}><small>Читатель</small><b>{frame().active?'0':'Вышел'}</b></span>
    </div>
    <small>Номер узла и эпоха удаления. ✓ Освобождён. Прочерк — ещё в списке.</small>
    <div class="packet-cells"><For each={[1,2,3,4,5]}>{i=>
      <span data-read={i<=frame().freed?'true':undefined} aria-current={frame().round===i?'step':undefined}>
        <small>{i}</small>{i>frame().round?'—':i<=frame().freed?'✓':frame().pending[i-1-frame().freed]}
      </span>
    }</For></div>
    <div class="io-record">Отложено · {frame().pending.length} · освобождено · {frame().freed}</div>
    <output>{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>setHold(3)}/>
  </fieldset>;
}
