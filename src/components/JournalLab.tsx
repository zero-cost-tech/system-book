import { createMemo,createSignal,onSettled,Show } from 'solid-js';
import { journalTrace } from '../simulations/journal';
import Playback from './Playback';

const names={empty:'пуст',map:'карта',both:'карта и узел',commit:'карта, узел и подтверждение'};

export default function JournalLab(){
  const [ready,setReady]=createSignal(false);
  const [logging,setLogging]=createSignal(true);
  const [recovering,setRecovering]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>journalTrace(logging()));
  const current=()=>trace()[step()];
  const last=()=>trace().length-1;
  function move(n:number){setRecovering(false);seek(n);}
  function restart(on:boolean){play(false);move(0);setLogging(on);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab journal" disabled={!ready()} aria-label="Симуляция журнала">
    <strong>Симуляция · Выдать блок 4</strong>
    <p>Остановитесь сразу после изменения основной карты. Сможет ли система восстановить ссылку?</p>
    <button onClick={()=>restart(!logging())}>Режим · {logging()?'журнал':'прямой'}</button>
    <p>Журнал · {logging()?names[current().disk.log]:'отключён'}</p>
    <small>Основные записи на носителе</small>
    <div class="slots">
      <span aria-current={current().disk.busy?'true':undefined}><small>Карта</small><b>{current().disk.busy?'Занят':'Свободен'}</b></span>
      <span aria-current={current().disk.linked?'true':undefined}><small>Узел</small><b>{current().disk.linked?'→ 4':'—'}</b></span>
    </div>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={last()} playing={playing()} seek={move} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);move(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button aria-pressed={recovering()?'true':'false'} onClick={()=>{play(false);setRecovering(!recovering());}}>Сбой и восстановление</button>
    <div class="recovery" role="status">
      <Show when={recovering()} fallback="Назовите ожидаемое состояние после перезагрузки. Нажмите кнопку для проверки.">
        <small>После восстановления</small>
        <div class="slots">
          <span><small>Карта</small><b>{current().after.busy?'Занят':'Свободен'}</b></span>
          <span><small>Узел</small><b>{current().after.linked?'→ 4':'—'}</b></span>
        </div>
        {current().after.busy!==current().after.linked?'Блок потерян. Он занят без ссылки на него.':
          current().disk.log==='commit'?'Воспроизведены обе записи.':current().after.linked?'Изменение уже сохранено.':'Сохранено исходное состояние.'}
      </Show>
    </div>
    <button onClick={()=>restart(true)}>Сбросить</button>
  </fieldset>;
}
