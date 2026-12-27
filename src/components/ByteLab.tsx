import { createMemo, createSignal, For, onSettled, Show } from 'solid-js';
import { byte } from '../simulations/byte';

export default function ByteLab(props:{initial:number; signed?:boolean}) {
  const [ready,setReady] = createSignal(false);
  const [value,setValue] = createSignal(() => props.initial);
  const model = createMemo(() => byte(value()));
  onSettled(() => {setReady(true);});
  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция байта">
    <div class="row"><strong>Симуляция · Один байт</strong>
      <button onClick={() => setValue(props.initial)}>Сбросить</button>
    </div>
    <p>{props.signed ? 'Как изменятся оба числа, если переключить крайнюю левую цифру?' :
      'Переключите один бит. Какая из двух шестнадцатеричных цифр изменится?'}</p>
    <div class="byte">
      <For each={[0,1]}>{half =>
        <div>
          <div class="bits"><For each={[0,1,2,3]}>{i => {
            const index = half*4+i;
            return <button aria-pressed={model().bits[index] === '1' ? 'true':'false'}
              aria-label={`Бит ${index+1} слева, значение ${model().bits[index]}`} onClick={() => setValue(v => v ^ 2**(7-index))}>
              {model().bits[index]}
            </button>;
          }}</For></div>
          <strong>{model().hex[half]}</strong>
        </div>}
      </For>
    </div>
    <output>{model().bits} → {model().hex}<br/>Без знака — {model().unsigned}
      <Show when={props.signed}><br/>Дополнительный код — {model().signed}</Show>
    </output>
  </fieldset>;
}
