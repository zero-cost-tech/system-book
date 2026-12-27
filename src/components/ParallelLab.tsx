import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { parallelTrace,type Width } from '../simulations/threads';
import Playback from './Playback';

const labels={A:'A',B:'B',idle:'–'};
export default function ParallelLab(){
  const [ready,setReady]=createSignal(false);
  const [cores,setCores]=createSignal<Width>(1);
  const [delay,setDelay]=createSignal(2);
  const [work,setWork]=createSignal(3);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>parallelTrace(cores(),delay(),work()));
  const current=()=>trace()[step()];
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab parallel" disabled={!ready()} aria-label="Симуляция двух задач">
    <strong>Симуляция · Перекрытие работы</strong>
    <p>A нужно три интервала работы. После первого она может ждать ввод. Сколько времени займут обе задачи?</p>
    <div class="row"><For each={[1,2] as const}>{n=>
      <button aria-pressed={cores()===n?'true':'false'} onClick={()=>{rewind();setCores(n);}}>{n===1?'Одно ядро':'Два ядра'}</button>
    }</For></div>
    <label>Ожидание A · {delay()}
      <input type="range" min="0" max="4" value={delay()} onInput={e=>{rewind();setDelay(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Работа B · {work()}
      <input type="range" min="1" max="4" value={work()} onInput={e=>{rewind();setWork(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="lanes">
      <For each={trace().slice(1)} keyed={false}>{(frame,i)=>
        <div aria-current={step()===i+1?'step':undefined}>
          <small>{i}</small>
          <b data-run={step()>i?frame().first:undefined}>{step()>i?labels[frame().first]:'·'}</b>
          <Show when={cores()===2}><b data-run={step()>i?frame().second:undefined}>{step()>i?labels[frame().second]:'·'}</b></Show>
        </div>
      }</For>
    </div>
    <small>Над столбцом — начало интервала. У каждого ядра свой ряд. Точка — будущий шаг, тире — простой.</small>
    <p>Работа ядер · {current().cpu}<br/>Обе задачи на ядрах · {current().both}<br/>B работает, A ждёт ввод · {current().hidden}</p>
    <output>t = {step()} · {current().message}</output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Граница времени
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setCores(1);setDelay(2);setWork(3);}}>Сбросить</button>
  </fieldset>;
}
