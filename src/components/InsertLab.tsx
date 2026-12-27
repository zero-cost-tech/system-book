import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { head,insertion,nodes } from '../simulations/containers';
import Playback from './Playback';

const slots=[0,1,2,3,4];
export default function InsertLab() {
  const [ready,setReady]=createSignal(false);
  const [after,setAfter]=createSignal(1);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>insertion(after()));
  const last=()=>Math.max(trace().arrays.length,trace().links.length)-1;
  const array=()=>trace().arrays[Math.min(step(),trace().arrays.length-1)];
  const list=()=>trace().links[Math.min(step(),trace().links.length-1)];
  function choose(index:number) {
    play(false);
    seek(0);
    setAfter(index);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab insert" disabled={!ready()} aria-label="Симуляция вставки">
    <strong>Симуляция · Вставить 99</strong>
    <p>Начальный порядок — 10, 20, 30, 40. Что придётся перенести, а к чему придётся пройти по ссылкам?</p>
    <label>После индекса {after()} · После числа {10*(after()+1)}
      <input type="range" min="0" max="3" value={after()} onInput={e=>choose(e.currentTarget.valueAsNumber)}/>
    </label>
    <Playback step={step()} last={last()} playing={playing()} play={play} seek={seek}/>
    <b>Массив · Индексы</b>
    <div class="slots"><For each={slots}>{i=>
      <span aria-current={array().to===i?'step':undefined}><small>{i}</small><b>{array().data[i]??'·'}</b></span>
    }</For></div>
    <p>{!step()?'Место для пятого элемента уже есть.':array().from<0?'Число 99 записано.':
      `Копируем с индекса ${array().from} на ${array().to}.`}</p>
    <b>Список · Номера узлов</b>
    <div class="slots"><For each={slots}>{i=>
      <span aria-current={list().at===i?'step':undefined}>
        <small>{i}</small><b>{nodes[i]}</b><code>→{list().next[i]??'∅'}</code>
      </span>
    }</For></div>
    <p>{list().phase==='start'?`Голова — узел ${head}. Узел 4 пока отдельно.`:
      list().phase==='walk'?`Переходим к узлу ${list().at}.`:
      list().phase==='prepare'?'Узел 4 получает прежнюю ссылку предшественника.':
      `Узел ${list().at} теперь ведёт к узлу 4.`}</p>
    <small>В рамках — получатель записи или текущий узел. Стрелка указывает номер следующего узла. ∅ — конец. Закончивший раньше ряд остаётся на последнем шаге.</small>
    <output>Шаг {step()} из {last()} · Один шаг схемы не равен такту машины.</output>
    <button onClick={()=>choose(1)}>Сбросить</button>
  </fieldset>;
}
