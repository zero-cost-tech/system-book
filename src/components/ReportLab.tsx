import {createMemo,createSignal,For} from 'solid-js';
import {reportTrace} from '../simulations/reliability';
import {sampleBytes,type Fault} from '../simulations/io';
import {createTimeline,Timeline} from './Playback';

const titles={error:'Нет места',interrupt:'Сигнал',stall:'Ноль',none:'Без сбоя'};
export default function ReportLab(){
  const [limit,setLimit]=createSignal(2);
  const [fault,setFault]=createSignal<Fault>('error');
  const [keep,setKeep]=createSignal(true);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>reportTrace(limit(),fault(),keep()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab reliability" disabled={!ready()} aria-label="Симуляция передачи причины ошибки">
    <strong>Симуляция · Пакет 17</strong>
    <p>Что узнает импортёр после второго вызова? Сравните с фактическим содержимым файла.</p>
    <label>До {limit()} Б за вызов
      <input type="range" min="1" max="4" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <small>Условие второго вызова</small>
    <div class="row"><For each={['error','interrupt','stall','none'] as const}>{f=>
      <button aria-pressed={fault()===f?'true':'false'} onClick={()=>{rewind();setFault(f);}}>{titles[f]}</button>
    }</For></div>
    <label><input type="checkbox" checked={keep()} onChange={e=>setKeep(e.currentTarget.checked)}/> Сохранить детали при отказе</label>
    <div class="packet-cells"><For each={[...sampleBytes]}>{(byte,i)=>
      <span data-read={frame().data.length>i()?'true':undefined}>{byte}<small>{frame().data[i()]?'✓':'·'}</small></span>
    }</For></div>
    <small>✓ Принято · осталось {frame().left} Б</small>
    <div class="slots"><For each={['Запись','Буфер','Импорт']}>{stage=>
      <span aria-current={frame().stage===stage?'step':undefined}>{stage}</span>
    }</For></div>
    <div class="io-record">Возврат · {frame().stage==='Запись'?frame().reply:frame().reported===null?'нет деталей':frame().reported+' Б '+frame().cause}</div>
    <output>{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setLimit(2);setFault('error');setKeep(true);}}/>
  </fieldset>;
}
