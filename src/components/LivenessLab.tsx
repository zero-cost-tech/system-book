import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { progressTrace,type Pattern } from '../simulations/sync';
import { Timeline } from './Playback';

const labels={blocked:'Оба ждут',retry:'Повтор захвата',bypass:'Поток читателей'};

export default function LivenessLab(){
  const [ready,setReady]=createSignal(false);
  const [pattern,setPattern]=createSignal<Pattern>('retry');
  const [rounds,setRounds]=createSignal(3);
  const [interrupt,setInterrupt]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>progressTrace(pattern(),rounds(),interrupt()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab liveness" disabled={!ready()} aria-label="Симуляция продвижения потоков">
    <strong>Симуляция · Наблюдение по раундам</strong>
    <p>Какие счётчики вырастут за один раунд? Кто завершит операцию?</p>
    <div class="row"><For each={['blocked','retry','bypass'] as const}>{mode=>
      <button aria-pressed={pattern()===mode?'true':'false'} onClick={()=>{rewind();setPattern(mode);setInterrupt(false);}}>{labels[mode]}</button>
    }</For></div>
    <label>Число раундов · {rounds()}
      <input type="range" min="1" max="6" value={rounds()} onInput={e=>{rewind();setRounds(e.currentTarget.valueAsNumber);}}/>
    </label>
    <Show when={pattern()!=='blocked'}>
      <button onClick={()=>{rewind();setInterrupt(!interrupt());}}>Последний раунд · {interrupt()?'с паузой соперника':'как обычно'}</button>
    </Show>
    <div class="slots">
      <span><small>Действий</small><b>{current().steps}</b></span>
      <span aria-current={current().target?'true':undefined}><small>У {pattern()==='bypass'?'W':'A'}</small><b>{current().target}</b></span>
      <span aria-current={current().others?'true':undefined}><small>У других</small><b>{current().others}</b></span>
    </div>
    <small>Первое число — все действия. Два следующих — завершённые операции.</small>
    <div class="lanes"><For each={trace().slice(1)}>{s=>
      <div aria-current={s.round===step()?'step':undefined}>
        <small>{s.round}</small>
        <b data-run={s.round<=step()&&s.target?'A':undefined}>{s.round>step()?'·':s.target?'✓':s.others?'Ч':s.steps?'↻':'—'}</b>
      </div>
    }</For></div>
    <small>✓ — успех цели, Ч — только читатель, ↻ — повтор, тире — нет действий, точка — впереди.</small>
    <output>Раунд {step()} · {current().message}</output>
    <Timeline step={step()} last={rounds()} playing={playing()} seek={seek} play={play}
      reset={()=>{setPattern('retry');setRounds(3);setInterrupt(false);}}/>
  </fieldset>;
}
