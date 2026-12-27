import { createMemo, createSignal, For, onSettled, Show } from 'solid-js';
import { operate, type Operation } from '../simulations/fields';

const names = {and:'И',or:'ИЛИ',xor:'Исключающее ИЛИ',not:'НЕ',left:'Влево',right:'Вправо с нулями',sign:'Вправо со знаком'};
const shifts:Operation[] = ['left','right','sign'];
const operations:Operation[] = ['and','or','xor','not'];
const digits = (n:number) => n.toString(2).padStart(4,'0');

export default function FieldLab(props:{shift?:boolean}) {
  const [ready,setReady] = createSignal(false);
  const [a,setA] = createSignal(11);
  const [b,setB] = createSignal<number>(() => props.shift ? 1 : 6);
  const [op,setOp] = createSignal<Operation>(() => props.shift ? 'right' : 'and');
  const result = createMemo(() => digits(operate(a(),op(),b())));
  onSettled(() => {setReady(true);});
  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция разрядных операций">
    <strong>Симуляция · Четыре бита</strong>
    <p>{props.shift ? 'Сравните заполнение слева при двух сдвигах вправо.' : 'Смените операцию. Какие позиции останутся прежними?'}</p>
    <div class="row">
      <For each={props.shift ? shifts : operations}>{key =>
        <button aria-pressed={op() === key ? 'true':'false'} onClick={() => setOp(key)}>{names[key]}</button>}
      </For>
    </div>
    <label>Исходный код · {digits(a())}
      <input type="range" min="0" max="15" value={a()} onInput={e => setA(e.currentTarget.valueAsNumber)} />
    </label>
    <Show when={op() !== 'not'}>
      <label>{props.shift ? 'Позиций · '+b() : 'Маска · '+digits(b())}
        <input type="range" min="0" max={props.shift ? 3 : 15} value={b()} onInput={e => setB(e.currentTarget.valueAsNumber)} />
      </label>
    </Show>
    <div class="places">
      <For each={[0,1,2,3]}>{i =>
        <div class="place" data-state={digits(a())[i] !== result()[i] ? 'current':'past'}>
          <span>{digits(a())[i]}</span>
          <span>{props.shift ? op()==='left'?'←':'→' : op()==='not'?'↓':digits(b())[i]}</span>
          <strong>{result()[i]}</strong>
        </div>}
      </For>
    </div>
    <output>{names[op()]} · {digits(a())} → {result()}</output>
    <p>Снизу результат. Подчёркнуты позиции, где цифра изменилась.</p>
    <button onClick={() => {setA(11); setB(props.shift ? 1 : 6); setOp(props.shift ? 'right' : 'and');}}>Сбросить</button>
  </fieldset>;
}
