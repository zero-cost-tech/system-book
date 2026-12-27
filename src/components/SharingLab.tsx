import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { sharingTrace } from '../simulations/atomic';
import { Timeline } from './Playback';

export default function SharingLab(){
  const [ready,setReady]=createSignal(false);
  const [offset,setOffset]=createSignal(4);
  const [alternate,setAlternate]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>sharingTrace(offset(),alternate()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab sharing" disabled={!ready()} aria-label="Симуляция права записи на строку">
    <strong>Симуляция · Две строки по 16 Б</strong>
    <p>Ядро A пишет по смещению 0. Когда ядру B понадобится та же строка?</p>
    <label>Смещение B · {offset()} Б
      <input type="range" min="0" max="28" step="4" value={offset()} onInput={e=>{rewind();setOffset(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setAlternate(!alternate());}}>Порядок · {alternate()?'ABABABAB':'AAAABBBB'}</button>
    <p><b>{offset()===0?'Один счётчик':offset()<16?'Разные поля одной строки':'Разные строки'}</b></p>
    <For each={[0,1]}>{line=>
      <div class="cache-owner" data-owner={current().owners[line]??undefined}>
        Строка {line} · Право у {current().owners[line]??'—'}
        <div class="slots"><For each={[0,1,2,3]}>{n=>{
          const i=line*4+n;
          const active=()=>current().writer!==null&&(current().writer==='A'?0:offset())===4*i;
          return <span aria-current={active()?'step':undefined}>
            <small>{4*i} Б</small><b>{current().cells[i]}</b>
            <code>{i===0?'A':''}{offset()===4*i?'B':''}</code>
          </span>;
        }}</For></div>
      </div>
    }</For>
    <p>Первичных выдач · {current().firsts}<br/><b>Передач между ядрами · {current().transfers}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setOffset(4);setAlternate(true);}}/>
  </fieldset>;
}
