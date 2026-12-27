import {createMemo,createSignal,For} from 'solid-js';
import {pressureTrace} from '../simulations/async-io';
import {createTimeline,Timeline} from './Playback';

export default function PressureLab(){
  const [capacity,setCapacity]=createSignal(4);
  const [limit,setLimit]=createSignal(3);
  const [period,setPeriod]=createSignal(2);
  const [cut,setCut]=createSignal(false);
  const trace=createMemo(()=>pressureTrace(capacity(),limit(),period(),cut()));
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const current=()=>trace()[step()];
  const state=(i:number)=>i<current().queue.length?'data':i<current().queue.length+current().reserved?'held':'free';
  return <fieldset class="lab async-io pressure" disabled={!ready()} aria-label="Симуляция обратного давления">
    <strong>Симуляция · Сколько поместится в очереди?</strong>
    <p>Получатель разбирает по два байта. Когда придётся остановить чтение?</p>
    <label>Ёмкость · {capacity()} Б
      <input type="range" min="2" max="8" value={capacity()} onInput={e=>{rewind();setCapacity(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>За приём · до {limit()} Б
      <input type="range" min="1" max="4" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Период в тактах · {period()}
      <input type="range" min="1" max="3" value={period()} onInput={e=>{rewind();setPeriod(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label><input type="checkbox" checked={cut()} onChange={e=>{rewind();setCut(e.currentTarget.checked);}}/> Обрыв перед L</label>
    <div>Источник · <code>{current().left||(current().eof?'EOF':'—')}</code></div>
    <div class="pressure-line"><For each={Array.from({length:capacity()},(_,i)=>i)}>{i=>
      <code data-cell={state(i)}>{current().queue[i]??(state(i)==='held'?'+':'·')}</code>
    }</For></div>
    <small>Буква — принят байт, плюс — резерв, точка — свободно. Слева начало очереди.</small>
    <p>Обработано · <code>{current().consumed||'—'}</code><br/>
      Резерв · <b>{current().reserved} Б</b><br/>Пауз приёма · <b>{current().pauses}</b></p>
    <output>Такт {current().tick} · {current().action}. {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setCapacity(4);setLimit(3);setPeriod(2);setCut(false);}}/>
  </fieldset>;
}
