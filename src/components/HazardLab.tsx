import {createMemo,createSignal,For} from 'solid-js';
import {hazardTrace,type Removal} from '../simulations/nonblocking';
import {createTimeline,Timeline} from './Playback';

const titles={before:'До метки',during:'После метки',after:'После проверки'};
export default function HazardLab(){
  const [when,setWhen]=createSignal<Removal>('before');
  const [verify,setVerify]=createSignal(true);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>hazardTrace(when(),verify()));
  const frame=()=>trace()[step()];
  function accessStatus(){
    const state=frame();
    if(state.invalid) return 'опасное обращение';
    if(state.restart) return 'нужен повтор';
    return state.read?'прочитано':'не читали';
  }
  return <fieldset class="lab parallel" disabled={!ready()} aria-label="Симуляция защищающего указателя">
    <strong>Симуляция · Последняя ссылка на A</strong>
    <p>Когда писатель исключит A и проверит метки? Успеет ли читатель защитить узел?</p>
    <div class="row"><For each={['before','during','after'] as const}>{w=>
      <button aria-pressed={when()===w?'true':'false'} onClick={()=>{rewind();setWhen(w);}}>{w==='after'&&!verify()?'Перед чтением':titles[w]}</button>
    }</For></div>
    <label><input type="checkbox" checked={verify()} onChange={e=>{rewind();setVerify(e.currentTarget.checked);}}/> Перепроверить голову после метки</label>
    <div class="slots">
      <span><small>Голова</small><b>{frame().head}</b></span>
      <span><small>Кандидат</small><b>A</b></span>
      <span aria-current={frame().guard?'true':undefined}><small>Метка</small><b>{frame().guard?'A':'—'}</b></span>
    </div>
    <div class="io-record">Память A · {frame().freed?'возвращена':frame().head==='A'?'в списке':'отложена'}</div>
    <div class="io-record">Поле A · {accessStatus()}</div>
    <output>{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setWhen('before');setVerify(true);}}/>
  </fieldset>;
}
