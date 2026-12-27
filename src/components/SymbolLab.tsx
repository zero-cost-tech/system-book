import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { resolve,type SymbolRow } from '../simulations/elf';

const ref:SymbolRow={file:'A',name:'sum',binding:'global',section:null,offset:0};
const globalSum:SymbolRow={file:'B',name:'sum',binding:'global',section:'.text',offset:6};
const candidates:SymbolRow[]=[globalSum,{...globalSum,file:'C',offset:0},
  {...globalSum,file:'D',binding:'local'},{...globalSum,file:'E',name:'sub'}];
const feedback={
  missing:'Подходящего определения нет. Ссылка не разрешена.',
  resolved:'У имени есть одно подходящее определение.',
  duplicate:'Конфликт. Нашлось несколько глобальных определений.',
};

export default function SymbolLab() {
  const [ready,setReady]=createSignal(false);
  const [active,setActive]=createSignal(['D']);
  const result=createMemo(()=>resolve(ref,candidates.filter(row=>active().includes(row.file))));
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab symbols" disabled={!ready()} aria-label="Симуляция разрешения имени">
    <strong>Симуляция · Кто определяет sum?</strong>
    <p>В файле A есть глобальная ссылка <code>sum · UND</code>. Подключайте файлы и следите, какое определение её удовлетворит.</p>
    <For each={candidates}>{row=>{
      const enabled=()=>active().includes(row.file);
      const matched=()=>result().matches.includes(row);
      return <button aria-pressed={enabled()?'true':'false'} onClick={()=>setActive(files=>enabled()?files.filter(f=>f!==row.file):[...files,row.file])}>
        <b>{enabled()?'✓':'+'} {row.file}</b>
        <span>{row.name} · {row.binding==='local'?'локальное':'глобальное'}<br/><small>{row.section} + {row.offset}</small></span>
        <b>{matched()?'←':''}</b>
      </button>;
    }}</For>
    <small>Галочка отмечает включённый файл, стрелка — подходящее определение.</small>
    <output>Найдено · {result().matches.length}. {feedback[result().status]}</output>
    <button onClick={()=>setActive(['D'])}>Сбросить</button>
  </fieldset>;
}
