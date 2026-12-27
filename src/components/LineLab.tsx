import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { span } from '../simulations/memory';

const addresses = Array.from({length:32},(_,i)=>i);
export default function LineLab() {
  const [ready,setReady] = createSignal(false);
  const [start,setStart] = createSignal(6);
  const [width,setWidth] = createSignal(4);
  const [size,setSize] = createSignal(8);
  const result = createMemo(()=>span(start(),width(),size()));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция границ строк">
    <strong>Симуляция · Какие байты приедут?</strong>
    <p>Числа обозначают адреса в байтах. Сдвиньте начало запроса на два байта вправо. Сколько строк теперь нужно?</p>
    <label>Начальный адрес · {start()}
      <input type="range" min="0" max={32-width()} value={start()} onInput={e=>setStart(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="row">
      <label>Запрос, байт <select value={String(width())} onChange={e=>{
        const w = Number(e.currentTarget.value);
        setWidth(w);
        setStart(Math.min(start(),32-w));
      }}><option>1</option><option>2</option><option>4</option></select></label>
      <label>Строка, байт <select value={String(size())} onChange={e=>setSize(Number(e.currentTarget.value))}>
        <option>4</option><option>8</option></select></label>
    </div>
    <div class="address-map" data-size={size()}>
      <For each={addresses}>{a=>
        <span data-state={a>=start() && a<start()+width()?'request':
          a>=result().first.start && a<=result().last.end?'extra':undefined}>{a}</span>
      }</For>
    </div>
    <small>Одна строка на ряд. Подчёркнуты запрошенные адреса. Пунктиром отмечены дополнительные байты.</small>
    <output>Запрос {start()}–{start()+width()-1} · Смещение {result().first.offset}<br/>
      Строк — {result().count} · Получим {result().first.start}–{result().last.end} · Байт загружено — {result().bytes}</output>
    <p><small>Кэш изначально пуст. При увеличении запроса в конце области его начало сдвигается влево, чтобы запрос уместился.</small></p>
    <button onClick={()=>{setStart(6);setWidth(4);setSize(8);}}>Сбросить</button>
  </fieldset>;
}
