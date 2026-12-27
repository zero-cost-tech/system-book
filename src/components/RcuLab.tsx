import {createMemo,createSignal,For} from 'solid-js';
import {rcuTrace,type Arrival} from '../simulations/nonblocking';
import {createTimeline,Timeline} from './Playback';

export default function RcuLab(){
  const [exit,setExit]=createSignal(6);
  const [arrival,setArrival]=createSignal<Arrival>(3);
  const [early,setEarly]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>rcuTrace(exit(),arrival(),early()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab parallel rcu" disabled={!ready()} aria-label="Симуляция RCU">
    <strong>Симуляция · Смена версии маршрутов</strong>
    <p>B опубликована в такт 2. Ждать начинаем в такт 4. Когда можно освободить A?</p>
    <label>Первый выходит в такт {exit()}
      <input type="range" min="5" max="9" value={exit()} onInput={e=>{rewind();setExit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <small>Вход второго · выход всегда в такт 8</small>
    <div class="row"><For each={[1,3,5] as const}>{t=>
      <button aria-pressed={arrival()===t?'true':'false'} onClick={()=>{rewind();setArrival(t);}}>Такт {t}</button>
    }</For></div>
    <label><input type="checkbox" checked={early()} onChange={e=>{rewind();setEarly(e.currentTarget.checked);}}/> Вернуть A сразу при публикации B</label>
    <table class="reader-grid">
      <thead><tr><th scope="col">Такт</th><For each={trace()} keyed={false}>{(s,i)=>
        <th scope="col" aria-current={step()===i?'step':undefined}>{s().time}</th>
      }</For></tr></thead>
      <tbody><For each={['first','second'] as const}>{k=>
        <tr><th scope="row">{k==='first'?'Ч1':'Ч2'}</th><For each={trace()} keyed={false}>{(s,i)=>
          <td aria-current={step()===i?'step':undefined} data-version={s()[k]}>{s()[k]}</td>
        }</For></tr>
      }</For></tbody>
    </table>
    <small>Ч1 и Ч2 — читатели. Буква показывает версию до выхода. Прочерк — вне чтения.</small>
    <div class="io-record">Ждём · {step()<4?'ещё не начали':frame().wait.join(', ')||'завершено'}</div>
    <div class="io-record">Память A · {frame().freed?'возвращена':'сохранена'}</div>
    <output>{frame().unsafe?'Опасно, читатель держит A. ':early()&&step()>=frame().end?'Раннее освобождение уже нарушило правило. ':''}{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setExit(6);setArrival(3);setEarly(false);}}/>
  </fieldset>;
}
