import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { alu, type AluOp } from '../simulations/machine';
import { byte } from '../simulations/byte';

const operations:AluOp[] = ['ADD','XOR','AND'];
const flags = ['z','n','c','v'] as const;

export default function AluLab() {
  const [ready,setReady] = createSignal(false);
  const [a,setA] = createSignal(127);
  const [b,setB] = createSignal(1);
  const [op,setOp] = createSignal<AluOp>('ADD');
  const state = createMemo(()=>alu(op(),a(),b()));
  const word = createMemo(()=>byte(state().result));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция АЛУ">
    <strong>Симуляция · Восемь разрядов</strong>
    <p>Сравните 127 + 1 с 255 + 1. Как получить ноль с помощью XOR без переноса?</p>
    <label>A · {a()} · <code>{byte(a()).bits}</code>
      <input type="range" min="0" max="255" value={a()} onInput={e=>setA(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>B · {b()} · <code>{byte(b()).bits}</code>
      <input type="range" min="0" max="255" value={b()} onInput={e=>setB(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="row">
      <For each={operations}>{key=><button aria-pressed={op()===key?'true':'false'} onClick={()=>setOp(key)}>{key}</button>}</For>
    </div>
    <output>A ← {op()}(A, B)<br/>{word().bits} · {word().unsigned} без знака · {word().signed} со знаком</output>
    <div class="registers">
      <For each={flags}>{flag=><div data-role={state()[flag]?'to':undefined}>
        <strong>{flag.toUpperCase()}</strong><b>{Number(state()[flag])}</b>
      </div>}</For>
    </div>
    <p>{op()==='ADD'?
      `Без знака сумма равна ${a()+b()}, со знаком — ${byte(a()).signed+byte(b()).signed}. ${state().c?'Есть перенос.':'Нет переноса.'} ${state().v?'Есть знаковое переполнение.':'Знакового переполнения нет.'}`
      :'При логической операции оба флага C и V сбрасываются по правилу этой машины.'}</p>
    <button onClick={()=>{setA(127);setB(1);setOp('ADD');}}>Сбросить</button>
    <p><small>Показан результат одной команды. Исходные A и B задаются заново для каждой пробы.</small></p>
  </fieldset>;
}
