import { createMemo,createSignal,onSettled } from 'solid-js';
import { observationTrace } from '../simulations/atomic';
import { Timeline } from './Playback';

const word=(n:number|null)=>n===null?'—':n.toString(16).toUpperCase().padStart(4,'0');

export default function ObservationLab(){
  const [ready,setReady]=createSignal(false);
  const [flagFirst,setFlagFirst]=createSignal(true);
  const [late,setLate]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>observationTrace(flagFirst(),late()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab observation" disabled={!ready()} aria-label="Симуляция видимости двух записей">
    <strong>Симуляция · Данные и флаг</strong>
    <p>A пишет D, затем F. B читает F, затем D. Обязательно ли вместе с единицей придёт новое слово?</p>
    <div class="row">
      <button onClick={()=>{rewind();setFlagFirst(!flagFirst());}}>Первым видно {flagFirst()?'F':'D'}</button>
      <button onClick={()=>{rewind();setLate(!late());}}>Второе обновление · {late()?'между чтениями':'после чтений'}</button>
    </div>
    <div class="observations">
      <b>Состояние</b><b>F</b><b>D · hex</b>
      <span>У A</span>
      <code data-new={current().flag?'yes':undefined}>{current().flag}</code>
      <code data-new={current().data===0xff00?'yes':undefined}>{word(current().data)}</code>
      <span>Видно B</span>
      <code data-new={current().visibleFlag?'yes':undefined}>{current().visibleFlag}</code>
      <code data-new={current().visibleData===0xff00?'yes':undefined}>{word(current().visibleData)}</code>
      <span>Прочитал B</span>
      <code data-new={current().readFlag?'yes':undefined}>{current().readFlag??'—'}</code>
      <code data-new={current().readData===0xff00?'yes':undefined}>{word(current().readData)}</code>
    </div>
    <small>Подчёркнуты новые значения. Тире — чтения ещё не было.</small>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setFlagFirst(true);setLate(false);}}/>
  </fieldset>;
}
