import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { prefixTrace,type Loop } from '../simulations/algorithms';
import Playback from './Playback';

const values=[3,0,4,2,1,6];
const modes:Loop[]=['correct','extra','skip'];
const captions={correct:'Шаг 1',extra:'Лишнее чтение',skip:'Шаг 2'};

export default function LoopLab() {
  const [ready,setReady]=createSignal(false);
  const [length,setLength]=createSignal(4);
  const [mode,setMode]=createSignal<Loop>('correct');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const input=createMemo(()=>values.slice(0,length()));
  const trace=createMemo(()=>prefixTrace(input(),mode()));
  const current=()=>trace()[step()];
  function rewind() {
    play(false);
    seek(0);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab loop" disabled={!ready()} aria-label="Симуляция цикла">
    <strong>Симуляция · Сумма первых i элементов</strong>
    <p>Найдите первое расхождение. Почему пропуск нуля легко не заметить?</p>
    <div class="row"><For each={modes}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{captions[m]}</button>
    }</For></div>
    <label>Длина n · {length()}
      <input type="range" min="0" max="6" value={length()} onInput={e=>{rewind();setLength(e.currentTarget.valueAsNumber);}}/>
    </label>
    <p><code>пока i {mode()==='extra'?'≤':'<'} n</code> · <code>i ← i + {mode()==='skip'?2:1}</code></p>
    <div class="loop-row">
      <For each={input()} keyed={false}>{(value,i)=>
        <span aria-current={i===current().index?'step':undefined}
          data-past={i<current().index?mode()==='skip' && i%2?'skip':'read':undefined}>
          <small>{i}</small><b>{value()}</b>
        </span>
      }</For>
      <span aria-current={current().index===length()?'step':undefined}><small>n</small><b>∅</b></span>
    </div>
    <small>Над значением стоит индекс. Рамка показывает i, подчёркивание — прочитанные байты, зачёркивание — пропуски. Знак ∅ обозначает границу за последним элементом.</small>
    <Show when={trace().length>1}>
      <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    </Show>
    <output>i = {current().index} · Сумма — {current().sum}<br/>
      По первым i элементам — {current().expected??'вне границ'}</output>
    <p>{current().refused?'Отказ до чтения. Условие пустило цикл за последним элементом.':
      !current().valid?'Инвариант нарушен. Проверьте индекс и пропущенные значения.':
      current().done?'Цикл завершён. Сумма совпадает с полной.':
      'Инвариант выполнен. Проверьте условие следующего входа.'}</p>
    <button onClick={()=>{rewind();setMode('correct');setLength(4);}}>Сбросить</button>
  </fieldset>;
}
