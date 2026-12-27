import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { referenceTrace,type Defect } from '../simulations/references';
import Playback from './Playback';

const labels={lost:'Потерять p',stale:'Занять адрес снова',twice:'Вернуть дважды',range:'Читать по смещению'};
export default function ReferenceLab(){
  const [ready,setReady]=createSignal(false);
  const [kind,setKind]=createSignal<Defect>('stale');
  const [offset,setOffset]=createSignal(3);
  const [width,setWidth]=createSignal(2);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>referenceTrace(kind(),offset(),width()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab references" disabled={!ready()} aria-label="Симуляция ошибок памяти">
    <strong>Симуляция · Блок 8–11</strong>
    <p>Проверьте, остался ли по адресу тот объект, к которому выдана ссылка. Какая операция первой нарушит правила?</p>
    <div class="row"><For each={['stale','lost','range','twice'] as const}>{k=>
      <button aria-pressed={kind()===k?'true':'false'} onClick={()=>{rewind();setKind(k);}}>{labels[k]}</button>
    }</For></div>
    <Show when={kind()==='range'}>
      <label>Смещение · {offset()}
        <input type="range" min="0" max="4" value={offset()} onInput={e=>{rewind();setOffset(e.currentTarget.valueAsNumber);}}/>
      </label>
      <button onClick={()=>{rewind();setWidth(3-width());}}>Ширина · {width()} Б</button>
    </Show>
    <div class="slots">
      <span><small>Ссылка p</small><b>{current().owner}</b></span>
      <span aria-current={current().saved!=='—' && current().saved!==current().live?'true':undefined}><small>Ссылка q</small><b>{current().saved}</b></span>
    </div>
    <div class="slots"><For each={[8,9,10,11,12,13]}>{n=>
      <span aria-current={current().inspect && n>=8+offset() && n<8+offset()+width()?'true':undefined}>
        <small>{n}</small><b>{n<12?current().live:'×'}</b>
      </span>
    }</For></div>
    <small>Вверху цель ссылки, внизу текущий объект. Прочерк — нет, крест — за блоком. Рамка отмечает висячую ссылку или проверяемые байты.</small>
    <output>Шаг {step()} · {current().problem?'Нарушение. ':''}{current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <button onClick={()=>{rewind();setKind('stale');setOffset(3);setWidth(2);}}>Сбросить</button>
  </fieldset>;
}
