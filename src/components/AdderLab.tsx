import { createMemo, createSignal, onSettled } from 'solid-js';
import { add4 } from '../simulations/adder';

export default function AdderLab() {
  const [a,setA] = createSignal(7);
  const [b,setB] = createSignal(1);
  const [ready,setReady] = createSignal(false);
  onSettled(() => {setReady(true);});
  const sum = createMemo(() => add4(a(),b()));
  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция сложения">
    <strong>Симуляция · Четыре разряда</strong>
    <p>Будет перенос или знаковое переполнение? Меняйте исходные коды с помощью ползунков.</p>
    <label>Первый код · <code>{a().toString(2).padStart(4,'0')}</code>
      <input type="range" min="0" max="15" value={a()} onInput={e => setA(e.currentTarget.valueAsNumber)} />
    </label>
    <label>Второй код · <code>{b().toString(2).padStart(4,'0')}</code>
      <input type="range" min="0" max="15" value={b()} onInput={e => setB(e.currentTarget.valueAsNumber)} />
    </label>
    <output>
      <span class="sum"><span class={sum().carry ? 'mistake':''}>{sum().carry ? '1':'0'}</span> | {sum().bits}</span>
      Перенос — {sum().carry ? 'есть':'нет'}<br/>
      Без знака · {a()} + {b()} = {sum().total} → {sum().low}<br/>
      Со знаком · {sum().left} + ({sum().right}) = {sum().exact} → {sum().result}<br/>
      Знаковое переполнение — {sum().overflow ? 'есть':'нет'}
    </output>
    <p>Слева от черты перенос. Справа четыре сохранённых бита. После стрелок показано их значение.</p>
    <button onClick={() => {setA(7); setB(1);}}>Сбросить</button>
  </fieldset>;
}
