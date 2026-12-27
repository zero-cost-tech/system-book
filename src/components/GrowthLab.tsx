import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { growth } from '../simulations/algorithms';

const keys=['halves','scan','pairs'] as const;
const captions={halves:'Деления пополам',scan:'Элементы по одному',pairs:'Все упорядоченные пары'};

export default function GrowthLab() {
  const [ready,setReady]=createSignal(false);
  const [power,setPower]=createSignal(3);
  const n=()=>2**power();
  const before=createMemo(()=>growth(n()));
  const after=createMemo(()=>growth(n()*2));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab growth" disabled={!ready()} aria-label="Симуляция роста числа операций">
    <strong>Симуляция · Удвоение входа</strong>
    <p>Сравните шаги при переходе от {n()} к {2*n()} элементам. Как меняется каждая строка?</p>
    <label>Исходный размер n · {n()}
      <input type="range" min="0" max="7" value={power()} onInput={e=>setPower(e.currentTarget.valueAsNumber)}/>
    </label>
    <For each={keys}>{key=>
      <div class="growth-row">
        <b>{captions[key]}</b>
        <svg viewBox="0 0 200 18" aria-hidden="true">
          <rect x="0" y="0" height="7" width={200*before()[key]/after()[key]} rx="2" fill="var(--accent)"/>
          <rect x="0" y="11" height="7" width="200" rx="2" fill="var(--muted)"/>
        </svg>
        <code>{before()[key]} → {after()[key]}</code>
      </div>
    }</For>
    <small>Верхняя полоса в каждой паре — до удвоения. Нижняя — после. Масштаб у каждой пары свой.</small>
    <output>Делений на одно больше, элементов вдвое больше, пар вчетверо больше.</output>
    <button onClick={()=>setPower(3)}>Сбросить</button>
  </fieldset>;
}
