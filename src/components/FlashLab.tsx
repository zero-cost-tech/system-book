import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { flashTrace } from '../simulations/drives';
import Playback from './Playback';

export default function FlashLab(){
  const [ready,setReady]=createSignal(false);
  const [count,setCount]=createSignal(4);
  const [repeat,setRepeat]=createSignal(true);
  const [spare,setSpare]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>flashTrace(count(),repeat(),spare()));
  const current=()=>trace()[step()];
  const blocks=createMemo(()=>spare()?[0,4,8]:[0,4]);
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab flash" disabled={!ready()} aria-label="Симуляция флеш-памяти">
    <strong>Симуляция · Перед стиранием</strong>
    <p>Обновляем {repeat()?'только страницу 0':'разные страницы по порядку с 0'}. Сколько прежних страниц придётся перенести из блока 0?</p>
    <label>Запросы записи · {count()}
      <input type="range" min="1" max="4" value={count()} onInput={e=>{rewind();setCount(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row">
      <button onClick={()=>{rewind();setRepeat(!repeat());}}>Цель · {repeat()?'одна':'разные'}</button>
      <button aria-pressed={spare()?'true':'false'} onClick={()=>{rewind();setSpare(!spare());}}>Запасной блок</button>
    </div>
    <For each={blocks()}>{base=><div>
      <small>Блок {base/4}</small>
      <div class="slots"><For each={[0,1,2,3]}>{n=>{
        const i=base+n;
        const page=()=>current().pages[i];
        const stale=()=>!!page() && !current().map.includes(i);
        return <span aria-current={current().at===i?'true':undefined} data-old={stale()?'true':undefined}>
          <small>{i}</small>
          <Show when={page()} fallback={<code>·</code>}>{p=><code>{p().id}·{p().version}</code>}</Show>
          <small>{stale()?'Старая':page()?'Жива':'Чисто'}</small>
        </span>;
      }}</For></div>
    </div>}</For>
    <small>Сверху физическая позиция, ниже логический номер и версия. Рамка отмечает запись.</small>
    <div class="registers">
      <div><small>Запросы</small><b>{current().host}</b></div>
      <div><small>Переносы</small><b>{current().copies}</b></div>
      <div><small>Стирания</small><b>{current().erases}</b></div>
    </div>
    <output>Шаг {step()} · {current().message}</output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setCount(4);setRepeat(true);setSpare(true);}}>Сбросить</button>
  </fieldset>;
}
