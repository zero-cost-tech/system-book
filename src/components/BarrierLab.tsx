import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { barrierTrace } from '../simulations/sync';
import { Timeline } from './Playback';

export default function BarrierLab(){
  const [ready,setReady]=createSignal(false);
  const [duration,setDuration]=createSignal(3);
  const [missing,setMissing]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>barrierTrace(duration(),missing()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab barrier" disabled={!ready()} aria-label="Симуляция барьера">
    <strong>Симуляция · Две фазы</strong>
    <p>Когда группа впервые пройдёт барьер? Сколько интервалов будет ждать A?</p>
    <label>Работа C в первой фазе · {duration()}
      <input type="range" min="1" max="4" value={duration()} onInput={e=>{rewind();setDuration(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setMissing(!missing());}}>C во второй фазе · {missing()?'отсутствует':'участвует'}</button>
    <p>Фаза {current().phase} · Время {current().time}<br/>Осталось интервалов работы</p>
    <div class="slots"><For each={['A','B','C']}>{(name,index)=>
      <span aria-current={current().left[index()]===0?'true':undefined}>
        <b>{name}</b>
        <code>{current().left[index()]??'—'}</code>
        <small>{current().left[index()]===null?'нет':current().left[index()]?'работа':current().passed?'проход':'ждёт'}</small>
      </span>
    }</For></div>
    <div class="gate" data-open={current().passed?'true':undefined} data-stuck={current().stuck?'true':undefined}>
      Пришли · {current().arrived} из 3
    </div>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setDuration(3);setMissing(false);}}/>
  </fieldset>;
}
