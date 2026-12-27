import { createMemo,createSignal,onSettled } from 'solid-js';
import { casTrace } from '../simulations/atomic';
import { Timeline } from './Playback';

export default function CasLab(){
  const [ready,setReady]=createSignal(false);
  const [increment,setIncrement]=createSignal(1);
  const [recompute,setRecompute]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>casTrace(increment(),recompute()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab cas" disabled={!ready()} aria-label="Симуляция CAS">
    <strong>Симуляция · Прибавить два</strong>
    <p>A готовит замену 5 на 7. Что произойдёт, если B успеет изменить число?</p>
    <label>Прибавление B · {increment()}
      <input type="range" min="0" max="4" value={increment()} onInput={e=>{rewind();setIncrement(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setRecompute(!recompute());}}>При отказе · {recompute()?'пересчитать':'оставить 7'}</button>
    <div class="slots">
      <span><small>A ждёт</small><b>{current().expected}</b></span>
      <span aria-current={current().expected===current().shared?'true':undefined}><small>Ячейка</small><b>{current().shared}</b></span>
      <span><small>A пишет</small><b>{current().desired}</b></span>
    </div>
    <small>Рамка при совпадении ожидаемого и общего значений. Справа — предложение A.</small>
    <p>Попыток · {current().attempts}<br/>Последний CAS · <b>{current().success===null?'—':current().success?'успех':'отказ'}</b><br/>
      Целевая сумма · {7+increment()}</p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setIncrement(1);setRecompute(true);}}/>
  </fieldset>;
}
