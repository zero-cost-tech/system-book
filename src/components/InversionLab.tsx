import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { inversionTrace } from '../simulations/sync';
import { Timeline } from './Playback';

export default function InversionLab(){
  const [ready,setReady]=createSignal(false);
  const [medium,setMedium]=createSignal(3);
  const [inherit,setInherit]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>inversionTrace(medium(),inherit()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab inversion" disabled={!ready()} aria-label="Симуляция инверсии приоритетов">
    <strong>Симуляция · Одно ядро</strong>
    <p>H ждёт мьютекс. У L осталось два интервала работы с ним. Когда H получит доступ?</p>
    <label>Работа M · {medium()}
      <input type="range" min="0" max="5" value={medium()} onInput={e=>{rewind();setMedium(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setInherit(!inherit());}}>Наследование · {inherit()?'включено':'выключено'}</button>
    <div class="slots">
      <span aria-current={current().owner==='L'?'true':undefined}><b>L · {current().boosted?3:1}</b><code>{current().l}</code></span>
      <span><b>M · 2</b><code>{current().m}</code></span>
      <span aria-current={current().owner==='H'?'true':undefined}><b>H · 3</b><code>{current().h}</code></span>
    </div>
    <small>Рядом с именем — текущий приоритет, ниже — остаток работы. Рамка у владельца мьютекса.</small>
    <div class="lanes"><For each={trace().slice(1)}>{(s,i)=>
      <div aria-current={step()===i()+1?'step':undefined}>
        <small>{i()+1}</small>
        <b data-run={step()>i()?s.ran:undefined}>{step()>i()?s.ran:'·'}</b>
      </div>
    }</For></div>
    <small>Кто работал в каждом интервале. Точка — ещё впереди.</small>
    <p>Мьютекс · {current().owner??'свободен'}<br/><b>Ожидание H · {current().wait}</b></p>
    <output>Время {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setMedium(3);setInherit(false);}}/>
  </fieldset>;
}
