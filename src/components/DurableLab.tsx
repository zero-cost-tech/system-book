import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { durableTrace,type Failure } from '../simulations/journal';
import Playback from './Playback';

const scenarios={none:'Без ошибок',file:'Ошибка файла',directory:'Ошибка каталога'};

export default function DurableLab(){
  const [ready,setReady]=createSignal(false);
  const [early,setEarly]=createSignal(false);
  const [failure,setFailure]=createSignal<Failure>('none');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>durableTrace(failure(),early()));
  const current=()=>trace()[step()];
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab durable" disabled={!ready()} aria-label="Симуляция замены файла">
    <strong>Симуляция · Обновить версию A до B</strong>
    <p>После какого шага можно подтвердить сохранение? Проверьте два момента ответа при ошибке синхронизации.</p>
    <div class="row"><For each={['none','file','directory'] as const}>{mode=>
      <button aria-pressed={failure()===mode?'true':'false'} onClick={()=>{rewind();setFailure(mode);}}>{scenarios[mode]}</button>
    }</For></div>
    <button onClick={()=>{rewind();setEarly(!early());}}>Ответ · {early()?'после замены имени':'после синхронизации каталога'}</button>
    <p>Подтверждена синхронизация</p>
    <div class="slots">
      <span aria-current={current().file?'true':undefined}><small>Файл B</small><b>{current().file?'Да':'Нет'}</b></span>
      <span aria-current={current().directory?'true':undefined}><small>Каталог</small><b>{current().directory?'Да':'Нет'}</b></span>
    </div>
    <dl>
      <dt>Видно по имени</dt><dd>{current().visible}</dd>
      <dt>После сбоя</dt><dd>{current().possible}</dd>
      <dt>Ответ об успехе</dt><dd>{current().ack?'Дан':'Нет'}</dd>
    </dl>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setEarly(false);setFailure('none');}}>Сбросить</button>
  </fieldset>;
}
