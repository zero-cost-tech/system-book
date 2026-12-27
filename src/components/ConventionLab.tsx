import { createSignal,For,onSettled } from 'solid-js';
import { argument,conventions } from '../simulations/stack';

const abis=['amd','arm'] as const;
export default function ConventionLab(){
  const [ready,setReady]=createSignal(false);
  const [pos,setPos]=createSignal(7);
  const [wrong,setWrong]=createSignal(false);
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab conventions" disabled={!ready()} aria-label="Симуляция соглашений о вызове">
    <strong>Симуляция · Один вызов по двум соглашениям</strong>
    <p>Передаём десять целых значений по 64 бита. Найдите первый номер, которому в одном случае уже нужно место в стеке.</p>
    <label>Номер аргумента · {pos()}
      <input type="range" min="1" max="10" value={pos()} onInput={e=>setPos(e.currentTarget.valueAsNumber)}/>
    </label>
    <For each={abis}>{abi=>{
      const spec=conventions[abi];
      return <div>
        <strong>{spec.name}</strong>
        <div class="slots"><For each={spec.registers}>{(reg,i)=>
          <span aria-current={i()+1===pos()?'step':undefined}><small>{i()+1}</small><code>{reg}</code></span>
        }</For></div>
        <p>Аргумент {pos()} → <b>{argument(abi,pos())}</b>. Ответ → {spec.result}.</p>
        <div class="registers">
          <div><small>{spec.scratch} · временный</small><b>5 → 9</b></div>
          <div data-violation={wrong()?'yes':undefined}><small>{spec.saved} · хранить</small><b>5 → {wrong()?9:5}</b></div>
        </div>
      </div>;
    }}</For>
    <div class="row">
      <button aria-pressed={wrong()?'true':'false'} onClick={()=>setWrong(!wrong())}>Не восстанавливать 5</button>
      <button onClick={()=>{setWrong(false);setPos(7);}}>Сбросить</button>
    </div>
    <output>{wrong()?'Нарушение. При возврате RBX и X19 должны содержать исходное 5.':'Условие сохранения выполнено. Изменение временного регистра разрешено.'}</output>
    <small>Значения до вызова и после возврата. Показаны по два регистра из каждого соглашения.</small>
  </fieldset>;
}
