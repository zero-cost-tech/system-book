import { createMemo, createSignal, For, onSettled, Show } from 'solid-js';
import { truth, type Circuit, type Gate } from '../simulations/logic';

const ops:Gate[] = ['И','ИЛИ','Искл. ИЛИ','НЕ'];
const captions = {
  single: 'Смените один вход. На каких строках ИЛИ отличается от исключающего ИЛИ?',
  pair: 'Добейтесь Y = 1 при T = 0. Затем включите оба входа первого элемента.',
  select: 'Сделайте A и B разными. Меняйте только C и следите за ветвями L и R.',
  adder: 'Сначала получите сумму 1 без переноса. Затем сохраните сумму 1 и добейтесь переноса.',
};

export default function CircuitLab(props:{kind:Circuit}) {
  const [op,setOp] = createSignal<Gate>('И');
  const [input,setInput] = createSignal([true,false,false]);
  const [ready,setReady] = createSignal(false);
  onSettled(() => {setReady(true);});
  const rows = createMemo(() => truth(props.kind,op()));
  const labels = createMemo(() => ['A','B','C'].slice(0,rows()[0].input.length));
  const active = createMemo(() => rows().find(row => row.input === input().slice(0,labels().length).map(Number).join(''))!);
  const t = () => active().values[0][1];
  const y = () => active().values[1]?.[1];
  return <fieldset class="lab circuit" disabled={!ready()} aria-label="Симуляция логической схемы">
    <strong>Симуляция · Путь сигнала</strong>
    <p>{captions[props.kind]}</p>
    <Show when={props.kind==='single'}>
      <div class="patterns">
        <For each={ops}>{key =>
          <button aria-pressed={op() === key ? 'true':'false'} onClick={() => setOp(key)}>{key}</button>}
        </For>
      </div>
    </Show>
    <div class="patterns">
      <For each={labels()}>{(name,i) =>
        <button aria-pressed={input()[i()] ? 'true':'false'}
          onClick={() => setInput(old => old.map((bit,index) => index===i()?!bit:bit))}>
          {name} = {Number(input()[i()])}
        </button>}
      </For>
    </div>
    <Show when={props.kind==='pair'}>
      <svg viewBox="0 0 330 138" aria-label="Входы A и B соединены с И. Его выход T и вход C соединены с ИЛИ." role="img">
        <path class={input()[0]?'high':''} d="M37 24H72"/>
        <path class={input()[1]?'high':''} d="M37 64H72"/>
        <path class={input()[2]?'high':''} d="M37 115H165V88H200"/>
        <path class={t()?'high':''} d="M132 44H165V58H200"/>
        <path class={y()?'high':''} d="M263 73H290"/>
        <rect x="72" y="12" width="60" height="64" rx="8"/>
        <rect x="200" y="39" width="63" height="66" rx="8"/>
        <text x="0" y="29">A {Number(input()[0])}</text><text x="0" y="69">B {Number(input()[1])}</text>
        <text x="0" y="120">C {Number(input()[2])}</text><text x="95" y="50">И</text>
        <text x="144" y="32">T {Number(t())}</text><text x="212" y="78">ИЛИ</text><text x="296" y="78">Y {Number(y())}</text>
      </svg>
    </Show>
    <output>Сигналы · {active().values.map(([key,v]) => key+' = '+Number(v)).join(' · ')}</output>
    <table>
      <caption>Все наборы входов. Стрелка отмечает текущий.</caption>
      <thead><tr><th>{labels().join(' ')}</th>
        <For each={rows()[0].values}>{pair => <th>{pair[0]}</th>}</For>
      </tr></thead>
      <tbody><For each={rows()}>{row =>
        <tr aria-current={row === active()?'true':undefined}>
          <td>{row.input}{row===active()?' ←':''}</td>
          <For each={row.values}>{pair => <td>{Number(pair[1])}</td>}</For>
        </tr>}
      </For></tbody>
    </table>
    <button onClick={() => {setInput([true,false,false]);setOp('И');}}>Сбросить</button>
    <p><small>Показаны устойчивые значения без физических задержек и помех.</small></p>
  </fieldset>;
}
