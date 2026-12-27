import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { demandTrace } from '../simulations/virtual';
import Playback from './Playback';

const policy={both:'ЧЗ',read:'Ч',none:'—'};

export default function DemandLab(props:{mode:'faults'|'mapping'}) {
  const mapping=()=>props.mode==='mapping';
  const [ready,setReady]=createSignal(false);
  const [page,setPage]=createSignal(2);
  const [free,setFree]=createSignal(mapping()?3:1);
  const [write,setWrite]=createSignal(true);
  const [spread,setSpread]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const order=createMemo(()=>mapping()?(spread()?[0,1,2,3]:[0,0,1,3]):[page()]);
  const trace=createMemo(()=>demandTrace(props.mode,order(),write(),free()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab demand" disabled={!ready()} aria-label="Симуляция страничного исключения">
    <strong>Симуляция · {mapping()?'Четыре записи':'Одна команда'}</strong>
    <p>{mapping()?'Сколько кадров займут четыре записи в первый байт выбранных страниц?':'Предскажите судьбу команды. Потребуется ли повтор и удастся ли завершить доступ?'}</p>
    <Show when={mapping()} fallback={<>
      <label>Страница · {page()}
        <input type="range" min="0" max="3" value={page()} onInput={e=>{rewind();setPage(e.currentTarget.valueAsNumber);}}/>
      </label>
      <button onClick={()=>{rewind();setWrite(!write());}}>Доступ · {write()?'запись':'чтение'}</button>
    </>}>
      <button onClick={()=>{rewind();setSpread(!spread());}}>Порядок · {spread()?'по одной':'с повтором'}</button>
      <div class="patterns"><For each={order()} keyed={false}>{(n,i)=>
        <code aria-current={current().completed===i?'step':undefined}>{n()}</code>
      }</For></div>
    </Show>
    <label>Свободно в начале · {free()}
      <input type="range" min="0" max={mapping()?4:1} value={free()} onInput={e=>{rewind();setFree(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="slots"><For each={current().pages} keyed={false}>{(p,i)=>
      <span aria-current={current().page===i?'true':undefined}>
        <small>№ {i}</small>
        <b>{policy[p().policy]}</b>
        <code>{p().frame===null?'—':'К'+p().frame}</code>
        <b>{p().value??'·'}</b>
      </span>
    }</For></div>
    <small>Страница, права области (Ч — чтение, З — запись), кадр и первый байт. Точка — байт не показан.</small>
    <div class="registers">
      <div><small>Свободно</small><b>{current().free}</b></div>
      <div><small>Входы</small><b>{current().exceptions}</b></div>
      <div><small>Готово</small><b>{current().completed}</b></div>
    </div>
    <small>«Входы» — число входов в ядро из-за страничных исключений. «Готово» — число завершённых команд.</small>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}/>
    <label>Позиция в трассе
      <input type="range" min="0" max={trace().length-1} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setPage(2);setFree(mapping()?3:1);setSpread(false);setWrite(true);}}>Сбросить</button>
  </fieldset>;
}
