import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {actionName,listProgram,reproduce} from '../simulations/diagnostics';

const all=listProgram.map(()=>true);
export default function ReproduceLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [keep,setKeep]=createSignal(all);
  const [fixed,setFixed]=createSignal(false);
  const run=createMemo(()=>reproduce(keep(),fixed()));
  const frame=()=>run().frame;
  return <fieldset class="lab diagnostic" disabled={!ready()} aria-label="Симуляция сокращения сценария">
    <strong>Симуляция · Убрать лишние команды</strong>
    <p>Оставьте как можно меньше команд так, чтобы проверка № 6 всё ещё замечала ошибку. Каждая правка запускает опыт с пустого списка.</p>
    <div class="action-list"><For each={listProgram} keyed={false}>{(op,i)=>
      <label data-skipped={!keep()[i]?'yes':undefined}>
        <input type="checkbox" checked={keep()[i]} onChange={e=>{
          const checked=e.currentTarget.checked;
          setKeep(before=>before.with(i,checked));
        }}/>{i+1} · {actionName(op())}
      </label>
    }</For></div>
    <label><input type="checkbox" checked={fixed()} onChange={e=>setFixed(e.currentTarget.checked)}/> При очистке обнулять и сумму</label>
    <p>Команд · {run().length} из 6<br/>Итоговый список · [{frame().items.join(', ')}]</p>
    <div class="slots"><span><small>Сохранено</small><b>{frame().saved}</b></span>
      <span><small>По списку</small><b>{frame().sum}</b></span></div>
    <output>{!run().tested?'Нет проверки № 6. Целевой результат неизвестен.':
      !frame().failed?'Проверка № 6 прошла. Сбой не повторился.':
      run().minimal?'Сбой повторился. Любое одиночное удаление лишит нас этого результата.':
      'Сбой повторился. Можно убрать ещё хотя бы одну команду.'}</output>
    <button onClick={()=>{setKeep(all);setFixed(false);}}>Сбросить</button>
  </fieldset>;
}
