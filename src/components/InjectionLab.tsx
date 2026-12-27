import {createMemo,createSignal,For} from 'solid-js';
import {crashMatrix,type Commit} from '../simulations/reliability';
import {createTimeline,Timeline} from './Playback';

const labels={effect:'Сначала бронь',key:'Сначала ключ',together:'Вместе'};
export default function InjectionLab(){
  const [order,setOrder]=createSignal<Commit>('effect');
  const [places,setPlaces]=createSignal(2);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const rows=createMemo(()=>crashMatrix(order(),places()));
  const frame=()=>rows()[step()];
  return <fieldset class="lab reliability" disabled={!ready()} aria-label="Симуляция перезапуска службы">
    <strong>Симуляция · Где прервали запись</strong>
    <p>Каждый шаг — отдельный запуск с одним сбоем и повтором K. Предскажите число занятых мест.</p>
    <label>Бронь на {places()} из 10 мест
      <input type="range" min="1" max="4" value={places()} onInput={e=>{rewind();setPlaces(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row"><For each={['effect','key','together'] as const}>{m=>
      <button aria-pressed={order()===m?'true':'false'} onClick={()=>{rewind();setOrder(m);}}>{labels[m]}</button>
    }</For></div>
    <div class="cut-list"><For each={rows()} keyed={false}>{(s,i)=>
      <button aria-current={i===step()?'step':undefined} onClick={()=>{play(false);seek(i);}}>
        {s().stage}<b>{i>step()?'…':s().valid?'Верно':s().after?'Дубль':'Потеря'}</b>
      </button>
    }</For></div>
    <small>Занято до повтора и после него. В центре — сохранность ключа к моменту сбоя.</small>
    <div class="slots">
      <span><small>До</small><b>{frame().reserved}</b></span>
      <span><small>Ключ K</small><b>{frame().saved?'Есть':'Нет'}</b></span>
      <span><small>После</small><b>{frame().after}</b></span>
    </div>
    <output>{frame().reply}. {frame().valid?'Итог совпадает с запросом.':frame().saved?'Ключ обещает бронь, но места не заняты.':'Бронь уцелела без ключа. Повтор занял места ещё раз.'}</output>
    <Timeline step={step()} last={rows().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setOrder('effect');setPlaces(2);}}/>
  </fieldset>;
}
