import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { abaTrace } from '../simulations/atomic';
import { Timeline } from './Playback';

export default function AbaLab(){
  const [ready,setReady]=createSignal(false);
  const [changes,setChanges]=createSignal(2);
  const [bits,setBits]=createSignal(0);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>abaTrace(changes(),bits()));
  const current=()=>trace()[step()];
  const key=(id:number,tag:number)=>bits()?id+' / '+tag:String(id);
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab aba" disabled={!ready()} aria-label="Симуляция повторного появления номера">
    <strong>Симуляция · Отменить заявку</strong>
    <p>Как отличить первоначальную заявку с номером 7 от новой с тем же номером?</p>
    <label>Замен до CAS · {changes()}
      <input type="range" min="0" max="4" step="2" value={changes()} onInput={e=>{rewind();setChanges(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row"><For each={[0,1,2]}>{n=>
      <button aria-pressed={bits()===n?'true':'false'} onClick={()=>{rewind();setBits(n);}}>{['Без метки','1 бит','2 бита'][n]}</button>
    }</For></div>
    <p>{bits()?'Номер / метка':'Только номер'} · A ожидает <b>{key(7,0)}</b></p>
    <div class="slots"><For each={trace().slice(0,-1)}>{s=>
      <span aria-current={current().id!==0&&s.instance===current().instance?'true':undefined}>
        <small>№ {s.instance}</small>
        <code>{s.instance<=step()?key(s.id,s.tag):'·'}</code>
      </span>
    }</For></div>
    <small>Сверху — порядковый номер объекта в истории. CAS его не видит. Точка — будущая заявка.</small>
    <p>Сейчас · <b>{key(current().id,current().tag)}</b><br/>
      CAS · {current().accepted===null?'впереди':current().accepted?'успех':'отказ'}</p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setChanges(2);setBits(0);}}/>
  </fieldset>;
}
