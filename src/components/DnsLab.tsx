import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { dnsTrace } from '../simulations/network';
import { Timeline } from './Playback';

export default function DnsLab(){
  const [ready,setReady]=createSignal(false);
  const [at,setAt]=createSignal(29);
  const [truncated,setTruncated]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>dnsTrace(at(),truncated()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab dns" disabled={!ready()} aria-label="Симуляция кэша DNS">
    <strong>Симуляция · Два запроса об одном имени</strong>
    <p>Адрес меняется на 10-й секунде. Когда клиент впервые сможет узнать новый ответ из свежего запроса?</p>
    <label>Повтор через {at()} с
      <input type="range" min="10" max="60" value={at()} onInput={e=>{rewind();setAt(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setTruncated(!truncated());}}>Ответ зоны по UDP · {truncated()?'усечён':'полный'}</button>
    <div class="net-stages">
      <For each={trace()}>{(s,i)=><span aria-current={i()===step()?'step':undefined} data-past={i()<step()?'yes':undefined}>
        {s.stage}<small>{s.time} с</small>
      </span>}</For>
    </div>
    <div class="slots">
      <span><b>Источник</b><code>{current().source}</code></span>
      <span><b>Кэш</b><code>{current().answer||'—'}</code></span>
    </div>
    <small>Тире — подходящей записи пока нет. Считаем запросы резолвера за пределы его кэша.</small>
    <p>Осталось · <b>{current().remaining} с</b><br/>
      Внешних запросов · <b>{current().queries}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setAt(29);setTruncated(false);}}/>
  </fieldset>;
}
