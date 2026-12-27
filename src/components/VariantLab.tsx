import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { invalidRecord,readVariant } from '../simulations/records';

const names=['Тег','Резерв','Данные','Данные'];
const initial=()=>Uint8Array.of(1,0,52,18);
export default function VariantLab() {
  const [ready,setReady]=createSignal(false);
  const [bytes,setBytes]=createSignal(initial());
  const [slot,setSlot]=createSignal(0);
  const decoded=createMemo(()=>readVariant(bytes()));
  const result=createMemo(()=>{
    const record=decoded();
    if (record.kind==='error') return 'Отказ. '+invalidRecord[record.cause];
    if (record.kind==='flag') return 'Флаг · '+(record.value?'включён':'выключен');
    return `Счётчик · ${bytes()[2]} + ${bytes()[3]} × 256 = ${record.value}`;
  });
  function change(value:number) {
    const next=bytes().slice();
    next[slot()]=value;
    setBytes(next);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab tagged" disabled={!ready()} aria-label="Симуляция записи с тегом">
    <strong>Симуляция · Одна запись, два смысла</strong>
    <p>Выберите ячейку, затем измените её значение. Как превратить счётчик в допустимый флаг?</p>
    <div class="field-map">
      <For each={[0,1,2,3]}>{i=>
        <button aria-pressed={slot()===i?'true':'false'} onClick={()=>setSlot(i)}>
          <small>{i}</small><b>{bytes()[i]}</b><span>{names[i]}</span>
        </button>
      }</For>
    </div>
    <small>Сверху адрес, ниже значение и роль. Все числа десятичные.</small>
    <label>Байт по адресу {slot()} · {bytes()[slot()]}
      <input type="range" min="0" max="255" value={bytes()[slot()]} onInput={e=>change(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="row">
      <For each={[0,1,255]}>{value=><button onClick={()=>change(value)}>Записать {value}</button>}</For>
    </div>
    <output>{result()}</output>
    <p>Тег 0 выбирает флаг, тег 1 — счётчик. Резерв всегда нулевой.</p>
    <button onClick={()=>{setSlot(0);setBytes(initial());}}>Сбросить</button>
  </fieldset>;
}
