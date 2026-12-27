import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { busy,placeFile } from '../simulations/files';

export default function ExtentLab(){
  const [ready,setReady]=createSignal(false);
  const [count,setCount]=createSignal(4);
  const [single,setSingle]=createSignal(true);
  const result=createMemo(()=>placeFile(count(),single()));
  const slots=Array.from({length:12},(_,i)=>i);
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab extents" disabled={!ready()} aria-label="Симуляция размещения файла">
    <strong>Симуляция · Восемь свободных блоков</strong>
    <p>Сравните размещение файла по частям и в одном непрерывном участке. Найдите запрос, на котором разойдутся результаты.</p>
    <label>Длина в блоках · {count()}
      <input type="range" min="1" max="9" value={count()} onInput={e=>setCount(e.currentTarget.valueAsNumber)}/>
    </label>
    <button onClick={()=>setSingle(!single())}>Выдача · {single()?'целиком':'по блокам'}</button>
    <div class="heap-map"><For each={slots}>{n=>
      <span aria-current={result().selected.includes(n)?'true':undefined}>
        <small>{n}</small>
        <b>{busy.some(b=>b===n)?'×':result().selected.includes(n)?result().selected.indexOf(n):'·'}</b>
      </span>
    }</For></div>
    <small>Сверху адрес на устройстве, снизу номер в новом файле. Крест — занят ранее, точка — свободен.</small>
    <output>Осталось блоков · {result().left}<br/>
      {result().ranges.length?`Участков · ${result().ranges.length}`:'Отказ. Размещение не изменено.'}
    </output>
    <ul><For each={result().ranges}>{r=>
      <li>В файле с {r.index} → на устройстве с {r.block}, длина {r.length} бл.</li>
    }</For></ul>
    <button onClick={()=>{setCount(4);setSingle(true);}}>Сбросить</button>
  </fieldset>;
}
