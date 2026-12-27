import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { fileByte,inode } from '../simulations/files';

export default function InodeLab(){
  const [ready,setReady]=createSignal(false);
  const [offset,setOffset]=createSignal(3);
  const current=createMemo(()=>fileByte(offset()));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab inode" disabled={!ready()} aria-label="Симуляция чтения файла">
    <strong>Симуляция · Узел {inode.number}, длина {inode.length} Б</strong>
    <p>Проверьте смещения 2, 4 и 14. Где есть байт со значением 0? Откуда он берётся?</p>
    <label>Смещение · {offset()} Б
      <input type="range" min="0" max="16" value={offset()} onInput={e=>setOffset(e.currentTarget.valueAsNumber)}/>
    </label>
    <small>Номер блока файла → блок устройства</small>
    <div class="slots"><For each={inode.blocks}>{(block,i)=>
      <span aria-current={current().index===i()?'true':undefined}><small>{i()}</small><b>→ {block??'—'}</b></span>
    }</For></div>
    <small>Байты файла по смещениям</small>
    <div class="heap-map"><For each={Array.from({length:16},(_,i)=>i)}>{n=>{
      const cell=fileByte(n);
      return <span aria-current={offset()===n?'true':undefined} data-start={n%4===0?'true':undefined}>
        <small>{n}</small><b>{cell.kind==='hole'?'0*':cell.value??'×'}</b>
      </span>;
    }}</For></div>
    <small>0* — нуль без выделенного блока. Крест — за концом. Черта отмечает границу блока.</small>
    <output>{current().kind==='end'?'Конец файла. Байт не получен.':
      current().kind==='hole'?'Нет блока данных. Получен байт 0.':
      `Блок ${current().block}, смещение ${current().within}. Получен байт ${current().value}.`}</output>
    <button onClick={()=>setOffset(3)}>Сбросить</button>
  </fieldset>;
}
