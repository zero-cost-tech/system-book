import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { ringTrace,type RingAction } from '../simulations/containers';
import Playback from './Playback';

const sample:RingAction[]=[10,20,30,'take',40,50,60,'take'];
export default function RingLab() {
  const [ready,setReady]=createSignal(false);
  const [actions,setActions]=createSignal(sample);
  const [value,setValue]=createSignal(10);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const history=createMemo(()=>ringTrace(actions()));
  const current=()=>history()[step()];
  const note=createMemo(()=>{
    const {kind,value}=current();
    if (kind==='start') return 'Пустая очередь. Начните пример или задайте свою операцию.';
    if (kind==='full') return `Нет места для ${value}. Старые данные сохранены.`;
    if (kind==='empty') return 'Извлечение невозможно. Очередь пуста.';
    return kind==='put'?`Добавлено ${value}.`:`Извлечено ${value}.`;
  });
  function perform(action:RingAction) {
    play(false);
    setActions([...actions().slice(0,step()),action]);
    seek(step()+1);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab ring" disabled={!ready()} aria-label="Симуляция очереди">
    <strong>Симуляция · Кольцо на четыре места</strong>
    <p>На каком шаге позиции чтения и записи совпадут при полной очереди?</p>
    <div class="patterns">
      <For each={actions()} keyed={false}>{(action,i)=>
        <code aria-current={i+1===step()?'step':undefined}>{action()==='take'?'−':`+${action()}`}</code>
      }</For>
    </div>
    <Playback step={step()} last={actions().length} playing={playing()} play={play} seek={seek}/>
    <div class="slots"><For each={[0,1,2,3]}>{i=>
      <span aria-current={current().read===i?'true':undefined}>
        <small>{i}</small><b>{current().slots[i]??'·'}</b>
        <code>{current().read===i?'Ч':''}{current().write===i?'З':''}</code>
      </span>
    }</For></div>
    <small>Ч — откуда читать, З — куда писать, если есть место. После 3 возвращаемся к 0. Точка — свободная ячейка.</small>
    <output>Шаг {step()} · Занято {current().count} из 4<br/>{note()}</output>
    <label>Число для добавления · {value()}
      <input type="range" min="0" max="99" value={value()} onInput={e=>{play(false);setValue(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row">
      <button disabled={step()===32} onClick={()=>perform(value())}>Добавить</button>
      <button disabled={step()===32} onClick={()=>perform('take')}>Извлечь</button>
      <button onClick={()=>{play(false);seek(0);setActions(sample);setValue(10);}}>Сбросить</button>
    </div>
    <p><small>Плюс — добавление, минус — извлечение. Своё действие заменяет оставшиеся шаги. История до 32 операций. Сброс возвращает пример.</small></p>
  </fieldset>;
}
