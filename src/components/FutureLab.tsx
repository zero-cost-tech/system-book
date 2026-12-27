import {createMemo,createSignal,For} from 'solid-js';
import {futureTrace,type FutureMode} from '../simulations/async-io';
import {createTimeline,Timeline} from './Playback';

const labels={later:'Пока ждём',early:'Уже готово',failure:'Ошибка'};
const lines=['Запомнить сумму','Дождаться числа','Вернуть сумму с числом','Обработать ошибку'];
export default function FutureLab(){
  const [mode,setMode]=createSignal<FutureMode>('later');
  const [initial,setInitial]=createSignal(5);
  const trace=createMemo(()=>futureTrace(mode(),initial()));
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const current=()=>trace()[step()];
  return <fieldset class="lab async-io futures" disabled={!ready()} aria-label="Симуляция приостановки корутины">
    <strong>Симуляция · Когда изменится сумма?</strong>
    <p>Задача ждёт очередное число. В каком состоянии она встретит уведомление?</p>
    <div class="row"><For each={['later','early','failure'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <label>Начальная сумма · {initial()}
      <input type="range" min="0" max="8" value={initial()} onInput={e=>{rewind();setInitial(e.currentTarget.valueAsNumber);}}/>
    </label>
    <For each={lines}>{(line,i)=>
      <div class="io-record" aria-current={current().line===i()+1?'step':undefined}>
        <span>{current().line===i()+1?'▸ ':''}{i()+1}. {line}</span>
      </div>
    }</For>
    <p>Результат · <b>{current().future}</b><br/>
      Задача · <b>{current().task}</b><br/>Сумма · <code>{current().total}</code></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setMode('later');setInitial(5);}}/>
  </fieldset>;
}
