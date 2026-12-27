import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {failureDump} from '../simulations/diagnostics';

export default function CoreLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [file,setFile]=createSignal<'A'|'B'|null>(null);
  const [partial,setPartial]=createSignal(false);
  const dump=createMemo(()=>failureDump(file(),partial()));
  return <fieldset class="lab diagnostic" disabled={!ready()} aria-label="Симуляция разбора снимка">
    <strong>Симуляция · Программа остановлена</strong>
    <p>Сборка {dump().build} · список [{dump().items.join(', ')}]<br/>Сохранено {dump().saved}, по списку {dump().sum}.</p>
    <b>Какой файл символов взять?</b>
    <div class="row"><For each={[null,'B','A'] as const}>{id=>
      <button aria-pressed={file()===id?'true':'false'} onClick={()=>setFile(id)}>{id?'Сборка '+id:'Без файла'}</button>
    }</For></div>
    <label><input type="checkbox" checked={partial()} onChange={e=>setPartial(e.currentTarget.checked)}/> Часть стека не сохранена</label>
    <div class="dump-stack"><For each={dump().frames} keyed={false}>{row=>
      <div>
        <b>#{row().level} · {row().name??'Имя неизвестно'}</b>
        <span>{row().level===0?'PC · '+row().word:'Возврат · '+row().word+' → вызов · '+row().address}</span>
      </div>
    }</For></div>
    <output>{!file()?'Доступны адреса. Для имён нужен файл символов.':
      file()!==dump().build?'Идентификаторы сборок различаются. Файл отклонён.':
      'Символы совпали. Вызов check виден в apply.'}
      {partial()?' Цепочка оборвана. Нельзя восстановить кадр #2.':''}</output>
    <button onClick={()=>{setFile(null);setPartial(false);}}>Сбросить</button>
  </fieldset>;
}
