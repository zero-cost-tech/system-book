import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {bufferPages,protectionTrial,type Policy} from '../simulations/security';

const scopes={initial:'Исходные права',limited:'Только импорт',strict:'Только чтение'};
export default function MitigationLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [run,setRun]=createSignal(0);
  const [dep,setDep]=createSignal(true);
  const [policy,setPolicy]=createSignal<Policy>('initial');
  const [bad,setBad]=createSignal(false);
  const trial=createMemo(()=>protectionTrial(run(),dep(),policy(),bad()?101:65));
  return <fieldset class="lab security protections" disabled={!ready()} aria-label="Симуляция уровней защиты">
    <strong>Симуляция · Три размещения буфера</strong>
    <p>Что меняется при переносе страницы? Какие ограничения влияют на запись в журнал?</p>
    <div class="row"><For each={bufferPages}>{(_,i)=>
      <button aria-pressed={run()===i()?'true':'false'} onClick={()=>setRun(i())}>Запуск {i()+1}</button>
    }</For></div>
    <div class="packet-cells"><For each={[0,1,2,3,4,5,6,7]}>{page=>
      <span aria-current={page===trial().dataPage?'true':undefined}>
        <small>{page}</small><b>{page===1?'К':page===trial().dataPage?'Д':'·'}</b>
      </span>
    }</For></div>
    <small>Номера страниц по 16 Б. К — код, Д — данные. Остальные страницы не рассматриваем.</small>
    <p>Адрес байта · {trial().dataPage} × 16 + 3 = {trial().address}</p>
    <label><input type="checkbox" checked={dep()} onChange={e=>setDep(e.currentTarget.checked)}/> Запрет исполнения на странице данных</label>
    <div class="io-record">Данные · {trial().executable?'чтение, запись, исполнение':'чтение и запись без исполнения'}</div>
    <p>Ограничение операций</p>
    <div class="row"><For each={['initial','limited','strict'] as const}>{p=>
      <button aria-pressed={policy()===p?'true':'false'} onClick={()=>setPolicy(p)}>{scopes[p]}</button>
    }</For></div>
    <div class="slots">
      <span><small>Чтение</small><b>{trial().allowed.includes('read')?'Да':'Нет'}</b></span>
      <span><small>Журнал</small><b>{trial().rights.possible?'Да':'Нет'}</b></span>
      <span><small>Сеть</small><b>{trial().allowed.includes('network')?'Да':'Нет'}</b></span>
    </div>
    <label><input type="checkbox" checked={bad()} onChange={e=>setBad(e.currentTarget.checked)}/> Станция прислала 101 % вместо 65 %</label>
    <output>{!trial().inputOk?'Показание отклонено до записи.':trial().written?
      'В журнал добавлена запись.'+(trial().rights.extra.length?' Осталось ненужное право на соединение.':' Избыточных прав нет.'):
      'Показание допустимо, но добавление в журнал запрещено.'}</output>
    <button onClick={()=>{setRun(0);setDep(true);setPolicy('initial');setBad(false);}}>Сбросить</button>
  </fieldset>;
}
