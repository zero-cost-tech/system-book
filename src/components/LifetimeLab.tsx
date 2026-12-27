import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { lifetimeTrace } from '../simulations/lifetime';
import Playback from './Playback';

const tracks=[
  {id:'global',name:'Адрес 8 · статический объект'},
  {id:'local',name:'Адрес 96 · локальный объект'},
  {id:'storage',name:'Блок 32–35 · выделено место'},
  {id:'dynamic',name:'Адрес 32 · динамический объект'},
] as const;

export default function LifetimeLab(){
  const [ready,setReady]=createSignal(false);
  const [early,setEarly]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>lifetimeTrace(early()));
  function restart(first:boolean){play(false);seek(0);setEarly(first);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab lifetime" disabled={!ready()} aria-label="Симуляция времени жизни">
    <strong>Симуляция · Два вызова</strong>
    <p>Какие объекты останутся после первого возврата? Меняйте момент освобождения отдельного блока.</p>
    <button onClick={()=>restart(!early())}>Освобождение · {early()?'до возврата':'после возврата'}</button>
    <For each={tracks}>{track=><div>
      <small>{track.name}</small>
      <div class="life-line"><For each={trace()} keyed={false}>{(s,i)=>{
        const value=()=>s()[track.id];
        const shown=()=>i<=step();
        return <span aria-current={i===step()?'step':undefined}
          data-live={shown() && value() && value()!=='—'?'true':undefined}>
          {shown()?(value()===true?'+':value()||'—'):''}
        </span>;
      }}</For></div>
    </div>}</For>
    <small>Столбцы — шаги 0–9. Рамка отмечает текущий шаг, плюс означает, что место занято, прочерк — отсутствие.</small>
    <output>Шаг {step()} · {trace()[step()].message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>restart(false)}>Сбросить</button>
  </fieldset>;
}
