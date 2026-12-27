import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { offsetTrace,sampleBytes } from '../simulations/io';
import Playback from './Playback';

const bytes=Array.from(sampleBytes);
export default function OffsetLab(){
  const [ready,setReady]=createSignal(false);
  const [duplicate,setDuplicate]=createSignal(true);
  const [first,setFirst]=createSignal(2);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>offsetTrace(duplicate(),first()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab offsets" disabled={!ready()} aria-label="Симуляция файловых дескрипторов">
    <strong>Симуляция · Два способа получить номер 4</strong>
    <p>Какой байт прочитает номер 4 в первый раз? Что изменится, когда номер 3 выдадут заново?</p>
    <button onClick={()=>{rewind();setDuplicate(!duplicate());}}>Номер 4 · {duplicate()?'дубликат':'новое открытие'}</button>
    <label>Первое чтение через 3 · {first()} Б
      <input type="range" min="1" max="4" value={first()} onInput={e=>{rewind();setFirst(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="slots"><For each={bytes}>{(byte,i)=>
      <span aria-current={current().bytes.includes(byte)?'true':undefined}><small>{i()}</small><code>{byte}</code></span>
    }</For></div>
    <small>Рамка на файле отмечает прочитанные байты. Под номером указаны описание и следующая позиция.</small>
    <div class="slots"><For each={['left','right'] as const}>{(side,i)=>{
      const file=()=>current()[side];
      return <span aria-current={current().fd===i()+3?'step':undefined}>
        <small>Номер {i()+3}</small><b>{file()?.id ?? 'свободен'}</b>
        <code>{file()?'→ '+file()!.offset:'—'}</code>
      </span>;
    }}</For></div>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setFirst(2);setDuplicate(true);}}>Сбросить</button>
  </fieldset>;
}
