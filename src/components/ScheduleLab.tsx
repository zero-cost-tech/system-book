import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { jobs,schedule } from '../simulations/scheduler';
import Playback from './Playback';

const symbols={A:'A',B:'B',C:'C',switch:'См',idle:'–'};
export default function ScheduleLab(props:{accounting?:boolean}) {
  const [ready,setReady]=createSignal(false);
  const [quantum,setQuantum]=createSignal(2);
  const [overhead,setOverhead]=createSignal(false);
  const [delay,setDelay]=createSignal(3);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const demands=()=>props.accounting?[4,2]:[4,2,1];
  const trace=createMemo(()=>schedule(demands(),quantum(),overhead(),props.accounting?delay():0));
  const history=()=>trace().slice(1,step()+1);
  const current=()=>trace()[step()];
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab scheduler" disabled={!ready()} aria-label="Симуляция планирования">
    <strong>Симуляция · {props.accounting?'Время на одном процессоре':'Круговая очередь'}</strong>
    <p>{props.accounting?'A ждёт ввод после первой единицы работы. Когда процессор останется без задач?':'Все три задачи готовы при t = 0. Когда каждая впервые получит процессор?'}</p>
    <label>Квант · {quantum()}
      <input type="range" min="1" max="5" value={quantum()} onInput={e=>{rewind();setQuantum(e.currentTarget.valueAsNumber);}}/>
    </label>
    <Show when={props.accounting}>
      <label>Задержка ввода · {delay()}
        <input type="range" min="1" max="6" value={delay()} onInput={e=>{rewind();setDelay(e.currentTarget.valueAsNumber);}}/>
      </label>
    </Show>
    <div class="row"><button aria-pressed={overhead()?'true':'false'} onClick={()=>{rewind();setOverhead(!overhead());}}>
      Цена смены · {overhead()?1:0}
    </button></div>
    <div class="registers">
      <For each={demands()}>{(initial,i)=><div data-role={current().slice===jobs[i()]?'to':undefined}>
        <small>{jobs[i()]} · осталось</small><b>{current().left[i()]} / {initial}</b>
      </div>}</For>
    </div>
    <b>Очередь · {current().ready.join(' → ')||'пуста'}</b>
    <div class="run-strip" role="group" aria-label="Занятость процессора по интервалам">
      <For each={history()} keyed={false}>{(frame,i)=>
        <span data-run={frame().slice} aria-current={step()===i+1?'step':undefined}>
          <small>{i}</small><b>{symbols[frame().slice!]}</b>
        </span>
      }</For>
    </div>
    <small>Сверху начало интервала. См — смена процесса, тире — простой. Время условное.</small>
    <output>t = {step()} · {current().message}</output>
    <p>Работа {current().work} · Смена {current().switches} · Простой {current().idle}
      <Show when={props.accounting}><br/>Ожидание ввода A · {current().waiting}</Show>
    </p>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Граница времени
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setOverhead(false);setQuantum(2);setDelay(3);}}>Сбросить</button>
  </fieldset>;
}
