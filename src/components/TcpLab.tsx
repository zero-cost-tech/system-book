import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { tcpTrace,type TcpMode } from '../simulations/network';
import { Timeline } from './Playback';

const labels={gap:'Потеря CD',late:'Задержка CD','lost-ack':'Потеря ACK',ordered:'По порядку'};
export default function TcpLab(){
  const [ready,setReady]=createSignal(false);
  const [mode,setMode]=createSignal<TcpMode>('gap');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const model=createMemo(()=>tcpTrace(mode()));
  const current=()=>model().trace[step()];
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab tcp" disabled={!ready()} aria-label="Симуляция накопительных подтверждений">
    <strong>Симуляция · Какого байта не хватает?</strong>
    <p>Отправлены AB, CD и EF. Какой ответ получит отправитель, если EF обгонит CD?</p>
    <div class="row"><For each={['gap','late','lost-ack','ordered'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{play(false);seek(0);setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <p>Байты у получателя</p>
    <div class="slots"><For each={Array.from(model().data)}>{(byte,i)=>{
      const number=()=>model().base+i();
      return <span aria-current={number()===current().expected?'step':undefined}
        data-ready={number()<current().expected?'yes':undefined}>
        <small>{number()}</small><code>{current().buffer[i()]?byte:'—'}</code>
      </span>;
    }}</For></div>
    <small>Рамка — следующий ожидаемый байт. Тире — ещё не получен. Подчёркнут непрерывный участок с начала.</small>
    <p>Доступно по порядку · <code>{current().available||'—'}</code><br/>
      Получатель ждёт · <b>{current().expected}</b><br/>
      ACK у отправителя · <b>{current().acked}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={model().trace.length-1} playing={playing()} seek={seek} play={play}
      reset={()=>setMode('gap')}/>
  </fieldset>;
}
