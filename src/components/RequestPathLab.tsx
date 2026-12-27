import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { requestTrace,type PathFault } from '../simulations/network';
import { Timeline } from './Playback';

const labels={none:'Штатный путь',dns:'Молчит DNS',neighbor:'Нет ответа ARP',certificate:'Чужое имя',mtu:'Малый MTU',reply:'Потерян ответ'};
const results={pending:'ожидание',timeout:'тайм-аут',rejected:'отказ TLS',success:'успех'};
export default function RequestPathLab(){
  const [ready,setReady]=createSignal(false);
  const [fault,setFault]=createSignal<PathFault>('none');
  const [deadline,setDeadline]=createSignal(40);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>requestTrace(fault(),deadline()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab request-path" disabled={!ready()} aria-label="Симуляция сетевого запроса с общим сроком">
    <strong>Симуляция · Один запрос целиком</strong>
    <p>При каком сбое клиент не увидит ответа, хотя служба уже выполнила команду?</p>
    <div class="row"><For each={['none','dns','neighbor','certificate','mtu','reply'] as const}>{m=>
      <button aria-pressed={fault()===m?'true':'false'} onClick={()=>{rewind();setFault(m);}}>{labels[m]}</button>
    }</For></div>
    <label>Общий срок · {deadline()} мс
      <input type="range" min="20" max="50" value={deadline()} onInput={e=>{rewind();setDeadline(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="net-stages">
      <For each={trace()}>{(s,i)=>
        <span aria-current={i()===step()?'step':undefined} data-past={i()<step()?'yes':undefined}>
          {s.stage}<small>{s.time} мс</small>
        </span>
      }</For>
    </div>
    <small>Время модели от начала поиска. События службы и пути видны наблюдателю.</small>
    <p>Кадр запроса передан · <b>{current().sent?'да':'нет'}</b><br/>
      Получен ACK запроса · <b>{current().ack?'да':'нет'}</b><br/>
      Команда применена · <b>{current().applied?'да':'нет'}</b><br/>
      Итог клиента · <b>{results[current().outcome]}</b></p>
    <output>{current().time} мс · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setDeadline(40);setFault('none');}}/>
  </fieldset>;
}
