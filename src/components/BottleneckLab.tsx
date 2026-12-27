import {createMemo,createSignal,For} from 'solid-js';
import {servicePlan} from '../simulations/performance';
import {createTimeline,Timeline} from './Playback';
const ids=[1,2,3,4,5];

export default function BottleneckLab(){
  const [cpu,setCpu]=createSignal(2);
  const [io,setIo]=createSignal(4);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const model=createMemo(()=>servicePlan(cpu(),io(),ids.length));
  const now=()=>model().timeline[step()];
  return <fieldset class="lab performance bottleneck" disabled={!ready()} aria-label="Симуляция работы процессора и устройства">
    <strong>Симуляция · Пять заявок подряд</strong>
    <p>Что даст сокращение времени CPU вдвое? Сравните срок первой и последней выдачи.</p>
    <label>CPU на заявку · {cpu()} мс
      <input type="range" min="1" max="6" value={cpu()} onInput={e=>{rewind();setCpu(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Устройство на заявку · {io()} мс
      <input type="range" min="1" max="6" value={io()} onInput={e=>{rewind();setIo(e.currentTarget.valueAsNumber);}}/>
    </label>
    <For each={['computing','transferring'] as const}>{kind=>
      <div>
        <b>{kind==='computing'?'CPU':'Устройство'}</b>
        <div class="resource-band">
          <For each={ids}>{id=>{
            const job=()=>model().jobs[id-1];
            const start=()=>kind==='computing'?job().start:job().dispatch;
            const size=()=>kind==='computing'?cpu():io();
            return <span aria-current={now()[kind]===id?'step':undefined} data-narrow={size()*16<model().end?'yes':undefined}
              style={{left:start()*100/model().end+'%',width:size()*100/model().end+'%'}}>{id}</span>;
          }}</For>
        </div>
      </div>
    }</For>
    <small>Вся шкала · от 0 до {model().end} мс. Цифры — номера заявок, пустоты — простой. Подчёркнута текущая работа.</small>
    <p>Первая выдача · {cpu()+io()} мс<br/>Между выдачами · {model().pace} мс<br/>Последняя выдача · {model().end} мс</p>
    <output>От {step()} до {step()+1} мс. CPU · {now().computing||'простой'}. Устройство · {now().transferring||'простой'}.
      Ждут устройство · {now().waiting}. К концу интервала выдано · {now().completed}.</output>
    <Timeline step={step()} last={model().timeline.length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setCpu(2);setIo(4);}}/>
  </fieldset>;
}
