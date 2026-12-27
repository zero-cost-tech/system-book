import {createMemo,createSignal,For} from 'solid-js';
import {progressTrace,type ProgressMode} from '../simulations/nonblocking';
import {createTimeline,Timeline} from './Playback';

const titles={cas:'Цикл CAS',fetch:'Один шаг',blocked:'Мьютекс занят'};
export default function ProgressLab(){
  const [mode,setMode]=createSignal<ProgressMode>('cas');
  const [rounds,setRounds]=createSignal(3);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>progressTrace(mode(),rounds()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab parallel" disabled={!ready()} aria-label="Симуляция гарантий прогресса">
    <strong>Симуляция · Чей запрос завершён</strong>
    <p>Получит ли А результат, если его каждый раз опережает Б?</p>
    <div class="row"><For each={['cas','fetch','blocked'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{titles[m]}</button>
    }</For></div>
    <label>Число раундов · {rounds()}
      <input type="range" min="1" max="5" value={rounds()} onInput={e=>{rewind();setRounds(e.currentTarget.valueAsNumber);}}/>
    </label>
    <small>Порядок действий · поток на каждом шаге</small>
    <div class="packet-cells"><For each={trace().slice(1)} keyed={false}>{(s,i)=>
      <span data-read={step()>i?'true':undefined} aria-current={step()===i+1?'step':undefined}>{s().actor}</span>
    }</For></div>
    <p>Счётчик · {frame().value} · А ожидает {frame().expected??'—'}</p>
    <div class="slots">
      <span><small>Шаги А</small><b>{frame().steps}</b></span>
      <span><small>Готово А</small><b>{frame().a}</b></span>
      <span><small>Готово Б</small><b>{frame().b}</b></span>
    </div>
    <output>{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setMode('cas');setRounds(3);}}/>
  </fieldset>;
}
