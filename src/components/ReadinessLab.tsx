import {createMemo,createSignal} from 'solid-js';
import {noticeTrace} from '../simulations/async-io';
import {createTimeline,Timeline} from './Playback';

export default function ReadinessLab(){
  const [completion,setCompletion]=createSignal(false);
  const [rival,setRival]=createSignal(true);
  const trace=createMemo(()=>noticeTrace(completion(),rival()));
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const current=()=>trace()[step()];
  return <fieldset class="lab async-io readiness" disabled={!ready()} aria-label="Симуляция уведомлений о приёме">
    <strong>Симуляция · Чей буфер получит AB?</strong>
    <p>Сообщение уже в очереди событий. Где сейчас байты?</p>
    <div class="row">
      <button aria-pressed={completion()?'false':'true'} onClick={()=>{rewind();setCompletion(false);}}>Готовность</button>
      <button aria-pressed={completion()?'true':'false'} onClick={()=>{rewind();setCompletion(true);}}>Завершение</button>
    </div>
    <label><input type="checkbox" checked={rival()} onChange={e=>{rewind();setRival(e.currentTarget.checked);}}/> Другой читатель до обработки</label>
    <div class="slots">
      <span aria-current={current().queue?'step':undefined}><small>Сокет</small><code>{current().queue||'—'}</code></span>
      <span aria-current={current().buffer?'step':undefined}><small>Наш</small><code>{current().buffer||'—'}</code></span>
      <span aria-current={current().other?'step':undefined}><small>Другой</small><code>{current().other||'—'}</code></span>
    </div>
    <small>Рамка показывает местоположение байтов. Тире означает, что данных нет.</small>
    <p>Уведомление или итог · <b>{current().notice}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setCompletion(false);setRival(true);}}/>
  </fieldset>;
}
