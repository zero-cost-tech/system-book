import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { alignUp,arrayElement } from '../simulations/layout';

const addresses=Array.from({length:32},(_,i)=>i);

export default function PlacementLab(props:{mode:'arrays'|'alignment'}) {
  const array=()=>props.mode==='arrays';
  const [ready,setReady]=createSignal(false);
  const [base,setBase]=createSignal(array()?3:6);
  const [size,setSize]=createSignal(array()?3:4);
  const [index,setIndex]=createSignal(1);
  const element=createMemo(()=>array()?arrayElement(base(),4,size(),index()):undefined);
  const aligned=createMemo(()=>array()?undefined:alignUp(base(),size()));
  const start=()=>element()?.start??aligned()?.start;
  function state(a:number) {
    const first=start();
    if (first!==undefined && a>=first && a<first+(array()?size():4)) return 'request';
    if (a>=base() && a<(aligned()?.start??base()+4*size())) return 'extra';
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab placement" disabled={!ready()} aria-label="Симуляция размещения">
    <strong>Симуляция · {array()?'Четыре элемента':'Место для четырёх байтов'}</strong>
    <p>{array()?'Сколько строк заденет выбранный элемент? Сдвиньте массив на один байт.':'Сколько байтов придётся пропустить до подходящей границы?'}</p>
    <label>{array()?'База массива':'Первый свободный адрес'} · {base()}
      <input type="range" min="0" max={array()?7:24} value={base()} onInput={e=>setBase(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="row"><label>{array()?'Шаг':'Выравнивание'}, байт
      <select value={String(size())} onChange={e=>setSize(Number(e.currentTarget.value))}>
        <For each={array()?[1,2,3,4]:[1,2,4,8]}>{n=><option value={String(n)}>{n}</option>}</For>
      </select>
    </label></div>
    <Show when={array()}>
      <label>Индекс · {index()}
        <input type="range" min="0" max="4" value={index()} onInput={e=>setIndex(e.currentTarget.valueAsNumber)}/>
      </label>
    </Show>
    <div class="address-map">
      <For each={addresses}>{a=>
        <span data-state={state(a)}>
          {a}
          <Show when={array()}><small>{state(a)?'№'+Math.floor((a-base())/size()):'·'}</small></Show>
        </span>
      }</For>
    </div>
    <small>В ряду восемь адресов. {array()?'Внизу индекс. Подчёркнуты байты выбранного элемента, пунктиром отмечены остальные элементы.':'Пунктиром отмечен пропуск, подчёркнуты байты объекта.'}</small>
    <Show when={array()}>
      <output>{element()?`Начало — ${base()} + ${index()} × ${size()} = ${element()!.start}. Конец включительно — ${element()!.start+size()-1}. Затронуто строк — ${element()!.count}.`:
        'Индекс за границей. Чтения нет. Допустимы индексы от 0 до 3.'}</output>
    </Show>
    <Show when={aligned()}>{position=>
      <output>Остаток — {base()%size()} · Пропуск — {position().skip} Б<br/>Объект займёт адреса {position().start}–{position().start+3}.</output>
    }</Show>
    <button onClick={()=>{setIndex(1);setBase(array()?3:6);setSize(array()?3:4);}}>Сбросить</button>
  </fieldset>;
}
