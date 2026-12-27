import { createMemo,createSignal,onSettled } from 'solid-js';
import { work } from '../simulations/execution';

export default function WarmupLab() {
  const [ready,setReady]=createSignal(false);
  const [calls,setCalls]=createSignal(4);
  const [threshold,setThreshold]=createSignal(3);
  const [cost,setCost]=createSignal(20);
  const bill=createMemo(()=>work(calls(),threshold(),cost()));
  const saved=()=>bill().baseline-bill().total;
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab warmup" disabled={!ready()} aria-label="Симуляция прогрева">
    <strong>Симуляция · Какой вызов окупит перевод?</strong>
    <p>Один вызов стоит 6 единиц работы при интерпретации и 2 после перевода. Увеличивайте число вызовов по одному.</p>
    <label>Всего вызовов · {calls()}
      <input type="range" min="0" max="20" value={calls()} onInput={e=>setCalls(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Вызовов до перевода · {threshold()}
      <input type="range" min="0" max="20" value={threshold()} onInput={e=>setThreshold(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Цена перевода · {cost()}
      <input type="range" min="0" max="40" value={cost()} onInput={e=>setCost(e.currentTarget.valueAsNumber)}/>
    </label>
    <b>Интерпретатор · {bill().baseline}</b>
    <svg viewBox="0 0 160 10" aria-hidden="true">
      <rect width={bill().baseline} height="10" fill="var(--muted)"/>
    </svg>
    <b>С JIT · {bill().total}</b>
    <svg viewBox="0 0 160 10" aria-hidden="true">
      <rect width={bill().interpreted} height="10" fill="var(--muted)"/>
      <rect x={bill().interpreted} width={bill().compilation} height="10" fill="var(--accent)"/>
      <rect x={bill().interpreted+bill().compilation} width={bill().native} height="10" fill="var(--ink)"/>
    </svg>
    <small>Слева направо · интерпретация {bill().interpreted}, перевод {bill().compilation}, готовый код {bill().native}.</small>
    <output>{saved()===0?'Стоимость одинакова':saved()>0?'Экономия с JIT · '+saved():'Доплата с JIT · '+(-saved())}</output>
    <button onClick={()=>{setCalls(4);setThreshold(3);setCost(20);}}>Сбросить</button>
  </fieldset>;
}
