import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { contentionTrace,requests } from '../simulations/threads';
import Playback from './Playback';

export default function ContentionLab(){
  const [ready,setReady]=createSignal(false);
  const [workers,setWorkers]=createSignal(3);
  const [prepare,setPrepare]=createSignal(2);
  const [service,setService]=createSignal(1);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>contentionTrace(workers(),prepare(),service()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  function label(id:number){
    const s=current();
    if(s.running===id) return 'Р';
    if(s.preparing.includes(id)) return 'П';
    if(s.queue.includes(id)) return 'Ж';
    return s.finished>=id?'✓':'·';
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab contention" disabled={!ready()} aria-label="Симуляция общей очереди">
    <strong>Симуляция · Шесть заявок и одно устройство</strong>
    <p>Сколько работников нужно, чтобы после первой подготовки устройство больше не простаивало?</p>
    <label>Работники · {workers()}
      <input type="range" min="1" max="4" value={workers()} onInput={e=>{rewind();setWorkers(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Подготовка · {prepare()}
      <input type="range" min="0" max="3" value={prepare()} onInput={e=>{rewind();setPrepare(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Занятость устройства на заявку · {service()}
      <input type="range" min="1" max="3" value={service()} onInput={e=>{rewind();setService(e.currentTarget.valueAsNumber);}}/>
    </label>
    <b>{step()?'Интервал от '+(step()-1)+' до '+step():'Перед началом'}</b>
    <div class="slots"><For each={requests}>{id=>
      <span data-waiting={current().queue.includes(id)?true:undefined} aria-current={current().running===id?'step':undefined}>
        <small>{id}</small><b>{label(id)}</b>
      </span>
    }</For></div>
    <small>П — подготовка, Ж — ждёт, Р — работа устройства. Галочка — завершена ранее, точка — ещё не начата.</small>
    <p>Ждут устройство · {current().queue.join(' → ')||'—'}<br/>Занято интервалов · {current().busy}<br/>Сумма ожидания · {current().wait}</p>
    <output>t = {step()} · Завершено {current().finished} из 6. {current().completed?'Готова заявка '+current().completed+'.':current().running?'Устройство продолжает работу над заявкой '+current().running+'.':step()?'Устройство простаивало.':'Все заявки поступили.'}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Граница времени
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setWorkers(3);setPrepare(2);setService(1);}}>Сбросить</button>
  </fieldset>;
}
