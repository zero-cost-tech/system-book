import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { probe,type Scenario } from '../simulations/containers';
import Playback from './Playback';

const modes:Scenario[]=['normal','removed','hole','full'];
const captions={normal:'Исходная',removed:'Отметка удаления',hole:'Ошибочная очистка',full:'Все места заняты'};

export default function ProbeLab() {
  const [ready,setReady]=createSignal(false);
  const [key,setKey]=createSignal(13);
  const [mode,setMode]=createSignal<Scenario>('normal');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const path=createMemo(()=>probe(key(),mode()));
  const at=()=>path().order[step()-1];
  function rewind() {
    play(false);
    seek(0);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab probe" disabled={!ready()} aria-label="Симуляция поиска по ключу">
    <strong>Симуляция · Пять мест</strong>
    <p>Предскажите путь к ключу 13 после удаления 8. Сравните отметку удаления и очистку ячейки.</p>
    <div class="row"><For each={modes}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{captions[m]}</button>
    }</For></div>
    <label>Ключ · {key()} · Начало · {key()%5}
      <input type="range" min="0" max="99" value={key()} onInput={e=>{rewind();setKey(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="slots"><For each={[0,1,2,3,4]}>{i=>
      <span aria-current={at()===i?'step':undefined}>
        <small>{i}</small><b>{path().table[i]==='deleted'?'×':path().table[i]??'·'}</b>
      </span>
    }</For></div>
    <small>Сверху индекс, снизу ключ. × — удалено, · — пусто. Рамка отмечает текущую проверку.</small>
    <Playback step={step()} last={path().order.length} playing={playing()} play={play} seek={seek}/>
    <output>Проверено — {step()} · Путь по индексам — {path().order.slice(0,step()).join(' → ')||'—'}</output>
    <p>{!step()?'Начните с остатка от деления ключа на пять.':
      step()<path().order.length?(path().table[at()]==='deleted'?'Удалено. Поиск продолжается.':'Другой ключ. Двигаемся дальше.'):
      path().found?`Ключ найден в ячейке ${at()}.`:
      mode()==='hole' && key()===13?'Ложное отсутствие. Поиск остановился на пустом месте до ключа 13.':
      path().table[at()]===undefined?'Пустое место. Ключ не найден.':'Проверены все места. Ключ не найден.'}</p>
    <button onClick={()=>{rewind();setKey(13);setMode('normal');}}>Сбросить</button>
  </fieldset>;
}
