import {createSignal,createMemo,For} from 'solid-js';
import {memoryRun,readProgram} from '../simulations/capstones';
import {createTimeline,Timeline} from './Playback';

const initial='0 2 4 0 2 4';
export default function MemoryProjectLab(){
  const [text,setText]=createSignal(initial);
  const [source,setSource]=createSignal(initial);
  const [error,setError]=createSignal('');
  const [packed,setPacked]=createSignal(false);
  const [pages,setPages]=createSignal(2);
  const [associative,setAssociative]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const run=createMemo(()=>memoryRun(source(),packed(),pages(),associative()));
  const state=()=>run().trace[step()];
  function apply(value:string){
    try{
      const normalized=readProgram(value).join(' ');
      setError('');
      rewind();
      setSource(normalized);
      setText(normalized);
    }catch(e){setError(e instanceof Error?e.message:'Проверьте программу.');}
  }
  return <fieldset class="lab architecture project" disabled={!ready()} aria-label="Симуляция машины с ограниченной памятью">
    <strong>Проект · Машина чтения</strong>
    <p>Какая команда первой запросит отсутствующую страницу?</p>
    <label>Программа · номера 0–5
      <input type="text" maxlength="64" value={text()} onInput={e=>{play(false);setText(e.currentTarget.value);setError('');}}
        onKeyDown={e=>{if(e.key==='Enter')apply(text());}}/>
    </label>
    <button onClick={()=>apply(text())}>Загрузить</button>
    <p role="status">{error()||(source()!==text()?'Изменения не загружены. ':'')} Исполняется · {source()}</p>
    <label>Выделено страниц · {pages()}
      <input type="range" min="1" max="3" value={pages()} onInput={e=>{rewind();setPages(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label><input type="checkbox" checked={packed()} onChange={e=>{rewind();setPacked(e.currentTarget.checked);}}/>Значения подряд</label>
    <label><input type="checkbox" checked={associative()} onChange={e=>{rewind();setAssociative(e.currentTarget.checked);}}/>Полная ассоциативность</label>
    <table class="reader-grid">
      <thead><tr><th scope="col">Стр.</th><For each={[0,1,2,3,4,5,6,7]}>{n=><th scope="col">{n}</th>}</For></tr></thead>
      <tbody><For each={[0,1,2]}>{p=>
        <tr><th scope="row">{p}</th><For each={[0,1,2,3,4,5,6,7]}>{offset=>{
          const va=p*8+offset;
          return <td aria-current={state().va===va?'step':undefined}>{p>=pages()?'×':run().bytes[va]||'·'}</td>;
        }}</For></tr>
      }</For></tbody>
    </table>
    <small>Страница и смещение · Точка — ноль · × Нет страницы</small>
    <div class="slots">
      <span><small>PC</small><b>{state().pc}</b></span>
      <span><small>Сумма</small><b>{state().sum}</b></span>
      <span><small>Такты</small><b>{state().ticks}</b></span>
    </div>
    <div class="io-record"><span>Адрес · {state().va??'—'} → {state().pa??'—'}</span><span>TLB · {state().tlb??'—'}</span>
      <span>Блоки · {state().lines.map(b=>b??'—').join(' / ')}</span><span>Обходов · {state().walks}</span>
      <span>Промахов кэша · {state().misses}</span>
    </div>
    <output>{state().message} {state().finished?'Готово. Сумма '+state().sum+' за '+state().ticks+' такт.':''}</output>
    <Timeline step={step()} last={run().trace.length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{apply(initial);setPages(2);setPacked(false);setAssociative(false);}}/>
  </fieldset>;
}
