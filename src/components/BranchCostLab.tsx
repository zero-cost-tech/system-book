import {createMemo,createSignal,For} from 'solid-js';
import {branchInputs,branchTrace} from '../simulations/performance';
import {createTimeline,Timeline} from './Playback';

const places=Array.from({length:8},(_,i)=>i);
export default function BranchCostLab(){
  const [pattern,setPattern]=createSignal(branchInputs[0]);
  const [last,setLast]=createSignal(true);
  const [penalty,setPenalty]=createSignal(3);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>branchTrace(pattern(),last(),penalty()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab performance branch-cost" disabled={!ready()} aria-label="Симуляция предсказания перехода">
    <strong>Симуляция · Четыре перехода из восьми</strong>
    <p>Поменяйте порядок исходов. Когда предсказание по прошлому исходу проигрывает?</p>
    <div class="row"><For each={branchInputs}>{bits=>
      <button aria-pressed={pattern()===bits?'true':'false'} onClick={()=>{rewind();setPattern(bits);}}>{bits}</button>
    }</For></div>
    <label><input type="checkbox" checked={last()} onChange={e=>{rewind();setLast(e.currentTarget.checked);}}/> Повторять прошлый исход. Иначе всегда 0</label>
    <label>Доплата за ошибку в тактах · {penalty()}
      <input type="range" min="0" max="8" value={penalty()} onInput={e=>{rewind();setPenalty(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="vector-grid"><For each={places}>{i=>
      <span aria-current={i+1===step()?'step':undefined} data-miss={i<step()&&trace()[i+1].miss?'yes':undefined}>
        <code>{pattern()[i]}</code><code>{i<step()?trace()[i+1].prediction:'·'}</code>
        <small>{i<step()?trace()[i+1].miss?'×':'✓':'—'}</small>
      </span>
    }</For></div>
    <small>Сверху факт, ниже прогноз. Крестик отмечает ошибку, галочка — совпадение.</small>
    <p>Ошибок · {frame().misses}<br/>Затрачено тактов · {frame().ticks}</p>
    <output>Шаг {step()} · {step()===0?'Начальный прогноз 0.':(frame().miss?'Ошибка. Доплата в тактах · '+penalty()+'.':'Верно, доплаты нет.')+
      (step()===8?' Серия завершена.':' Следующий прогноз '+frame().guess+'.')}</output>
    <Timeline step={step()} last={8} playing={playing()} seek={seek} play={play}
      reset={()=>{setPattern(branchInputs[0]);setLast(true);setPenalty(3);}}/>
  </fieldset>;
}
