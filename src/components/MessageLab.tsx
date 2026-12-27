import { createMemo, createSignal, onSettled, Show } from 'solid-js';
import { readMessage } from '../simulations/message';

const initial = '11 03 D0 AF 21';
export default function MessageLab() {
  const [input,setInput] = createSignal(initial);
  const [ready,setReady] = createSignal(false);
  onSettled(() => {setReady(true);});
  const result = createMemo(() => readMessage(input()));
  return <fieldset class="lab" disabled={!ready()} aria-label="Лаборатория двоичных сообщений">
    <strong>Симуляция · Разбор сообщения</strong>
    <p>Получите ошибку, а затем исправьте байты вручную. Какая проверка сработает первой?</p>
    <label>Байты в основании 16
      <textarea rows={2} maxlength={1024} value={input()} onInput={e => setInput(e.currentTarget.value)} />
    </label>
    <div class="patterns">
      <button onClick={() => setInput('11 03 D0 AF')}>Обрезать</button>
      <button onClick={() => setInput('13 03 D0 AF 21')}>Задеть резерв</button>
      <button onClick={() => setInput('10 02 D0 21')}>Испортить текст</button>
      <button onClick={() => setInput(initial)}>Сбросить</button>
    </div>
    <output>
      <Show when={result().error} fallback={<>
        Принято · {result().urgent ? 'Срочное' : 'Обычное'} · Байт текста — {result().length}
        <br/>Текст · «<bdi>{result().text}</bdi>»
      </>}><span class="mistake">{result().error}</span></Show>
    </output>
    <small>Одна запись целиком. Поддерживается только версия 1. Данные не отправляются.</small>
  </fieldset>;
}
