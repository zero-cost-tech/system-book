import { createMemo, createSignal, For, onSettled, Show } from 'solid-js';
import { inspectFloat } from '../simulations/float';

export default function FloatLab() {
  const [hex,setHex] = createSignal('40B00000');
  const [ready,setReady] = createSignal(false);
  onSettled(() => {setReady(true);});
  const fields = createMemo(() => inspectFloat(hex()));
  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция binary32">
    <strong>Симуляция · Разбор binary32</strong>
    <p>Поменяйте первую цифру 4 на C. Что произойдёт со знаком? Сравните с другими образцами.</p>
    <label>Восемь цифр в основании 16
      <input maxlength={8} spellcheck={false} value={hex()} onInput={e => setHex(e.currentTarget.value)} />
    </label>
    <div class="patterns">
      <For each={['40B00000','80000000','00000001','7F800000','7FC00000']}>{sample =>
        <button onClick={() => setHex(sample)}>{sample}</button>}
      </For>
    </div>
    <Show when={fields()} fallback={<p role="status">Введите ровно восемь цифр от 0 до 9 или букв от A до F.</p>}>{f =>
      <output>
        <span class="row">Знак <code>{f().sign}</code></span>
        <span class="row">Порядок E · {f().exponent} <code>{f().stored}</code></span>
        <span class="row">Дробная часть <code>{f().fraction}</code></span>
        {f().kind} · {Object.is(f().value,-0) ? '−0' : String(f().value).replace('Infinity','∞').replace('.',',')}
      </output>}
    </Show>
    <small>Читаем биты от старшего к младшему. В записи числа e означает «умножить на десять в степени».</small>
  </fieldset>;
}
