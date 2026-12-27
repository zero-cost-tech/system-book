import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { batch,heapTrace,names,type Request } from '../simulations/heap';
import Playback from './Playback';

const split:Request[]=[{id:'A',size:10},{id:'B',size:6},{id:'C',size:8},{id:'B'},{id:'C'},{id:'D',size:9}];
const fragments:Request[]=[...batch(8).slice(0,4),{id:'A'},{id:'C'},{id:'E',size:12},{id:'B'},{id:'E',size:12}];
const prompts={
  allocation:'После возврата B и C какой адрес получит D? Пройдите пример или добавьте свои команды.',
  fragmentation:'Почему E может получить отказ при 16 свободных байтах? Проверьте два запроса E.',
  arenas:'Выделяем A, B, C, D одного размера. Закончив с B, просим E. Кто сможет повторно занять место B?',
};

export default function HeapLab(props:{mode:keyof typeof prompts}){
  const special=()=>props.mode==='arenas';
  const example=()=>props.mode==='fragmentation'?fragments:split;
  const [ready,setReady]=createSignal(false);
  const [requests,setRequests]=createSignal(example());
  const [size,setSize]=createSignal(5);
  const [id,setId]=createSignal<typeof names[number]>('A');
  const [pool,setPool]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const order=createMemo(()=>special()?batch(size()):requests());
  const trace=createMemo(()=>heapTrace(order(),special()?(pool()?'pool':'arena'):'first'));
  const current=()=>trace()[step()];
  const cells=createMemo(()=>current().blocks.flatMap(block=>Array.from({length:block.length},(_,i)=>({
    start:i===0,active:block.base===current().base,
    label:block.label==='free'?'·':block.label==='retired'?'×':i<block.used?block.label:'+',
  }))));
  function rewind(){play(false);seek(0);}
  function append(req:Request){
    play(false);
    setRequests([...requests().slice(0,step()),req]);
    seek(step()+1);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab heap" disabled={!ready()} aria-label="Симуляция распределения памяти">
    <strong>Симуляция · 32 байта</strong>
    <p>{prompts[props.mode]}</p>
    <Show when={special()}>
      <button onClick={()=>{rewind();setPool(!pool());}}>Способ · {pool()?'пул по 8 Б':'арена'}</button>
      <label>Размер объекта · {size()} Б
        <input type="range" min="1" max="8" value={size()} onInput={e=>{rewind();setSize(e.currentTarget.valueAsNumber);}}/>
      </label>
    </Show>
    <div class="patterns"><For each={order()} keyed={false}>{(req,i)=>{
      const label=()=>{const r=req();return 'size' in r?r.id+' '+r.size:'−'+r.id;};
      return <code aria-current={i===step()-1?'step':undefined}>{label()}</code>;
    }}</For></div>
    <div class="heap-map"><For each={cells()} keyed={false}>{(cell,i)=>
      <span data-start={cell().start?'true':undefined} aria-current={cell().active?'true':undefined}>
        <small>{i}</small><b>{cell().label}</b>
      </span>
    }</For></div>
    <small>Над каждым байтом адрес. Черта слева начинает блок. Точка — свободно, плюс — заполнение.{special()?' Крестик — до очистки.':''} Полоса снизу отмечает результат операции.</small>
    <div class="registers">
      <div><small>Свободно</small><b>{current().free}</b></div>
      <div><small>Макс. блок</small><b>{current().largest}</b></div>
      <div><small>Хвосты</small><b>{current().padding}</b></div>
    </div>
    <small>Размеры в байтах. Максимум среди свободных блоков.{special()?' До очистки удержано отдельно · '+current().retired+' Б.':''}</small>
    <output>Шаг {step()} · {current().accepted?'':'Отказ. '}{current().message}</output>
    <Playback step={step()} last={order().length} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={order().length} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <Show when={!special()}>
      <strong>Задать свой шаг</strong>
      <div class="row heap-names"><For each={names}>{name=>
        <button aria-pressed={id()===name?'true':'false'} onClick={()=>{play(false);setId(name);}}>{name}</button>
      }</For></div>
      <label>Запрос · {size()} Б
        <input type="range" min="1" max="32" value={size()} onInput={e=>{play(false);setSize(e.currentTarget.valueAsNumber);}}/>
      </label>
      <div class="row">
        <button disabled={step()===24} onClick={()=>append({id:id(),size:size()})}>Выделить {id()}</button>
        <button disabled={step()===24} onClick={()=>append({id:id()})}>Вернуть {id()}</button>
      </div>
      <small>Новая команда заменит дальнейшие шаги. Предел истории — 24 команды.</small>
    </Show>
    <button onClick={()=>{rewind();setRequests(example());setSize(5);setId('A');setPool(false);}}>Сбросить</button>
  </fieldset>;
}
