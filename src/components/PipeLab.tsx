import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { pipeTrace,type PipeMode } from '../simulations/ipc';
import { Timeline } from './Playback';

const labels={clean:'Закрыть лишнее',extra:'Лишний писатель',broken:'Без читателей'};
const results={ready:'—',data:'данные',waiting:'ожидание',eof:'EOF',epipe:'EPIPE'};

export default function PipeLab(){
  const [ready,setReady]=createSignal(false);
  const [mode,setMode]=createSignal<PipeMode>('clean');
  const [limit,setLimit]=createSignal(2);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>pipeTrace(mode(),limit()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab pipe" disabled={!ready()} aria-label="Симуляция канала после fork">
    <strong>Симуляция · Один канал на двоих</strong>
    <p>Потомок читает до конца. Что должно произойти, чтобы он получил EOF?</p>
    <div class="row"><For each={['clean','extra','broken'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <label>Запрос read · {limit()} Б
      <input type="range" min="1" max="4" value={limit()} disabled={mode()==='broken'}
        onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="observations">
      <b>Открыто</b><b>R</b><b>W</b>
      <span>Родитель</span>
      <code data-new={current().parentRead?'yes':undefined}>{current().parentRead?'3':'—'}</code>
      <code data-new={current().parentWrite?'yes':undefined}>{current().parentWrite?'4':'—'}</code>
      <span>Потомок</span>
      <code data-new={current().childRead?'yes':undefined}>{current().childRead?'3':'—'}</code>
      <code data-new={current().childWrite?'yes':undefined}>{current().childWrite?'4':'—'}</code>
    </div>
    <small>R — чтение, W — запись. Тире — дескриптор закрыт.</small>
    <p>Буфер канала · {current().queue.length} Б</p>
    <div class="slots"><For each={[0,1,2,3]}>{i=>
      <span aria-current={current().queue[i]?'true':undefined}><code>{current().queue[i]??'·'}</code></span>
    }</For></div>
    <p>Получено · {current().received||'—'}<br/><b>Результат · {results[current().result]}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setMode('clean');setLimit(2);}}/>
  </fieldset>;
}
