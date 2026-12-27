import { createMemo,createSignal,onSettled,Show } from 'solid-js';
import { copyTrace } from '../simulations/virtual';
import Playback from './Playback';

export default function CopyLab() {
  const [ready,setReady]=createSignal(false);
  const [value,setValue]=createSignal(42);
  const [shared,setShared]=createSignal(false);
  const [spare,setSpare]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>copyTrace(shared(),spare(),value()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab copy" disabled={!ready()} aria-label="Симуляция копирования при записи">
    <strong>Симуляция · Две записи после fork</strong>
    <p>Пишет ребёнок. Что увидит родитель? Во второй раз пишем туда же число на единицу больше. После 255 берём 0.</p>
    <label>Первое значение · {value()}
      <input type="range" min="0" max="255" value={value()} onInput={e=>{rewind();setValue(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row">
      <button onClick={()=>{rewind();setShared(!shared());}}>Область · {shared()?'общая':'частная'}</button>
      <Show when={!shared()}><button aria-pressed={spare()?'true':'false'} onClick={()=>{rewind();setSpare(!spare());}}>Есть свободный кадр</button></Show>
    </div>
    <div class="slots">
      <span><small>Родитель</small><code>→ К0</code><b>{current().parent}</b></span>
      <span aria-current={current().child===1?'true':undefined}><small>Ребёнок</small><code>→ К{current().child}</code><b>{current().childValue}</b></span>
    </div>
    <small>Стрелка ведёт в кадр, снизу видимый байт. Рамка отмечает отдельную копию.</small>
    <p>Копий · {current().copies}<br/>Запись в таблице ребёнка · {current().blocked?'только чтение':'чтение и запись'}</p>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <button onClick={()=>{rewind();setValue(42);setShared(false);setSpare(true);}}>Сбросить</button>
  </fieldset>;
}
