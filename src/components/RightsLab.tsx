import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { rightsTrace,type Actor,type Command } from '../simulations/lifetime';
import Playback from './Playback';

const sample:Command[]=[
  {actor:'A',op:'lend'},{actor:'A',op:'release'},{actor:'B',op:'return'},
  {actor:'A',op:'give'},{actor:'A',op:'release'},{actor:'B',op:'release'},
];
const labels={lend:'Дать читать',return:'Завершить чтение',give:'Передать',release:'Освободить'};

export default function RightsLab(){
  const [ready,setReady]=createSignal(false);
  const [actor,setActor]=createSignal<Actor>('A');
  const [commands,setCommands]=createSignal(sample);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>rightsTrace(commands()));
  const current=()=>trace()[step()];
  const next=()=>commands()[step()];
  function append(op:Command['op']){
    play(false);
    setCommands([...commands().slice(0,step()),{actor:actor(),op}]);
    seek(step()+1);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab rights" disabled={!ready()} aria-label="Симуляция владения">
    <strong>Симуляция · Один буфер на двоих</strong>
    <p>Спрогнозируйте отказ в примере. Затем вернитесь к предыдущему шагу и замените действие.</p>
    <div class="slots"><For each={['A','B']}>{name=>
      <span aria-current={current().owner===name?'true':undefined}>
        <code>{name}</code>
        <b>{current().owner===name?'Владелец':current().reader===name?'Читатель':'Нет прав'}</b>
      </span>
    }</For></div>
    <output>Шаг {step()} · {current().ok?(step()?'Принято':'Начало'):'Отказ'}<br/>{current().message}</output>
    <p>Далее · {next()?next().actor+' · '+labels[next().op]:'конец трассы'}</p>
    <Playback step={step()} last={commands().length} playing={playing()} seek={seek} play={play}/>
    <strong>Задать свой шаг</strong>
    <div class="row"><For each={['A','B'] as const}>{name=>
      <button aria-pressed={actor()===name?'true':'false'} onClick={()=>{play(false);setActor(name);}}>Участник {name}</button>
    }</For></div>
    <div class="row"><For each={['lend','return','give','release'] as const}>{op=>
      <button disabled={step()===24} onClick={()=>append(op)}>{labels[op]}</button>
    }</For></div>
    <small>Своя команда заменяет продолжение. В истории до 24 шагов. Передача и разрешение читать направлены второму участнику.</small>
    <button onClick={()=>{play(false);seek(0);setActor('A');setCommands(sample);}}>Сбросить</button>
  </fieldset>;
}
