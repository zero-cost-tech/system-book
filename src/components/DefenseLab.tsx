import {createSignal,For,Show,onSettled} from 'solid-js';
import {defend,journalOptions,machineOptions,serviceOptions} from '../simulations/capstones';

const labels=['Память','Журнал','Сеть'];
const choices=[machineOptions,journalOptions,serviceOptions];
export default function DefenseLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [selection,setSelection]=createSignal([0,0,0]);
  const [deadline,setDeadline]=createSignal(10);
  const [report,setReport]=createSignal<ReturnType<typeof defend>>();
  function check(){
    const [m,j,n]=selection();
    setReport(defend(m,j,n,deadline()));
  }
  return <fieldset class="lab architecture project defense" disabled={!ready()} aria-label="Симуляция защиты решения">
    <strong>Проект · Три обязательных условия</strong>
    <p>Выберите устройство машины, подтверждение и режим сети. До проверки назовите первое возможное нарушение.</p>
    <For each={choices}>{(options,i)=>
      <label>{labels[i()]}
        <select value={selection()[i()]} onChange={e=>{
          const value=e.currentTarget.selectedIndex;
          setReport(undefined);
          setSelection(current=>current.map((x,k)=>k===i()?value:x));
        }}>
          <For each={options}>{(name,k)=><option value={k()}>{name}</option>}</For>
        </select>
      </label>
    }</For>
    <label>Срок ответа · {deadline()} мс
      <input type="range" min="8" max="22" value={deadline()} onInput={e=>{setReport(undefined);setDeadline(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row"><button class="primary" onClick={check}>Проверить проект</button>
      <button onClick={()=>{setSelection([0,0,0]);setDeadline(10);setReport(undefined);}}>Сбросить</button>
    </div>
    <div role="status">
      <Show when={report()} fallback={<p>Для этих условий проверка ещё не запускалась.</p>}>{result=>
        <>
          <For each={result().results}>{(r,i)=>
            <div class="io-record" data-pass={r.ok?'yes':'no'}>
              <b>{labels[i()]} · {r.ok?'Проходит':'Нарушение'}</b>
              <span>{r.summary}</span>
            </div>
          }</For>
          <strong>{result().passed?'Все три проверки пройдены.':'Есть невыполненные требования.'}</strong>
        </>
      }</Show>
    </div>
  </fieldset>;
}
