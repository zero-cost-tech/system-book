import {createMemo,createSignal,For} from 'solid-js';
import {retryTrace,type Repeat} from '../simulations/reliability';
import {createTimeline,Timeline} from './Playback';

const choices={same:'K · одно место',different:'L · одно место',conflict:'K · два места'};
export default function RetryLab(){
  const [repeat,setRepeat]=createSignal<Repeat>('same');
  const [delay,setDelay]=createSignal(10);
  const [budget,setBudget]=createSignal(90);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>retryTrace(repeat(),delay(),budget()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab reliability" disabled={!ready()} aria-label="Симуляция повтора бронирования">
    <strong>Симуляция · Служба помнит ключ</strong>
    <p>Первый ответ потерялся. Хватит ли ещё на одну попытку длительностью 40 мс? Сколько мест займём?</p>
    <label>Общий срок · {budget()} мс
      <input type="range" min="70" max="110" value={budget()} onInput={e=>{rewind();setBudget(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Пауза · {delay()} мс
      <input type="range" min="0" max="20" value={delay()} onInput={e=>{rewind();setDelay(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Вторая команда <select value={repeat()} onChange={e=>{
      const v=e.currentTarget.value;
      if(v==='same'||v==='different'||v==='conflict'){rewind();setRepeat(v);}
    }}>
      <For each={['same','different','conflict'] as const}>{r=><option value={r}>{choices[r]}</option>}</For>
    </select></label>
    <div class="slots">
      <span><small>Прошло</small><b>{frame().time} мс</b></span>
      <span><small>Ключ</small><b>{frame().key}</b></span>
      <span><small>Занято</small><b>{frame().reserved}</b></span>
    </div>
    <div class="packet-cells"><For each={[1,2,3,4,5,6,7,8,9,10]}>{i=>
      <span data-read={frame().reserved>=i?'true':undefined}>{frame().reserved>=i?'×':'·'}</span>
    }</For></div>
    <small>× Занятое место</small>
    <div class="io-record">Клиент · {frame().client}</div>
    <output>{frame().event}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setRepeat('same');setDelay(10);setBudget(90);}}/>
  </fieldset>;
}
