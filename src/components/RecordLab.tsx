import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { orders,recordLayout } from '../simulations/records';

const offsets=Array.from({length:12},(_,i)=>i);
export default function RecordLab() {
  const [ready,setReady]=createSignal(false);
  const [order,setOrder]=createSignal('ABC');
  const layout=createMemo(()=>recordLayout(order()));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab records" disabled={!ready()} aria-label="Симуляция размещения полей">
    <strong>Симуляция · Семь байтов полей</strong>
    <p>A занимает один байт, B — четыре, C — два. Предскажите размер с учётом всех пропусков. Выберите порядок.</p>
    <div class="row">
      <For each={orders}>{name=>
        <button aria-pressed={name===order()?'true':'false'} onClick={()=>setOrder(name)}>{name}</button>
      }</For>
    </div>
    <div class="field-map">
      <For each={offsets}>{offset=>{
        const field=()=>layout().bytes[offset];
        return <span data-field={field()}>
          <small>{offset}</small>
          <b>{field()==='gap'?'·':field()==='tail'?'×':field()??'—'}</b>
        </span>;
      }}</For>
    </div>
    <small>Числа — смещения. Точка — пропуск между полями, крестик — заполнение в конце. Тире — место за пределами записи.</small>
    <div class="patterns">
      <For each={layout().fields}>{f=><code>{f.name} → {f.start}</code>}</For>
    </div>
    <output>Размер — {layout().size} Б · Из них заполнение — {layout().size-7} Б<br/>
      Внутри — {layout().size-7-layout().tail} Б · В конце — {layout().tail} Б</output>
    <p>Если первая запись начинается с 0, поле B следующей записи начнётся с адреса {layout().size+layout().fields.find(f=>f.name==='B')!.start}.</p>
    <button onClick={()=>setOrder('ABC')}>Сбросить</button>
  </fieldset>;
}
