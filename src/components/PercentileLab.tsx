import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {percentile} from '../simulations/performance';

export default function PercentileLab(){
  const [ready,setReady]=createSignal(false);
  const [percent,setPercent]=createSignal(90);
  const [slow,setSlow]=createSignal(40);
  const values=()=>[9,2,slow(),2,1,7,5,4,3,7];
  const sample=createMemo(()=>percentile(values(),percent()));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab performance percentile" disabled={!ready()} aria-label="Симуляция распределения задержек">
    <strong>Симуляция · Десять ответов</strong>
    <p>Какой процентиль первым заметит самый медленный ответ?</p>
    <label>Третий ответ · {slow()} мс
      <input type="range" min="9" max="60" value={slow()} onInput={e=>setSlow(e.currentTarget.valueAsNumber)}/>
    </label>
    <div>По времени окончания, мс<br/><code>{values().join(' ')}</code></div>
    <label>Процентиль · p{percent()}
      <input type="range" min="1" max="100" value={percent()} onInput={e=>setPercent(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="latency-bars"><For each={sample().sorted} keyed={false}>{(v,i)=>
      <div aria-current={i+1===sample().rank?'step':undefined}>
        <b>{v()}</b><span><i style={{height:(v()/60*100)+'%'}}/></span><small>{i+1}</small>
      </div>
    }</For></div>
    <small>Сверху задержка в мс, снизу место после сортировки. Рамка отмечает выбранное место.</small>
    <output>Место {sample().rank} из 10 · p{percent()} = {sample().value} мс. Строго дольше · {sample().above} из 10.</output>
    <button onClick={()=>{setPercent(90);setSlow(40);}}>Сбросить</button>
  </fieldset>;
}
