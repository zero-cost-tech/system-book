import {createMemo,createSignal,For} from 'solid-js';
import {completionTrace,type ReadOutcome} from '../simulations/async-io';
import {createTimeline,Timeline} from './Playback';

const labels={short:'Короткое чтение',eof:'Конец файла',error:'Ошибка'};
export default function ProactorLab(){
  const [reverse,setReverse]=createSignal(true);
  const [outcome,setOutcome]=createSignal<ReadOutcome>('short');
  const trace=createMemo(()=>completionTrace(reverse(),outcome()));
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const current=()=>trace()[step()];
  return <fieldset class="lab async-io proactor" disabled={!ready()} aria-label="Симуляция завершений io_uring">
    <strong>Симуляция · Два чтения по 4 Б</strong>
    <p>Первым подан запрос 17. Какому буферу принадлежит первый результат? Задайте исход для 42.</p>
    <div class="row"><For each={['short','eof','error'] as const}>{m=>
      <button aria-pressed={outcome()===m?'true':'false'} onClick={()=>{rewind();setOutcome(m);}}>{labels[m]}</button>
    }</For></div>
    <label><input type="checkbox" checked={reverse()} onChange={e=>{rewind();setReverse(e.currentTarget.checked);}}/> Сначала завершить 42</label>
    <b>Очередь завершений · метка и результат</b>
    <div class="slots"><For each={[0,1]}>{index=>
      <span aria-current={current().cq[index]?'step':undefined}>
        <small>{index?'Вторая':'Первая'}</small>
        <code>{current().cq[index]?current().cq[index].id+' / '+current().cq[index].result:'—'}</code>
      </span>
    }</For></div>
    <b>У обработчика</b>
    <For each={[17,42]}>{id=>
      <div class="io-record" aria-current={current().id===id?'step':undefined}>
        <b>{id} · буфер {id===17?'A':'B'}</b>
        <span>{current().pending.includes(id)?'ожидает':'результат '+current().results[id]}</span>
      </div>
    }</For>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setReverse(true);setOutcome('short');}}/>
  </fieldset>;
}
