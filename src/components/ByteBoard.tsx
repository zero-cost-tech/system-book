import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { byte } from '../simulations/byte';

const weights = [128, 64, 32, 16, 8, 4, 2, 1];
const initial = 165;

export default function ByteBoard() {
  const [ready, setReady] = createSignal(false);
  const [value, setValue] = createSignal(initial);
  const model = createMemo(() => byte(value()));
  onSettled(() => { setReady(true); });

  return <fieldset class="board" aria-label="Симуляция одного байта" disabled={!ready()}>
    <div class="row board-heading">
      <strong>Один байт</strong>
      <button class="interactive" onClick={() => setValue(initial)}>↺ Сбросить</button>
    </div>
    <div class="display">
      <svg viewBox="0 0 240 60" fill="none" aria-hidden="true">
        <path stroke="currentColor" stroke-width="3" stroke-linejoin="round"
          d={'M0 '+[...model().bits].map(b => (b === '1' ? '9' : '51')+'h30').join('V')} />
      </svg>
      <output aria-label="Значение байта без знака">{model().unsigned}</output>
    </div>
    <div class="switches">
      <For each={weights}>{(weight, i) =>
        <div>
          <button aria-pressed={model().bits[i()] === '1' ? 'true' : 'false'}
            aria-label={`Бит с весом ${weight}, значение ${model().bits[i()]}`}
            onClick={() => setValue(n => n ^ weight)}>{model().bits[i()]}</button>
          <span aria-hidden="true">{weight}</span>
        </div>}
      </For>
    </div>
    <p class="interactive">Переключайте биты. Число справа — сумма весов под единицами.</p>
    <noscript>10100101 в двоичной записи даёт 128 + 32 + 4 + 1 = 165.</noscript>
  </fieldset>;
}
