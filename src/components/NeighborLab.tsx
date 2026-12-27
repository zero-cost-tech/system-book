import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { neighborTrace,type NeighborMode,type AddressWidth } from '../simulations/network';
import { Timeline } from './Playback';

const labels={lookup:'Найти адрес',cached:'Есть в кэше',timeout:'Без ответа'};
export default function NeighborLab(){
  const [ready,setReady]=createSignal(false);
  const [width,setWidth]=createSignal<AddressWidth>(32);
  const [local,setLocal]=createSignal(false);
  const [mode,setMode]=createSignal<NeighborMode>('lookup');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>neighborTrace(width(),local(),mode()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab neighbor" disabled={!ready()} aria-label="Симуляция разрешения адреса соседа">
    <strong>Симуляция · Первый кадр данных</strong>
    <p>Предскажите, чей MAC окажется рядом с IP получателя.</p>
    <div class="row">
      <button onClick={()=>{rewind();setWidth(width()===32?128:32);}}>{width()===32?'IPv4':'IPv6'}</button>
      <button onClick={()=>{rewind();setLocal(!local());}}>{local()?'Напрямую':'Через шлюз'}</button>
    </div>
    <div class="row"><For each={['lookup','cached','timeout'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <p>Ищем соседа · <b>{current().target||'—'}</b><br/>
      Запрос · <b>{current().request||'—'}</b></p>
    <div class="frame-shell" data-sent={current().sent?'yes':undefined}>
      <b>MAC назначения</b><code>{current().mac||'ещё нет'}</code>
      <div><b>IP назначения</b><code>{current().destination}</code></div>
    </div>
    <p>Кадр данных · <b>{current().sent?'отправлен':'не отправлен'}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setWidth(32);setMode('lookup');setLocal(false);}}/>
  </fieldset>;
}
