import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { copies } from '../simulations/machine';
import Playback from './Playback';

const names = ['A','B','T'] as const;

export default function RegisterLab() {
  const [ready,setReady] = createSignal(false);
  const [a,setA] = createSignal(17);
  const [b,setB] = createSignal(42);
  const [save,setSave] = createSignal(false);
  const [step,seek] = createSignal(0);
  const [playing,play] = createSignal(false);
  const history = createMemo(()=>copies(a(),b(),save()));
  const current = () => history()[step()-1];
  const values = () => current()?.after ?? {A:a(),B:b(),T:0};
  onSettled(()=>{setReady(true);});

  function change(left:number,right:number,temp:boolean) {
    play(false);
    seek(0);
    setA(left);
    setB(right);
    setSave(temp);
  }

  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция присваивания">
    <strong>Симуляция · Обмен значениями</strong>
    <p>Сначала выполните две записи. Затем добавьте временный регистр T. На каком шаге результат станет другим?</p>
    <label>Начальное A · {a()}
      <input type="range" min="0" max="255" value={a()} onInput={e=>change(e.currentTarget.valueAsNumber,b(),save())}/>
    </label>
    <label>Начальное B · {b()}
      <input type="range" min="0" max="255" value={b()} onInput={e=>change(a(),e.currentTarget.valueAsNumber,save())}/>
    </label>
    <div class="row">
      <button aria-pressed={save()?'true':'false'} onClick={()=>change(a(),b(),!save())}>Регистр T · {save()?'используется':'не используется'}</button>
      <button onClick={()=>change(17,42,false)}>Сбросить</button>
    </div>
    <div class="patterns">
      <For each={history()}>{(item,i)=><code aria-current={i()+1===step()?'step':undefined}>{item.to} ← {item.from}</code>}</For>
    </div>
    <div class="registers">
      <For each={names}>{name=><div data-role={name===current()?.from?'from':name===current()?.to?'to':undefined}>
        <strong>{name}</strong><b>{values()[name]}</b>
        <small>{name===current()?.from?'Чтение':name===current()?.to?'Запись':'·'}</small>
      </div>}</For>
    </div>
    <output>Шаг {step()} из {history().length} · {step()?
      `${current().to} до записи — ${current().before}, после — ${values()[current().to]}.`:'Исходные значения.'}</output>
    <Playback step={step()} last={history().length} playing={playing()} seek={seek} play={play}/>
    <small>Одна строка за шаг. Значения от 0 до 255. Изменение условий начинает трассу заново.</small>
  </fieldset>;
}
