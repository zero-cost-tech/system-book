import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { interleaveTrace,plans,type Protocol } from '../simulations/threads';
import Playback from './Playback';

const names=['A','B'] as const;
const samples={increment:'ABABAB',split:'ABAB',take:'AB'};
export default function InterleaveLab(props:{reservation?:boolean}){
  const [ready,setReady]=createSignal(false);
  const [atomic,setAtomic]=createSignal(false);
  const [initial,setInitial]=createSignal(0);
  const mode=():Protocol=>props.reservation?atomic()?'take':'split':'increment';
  const [order,setOrder]=createSignal(samples[mode()]);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const limit=()=>plans[mode()].length;
  const trace=createMemo(()=>interleaveTrace(mode(),order(),initial()));
  const current=()=>trace()[step()];
  function load(value:string){play(false);seek(0);setOrder(value);}
  function append(name:string){
    play(false);setOrder(order().slice(0,step())+name);seek(step()+1);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab interleave" disabled={!ready()} aria-label={props.reservation?'Симуляция выдачи места':'Симуляция двух прибавлений'}>
    <strong>Симуляция · {props.reservation?'Одно место для двух заявок':'Два потока и один счётчик'}</strong>
    <p>{props.reservation?'Сколько разрешений получат участники, если оба успеют проверить свободное место?':'Когда второму потоку нужно прочитать число, чтобы сохранить оба прибавления?'}</p>
    <Show when={props.reservation} fallback={
      <label>Начальное число · {initial()}
        <input type="range" min="0" max="8" value={initial()} onInput={e=>{play(false);seek(0);setInitial(e.currentTarget.valueAsNumber);}}/>
      </label>}>
      <button onClick={()=>{load(samples[atomic()?'split':'take']);setAtomic(!atomic());}}>Выдача · {atomic()?'единый шаг':'два шага'}</button>
    </Show>
    <div class="slots"><For each={names}>{name=>{
      const state=()=>current()[name];
      return <span aria-current={current().active===name?'step':undefined}>
        <b>Поток {name}</b>
        <code>{props.reservation?state().issued?'Выдано':state().pc===limit()?'Отказ':state().reg===null?'—':state().reg?'Свободно':'Занято':'R = '+(state().reg??'—')}</code>
        <small>Дальше</small><span>{plans[mode()][state().pc]??'Конец'}</span>
      </span>;
    }}</For></div>
    <div class="shared">
      <b>{props.reservation?(current().shared?'Место свободно':'Место занято'):'В памяти · '+current().shared}</b>
      <Show when={props.reservation}><br/>Разрешений · {current().issued}</Show>
    </div>
    <div class="lanes" role="group" aria-label="Порядок шагов"><For each={Array.from({length:2*limit()},(_,i)=>i)}>{i=>
      <div aria-current={step()===i+1?'step':undefined}>
        <small>{i+1}</small><b data-run={step()>i?order()[i]:undefined}>{order()[i]??'·'}</b>
      </div>
    }</For></div>
    <output>Шаг {step()} · {current().active?current().active+' · ':''}{current().message}</output>
    <Playback step={step()} last={order().length} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={order().length} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <p>Выбрать следующий шаг</p>
    <div class="row"><For each={names}>{name=>
      <button disabled={current()[name].pc===limit()} onClick={()=>append(name)}>Ход {name}</button>
    }</For></div>
    <small>Свой ход заменяет оставшиеся шаги. Точки — ещё не выбранные команды.</small>
    <div class="row">
      <button onClick={()=>load('A'.repeat(limit())+'B'.repeat(limit()))}>Сначала весь A</button>
      <button onClick={()=>{load(samples[props.reservation?'split':'increment']);setInitial(0);setAtomic(false);}}>Сбросить</button>
    </div>
  </fieldset>;
}
