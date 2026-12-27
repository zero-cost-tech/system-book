import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { events,stateNames,stateTrace,type ProcessEvent } from '../simulations/processes';
import Playback from './Playback';

const sample:ProcessEvent[]=['dispatch','wait','dispatch','wake','dispatch','preempt','dispatch','exit'];
const choices:ProcessEvent[]=['dispatch','wait','wake','preempt','exit'];
const nodes=['ready','running','blocked','finished'] as const;
export default function StateLab(){
  const [ready,setReady]=createSignal(false);
  const [actions,setActions]=createSignal(sample);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>stateTrace(actions()));
  const current=()=>trace()[step()];
  function append(op:ProcessEvent){
    play(false);
    setActions([...actions().slice(0,step()),op]);
    seek(step()+1);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab states" disabled={!ready()} aria-label="Симуляция состояний процесса">
    <strong>Симуляция · Из ожидания к исполнению</strong>
    <p>Когда снова можно выбрать процесс? Пройдите пример или задайте события сами.</p>
    <ol>
      <For each={nodes}>{node=>
        <li aria-current={node===current().state?'step':undefined}>{stateNames[node]}</li>
      }</For>
    </ol>
    <output>Шаг {step()} · {step()?events[actions()[step()-1]]:'Начало'}<br/>
      {step()?stateNames[trace()[step()-1].state]+' → ':''}{stateNames[current().state]}
      {current().accepted?'':'. Переход невозможен, состояние сохранено.'}
    </output>
    <Playback step={step()} last={actions().length} playing={playing()} seek={seek} play={play}/>
    <div class="row">
      <For each={choices}>{op=><button disabled={step()===24} onClick={()=>append(op)}>{events[op]}</button>}</For>
    </div>
    <small>Своя команда заменит дальнейшие шаги. Предел истории — 24 события.</small>
    <button onClick={()=>{play(false);setActions(sample);seek(0);}}>Сбросить</button>
  </fieldset>;
}
