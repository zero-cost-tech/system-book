import {createMemo,createSignal} from 'solid-js';
import {receiveTrace} from '../simulations/async-io';
import {createTimeline,Timeline} from './Playback';

export default function NonblockingLab(){
  const [blocking,setBlocking]=createSignal(false);
  const [empty,setEmpty]=createSignal(false);
  const [limit,setLimit]=createSignal(2);
  const trace=createMemo(()=>receiveTrace(blocking(),limit(),empty()));
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const current=()=>trace()[step()];
  return <fieldset class="lab async-io nonblocking" disabled={!ready()} aria-label="Симуляция приёма из потока">
    <strong>Симуляция · От тишины до конца потока</strong>
    <p>Получатель начинает первым. Сколько раз ему придётся вызвать recv?</p>
    <div class="row">
      <button aria-pressed={blocking()?'false':'true'} onClick={()=>{rewind();setBlocking(false);}}>Без ожидания</button>
      <button aria-pressed={blocking()?'true':'false'} onClick={()=>{rewind();setBlocking(true);}}>С ожиданием</button>
    </div>
    <label><input type="checkbox" checked={empty()} onChange={e=>{rewind();setEmpty(e.currentTarget.checked);}}/> Закончить без данных</label>
    <label>Место в буфере · {limit()} Б
      <input type="range" min="1" max="4" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="slots">
      <span aria-current={current().ended?'step':undefined}><small>Источник</small><b>{current().ended?'закрыт':'открыт'}</b></span>
      <span aria-current={current().queue?'step':undefined}><small>Очередь</small><code>{current().queue||'—'}</code></span>
      <span aria-current={Number(current().result)>0?'step':undefined}><small>Принято</small><code>{current().received||'—'}</code></span>
    </div>
    <p>Вызовов · <b>{current().calls}</b><br/>Сейчас · <code>{current().result}</code></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setLimit(2);setEmpty(false);setBlocking(false);}}/>
  </fieldset>;
}
