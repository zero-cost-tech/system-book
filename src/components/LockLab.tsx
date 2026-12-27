import { createMemo,createSignal,onSettled } from 'solid-js';
import { lockTrace } from '../simulations/sync';
import { Timeline } from './Playback';

export default function LockLab(){
  const [ready,setReady]=createSignal(false);
  const [ordered,setOrdered]=createSignal(false);
  const [first,setFirst]=createSignal<'A'|'B'>('A');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>lockTrace(ordered(),first()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab locks" disabled={!ready()} aria-label="Симуляция порядка захвата">
    <strong>Симуляция · Два мьютекса</strong>
    <p>A берёт X, затем Y. Сможет ли B выполнить оба захвата? Когда появится первая стрелка ожидания?</p>
    <div class="row">
      <button onClick={()=>{rewind();setOrdered(!ordered());}}>B · {ordered()?'X → Y':'Y → X'}</button>
      <button onClick={()=>{rewind();setFirst(first()==='A'?'B':'A');}}>Начинает {first()}</button>
    </div>
    <div class="slots">
      <span aria-current={current().owners.X?'true':undefined}>Владелец X<b>{current().owners.X??'—'}</b></span>
      <span aria-current={current().owners.Y?'true':undefined}>Владелец Y<b>{current().owners.Y??'—'}</b></span>
    </div>
    <svg viewBox="0 0 300 108" aria-hidden="true">
      <circle cx="32" cy="54" r="29"/><circle cx="268" cy="54" r="29"/>
      <text x="32" y="61">A</text><text x="268" y="61">B</text>
      <g data-edge={current().a?'true':'false'}>
        <path d="M58 38 Q150 -27 242 38 l-18 -1 m18 1 l-7 -16"/>
        <text x="150" y="35">ждёт {current().wants.A}</text>
      </g>
      <g data-edge={current().b?'true':'false'}>
        <path d="M242 70 Q150 135 58 70 l18 1 m-18 -1 l7 16"/>
        <text x="150" y="86">ждёт {current().wants.B}</text>
      </g>
    </svg>
    <div>A {current().a?'ждёт B':'не зависит от B'} · B {current().b?'ждёт A':'не зависит от A'}</div>
    <p><b>{current().cycle?'Цикл ожидания':'Цикла нет'}</b> · Завершено {current().completed} из 2</p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setOrdered(false);setFirst('A');}}/>
  </fieldset>;
}
