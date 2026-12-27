import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { coverage } from '../simulations/reclaim';

export default function CoverageLab(){
  const [ready,setReady]=createSignal(false);
  const [size,setSize]=createSignal(2050);
  const [entries,setEntries]=createSignal(16);
  const rows=createMemo(()=>[coverage(size(),4,entries()),coverage(size(),2048,entries())]);
  const width=(n:number)=>240*n/rows()[1].total;
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab coverage" disabled={!ready()} aria-label="Симуляция размера страниц">
    <strong>Симуляция · Охват и цена округления</strong>
    <p>Уменьшите длину до 2048 КиБ. Сколько переводов и сколько места освободится?</p>
    <label>Длина · {size()} КиБ
      <input type="range" min="1" max="8192" value={size()} onInput={e=>setSize(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Записи TLB · {entries()}
      <input type="range" min="1" max="64" value={entries()} onInput={e=>setEntries(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="row">
      <button onClick={()=>setSize(2048)}>Ровно 2 МиБ</button>
      <button onClick={()=>{setSize(2050);setEntries(16);}}>Сбросить</button>
    </div>
    <small>Слева показаны данные. Серая часть справа — неиспользованный хвост. Шкала от 0 до {rows()[1].total} КиБ общая для обеих полос.</small>
    <output><For each={rows()} keyed={false}>{row=><div>
      <strong>Страница {row().pageKiB} КиБ</strong>
      <svg viewBox="0 0 240 12" aria-hidden="true">
        <rect x="0" y="0" width={width(row().total)} height="12" fill="var(--muted)"/>
        <rect x="0" y="0" width={width(size())} height="12" fill="var(--accent)"/>
      </svg>
      Выделено · {row().total} КиБ<br/>Хвост · {row().tail} КиБ<br/>
      Охват TLB · {row().reach} КиБ<br/>Переводов · {row().pages}<br/>
      <b>{row().fits?'Помещаются в TLB':'Не помещаются в TLB'}</b>
    </div>}</For></output>
    <small>Начало выровнено для обоих размеров. Один перевод на страницу. Весь TLB доступен только этой области. Хвост меньше пикселя различайте по числам.</small>
  </fieldset>;
}
