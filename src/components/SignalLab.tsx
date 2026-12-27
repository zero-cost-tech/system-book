import { createMemo,createSignal,onSettled } from 'solid-js';
import { signalTrace } from '../simulations/signals';
import Playback from './Playback';

export default function SignalLab() {
  const [ready,setReady]=createSignal(false);
  const [count,setCount]=createSignal(3);
  const [blocked,setBlocked]=createSignal(true);
  const [handler,setHandler]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>signalTrace(count(),blocked(),handler()));
  const current=()=>trace()[step()];
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab signals" disabled={!ready()} aria-label="Симуляция доставки сигнала">
    <strong>Симуляция · Один вид сигнала</strong>
    <p>После серии снимаем блокировку, если она была. Если процесс жив, отправляем ещё один SIGUSR1.</p>
    <label>Сигналов в серии · {count()}
      <input type="range" min="1" max="5" value={count()} onInput={e=>{rewind();setCount(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row">
      <button aria-pressed={blocked()?'true':'false'} onClick={()=>{rewind();setBlocked(!blocked());}}>Блокировать серию</button>
      <button aria-pressed={handler()?'true':'false'} onClick={()=>{rewind();setHandler(!handler());}}>Есть обработчик</button>
    </div>
    <div class="slots">
      <span aria-current={current().masked?'true':undefined}><small>Маска</small><b>{current().masked?'Закрыта':'Открыта'}</b></span>
      <span aria-current={current().pending?'true':undefined}><small>Ожидает</small><b>{current().pending?'Да':'Нет'}</b></span>
    </div>
    <div class="registers">
      <div><small>Послано</small><b>{current().sent}</b></div>
      <div><small>Доставки</small><b>{current().delivered}</b></div>
      <div><small>Вызовы</small><b>{current().calls}</b></div>
    </div>
    <output>Шаг {step()} · {current().alive?'Процесс жив':'Завершён'}. {current().message}</output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Позиция в трассе
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setCount(3);setBlocked(true);setHandler(true);}}>Сбросить</button>
  </fieldset>;
}
