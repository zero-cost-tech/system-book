import {createMemo,createSignal,For} from 'solid-js';
import {cleanupTrace,resources} from '../simulations/reliability';
import {createTimeline,Timeline} from './Playback';

export default function CleanupLab(){
  const [stop,setStop]=createSignal(3);
  const [late,setLate]=createSignal(true);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>cleanupTrace(stop(),late()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab reliability" disabled={!ready()} aria-label="Симуляция возврата ресурсов">
    <strong>Симуляция · Обязательства при выходе</strong>
    <p>Какой ресурс вернём первым? Какая ошибка останется главной?</p>
    <label>Отказ при работе <select value={stop()} onChange={e=>{rewind();setStop(Number(e.currentTarget.value));}}>
      <For each={['Открытие','Выделение','Захват','Запись','Нет отказа']}>{(name,i)=>
        <option value={i()}>{name}</option>
      }</For>
    </select></label>
    <label><input type="checkbox" checked={late()} onChange={e=>{rewind();setLate(e.currentTarget.checked);}}/> Ошибка при закрытии файла</label>
    <div class="slots"><For each={resources}>{r=>
      <span aria-current={frame().held.at(-1)===r?'step':undefined}><small>{r}</small><b>{frame().held.includes(r)?'У нас':'—'}</b></span>
    }</For></div>
    <small>В рамке — последнее обязательство. Осталось · {frame().held.length}</small>
    <div class="io-record">Основная · {frame().primary||'—'}</div>
    <div class="io-record">Дополнительно · {frame().secondary||'—'}</div>
    <output>{frame().action}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setStop(3);setLate(true);}}/>
  </fieldset>;
}
