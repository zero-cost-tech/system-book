import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { contextTrace } from '../simulations/scheduler';
import Playback from './Playback';

const labels={cpu:'ЦП',savedA:'Копия A',savedB:'Копия B'};
export default function ContextLab() {
  const [ready,setReady]=createSignal(false);
  const [value,setValue]=createSignal(7);
  const [skip,setSkip]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>contextTrace(value(),skip()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab contexts" disabled={!ready()} aria-label="Симуляция сохранения контекста">
    <strong>Симуляция · Возврат на процессор</strong>
    <p>Каким будет R после двух прибавлений в A? Сравните с запуском, в котором не восстановили один регистр.</p>
    <label>Начальный R в A · {value()}
      <input type="range" min="0" max="99" value={value()} onInput={e=>{rewind();setValue(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row"><button aria-pressed={skip()?'true':'false'} onClick={()=>{rewind();setSkip(!skip());}}>Пропуск R · {skip()?'да':'нет'}</button></div>
    <table>
      <thead><tr><th>Где</th><th>Карта</th><th>PC</th><th>SP</th><th>R</th></tr></thead>
      <tbody><For each={['cpu','savedA','savedB'] as const}>{key=>{
        const item=()=>current()[key];
        const changed=()=>step() && item() && trace()[step()-1][key]!==item();
        return <tr aria-current={changed()?'step':undefined}>
          <td>{labels[key]}</td><td>{item()?.map??'–'}</td><td>{item()?.pc??'–'}</td><td>{item()?.sp??'–'}</td><td>{item()?.r??'–'}</td>
        </tr>;
      }}</For></tbody>
    </table>
    <small>ЦП — регистры выполняемого приложения. Тире — здесь сейчас нет активной копии. Выделена новая запись.</small>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <button onClick={()=>{rewind();setValue(7);setSkip(false);}}>Сбросить</button>
  </fieldset>;
}
