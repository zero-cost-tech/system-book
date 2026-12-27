import {createMemo,createSignal,For} from 'solid-js';
import {reactorTrace} from '../simulations/async-io';
import {createTimeline,Timeline} from './Playback';

export default function ReactorLab(){
  const [budget,setBudget]=createSignal(2);
  const [cut,setCut]=createSignal(false);
  const trace=createMemo(()=>reactorTrace(budget(),cut()));
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const current=()=>trace()[step()];
  return <fieldset class="lab async-io reactor" disabled={!ready()} aria-label="Симуляция реактора">
    <strong>Симуляция · Два сокета, один поток исполнения</strong>
    <p>Какой обработчик первым соберёт целую запись?</p>
    <label>За один ход · до {budget()} Б
      <input type="range" min="1" max="3" value={budget()} onInput={e=>{rewind();setBudget(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label><input type="checkbox" checked={cut()} onChange={e=>{rewind();setCut(e.currentTarget.checked);}}/> Оборвать A перед Z</label>
    <p>На очереди · <code>{current().ready.join(' → ')||'никого'}</code></p>
    <For each={['A','B'] as const}>{id=>
      <div class="io-record" aria-current={current().active===id?'step':undefined}>
        <b>{id} · {current()[id].status}</b>
        <span>В сокете · <code>{current().queues[id]||'—'}</code></span>
        <span>Тело · <code>{current()[id].body.padEnd(current()[id].length,'·')||'—'}</code></span>
      </div>
    }</For>
    <small>Черта отмечает последний ход, точки — недостающие байты тела.</small>
    <output>Шаг {step()} · {current().active?current().active+' → '+(current().chunk?current().chunk+'. ':''):''}{current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setBudget(2);setCut(false);}}/>
  </fieldset>;
}
