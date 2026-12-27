import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { initialBytes,writeTrace,type WritePolicy } from '../simulations/writes';
import Playback from './Playback';

const original=initialBytes();
const addresses=Array.from(original,(_,i)=>i);

export default function WriteLab() {
  const [ready,setReady]=createSignal(false);
  const [policy,setPolicy]=createSignal<WritePolicy>('back');
  const [value,setValue]=createSignal(70);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const events=createMemo(()=>writeTrace(value(),policy()));
  const current=()=>events()[step()-1];
  function rewind() {
    play(false);
    seek(0);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab writes" aria-label="Симуляция записи" disabled={!ready()}>
    <strong>Симуляция · Две копии байта</strong>
    <p>Две записи по адресу 1, затем чтения адресов 1, 5 и 1. Когда новое значение появится внизу?</p>
    <label>Второе значение · {value()}
      <input type="range" min="0" max="255" value={value()}
        onInput={e=>{rewind();setValue(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row">
      <button aria-pressed={policy()==='back'?'true':'false'} onClick={()=>{rewind();setPolicy(policy()==='back'?'through':'back');}}>
        {policy()==='back'?'Обратная запись':'Сквозная запись'}
      </button>
      <button onClick={()=>{rewind();setValue(70);setPolicy('back');}}>Сбросить</button>
    </div>
    <div class="patterns">
      <For each={events()}>{(event,i)=>
        <code aria-current={i()+1===step()?'step':undefined}>
          {event.store===undefined?`Ч[${event.address}]`:`З[${event.address}]←${event.store}`}
        </code>
      }</For>
    </div>
    <Playback step={step()} last={events().length} playing={playing()} play={play} seek={seek}/>
    <div class="byte-view">
      <span>Кэш · {step()?current().dirty?'есть изменения':'согласован с памятью':'пуст'}</span>
      <For each={addresses}>{a=>{
        const offset=()=>a-(current()?.start??0);
        return <b aria-current={current()?.address===a?'true':undefined}>{current()?.line[offset()]??'·'}</b>;
      }}</For>
      <span>Адрес байта</span>
      <For each={addresses}>{a=><small>{a}</small>}</For>
      <span>Нижний уровень</span>
      <For each={addresses}>{a=>
        <b aria-current={current()?.sent && a<4 || (policy()==='through' && current()?.store!==undefined && a===1)?'true':undefined}>
          {current()?.memory[a]??original[a]}
        </b>
      }</For>
    </div>
    <small>Точка означает отсутствие копии. Подчёркнуты обращение в кэше и байты, записанные вниз на этом шаге.</small>
    <output>Шаг {step()} · Записей вниз — {current()?.written??0} · Отправлено {current()?.bytes??0} Б</output>
    <Show when={current()} fallback={<p>Начните с записи числа 40.</p>}>{event=>
      <p>{event().hit?'Попадание. ':'Промах. '}
        {event().sent?'Сохраняем изменённый блок перед его заменой. ':''}
        {event().store===undefined?`Прочитано число ${event().result}.`:
          event().dirty?'Пока меняется только копия в кэше.':'Обновлены обе копии.'}
      </p>
    }</Show>
  </fieldset>;
}
