import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { pathTrace,type EntryName } from '../simulations/files';
import Playback from './Playback';

export default function PathLab(){
  const [ready,setReady]=createSignal(false);
  const [name,setName]=createSignal<EntryName>('latest');
  const [present,setPresent]=createSignal(true);
  const [search,setSearch]=createSignal(true);
  const [read,setRead]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>pathTrace(name(),search(),read(),present()));
  const current=()=>trace()[step()];
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab paths" disabled={!ready()} aria-label="Симуляция поиска файла">
    <strong>Симуляция · Открыть /data/{name()}</strong>
    <p>Как изменится результат поиска для трёх имён, если убрать запись log?</p>
    <div class="row"><For each={['log','copy','latest'] as const}>{n=>
      <button aria-pressed={name()===n?'true':'false'} onClick={()=>{rewind();setName(n);}}>{n}</button>
    }</For></div>
    <div class="row">
      <button aria-pressed={present()?'true':'false'} onClick={()=>{rewind();setPresent(!present());}}>Есть log</button>
      <button aria-pressed={search()?'true':'false'} onClick={()=>{rewind();setSearch(!search());}}>Поиск в data</button>
      <button aria-pressed={read()?'true':'false'} onClick={()=>{rewind();setRead(!read());}}>Чтение файла</button>
    </div>
    <ol>
      <li aria-current={current().at==='root'?'step':undefined}>Корень · data → 5</li>
      <li aria-current={current().at==='data'?'step':undefined}>Каталог 5<br/>
        <code>{present()?'log → 17':'log нет'}</code> <code>copy → 17</code> <code>latest → 27</code>
      </li>
      <li aria-current={current().at==='link'?'step':undefined}>Ссылка 27 · путь log</li>
      <li aria-current={current().at==='file'?'step':undefined}>Файл 17 · ссылок {present()?2:1}</li>
    </ol>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setName('latest');setPresent(true);setSearch(true);setRead(true);}}>Сбросить</button>
  </fieldset>;
}
