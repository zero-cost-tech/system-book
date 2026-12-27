import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { frameLayout,transmitTrace,type TransmitMode } from '../simulations/network';
import { Timeline } from './Playback';

const modes={normal:'По правилам',early:'Ранняя запись',drop:'Потеря кадра'};
export default function EthernetLab(){
  const [ready,setReady]=createSignal(false);
  const [mode,setMode]=createSignal<TransmitMode>('normal');
  const [size,setSize]=createSignal(10);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>transmitTrace(size(),mode()));
  const current=()=>trace()[step()];
  const layout=()=>frameLayout(size());
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab ethernet" disabled={!ready()} aria-label="Симуляция отправки через адаптер">
    <strong>Симуляция · Кому принадлежит буфер?</strong>
    <p>Метка первого кадра — A. Когда можно записать вместо неё B для следующей передачи?</p>
    <div class="row"><For each={['normal','early','drop'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{modes[m]}</button>
    }</For></div>
    <label>Данные приложения · {size()} Б
      <input type="range" min="1" max="64" value={size()} onInput={e=>{rewind();setSize(e.currentTarget.valueAsNumber);}}/>
    </label>
    <p>Дескриптор · {current().posted?'в очереди':'свободен'}<br/>
      Результат адаптера · {current().complete?'завершено':'ещё нет'}<br/>
      Запись в буфер · <b>{current().writable?'можно':'нельзя'}</b></p>
    <div class="slots">
      <span aria-current={step()<=2?'step':undefined}>Буфер<code>{current().buffer}</code><small>{layout().buffer} Б</small></span>
      <span aria-current={step()===3?'step':undefined}>DMA<code>{current().adapter||'—'}</code><small>→ карта</small></span>
      <span aria-current={step()===4?'step':undefined}>Линия<code>{current().wire||'—'}</code><small>{layout().frame} Б</small></span>
      <span aria-current={step()===7?'step':undefined}>Сосед<code>{current().received||'—'}</code><small>приём</small></span>
    </div>
    <small>Отмечаем последнюю метку на каждом участке. Тире — метки ещё нет. Размеры указаны для выбранной передачи.</small>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setSize(10);setMode('normal');}}/>
  </fieldset>;
}
