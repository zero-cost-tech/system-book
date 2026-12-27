import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { hexBytes } from '../simulations/message';

export default function EncodingLab() {
  const [text,setText] = createSignal('Я!');
  const [ready,setReady] = createSignal(false);
  onSettled(() => {setReady(true);});
  const rows = createMemo(() => Array.from(text(),c => ({
    point:'U+'+c.codePointAt(0)!.toString(16).padStart(4,'0').toUpperCase(),
    bytes:hexBytes(new TextEncoder().encode(c))
  })));
  return <fieldset class="lab" disabled={!ready()} aria-label="Эксперимент с кодировкой">
    <strong>Эксперимент · Кодирование в браузере</strong>
    <p>Сравните «Я», «A» и «🚀». Сколько байтов добавит каждый знак?</p>
    <label>Текст для проверки <input maxlength={24} value={text()} onInput={e => setText(e.currentTarget.value)} /></label>
    <div class="patterns">
      <button onClick={() => setText('ё')}>Буква ё</button>
      <button onClick={() => setText('е\u0308')}>е и две точки</button>
      <button onClick={() => setText('Я!')}>Сбросить</button>
    </div>
    <For each={rows()}>{row =>
      <div class="row"><code>{row.point}</code><code>{row.bytes.join(' ')}</code></div>}
    </For>
    <output>Кодовых позиций — {rows().length}<br/>Единиц UTF-16 — {text().length}<br/>
      Байт UTF-8 — {rows().reduce((n,r) => n+r.bytes.length,0)}</output>
    <small>Слева коды Unicode, справа байты UTF-8. Кодирует TextEncoder. Скорость не измеряется.</small>
  </fieldset>;
}
