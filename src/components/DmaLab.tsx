import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { dmaTrace } from '../simulations/flow';
import Playback from './Playback';

const states={idle:'Ожидание',device:'Устройство',done:'Прерывание',ready:'Готов',error:'Ошибка'};
export default function DmaLab(){
  const [ready,setReady]=createSignal(false);
  const [reverse,setReverse]=createSignal(true);
  const [fault,setFault]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>dmaTrace(reverse(),fault()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab dma" disabled={!ready()} aria-label="Симуляция блочного чтения">
    <strong>Симуляция · Два запроса DMA</strong>
    <p>Метка 7 выдана первой. Какой буфер станет доступен раньше? Достаточно ли получить прерывание?</p>
    <div class="row">
      <button onClick={()=>{rewind();setReverse(!reverse());}}>Первым завершится · {reverse()?2:7}</button>
      <button aria-pressed={fault()?'true':'false'} onClick={()=>{rewind();setFault(!fault());}}>Сбой блока 6 · {fault()?'да':'нет'}</button>
    </div>
    <div class="slots"><For each={current().slots} keyed={false}>{slot=>
      <span aria-current={current().active===slot().tag?'step':undefined}>
        <small>Метка {slot().tag}</small>
        <b>Блок {slot().block}</b>
        <small>↓ {states[slot().phase]}</small>
        <b>Буфер {slot().buffer}</b>
        <code>{slot().available||'—'}</code>
      </span>
    }</For></div>
    <small>Внизу — доступные процессору байты. Прочерк означает, что использовать содержимое пока нельзя.</small>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setReverse(true);setFault(false);}}>Сбросить</button>
  </fieldset>;
}
