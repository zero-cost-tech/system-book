import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { roots,walk,type Space } from '../simulations/paging';

export default function PageLab(props:{tables?:boolean}) {
  const [ready,setReady]=createSignal(false);
  const [space,setSpace]=createSignal<Space>('P');
  const start=props.tables?75:31;
  const [address,setAddress]=createSignal(start);
  const row=createMemo(()=>walk(space(),address()));
  const offset=()=>row().offset;
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab paging" disabled={!ready()} aria-label="Симуляция перевода адреса">
    <strong>Симуляция · {props.tables?'Два уровня таблицы':'Один байт на двух картах'}</strong>
    <p>{props.tables?'Предскажите путь для того же адреса в Q. Где поиск остановится?':'Прибавьте единицу клавишей →. Что произойдёт с физическим адресом?'}</p>
    <label>Виртуальный адрес · {address()}
      <input type="range" min="0" max="255" value={address()} onInput={e=>setAddress(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="row">
      <button onClick={()=>setSpace(space()==='P'?'Q':'P')}>Процесс · {space()}</button>
      <button onClick={()=>{setSpace('P');setAddress(start);}}>Сбросить</button>
    </div>
    <div class="slots">
      <Show when={props.tables} fallback={<span><small>Страница</small><code>{row().bits.slice(0,4)}</code><b>{row().page}</b></span>}>
        <span><small>Корень</small><code>{row().bits.slice(0,2)}</code><b>{row().root}</b></span>
        <span><small>Лист</small><code>{row().bits.slice(2,4)}</code><b>{row().leaf}</b></span>
      </Show>
      <span aria-current="true"><small>Смещение</small><code>{row().bits.slice(4)}</code><b>+{offset()}</b></span>
    </div>
    <Show when={props.tables}>
      <strong>1 · Корень {space()}</strong>
      <div class="slots"><For each={roots[space()]} keyed={false}>{(table,i)=>
        <span aria-current={row().root===i?'true':undefined}><small>{i}</small><b>{table()?'↓ '+space()+i:'—'}</b></span>
      }</For></div>
      <strong>2 · {row().table?'Лист '+space()+row().root+' → кадр':'Лист недоступен'}</strong>
      <div class="slots"><For each={[0,1,2,3]}>{i=>
        <span aria-current={row().table && row().leaf===i?'true':undefined}><small>{i}</small><b>{row().table?.[i]??'—'}</b></span>
      }</For></div>
    </Show>
    <div class="slots">
      <span><small>Кадр</small><code>{row().frame?.toString(2).padStart(3,'0')??'—'}</code><b>{row().frame??'—'}</b></span>
      <span aria-current="true"><small>Смещение</small><code>{row().bits.slice(4)}</code><b>+{offset()}</b></span>
    </div>
    <output>{row().physical===null?'Нет перевода':`Адрес ${row().frame} × 16 + ${offset()} = ${row().physical}`}
      <Show when={props.tables}><br/>Прочитано записей · {row().reads}</Show>
    </output>
    <small>В средней строке полей адреса — биты, снизу — числа в десятичной системе. Размер страницы и кадра — 16 Б. Прочерк означает отсутствие записи.</small>
  </fieldset>;
}
