import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { lifecycle,type Launch } from '../simulations/processes';
import Playback from './Playback';

const scenarios:Launch[]=['success','fork-error','exec-error'];
const labels=['Успех','Ошибка fork','Ошибка execve'];
export default function LaunchLab() {
  const [ready,setReady]=createSignal(false);
  const [scenario,setScenario]=createSignal(0);
  const [flag,setFlag]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>lifecycle(scenarios[scenario()],flag()));
  const current=()=>trace()[step()];
  const child=()=>current().child;
  const descriptor=(has?:boolean)=>has?'3 → F':'–';
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab launch" disabled={!ready()} aria-label="Симуляция запуска программы">
    <strong>Симуляция · Жизнь процесса 41</strong>
    <p>Какие значения переживут замену программы? Пройдите шаги до получения статуса родителем.</p>
    <label>Сценарий <select value={String(scenario())} onChange={e=>{rewind();setScenario(Number(e.currentTarget.value));}}>
      <For each={labels}>{(label,i)=><option value={i()}>{label}</option>}</For>
    </select></label>
    <div class="row"><button aria-pressed={flag()?'true':'false'} onClick={()=>{rewind();setFlag(!flag());}}>
      Закрыть 3 при execve · {flag()?'да':'нет'}
    </button></div>
    <table>
      <thead><tr><th>Поле</th><th>Родитель</th><th>Ребёнок</th></tr></thead>
      <tbody>
        <tr><td>PID</td><td>{current().parent.pid}</td><td>{child()?.pid??'–'}</td></tr>
        <tr><td>Образ</td><td>{current().parent.image}</td><td>{child()?.image??'–'}</td></tr>
        <tr><td>Байт</td><td>{current().parent.value}</td><td>{child()?.value??'–'}</td></tr>
        <tr><td>Связь</td><td>{descriptor(current().parent.fd)}</td><td>{descriptor(child()?.fd)}</td></tr>
        <tr><td>Статус</td><td>{current().collected??'–'}</td><td>{child()?.exit??'–'}</td></tr>
      </tbody>
    </table>
    <b>Позиция в открытии F · {current().offset} Б</b>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <small>В столбце родителя статус означает полученный код ребёнка. Тире обозначает отсутствие данных.</small>
    <button onClick={()=>{rewind();setScenario(0);setFlag(false);}}>Сбросить</button>
  </fieldset>;
}
