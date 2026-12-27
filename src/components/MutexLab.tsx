import { createMemo,createSignal,onSettled } from 'solid-js';
import { mutexTrace } from '../simulations/sync';
import Playback from './Playback';

export default function MutexLab(){
  const [ready,setReady]=createSignal(false);
  const [amount,setAmount]=createSignal(2);
  const [split,setSplit]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>mutexTrace(amount(),split()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab mutex" disabled={!ready()} aria-label="Симуляция мьютекса">
    <strong>Симуляция · Восемь мест</strong>
    <p>A переносит места из свободных в занятые. Когда B сможет увидеть неверную сумму?</p>
    <label>Перенести мест · {amount()}
      <input type="range" min="1" max="6" value={amount()} onInput={e=>{rewind();setAmount(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setSplit(!split());}}>Захват · {split()?'для каждого поля':'на весь перенос'}</button>
    <div class="protected-pair" data-locked={current().owner??undefined}>
      <b>Владелец · {current().owner??'нет'}</b>
      <div class="slots">
        <span><small>Свободно</small><b>{current().free}</b></span>
        <span><small>Занято</small><b>{current().used}</b></span>
      </div>
      Сумма полей · {current().free+current().used}
    </div>
    <p>Поток B · {current().waiting?'ждёт':current().owner==='B'?'внутри':current().observed===null?'не входил':'вышел'}<br/>
      Результат B · <b>{current().observed??'—'}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setAmount(2);setSplit(false);}}>Сбросить</button>
  </fieldset>;
}
