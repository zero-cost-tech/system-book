import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { streamTrace,type StreamFault } from '../simulations/ipc';
import { Timeline } from './Playback';

const labels={none:'По формату',header:'Часть заголовка',short:'Обрыв текста',limit:'Длина 4',encoding:'Ошибка UTF-8'};

export default function StreamLab(){
  const [ready,setReady]=createSignal(false);
  const [fault,setFault]=createSignal<StreamFault>('none');
  const [limit,setLimit]=createSignal(3);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>streamTrace(limit(),fault()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  function state(i:number){
    const s=current();
    return i>=s.cursor?'next':i>=s.cursor-s.pending.length?'pending':'done';
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab stream" disabled={!ready()} aria-label="Симуляция разбора сообщений">
    <strong>Симуляция · Границы в потоке</strong>
    <p>Сколько записей удастся выдать после второго чтения? Предел текста одной записи — 3 Б.</p>
    <div class="row"><For each={['none','header','short','limit','encoding'] as const}>{f=>
      <button aria-pressed={fault()===f?'true':'false'} onClick={()=>{rewind();setFault(f);}}>{labels[f]}</button>
    }</For></div>
    <label>Порция до {limit()} Б
      <input type="range" min="1" max="10" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="wire"><For each={current().wire} keyed={false}>{(value,i)=>
      <code data-state={state(i)}>{value()}</code>
    }</For></div>
    <small>Байты в hex. Рамка — прочитано и ждёт разбора, галочка — проверено, без метки — впереди.</small>
    <p>Остаток · {current().pending.length} Б<br/><b>Записей · {current().messages.length}</b></p>
    <ol><For each={current().messages}>{item=>
      <li>{item.urgent?'Срочно':'Обычно'} · {item.text?'«'+item.text+'»':'пустой текст'}</li>
    }</For></ol>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setLimit(3);setFault('none');}}/>
  </fieldset>;
}
