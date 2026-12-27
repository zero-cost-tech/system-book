import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { spaces } from '../simulations/processes';

export default function SpaceLab() {
  const [ready,setReady]=createSignal(false);
  const [address,setAddress]=createSignal(1);
  const [value,setValue]=createSignal(42);
  const [shared,setShared]=createSignal(false);
  const rows=createMemo(()=>spaces(address(),value(),shared()));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab spaces" disabled={!ready()} aria-label="Симуляция адресных пространств">
    <strong>Симуляция · Две карты памяти</strong>
    <p>Меняйте адрес и значение одной записи в процессе P. Какая позиция в Q покажет записанное число?</p>
    <label>Адрес в P · {address()}
      <input type="range" min="0" max="3" value={address()} onInput={e=>setAddress(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Новый байт · {value()}
      <input type="range" min="0" max="255" value={value()} onInput={e=>setValue(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="row"><button aria-pressed={shared()?'true':'false'} onClick={()=>setShared(!shared())}>Общая ячейка B · {shared()?'да':'нет'}</button></div>
    <For each={['P','Q']}>{(name,i)=><div>
      <strong>Процесс {name}</strong>
      <div class="slots"><For each={rows()[i()]} keyed={false}>{(cell,j)=>
        <span aria-current={cell().target?'true':undefined}>
          <small>{j} → {cell().label}</small>
          <code>{cell().before}</code>
          <b>{cell().after}</b>
        </span>
      }</For></div>
    </div>}</For>
    <small>Адрес → ячейка. Выше прежний байт, ниже новый. В рамке видна цель записи, даже если значение совпало.</small>
    <output>{rows()[1][2].target?'Q видит запись по адресу 2.':'Запись касается только P.'}</output>
    <button onClick={()=>{setAddress(1);setValue(42);setShared(false);}}>Сбросить</button>
  </fieldset>;
}
