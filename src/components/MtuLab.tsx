import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { mtuTrace,type AddressWidth } from '../simulations/network';
import { Timeline } from './Playback';

export default function MtuLab(){
  const [ready,setReady]=createSignal(false);
  const [width,setWidth]=createSignal<AddressWidth>(32);
  const [payload,setPayload]=createSignal(1372);
  const [middle,setMiddle]=createSignal(1400);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const model=createMemo(()=>mtuTrace(width(),payload(),middle()));
  const current=()=>model().trace[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab mtu" disabled={!ready()} aria-label="Симуляция ограничений на размер IP-пакета">
    <strong>Симуляция · Три участка без дробления</strong>
    <p>На каком участке остановится пакет, если добавить один байт?</p>
    <button onClick={()=>{rewind();setWidth(width()===32?128:32);}}>{width()===32?'IPv4 · DF включён':'IPv6'}</button>
    <label>Данные приложения · {payload()} Б
      <input type="range" min="0" max="1472" value={payload()} onInput={e=>{rewind();setPayload(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>MTU участка 2 · {middle()} Б
      <input type="range" min="1280" max="1500" value={middle()} onInput={e=>{rewind();setMiddle(e.currentTarget.valueAsNumber);}}/>
    </label>
    <p>Размер пакета · {payload()} + {model().overhead} = <b>{model().packet} Б</b></p>
    <div class="slots"><For each={model().links} keyed={false}>{(limit,i)=>{
      const failed=()=>current().passed===i&&current().failed;
      return <span aria-current={i===step()-1?'step':undefined} data-failed={failed()?'yes':undefined}>
        <small>Участок {i+1}</small><code>{limit()} Б</code><b>{failed()?'Стоп':current().passed>i?'Прошёл':'—'}</b>
      </span>;
    }}</For></div>
    <small>Под номером указан MTU. Тире — участок ещё не пройден.</small>
    <p>Предел данных на пути · <b>{model().budget} Б</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={model().trace.length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setWidth(32);setMiddle(1400);setPayload(1372);}}/>
  </fieldset>;
}
