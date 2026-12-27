import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { transferTrace,sampleBytes,type TransferMode,type Fault } from '../simulations/io';
import Playback from './Playback';

const labels={none:'Обычно',interrupt:'Прерывание',error:'Ошибка',stall:'Без продвижения'};
const bytes=Array.from(sampleBytes);
const indices=Array.from({length:8},(_,i)=>i);
export default function TransferLab(props:{mode:TransferMode}){
  const read=()=>props.mode==='read';
  const [ready,setReady]=createSignal(false);
  const [limit,setLimit]=createSignal(2);
  const [target,setTarget]=createSignal(read()?8:6);
  const [fault,setFault]=createSignal<Fault>('none');
  const [repeat,setRepeat]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>transferTrace(props.mode,limit(),fault(),target(),repeat()));
  const current=()=>trace()[step()];
  const previous=()=>trace()[Math.max(0,step()-1)].data.length;
  const sent=()=>current().data.length-previous();
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab transfers" disabled={!ready()} aria-label={read()?'Симуляция чтения':'Симуляция записи'}>
    <strong>Симуляция · {read()?'Наполнить буфер':'Передать содержимое буфера'}</strong>
    <p>{read()?'Удастся ли получить все запрошенные байты? Предскажите последний результат.':'Предскажите, что получит приёмник, если при каждой записи начинать с A.'}</p>
    <label>Цель · {target()} Б
      <input type="range" min="1" max={read()?8:6} value={target()} onInput={e=>{rewind();setTarget(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>За один вызов до {limit()} Б
      <input type="range" min="1" max="4" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <p>Событие при втором вызове, если он понадобится</p>
    <div class="row"><For each={read()?['none','interrupt','error'] as const:['none','interrupt','error','stall'] as const}>{mode=>
      <button aria-pressed={fault()===mode?'true':'false'} onClick={()=>{rewind();setFault(mode);}}>{labels[mode]}</button>
    }</For></div>
    <Show when={!read()}>
      <button onClick={()=>{rewind();setRepeat(!repeat());}}>Источник · {repeat()?'всегда с начала':'с остатка'}</button>
    </Show>
    <p>{read()?(fault()==='interrupt'?'Устройство':'Файл'):'Буфер'} · источник</p>
    <div class="slots"><For each={bytes}>{(byte,i)=>
      <span aria-current={i()>=current().start && i()<current().start+sent()?'true':undefined}><small>{i()}</small><code>{byte}</code></span>
    }</For></div>
    <p>{read()?'Буфер':(fault()==='interrupt'||fault()==='stall'?'Устройство':'Файл')} · принято {current().data.length} Б из {target()}</p>
    <div class="slots received"><For each={indices.slice(0,target())}>{i=>
      <span aria-current={i>=previous() && i<current().data.length?'true':undefined}>
        <small>{i}</small><code>{current().data[i] ?? '·'}</code>
      </span>
    }</For></div>
    <small>Рамки показывают передачу за текущий вызов. Точка обозначает пустое место.</small>
    <div class="slots">
      <span><small>Запрос, Б</small><b>{step()?current().request:'—'}</b></span>
      <span><small>Результат</small><b>{current().reply}</b></span>
    </div>
    <output>Вызовов · {step()}. Остаток · {current().left} Б. {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setTarget(read()?8:6);setLimit(2);setFault('none');setRepeat(false);}}>Сбросить</button>
  </fieldset>;
}
