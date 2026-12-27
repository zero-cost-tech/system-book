import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { tlbTrace,type Request } from '../simulations/paging';
import Playback from './Playback';

const switches:Request[]=[['P',31],['P',16],['Q',16],['P',16],['P',48],['P',128],['P',17]];
const replacement:Request[]=[0,16,1,32,48,48,32].map(a=>['P',a]);

export default function TlbLab() {
  const [ready,setReady]=createSignal(false);
  const [flush,setFlush]=createSignal(false);
  const [mixed,setMixed]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const list=()=>mixed()?switches:replacement;
  const trace=createMemo(()=>tlbTrace(list(),flush()));
  const current=()=>trace()[step()-1];
  function reset() {play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab tlb" disabled={!ready()} aria-label="Симуляция TLB">
    <strong>Симуляция · Два места для переводов</strong>
    <p>{mixed()?'Как изменится четвёртое чтение при очистке TLB на каждой смене процесса?':'Какой перевод вытеснит обращение к адресу 32? Проверьте два запроса к адресу 48.'}</p>
    <div class="row">
      <button onClick={()=>{reset();setMixed(!mixed());setFlush(false);}}>Трасса · {mixed()?'два процесса':'вытеснение'}</button>
      <Show when={mixed()}><button onClick={()=>{reset();setFlush(!flush());}}>При смене · {flush()?'очистка':'метки'}</button></Show>
      <button onClick={()=>{reset();setMixed(true);setFlush(false);}}>Сбросить</button>
    </div>
    <div class="patterns"><For each={list()}>{(req,i)=>
      <code aria-current={step()===i()+1?'step':undefined}>{req[0]}·{req[1]}</code>
    }</For></div>
    <Playback step={step()} last={list().length} playing={playing()} seek={seek} play={play}/>
    <div class="slots"><For each={[0,1]}>{i=>{
      const entry=()=>current()?.entries[i];
      return <span aria-current={i===0 && current()?.physical!=null?'true':undefined}>
        <small>{i===0?'Последний':'Старше'}</small>
        <b>{entry()?`${entry().space}·${entry().page} → ${entry().frame}`:'Пусто'}</b>
      </span>;
    }}</For></div>
    <small>Вверху процесс и адрес. В TLB процесс, страница → кадр. Справа кандидат на вытеснение.</small>
    <output><Show when={current()} fallback="Перед первым запросом TLB пуст.">{r=><>
      Шаг {step()} · {r().hit?'Попадание':'Промах'}<br/>
      {r().cleared?'После очистки. ':''}Страница {r().page} + {r().offset} Б. {r().physical===null?'Нет перевода.':`Физический адрес ${r().physical}.`}
      <Show when={r().evicted}>{old=>` Вытеснен перевод ${old().space}·${old().page}.`}</Show>
      <br/>Записей таблицы за шаг · {r().cost}
    </>}</Show></output>
    <div class="registers">
      <div><small>Попадания</small><b>{current()?.hits??0}</b></div>
      <div><small>Промахи</small><b>{step()-(current()?.hits??0)}</b></div>
      <div><small>Чтения</small><b>{current()?.reads??0}</b></div>
    </div>
    <small>Чтения учитывают только записи таблиц. При отсутствии перевода переходим к следующему независимому запросу.</small>
  </fieldset>;
}
