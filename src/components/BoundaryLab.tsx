import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { boundary,causes } from '../simulations/kernel';
import Playback from './Playback';

const scenarios={
  privilege:['ordinary','protected','request'],
  traps:['fault','interrupt','request'],
  syscall:['request'],
} as const;
const prompts={
  privilege:'Какие команды проходят без вмешательства ядра? Попробуйте все три пути.',
  traps:'Сравните адрес входа в ядро и адрес продолжения. Когда потребуется повтор команды?',
  syscall:'Пройдёт ли запрос с этими параметрами? Предскажите результат до запуска.',
};

export default function BoundaryLab(props:{mode:keyof typeof scenarios}) {
  const [ready,setReady]=createSignal(false);
  const [scenario,setScenario]=createSignal(0);
  const [pc,setPC]=createSignal(20);
  const [op,setOp]=createSignal(7);
  const [device,setDevice]=createSignal(2);
  const [allowed,setAllowed]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const cause=()=>scenarios[props.mode][scenario()];
  const trace=createMemo(()=>boundary(cause(),pc(),op(),device(),allowed()));
  const current=()=>trace()[step()];
  const phases=['user','kernel'] as const;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab boundary" disabled={!ready()} aria-label="Симуляция перехода в ядро">
    <strong>Симуляция · Два режима процессора</strong>
    <p>{prompts[props.mode]}</p>
    <Show when={props.mode!=='syscall'} fallback={<>
      <label>Номер операции · {op()}
        <input type="range" min="0" max="15" value={op()} onInput={e=>{rewind();setOp(e.currentTarget.valueAsNumber);}}/>
      </label>
      <label>Номер датчика · {device()}
        <input type="range" min="0" max="15" value={device()} onInput={e=>{rewind();setDevice(e.currentTarget.valueAsNumber);}}/>
      </label>
      <div class="row"><button aria-pressed={allowed()?'true':'false'} onClick={()=>{rewind();setAllowed(!allowed());}}>Право чтения · {allowed()?'есть':'нет'}</button></div>
    </>}>
      <label>Событие <select value={String(scenario())} onChange={e=>{rewind();setScenario(Number(e.currentTarget.value));}}>
        <For each={scenarios[props.mode]}>{(key,i)=><option value={i()}>{causes[key]}</option>}</For>
      </select></label>
      <label>Начальный PC · {pc()}
        <input type="range" min="0" max="96" step="4" value={pc()} onInput={e=>{rewind();setPC(e.currentTarget.valueAsNumber);}}/>
      </label>
    </Show>
    <For each={phases}>{mode=><div>
      <b>{mode==='user'?'Приложение':'Ядро'}</b>
      <div class="slots">
        <For each={trace()} keyed={false}>{(frame,i)=>{
          const visible=()=>i<=step() && frame().mode===mode;
          return <span aria-current={visible() && i===step()?'step':undefined}>
            <small>{i}</small><code>{visible()?frame().pc:'·'}</code>
          </span>;
        }}</For>
      </div>
    </div>}</For>
    <small>Над адресом PC указан номер шага. В одной колонке активна только одна строка.</small>
    <div class="registers">
      <div><small>Сохранён PC</small><b>{current().saved??'–'}</b></div>
      <div><small>Результат</small><b>{current().result??'–'}</b></div>
    </div>
    <output>Шаг {step()} · {current().mode==='user'?'Приложение':'Ядро'}. {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <button onClick={()=>{rewind();setScenario(0);setPC(20);setOp(7);setDevice(2);setAllowed(true);}}>Сбросить</button>
  </fieldset>;
}
