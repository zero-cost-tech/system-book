import { createMemo,createSignal,onSettled } from 'solid-js';
import { relayTrace } from '../simulations/flow';
import Playback from './Playback';

export default function RelayLab(){
  const [ready,setReady]=createSignal(false);
  const [size,setSize]=createSignal(4);
  const [reference,setReference]=createSignal(true);
  const [early,setEarly]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>relayTrace(reference(),early(),size()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab driver relay" disabled={!ready()} aria-label="Симуляция передачи по ссылке">
    <strong>Симуляция · Когда можно заменить первый байт?</strong>
    <p>Поменяйте A на X до чтения или после него. В каком случае читатель получит X?</p>
    <label>Длина · {size()} Б
      <input type="range" min="1" max="6" value={size()} onInput={e=>{rewind();setSize(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row">
      <button onClick={()=>{rewind();setReference(!reference());}}>Передача · {reference()?'ссылка':'копия'}</button>
      <button onClick={()=>{rewind();setEarly(!early());}}>Замена · {early()?'до чтения':'после чтения'}</button>
    </div>
    <ol>
      <li aria-current={current().active==='source'?'step':undefined}><b>Источник S</b><span>{current().source}</span></li>
      <li aria-current={current().active==='user'?'step':undefined}><b>Программа</b><span>{current().user||'—'}</span></li>
      <li aria-current={current().active==='queue'?'step':undefined}><b>Очередь</b><span>{current().queue||'—'}</span></li>
      <li aria-current={current().active==='reader'?'step':undefined}><b>Читатель</b><span>{current().received||'—'}</span></li>
    </ol>
    <div class="slots">
      <span><small>Копирование через границу</small><b>{current().copies} Б</b></span>
      <span><small>Есть ссылка в очереди</small><b>{current().held?'Да':'Нет'}</b></span>
    </div>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setSize(4);setReference(true);setEarly(false);}}>Сбросить</button>
  </fieldset>;
}
