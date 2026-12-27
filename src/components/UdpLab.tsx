import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { udpTrace,type DatagramMode } from '../simulations/network';
import { Timeline } from './Playback';

const labels={ordered:'По порядку',mixed:'Потеря и повтор',other:'Другой порт'};
export default function UdpLab(){
  const [ready,setReady]=createSignal(false);
  const [mode,setMode]=createSignal<DatagramMode>('ordered');
  const [limit,setLimit]=createSignal(2);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const model=createMemo(()=>udpTrace(limit(),mode()));
  const current=()=>model().trace[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab udp" disabled={!ready()} aria-label="Симуляция приёма UDP">
    <strong>Симуляция · Один вызов приёма</strong>
    <p>Если для CDE есть лишь два байта, что придёт следующим вызовом?</p>
    <div class="row"><For each={['ordered','mixed','other'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <label>Место в буфере службы 5300 · {limit()} Б
      <input type="range" min="1" max="3" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <b>Отправлены по порядку</b>
    <div class="slots"><For each={model().datagrams}>{(d,i)=>
      <span aria-current={current().active===i()?'step':undefined}>
        <code>{d}</code><small>→ {mode()==='other'&&i()===1?5301:5300}</small>
      </span>
    }</For></div>
    <b>Результаты приёма на 5300</b>
    <div class="slots"><For each={[0,1,2]}>{i=>
      <span><small>Вызов {i+1}</small><code>{current().received[i]??'—'}</code></span>
    }</For></div>
    <small>Тире — результата нет. Рамка отмечает доставленную датаграмму на этом шаге.</small>
    <p>Отброшено из-за размера буфера · <b>{current().discarded} Б</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={model().trace.length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setLimit(2);setMode('ordered');}}/>
  </fieldset>;
}
