import {createMemo,createSignal,For} from 'solid-js';
import {outcomeTrace,type Loss} from '../simulations/reliability';
import {createTimeline,Timeline} from './Playback';

const titles={request:'Запрос',reply:'Ответ',none:'Нет потерь'};
export default function OutcomeLab(){
  const [loss,setLoss]=createSignal<Loss>('reply');
  const [deadline,setDeadline]=createSignal(30);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>outcomeTrace(loss(),deadline()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab reliability" disabled={!ready()} aria-label="Симуляция исхода запроса">
    <strong>Симуляция · Бронь одного места</strong>
    <p>Что узнает клиент к сроку? Изменится ли число свободных мест после этого?</p>
    <label>Срок · {deadline()} мс
      <input type="range" min="20" max="50" value={deadline()} onInput={e=>{rewind();setDeadline(e.currentTarget.valueAsNumber);}}/>
    </label>
    <small>Что потерялось в пути</small>
    <div class="row"><For each={['request','reply','none'] as const}>{l=>
      <button aria-pressed={loss()===l?'true':'false'} onClick={()=>{rewind();setLoss(l);}}>{titles[l]}</button>
    }</For></div>
    <div class="slots"><For each={trace()} keyed={false}>{(s,i)=>
      <span aria-current={i===step()?'step':undefined}><b>{s().time}</b><small>мс</small></span>
    }</For></div>
    <div class="io-record" aria-current={frame().timedOut||frame().received?'true':undefined}>Клиент · {frame().client}</div>
    <div class="io-record" aria-current={frame().applied?'true':undefined}>Сервер · свободно {frame().free} из 10</div>
    <output>{frame().event} {frame().timedOut?'Срок уже истёк. Данных об успехе у клиента нет.':''}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setLoss('reply');setDeadline(30);}}/>
  </fieldset>;
}
