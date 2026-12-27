import {createMemo,createSignal,For} from 'solid-js';
import {pollTrace,type Poller} from '../simulations/async-io';
import {createTimeline,Timeline} from './Playback';

const labels={level:'epoll LT',edge:'epoll ET',filter:'kqueue',clear:'kqueue с EV_CLEAR'};
export default function PollerLab(){
  const [mode,setMode]=createSignal<Poller>('edge');
  const [resume,setResume]=createSignal(false);
  const [limit,setLimit]=createSignal(2);
  const trace=createMemo(()=>pollTrace(mode(),limit(),resume()));
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const current=()=>trace()[step()];
  return <fieldset class="lab async-io pollers" disabled={!ready()} aria-label="Симуляция уведомлений ядра">
    <strong>Симуляция · Хватит ли одного события?</strong>
    <p>Поступило ABCDE. Останутся ли в сокете непрочитанные байты?</p>
    <div class="row"><For each={['level','edge','filter','clear'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <label>За один ход · до {limit()} Б
      <input type="range" min="1" max="5" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label><input type="checkbox" checked={resume()} onChange={e=>{rewind();setResume(e.currentTarget.checked);}}/> Продолжать из своей очереди</label>
    <div class="slots"><For each={Array.from('ABCDE')}>{(byte,i)=>
      <span aria-current={i()<current().received.length?'step':undefined}>
        <code>{byte}</code><small>{i()<current().received.length?'взяли':'ждёт'}</small>
      </span>
    }</For></div>
    <p>Событий ядра · <b>{current().events}</b><br/>В сокете · <b>{current().queue.length} Б</b></p>
    <output>Шаг {step()} · {current().action}. {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setMode('edge');setResume(false);setLimit(2);}}/>
  </fieldset>;
}
