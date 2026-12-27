import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { happensBeforeTrace } from '../simulations/atomic';
import { Timeline } from './Playback';

export default function HappensBeforeLab(){
  const [ready,setReady]=createSignal(false);
  const [left,setLeft]=createSignal(true);
  const [right,setRight]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>happensBeforeTrace(left(),right()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab hb" disabled={!ready()} aria-label="Симуляция пути happens-before">
    <strong>Симуляция · Через посредника</strong>
    <p>A уже владеет M, B владеет N. Есть ли путь от записи A до чтения C?</p>
    <div class="row">
      <button onClick={()=>{rewind();setLeft(!left());}}>B берёт · {left()?'M':'X'}</button>
      <button onClick={()=>{rewind();setRight(!right());}}>C берёт · {right()?'N':'Y'}</button>
    </div>
    <ol><For each={trace()}>{(s,i)=>
      <li data-path={step()<i()?'next':s.reached?'yes':'no'} aria-current={step()===i()?'step':undefined}>
        <b>{i()===0?'●':s.linked?'↓':'×'}</b>
        <span>{s.event}</span>
        <small>{i()===0?'исток':!s.linked?'разрыв':i()%2?'в потоке':'передача'}</small>
      </li>
    }</For></ol>
    <small>● — начало, ↓ — ребро, × — нет ребра. Рамка отмечает рассматриваемое событие.</small>
    <p><b>{step()===0?'Начало в A':current().reached?'Есть путь от записи':'Нет пути от записи'}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setLeft(true);setRight(true);}}/>
  </fieldset>;
}
