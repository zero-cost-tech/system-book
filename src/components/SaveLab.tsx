import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { saveLimit,saveTrace,type SaveAction,type SaveFailure } from '../simulations/flow';
import { sampleBytes } from '../simulations/io';
import Playback from './Playback';

const sample:SaveAction[]=['sync','flush','answer'];
const commands={flush:'Сбросить буфер',sync:'Вызвать fsync',answer:'Ответить «Готово»'};
const events={none:'Без ошибок',flush:'Сбой сброса',sync:'Сбой fsync'};
const bytes=Array.from(sampleBytes);

export default function SaveLab(){
  const [ready,setReady]=createSignal(false);
  const [actions,setActions]=createSignal(sample);
  const [failure,setFailure]=createSignal<SaveFailure>('none');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>saveTrace(actions(),failure()));
  const current=()=>trace()[step()];
  const last=()=>trace().length-1;
  function reset(mode:SaveFailure){
    play(false);seek(0);setActions(sample);setFailure(mode);
  }
  function append(action:SaveAction){
    play(false);setActions([...actions().slice(0,step()),action]);seek(step()+1);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab save" disabled={!ready()} aria-label="Симуляция сохранения файла">
    <strong>Симуляция · Подтвердить шесть байтов</strong>
    <p>Проверьте готовую историю. Исправьте порядок с любого шага, чтобы все шесть байтов были подтверждены до ответа.</p>
    <div class="row"><For each={['none','flush','sync'] as const}>{mode=>
      <button aria-pressed={failure()===mode?'true':'false'} onClick={()=>reset(mode)}>{events[mode]}</button>
    }</For></div>
    <div class="slots"><For each={bytes}>{(byte,i)=>
      <span aria-current={i()<current().confirmed?'true':undefined}>
        <code>{byte}</code>
        <b>{i()<current().confirmed?'✓':i()<current().accepted?'Я':'П'}</b>
      </span>
    }</For></div>
    <small>П — ещё в программе. Я — принято ядром. Галочка — подтверждено на носителе.</small>
    <p>Принято · {current().accepted} Б<br/>Подтверждено · {current().confirmed} Б</p>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <p>Заменить продолжение своим действием</p>
    <div class="row"><For each={['flush','sync','answer'] as const}>{action=>
      <button disabled={current().error||current().answered||step()===saveLimit} onClick={()=>append(action)}>{commands[action]}</button>
    }</For></div>
    <small>После ошибки, ответа или {saveLimit} шагов вернитесь назад для правки. Смена сценария загружает исходный пример.</small>
    <button onClick={()=>reset('none')}>Сбросить</button>
  </fieldset>;
}
