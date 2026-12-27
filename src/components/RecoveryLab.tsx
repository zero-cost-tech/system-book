import {createMemo,createSignal,For} from 'solid-js';
import {requestRecovery,type Cut} from '../simulations/architecture';
import type {Commit} from '../simulations/reliability';
import {createTimeline,Timeline} from './Playback';

const names={effect:'Данные',key:'Ключ',together:'Вместе'};
const cuts={before:'До записи',between:'После первой части',after:'После обеих частей'};
export default function RecoveryLab(){
  const [order,setOrder]=createSignal<Commit>('effect');
  const [cut,setCut]=createSignal<Cut>('between');
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>requestRecovery(order(),cut()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab architecture" disabled={!ready()} aria-label="Симуляция восстановления операции">
    <strong>Симуляция · Что останется от K</strong>
    <p>С чего начать запись, чтобы после повтора осталось ровно одно показание?</p>
    <small>Что сохраняем первым</small>
    <div class="row"><For each={['effect','key','together'] as const}>{mode=>
      <button aria-pressed={order()===mode?'true':'false'} onClick={()=>{rewind();setOrder(mode);if(mode==='together'&&cut()==='between')setCut('before');}}>{names[mode]}</button>
    }</For></div>
    <small>Остановка процесса</small>
    <div class="cut-list"><For each={['before','between','after'] as const}>{when=>
      <button disabled={when==='between'&&order()==='together'} aria-pressed={cut()===when?'true':'false'}
        onClick={()=>{rewind();setCut(when);}}>{cuts[when]}</button>
    }</For></div>
    <div class="slots">
      <span><small>Показаний</small><b>{frame().records}</b></span>
      <span><small>Ключ K</small><b>{frame().key?'Есть':'Нет'}</b></span>
      <span><small>Занято</small><b>{frame().held?1:0} / 1</b></span>
    </div>
    <output>Станция · {frame().client}. {frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setOrder('effect');setCut('between');}}/>
  </fieldset>;
}
