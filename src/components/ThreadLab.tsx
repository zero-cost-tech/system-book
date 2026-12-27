import { createMemo,createSignal,onSettled } from 'solid-js';
import { threadTrace,type Width } from '../simulations/threads';
import Playback from './Playback';

export default function ThreadLab(){
  const [ready,setReady]=createSignal(false);
  const [carriers,setCarriers]=createSignal<Width>(1);
  const [release,setRelease]=createSignal(true);
  const [close,setClose]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>threadTrace(carriers(),release(),close()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab threads" disabled={!ready()} aria-label="Симуляция потоков в одном процессе">
    <strong>Симуляция · Один файл XYZ</strong>
    <p>A читает байт, ждёт событие и читает ещё байт. Успеет ли B прочитать Y между этими вызовами?</p>
    <div class="row">
      <button onClick={()=>{rewind();setCarriers(carriers()===1?2:1);}}>Исполнителей · {carriers()}</button>
      <button onClick={()=>{rewind();setRelease(!release());}}>A {release()?'освобождает':'удерживает'} исполнителя</button>
      <button aria-pressed={close()?'true':'false'} onClick={()=>{rewind();setClose(!close());}}>B закрывает 3 · {close()?'да':'нет'}</button>
    </div>
    <p>Собственные результаты</p>
    <div class="slots">
      <span aria-current={current().task==='A'?'step':undefined}><small>Поток A</small><code>{current().a||'—'}</code></span>
      <span aria-current={current().task==='B'?'step':undefined}><small>Поток B</small><code>{current().b||'—'}</code></span>
    </div>
    <div class="shared">
      <b>Общая таблица процесса</b><br/>
      <span>{current().open?'Номер 3 → позиция '+current().offset:'Номер 3 свободен'}</span>
    </div>
    <p>Исполнитель шага · {current().carrier||'—'}<br/>A ждёт событие · {current().waiting?'да':'нет'}</p>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setCarriers(1);setRelease(true);setClose(false);}}>Сбросить</button>
  </fieldset>;
}
