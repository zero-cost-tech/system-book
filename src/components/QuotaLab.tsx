import {createMemo,createSignal,For} from 'solid-js';
import {quotaTrace} from '../simulations/virtualization';
import {createTimeline,Timeline} from './Playback';

export default function QuotaLab(){
  const [workers,setWorkers]=createSignal(2);
  const [quota,setQuota]=createSignal(5);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>quotaTrace(workers(),quota()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab isolation" disabled={!ready()} aria-label="Симуляция квоты группы">
    <strong>Симуляция · Один бюджет на всех</strong>
    <p>На сколько интервалов хватит квоты при одновременной работе потоков?</p>
    <label>Потоки · {workers()}
      <input type="range" min="1" max="3" value={workers()} onInput={e=>{rewind();setWorkers(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Бюджет CPU · {quota()} мс на 10 мс
      <input type="range" min="1" max="12" value={quota()} onInput={e=>{rewind();setQuota(e.currentTarget.valueAsNumber);}}/>
    </label>
    <small>cpu.max · {quota()*1000} 10000</small>
    <table class="reader-grid">
      <thead><tr><th scope="col">мс</th><For each={trace().slice(1)} keyed={false}>{(s,i)=>
        <th scope="col" aria-current={step()===i+1?'step':undefined}>{s().elapsed}</th>
      }</For></tr></thead>
      <tbody><For each={[1,2,3]}>{n=>
        <tr><th scope="row">П{n}</th><For each={trace().slice(1)} keyed={false}>{(s,i)=>
          <td aria-current={step()===i+1?'step':undefined}>{n>workers()?'—':i>=step()?'·':s().running>=n?'✓':'×'}</td>
        }</For></tr>
      }</For></tbody>
    </table>
    <small>✓ Работа · × Квоты нет · — Нет потока · Точка — будущий интервал</small>
    <div class="slots">
      <span><small>Прошло</small><b>{frame().elapsed} мс</b></span>
      <span><small>На CPU</small><b>{frame().used} мс</b></span>
      <span><small>Остаток</small><b>{frame().remaining} мс</b></span>
    </div>
    <output>{!step()?'Начало периода. Все потоки группы готовы.':frame().running?
      'В последнюю миллисекунду работало потоков · '+frame().running+'. Каждый потратил по 1 мс.':
      'Бюджет исчерпан. До следующего периода группа ждёт.'}</output>
    <Timeline step={step()} last={10} playing={playing()} seek={seek} play={play}
      reset={()=>{setWorkers(2);setQuota(5);}}/>
  </fieldset>;
}
