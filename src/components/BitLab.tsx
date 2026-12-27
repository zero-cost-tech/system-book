import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { flip, patterns } from '../simulations/bits';

export default function BitLab() {
  const [bits, setBits] = createSignal('01');
  const list = createMemo(() => patterns(bits().length));
  const positions = [0, 1, 2, 3];
  const [ready, setReady] = createSignal(false);
  onSettled(() => { setReady(true); });
  return <fieldset disabled={!ready()} class="lab" aria-label="Симуляция двоичных кодов">
    <div class="row"><strong>Симуляция · Двоичные коды</strong>
      <button onClick={() => setBits('01')}>Сбросить</button>
    </div>
    <p>Сколько вариантов появится, если дописать один бит справа?</p>
    <div class="row">
      <div class="bits">
        <For each={positions.slice(0, bits().length)}>{i =>
          <button aria-pressed={bits()[i] === '1' ? 'true' : 'false'} aria-label={`Бит ${i + 1} слева, значение ${bits()[i]}`}
            onClick={() => setBits(value => flip(value, i))}>{bits()[i]}</button>}
        </For>
      </div>
      <div class="row">
        <button disabled={bits().length === 1} onClick={() => setBits(value => value.slice(0, -1))}>− Бит</button>
        <button disabled={bits().length === 4} onClick={() => setBits(value => value + '0')}>+ Бит</button>
      </div>
    </div>
    <output>Код {bits()} · Всего вариантов — {list().length}</output>
    <div class="patterns"><For each={list()}>{code =>
      <code aria-current={code === bits() ? 'true' : undefined}>{code}</code>}
    </For></div>
    <small>Нажмите на цифру, чтобы изменить её. В модели от одного до четырёх бит. Разрешены все сочетания.</small>
  </fieldset>;
}
