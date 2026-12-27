import {createMemo,createSignal,For} from 'solid-js';
import {envelopeTrace} from '../simulations/architecture';
import {createTimeline,Timeline} from './Playback';

const cases=[
  {name:'Минута',head:[1,3,1,45]},
  {name:'Метка',head:[1,2,1,45]},
  {name:'Минута 60',head:[1,3,1,60]},
  {name:'Длина 5',head:[1,2,5,45]},
  {name:'Версия 2',head:[2,0,0]},
  {name:'Без поля',head:[1,0,0]},
];
export default function ProtocolLab(){
  const [scenario,setScenario]=createSignal(0);
  const [modern,setModern]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const bytes=createMemo(()=>[...cases[scenario()].head,1,1,2,54]);
  const trace=createMemo(()=>envelopeTrace(Uint8Array.from(bytes()),modern()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab architecture" disabled={!ready()} aria-label="Симуляция версий протокола">
    <strong>Симуляция · Один пакет, два получателя</strong>
    <p>В каком случае прежний получатель доберётся до показания?</p>
    <label>Оболочка <select value={scenario()} onChange={e=>{rewind();setScenario(e.currentTarget.selectedIndex);}}>
      <For each={cases}>{(item,i)=><option value={i()}>{item.name}</option>}</For>
    </select></label>
    <label><input type="checkbox" checked={modern()} onChange={e=>{rewind();setModern(e.currentTarget.checked);}}/>Новый получатель</label>
    <div class="slots"><For each={bytes()} keyed={false}>{(byte,i)=>
      <span aria-current={i<frame().end?'true':undefined}><small>{i}</small><b>{byte()}</b></span>
    }</For></div>
    <small>Смещение над байтом. Обведены пройденные байты.</small>
    <output>{frame().field} · {frame().message} {step()===trace().length-1&&!frame().published?'Записей нет.':''}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setScenario(0);setModern(false);}}/>
  </fieldset>;
}
