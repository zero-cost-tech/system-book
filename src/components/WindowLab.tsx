import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { windowBudget } from '../simulations/network';

export default function WindowLab(){
  const [ready,setReady]=createSignal(false);
  const [receiver,setReceiver]=createSignal(8);
  const [congestion,setCongestion]=createSignal(6);
  const [flight,setFlight]=createSignal(4);
  const budget=createMemo(()=>windowBudget(receiver(),congestion(),flight()));
  function reset(){setReceiver(8);setCongestion(6);setFlight(4);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab windows" disabled={!ready()} aria-label="Симуляция двух ограничений TCP">
    <strong>Симуляция · Сколько ещё можно отправить?</strong>
    <p>Увеличьте только большее окно. Изменится ли доступный объём?</p>
    <label>Окно приёмника · {receiver()} КиБ
      <input type="range" min="0" max="12" value={receiver()} onInput={e=>setReceiver(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Окно перегрузки · {congestion()} КиБ
      <input type="range" min="1" max="12" value={congestion()} onInput={e=>setCongestion(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Без подтверждения · {flight()} КиБ
      <input type="range" min="0" max="12" value={flight()} onInput={e=>setFlight(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="window-strip" aria-hidden="true">
      <For each={Array.from({length:12},(_,i)=>i)}>{i=>
        <span data-state={i<flight()?'sent':i<budget().limit?'free':'blocked'}>{i<flight()?'↑':i<budget().limit?'+':'·'}</span>
      }</For>
    </div>
    <small>Ячейка — 1 КиБ. ↑ уже отправлено, + доступно, · вне предела. Отсчёт от первого неподтверждённого байта.</small>
    <output>Ограничение · {budget().bound}. Предел · {budget().limit} КиБ. Ещё можно отправить · {budget().remaining} КиБ.</output>
    <div class="row">
      <button disabled={!budget().remaining} onClick={()=>setFlight(flight()+budget().remaining)}>Отправить доступное</button>
      <button disabled={!flight()} onClick={()=>setFlight(flight()-1)}>Подтвердить 1 КиБ</button>
      <button onClick={reset}>Сбросить</button>
    </div>
  </fieldset>;
}
