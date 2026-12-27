import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { emptySP,frameSize,stackTrace } from '../simulations/stack';
import Playback from './Playback';

export default function StackLab(props:{mode:'nested'|'recursive'}) {
  const recursive=()=>props.mode==='recursive';
  const [ready,setReady]=createSignal(false);
  const [input,setInput]=createSignal(3);
  const [cap,setCap]=createSignal(4);
  const [stuck,setStuck]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>stackTrace(props.mode,input(),recursive()?cap():2,stuck()));
  const slots=createMemo(()=>Array.from({length:recursive()?8:2},(_,i)=>emptySP-frameSize*(i+1)));
  const state=()=>trace()[step()];
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab stack-lab" disabled={!ready()} aria-label="Симуляция стека вызовов">
    <strong>Симуляция · {recursive()?'Вызов себя':'Два вложенных вызова'}</strong>
    <p>{recursive()?'Сколько кадров нужно для суммирования до нуля включительно?':'Предскажите, к какой команде вернётся inner и какое число сохранится для outer.'}</p>
    <label>Вход · {input()}
      <input type="range" min="0" max="7" value={input()} onInput={e=>{rewind();setInput(e.currentTarget.valueAsNumber);}}/>
    </label>
    <Show when={recursive()}>
      <label>Доступно · {cap()*frameSize} Б
        <input type="range" min="1" max="8" value={cap()} onInput={e=>{rewind();setCap(e.currentTarget.valueAsNumber);}}/>
      </label>
      <div class="row"><button aria-pressed={stuck()?'true':'false'} onClick={()=>{rewind();setStuck(!stuck());}}>
        {stuck()?'Передаём то же n':'Передаём n − 1'}
      </button></div>
    </Show>
    <div class="registers">
      <div><strong>PC</strong><b>{state().pc}</b></div>
      <div><strong>SP</strong><b>{state().sp}</b></div>
      <div><strong>Ответ</strong><b>{state().result??'–'}</b></div>
    </div>
    <table>
      <caption>Занято · {emptySP-state().sp} Б</caption>
      <thead><tr><th>Адрес</th><th>Вызов</th><th>Число</th><th>Куда</th></tr></thead>
      <tbody><For each={slots()}>{(address,i)=>{
        const frame=()=>state().frames[i()];
        const denied=()=>recursive() && i()>=cap();
        return <tr aria-current={state().sp===address?'step':undefined} data-filled={frame()?'yes':undefined}>
          <td>{address}</td><td>{denied()?'×':frame()?.name??'–'}</td>
          <td>{frame()?.local??'–'}</td><td>{frame()?.resume??'–'}</td>
        </tr>;
      }}</For></tbody>
    </table>
    <small>Рамка — вершина. «Куда» — адрес возврата. Тире — пусто, × — за пределами стека.</small>
    <output>Шаг {step()} из {last()} · {state().message}</output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Позиция в трассе
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setInput(3);setCap(4);setStuck(false);}}>Сбросить</button>
  </fieldset>;
}
