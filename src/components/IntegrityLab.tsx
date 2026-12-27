import {createMemo,createSignal,For} from 'solid-js';
import {integrityTrace,type Update} from '../simulations/reliability';
import {createTimeline,Timeline} from './Playback';

const labels={separate:'По полям',safe:'Замена файла',early:'Ранний ответ',file:'Ошибка файла',directory:'Ошибка каталога'};
export default function IntegrityLab(){
  const [mode,setMode]=createSignal<Update>('separate');
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>integrityTrace(mode()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab reliability" disabled={!ready()} aria-label="Симуляция целостности брони">
    <strong>Симуляция · Зал на десять мест</strong>
    <p>На каком шаге нарушена сумма? На каком уже нельзя потерять бронь после ответа?</p>
    <div class="row"><For each={['separate','safe','early','file','directory'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <div class="slots">
      <span><small>Свободно</small><b>{frame().free}</b></span>
      <span><small>Занято</small><b>{frame().reserved}</b></span>
      <span aria-current={frame().valid?undefined:'true'}><small>Сумма</small><b>{frame().free+frame().reserved}</b></span>
    </div>
    <small>A — 10 и 0. B — 9 и 1. Смесь — 9 и 0.</small>
    <div class="io-record">После сбоя · {frame().possible}</div>
    <div class="io-record">Ответ · {frame().ack?'отправлен':'не отправлен'}</div>
    <output>{!frame().valid?'Нарушена сумма. ':frame().promisedTooSoon?'Обещание под угрозой. ':'Сумма верна. '}{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>setMode('separate')}/>
  </fieldset>;
}
