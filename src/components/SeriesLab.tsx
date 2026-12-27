import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { series } from '../simulations/memory';

export default function SeriesLab() {
  const [ready,setReady] = createSignal(false);
  const [count,setCount] = createSignal(4);
  const [gap,setGap] = createSignal(2);
  const [dependent,setDependent] = createSignal(false);
  const rows = createMemo(()=>series(count(),6,dependent()?6:gap()));
  const end = ()=>rows()[count()-1].end;
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция серии запросов">
    <strong>Симуляция · Запросы по 8 байт</strong>
    <p>Путь одного ответа занимает 6 тактов. Что изменится, если следующий адрес становится известен только после ответа?</p>
    <label>Число запросов · {count()}
      <input type="range" min="1" max="6" value={count()} onInput={e=>setCount(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Тактов между стартами · {dependent()?6:gap()}
      <input type="range" min="1" max="6" disabled={dependent()} value={dependent()?6:gap()} onInput={e=>setGap(e.currentTarget.valueAsNumber)}/>
    </label>
    <div class="row">
      <button aria-pressed={dependent()?'true':'false'} onClick={()=>setDependent(!dependent())}>{dependent()?'Зависимые':'Независимые'}</button>
      <button onClick={()=>{setGap(2);setCount(4);setDependent(false);}}>Сбросить</button>
    </div>
    <div class="stripes">
      <For each={rows()}>{(row,i)=><div>
        <span>№{i()+1}</span>
        <span class="scale"><b style={{'margin-inline-start':row.start/36*100+'%'}}></b></span>
        <span>{row.start}–{row.end}</span>
      </div>}</For>
    </div>
    <small>Все полосы на общей шкале от 0 до 36 тактов. Справа начало и конец каждого запроса.</small>
    <output>Тактов — {end()} · Байт — {count()*8}<br/>Байт за такт в среднем · {count()*8} / {end()} ≈ {(count()*8/end()).toFixed(2).replace('.',',')}</output>
    <p><small>Параметры учебные. Модель не учитывает ошибки и переменную задержку.</small></p>
  </fieldset>;
}
