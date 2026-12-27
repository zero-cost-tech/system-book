import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {importDecision,type Sender} from '../simulations/security';

const roles={station:'Станция',reader:'Наблюдатель',unknown:'Неизвестный'};
export default function ThreatLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [channel,setChannel]=createSignal(true);
  const [who,setWho]=createSignal<Sender>('reader');
  const [value,setValue]=createSignal(65);
  const decision=createMemo(()=>importDecision(channel(),who(),value()));
  return <fieldset class="lab security" disabled={!ready()} aria-label="Симуляция проверки права на запись">
    <strong>Симуляция · Кто может пополнить журнал</strong>
    <p>Достаточно ли защищённого соединения и правдоподобного значения?</p>
    <div class="row"><For each={['station','reader','unknown'] as const}>{role=>
      <button aria-pressed={who()===role?'true':'false'} onClick={()=>setWho(role)}>{roles[role]}</button>
    }</For></div>
    <label><input type="checkbox" checked={channel()} onChange={e=>setChannel(e.currentTarget.checked)}/> Канал защищён</label>
    <label>Заявленная влажность · {value()} %
      <input type="range" min="0" max="120" value={value()} onInput={e=>setValue(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="trust-route">
      <b>Снаружи · {roles[who()]}</b>
      <small>Граница доверия ↓</small>
      <For each={decision().steps} keyed={false}>{s=>
        <span data-blocked={s().ok?undefined:'yes'}>{s().name}<b>{s().ok?'✓ Пройдено':'× Отказ'}</b></span>
      }</For>
      <b>Журнал · {decision().accepted?'добавлено 1':'без изменений'}</b>
    </div>
    <output>{decision().message}</output>
    <button onClick={()=>{setChannel(true);setWho('reader');setValue(65);}}>Сбросить</button>
  </fieldset>;
}
