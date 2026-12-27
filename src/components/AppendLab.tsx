import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { appendTrace,type Expansion } from '../simulations/algorithms';
import Playback from './Playback';

const positions=Array.from({length:16},(_,i)=>i);
export default function AppendLab() {
  const [ready,setReady]=createSignal(false);
  const [mode,setMode]=createSignal<Expansion>('double');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const events=createMemo(()=>appendTrace(positions.length,mode()));
  const current=()=>events()[step()-1];
  function reset(next:Expansion) {
    play(false);
    seek(0);
    setMode(next);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab append" disabled={!ready()} aria-label="Симуляция расширения массива">
    <strong>Симуляция · Цена добавления</strong>
    <p>Предскажите число старых элементов, которые придётся скопировать на пятом шаге.</p>
    <div class="row">
      <button aria-pressed={mode()==='double'?'true':'false'} onClick={()=>reset('double')}>Удваивать</button>
      <button aria-pressed={mode()==='one'?'true':'false'} onClick={()=>reset('one')}>Добавлять место</button>
    </div>
    <div class="address-map">
      <For each={positions}>{i=>
        <span data-state={i===step()-1?'request':i<(current()?.copied??0)?'extra':undefined}>
          {i<step()?i+1:i<(current()?.capacity??1)?'·':'—'}
        </span>
      }</For>
    </div>
    <small>Числа — значения. Точка — свободное место, тире — вне ёмкости. Пунктиром отмечены копии, подчёркнут новый элемент.</small>
    <Playback step={step()} last={positions.length} playing={playing()} seek={seek} play={play}/>
    <output>Длина — {step()} · Ёмкость — {current()?.capacity??1}<br/>
      Копий на шаге — {current()?.copied??0} · Всего копий — {current()?.total??0}</output>
    <div class="spikes" aria-hidden="true">
      <For each={events()}>{(entry,i)=>
        <svg viewBox="0 0 10 54">
          <rect x="1" y={i()<step()?48-entry.copied*3:48} width="8" height={i()<step()?entry.copied*3:0} fill="var(--accent)"/>
          <rect x="1" y="48" width="8" height={i()<step()?3:0} fill="var(--warm)"/>
          <path d="M0 53H10" stroke="var(--line)"/>
        </svg>
      }</For>
    </div>
    <p>Столбец — все записи на шаге. В основании одна новая, выше — копии. Всего записей — {current()?.writes??0}.</p>
    <button onClick={()=>reset('double')}>Сбросить</button>
  </fieldset>;
}
