import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { rwTrace,semaphoreTrace,type ReturnMode } from '../simulations/sync';
import Playback from './Playback';

const labels={once:'Один возврат',lost:'Пропуск',twice:'Двойной возврат'};
export default function AdmissionLab(props:{readers?:boolean}){
  const [ready,setReady]=createSignal(false);
  const [count,setCount]=createSignal(2);
  const [bypass,setBypass]=createSignal(false);
  const [mode,setMode]=createSignal<ReturnMode>('once');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>props.readers?rwTrace(count(),bypass()).map(s=>({
    owners:s.writer?['W']:s.readers,queue:s.queue,message:s.message,
    caption:s.writer?'Пишет W':s.readers.length?'Читают · '+s.readers.join(', '):'Свободно',
  })):semaphoreTrace(count(),mode()).map(s=>({
    owners:s.inside,queue:s.waiting,message:s.message,
    caption:'Внутри · '+s.inside.length+'. Свободно разрешений · '+s.free,
  })));
  const current=()=>trace()[step()];
  const people=()=>Array.from(props.readers?'AW'+'BCD'.slice(0,count()):'ABCDE');
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab admission" disabled={!ready()} aria-label={props.readers?'Симуляция блокировки чтения и записи':'Симуляция семафора'}>
    <strong>Симуляция · {props.readers?'Писатель и читатели':'Разрешения на вход'}</strong>
    <p>{props.readers?'A уже читает. W ждёт записи. Кто войдёт раньше — W или следующий читатель?':'Сначала приходят A, B, C, D. Затем A выходит, после него приходит E. Сколько человек окажется внутри?'}</p>
    <label>{props.readers?'Новые читатели':'Мест в пуле'} · {count()}
      <input type="range" min="1" max="3" value={count()} onInput={e=>{rewind();setCount(e.currentTarget.valueAsNumber);}}/>
    </label>
    <Show when={props.readers} fallback={
      <div class="row"><For each={['once','lost','twice'] as const}>{value=>
        <button aria-pressed={mode()===value?'true':'false'} onClick={()=>{rewind();setMode(value);}}>{labels[value]}</button>
      }</For></div>}>
      <button onClick={()=>{rewind();setBypass(!bypass());}}>Новые читатели · {bypass()?'обходят W':'ждут за W'}</button>
    </Show>
    <div class="slots"><For each={people()}>{name=>
      <span aria-current={current().owners.includes(name)?'true':undefined}>
        <b>{name}</b>
        <code>{current().owners.includes(name)?'✓':current().queue.includes(name)?'Ж':'·'}</code>
      </span>
    }</For></div>
    <small>Галочка — есть доступ, Ж — ждёт, точка — ещё не участвовал или уже вышел.</small>
    <p><b>{current().caption}</b><br/>Очередь · {current().queue.join(' → ')||'пуста'}</p>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setCount(2);setBypass(false);setMode('once');}}>Сбросить</button>
  </fieldset>;
}
