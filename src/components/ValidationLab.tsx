import {createMemo,createSignal,For} from 'solid-js';
import {packetTrace} from '../simulations/security';
import {createTimeline,Timeline} from './Playback';

export default function ValidationLab(){
  const [count,setCount]=createSignal(2);
  const [length,setLength]=createSignal(6);
  const [duplicate,setDuplicate]=createSignal(false);
  const [value,setValue]=createSignal(67);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const bytes=createMemo(()=>Uint8Array.of(1,count(),1,55,duplicate()?1:2,value(),0).slice(0,length()));
  const trace=createMemo(()=>packetTrace(bytes()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab security validation" disabled={!ready()} aria-label="Симуляция проверки пакета">
    <strong>Симуляция · Проверить до приёма</strong>
    <p>Как изменится первая причина отказа, если укоротить пакет с повторным номером?</p>
    <label>Получено байтов · {length()}
      <input type="range" min="0" max="7" value={length()} onInput={e=>{rewind();setLength(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Заявлено пар · {length()<2?'нет поля':count()}
      <input type="range" min="0" max="6" disabled={length()<2} value={count()} onInput={e=>{rewind();setCount(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label><input type="checkbox" disabled={length()<5} checked={duplicate()} onChange={e=>{rewind();setDuplicate(e.currentTarget.checked);}}/> Повтор номера во второй паре</label>
    <label>Второе показание · {length()<6?'нет поля':value()+' %'}
      <input type="range" min="0" max="120" disabled={length()<6} value={value()} onInput={e=>{rewind();setValue(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="packet-cells"><For each={['Вер.','N','№','%','№','%','+'] } keyed={false}>{(name,i)=>
      <span data-read={frame().read>i?'yes':undefined}>
        <small>{name()}</small><b>{bytes()[i]??'—'}</b>
      </span>
    }</For></div>
    <small>Десятичные байты. Черта под прочитанными, прочерк на месте отсутствующих. «+» обозначает лишний байт.</small>
    <div class="slots"><span><small>Проверено байтов</small><b>{frame().read}</b></span>
      <span><small>Принято пар</small><b>{frame().published}</b></span></div>
    <output>{frame().stage}{frame().ok?'':' · отказ'}. {frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setCount(2);setValue(67);setLength(6);setDuplicate(false);}}/>
  </fieldset>;
}
