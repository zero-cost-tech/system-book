import { createMemo,createSignal,onSettled } from 'solid-js';
import { bufferTrace } from '../simulations/flow';
import Playback from './Playback';

export default function BufferLab(){
  const [ready,setReady]=createSignal(false);
  const [capacity,setCapacity]=createSignal(4);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>bufferTrace(capacity()));
  const current=()=>trace()[step()];
  function change(n:number){play(false);seek(0);setCapacity(n);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab driver buffering" disabled={!ready()} aria-label="Симуляция буферизации">
    <strong>Симуляция · Шесть байтов по одному</strong>
    <p>Программа выдаёт ABCDEF. Сколько вызовов записи дойдёт до ядра? На каком шаге другой читатель увидит D?</p>
    <label>Ёмкость буфера · {capacity()} Б
      <input type="range" min="1" max="6" value={capacity()} onInput={e=>change(e.currentTarget.valueAsNumber)}/>
    </label>
    <ol>
      <li aria-current={current().active==='stream'?'step':undefined}><b>Программа</b><span>{current().pending.padEnd(capacity(),'·')}</span></li>
      <li aria-current={current().active==='cache'?'step':undefined}><b>Кэш ядра</b><span>{current().cache.padEnd(6,'·')}</span></li>
      <li aria-current={current().active==='storage'?'step':undefined}><b>Носитель</b><span>{current().storage.padEnd(6,'·')}</span></li>
    </ol>
    <small>Точка — место без новых данных. Рамка отмечает действие текущего шага.</small>
    <div class="slots">
      <span><small>Вызовы write</small><b>{current().writes}</b></span>
      <span><small>Кэш изменён</small><b>{current().dirty?'Да':'Нет'}</b></span>
    </div>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>change(4)}>Сбросить</button>
  </fieldset>;
}
