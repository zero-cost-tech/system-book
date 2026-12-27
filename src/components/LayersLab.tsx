import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { frameLayout } from '../simulations/network';
import { Timeline } from './Playback';

const names=['Приложение','UDP','IPv4','Ethernet'];
export default function LayersLab(){
  const [ready,setReady]=createSignal(false);
  const [size,setSize]=createSignal(10);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const f=createMemo(()=>frameLayout(size()));
  const lengths=()=>[size(),f().udp,f().ip,f().frame];
  const note=()=>[
    'Программа передаёт одну порцию данных.',
    'Перед данными появился заголовок UDP длиной 8 Б.',
    'Заголовок IPv4 добавил 20 Б перед UDP.',
    `Перед пакетом добавлено 14 Б, после него — заполнение ${f().pad} Б и контрольное поле 4 Б.`,
  ][step()];
  const percent=(n:number)=>100*n/f().frame+'%';
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab layers" disabled={!ready()} aria-label="Симуляция вложения данных в кадр">
    <strong>Симуляция · Четыре длины</strong>
    <p>Увеличьте данные на байт. Всегда ли на столько же вырастет кадр?</p>
    <label>Данные приложения · {size()} Б
      <input type="range" min="0" max="64" value={size()} onInput={e=>{play(false);setSize(e.currentTarget.valueAsNumber);}}/>
    </label>
    <For each={names}>{(name,i)=>
      <div class="layer-band" aria-current={step()===i()?'step':undefined}>
        <b>{name}</b><code>{lengths()[i()]} Б</code>
        <div aria-hidden="true">
          <span style={{width:percent([42,34,14,0][i()])}}/>
          <span data-part="header" style={{width:percent([0,8,28,42][i()])}}/>
          <span data-part="data" style={{width:percent(size())}}/>
          <span data-part="padding" style={{width:percent(i()===3?f().pad:0)}}/>
          <span data-part="check" style={{width:percent(i()===3?4:0)}}/>
        </div>
      </div>
    }</For>
    <small>Порядок слева направо — заголовки, данные, штрихованное заполнение ({f().pad} Б) и контрольное поле. Длины полос пропорциональны байтам.</small>
    <output>Шаг {step()} · {note()}</output>
    <Timeline step={step()} last={3} playing={playing()} seek={seek} play={play} reset={()=>setSize(10)}/>
  </fieldset>;
}
