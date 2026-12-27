import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { reclaimTrace } from '../simulations/reclaim';
import Playback from './Playback';

export default function ReclaimLab(){
  const [ready,setReady]=createSignal(false);
  const [change,setChange]=createSignal(true);
  const [touch,setTouch]=createSignal(true);
  const [fail,setFail]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>reclaimTrace(change(),touch(),fail()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);setFail(false);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab reclaim" disabled={!ready()} aria-label="Симуляция подкачки">
    <strong>Симуляция · Три страницы в двух кадрах</strong>
    <p>Порядок обращений — {change()?'запись в':'чтение'} A, затем чтение {touch()?'B, ':''}C и A. Предскажите число сохранений.</p>
    <div class="row">
      <button aria-pressed={change()?'true':'false'} onClick={()=>{rewind();setChange(!change());}}>Изменить A</button>
      <button aria-pressed={touch()?'true':'false'} onClick={()=>{rewind();setTouch(!touch());}}>Читать B</button>
      <Show when={change() && touch()}>
        <button aria-pressed={fail()?'true':'false'} onClick={()=>{play(false);seek(0);setFail(!fail());}}>Ошибка сохранения</button>
      </Show>
    </div>
    <p>Кадры в памяти</p>
    <div class="slots"><For each={current().frames} keyed={false}>{(frame,i)=>
      <span aria-current={current().slot===i?'true':undefined}>
        <small>Кадр {i}</small><b>{frame().page} · {frame().byte}</b>
        <code>{frame().dirty?'Изменена':'Чистая'}</code>
      </span>
    }</For></div>
    <strong>Хранилище подкачки</strong>
    <div class="slots"><For each={['A','B','C'] as const}>{name=>
      <span><small>{name}</small><b>{current().backing[name]}</b></span>
    }</For></div>
    <small>Для каждой страницы показан первый байт. В рамке выбранный кадр.</small>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <p>Загрузки · {current().reads}<br/>Успешные сохранения · {current().writes}</p>
    <button onClick={()=>{rewind();setChange(true);setTouch(true);}}>Сбросить</button>
  </fieldset>;
}
