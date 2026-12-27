import {createMemo,createSignal,For} from 'solid-js';
import {queueTrace,type Helper} from '../simulations/nonblocking';
import {createTimeline,Timeline} from './Playback';

const actors={owner:'Первый отправитель',consumer:'Получатель',producer:'Второй отправитель'};
export default function QueueCasLab(){
  const [helper,setHelper]=createSignal<Helper>('consumer');
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>queueTrace(helper()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab parallel" disabled={!ready()} aria-label="Симуляция отстающего хвоста">
    <strong>Симуляция · Кто сдвинет хвост</strong>
    <p>Когда можно получить A? В какой момент указатели совпадут при непустой очереди?</p>
    <div class="row"><For each={['owner','consumer','producer'] as const}>{h=>
      <button aria-pressed={helper()===h?'true':'false'} onClick={()=>{rewind();setHelper(h);}}>{actors[h]}</button>
    }</For></div>
    <small>Цепочка слева направо. Г — голова, Х — хвост.</small>
    <div class="slots linked-nodes"><For each={[0,1,2]}>{i=>
      <span aria-current={frame().tail===i?'true':undefined}>
        <small>{frame().head===i?'Г ':''}{frame().tail===i?'Х':frame().head!==i?'·':''}</small>
        <b>{frame().nodes[i]??'·'}</b>
        <small>{frame().head===i?'Фиктивный':frame().head>i?'Снят':frame().nodes[i]?'Данные':'—'}</small>
      </span>
    }</For></div>
    <div class="io-record">В очереди · {frame().items.split('').join(' → ')||'пусто'}</div>
    <div class="io-record">Получено · {frame().removed||'—'}</div>
    <output>{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>setHelper('consumer')}/>
  </fieldset>;
}
