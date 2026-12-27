import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { transfer, type Direction } from '../simulations/machine';
import Playback from './Playback';

const memory = [90,0,255,42];

export default function BusLab() {
  const [ready,setReady] = createSignal(false);
  const [address,setAddress] = createSignal(2);
  const [a,setA] = createSignal(17);
  const [direction,setDirection] = createSignal<Direction>('read');
  const [step,seek] = createSignal(0);
  const [playing,play] = createSignal(false);
  const reply = createMemo(()=>transfer(memory,address(),a(),direction()));
  const read = ()=>direction()==='read';
  const complete = ()=>step()===3;
  onSettled(()=>{setReady(true);});

  function reset() {
    play(false);
    seek(0);
  }

  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция шины">
    <strong>Симуляция · Один обмен</strong>
    <p>Укажите адрес и направление. Предскажите, какое значение пойдёт по линиям данных и где оно останется.</p>
    <div class="row">
      <button aria-pressed={read()?'true':'false'} onClick={()=>{reset();setDirection('read');}}>Чтение</button>
      <button aria-pressed={read()?'false':'true'} onClick={()=>{reset();setDirection('write');}}>Запись</button>
    </div>
    <label>Исходное A · {a()}
      <input type="range" min="0" max="255" value={a()} onInput={e=>{reset();setA(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="bus-route">
      <b>Процессор · A = {complete()?reply().register:a()}</b>
      <div class={step()===1?'active':''}>↓ Адрес {step()>0?address():'·'} · {read()?'читать':'записать'}</div>
      <div class={step()===2?'active':''}>{read()?'↑':'↓'} Данные {step()>=2?reply().data:'·'}</div>
      <b>Память · 4 байта</b>
    </div>
    <div class="places">
      <For each={memory}>{(value,i)=>
        <div class="place" data-state={address()===i()?'current':undefined}>
          <button aria-pressed={address()===i()?'true':'false'} aria-label={`Адрес ${i()}`} onClick={()=>{reset();setAddress(i());}}>{i()}</button>
          <strong>{complete()?reply().memory[i()]:value}</strong>
        </div>}
      </For>
    </div>
    <small>Верхний ряд — адрес, нижний — содержимое.</small>
    <output>Шаг {step()} из 3 · {['Передача ещё не началась.','Память получила запрос.',read()?'Память передаёт байт.':'Процессор передаёт байт.',read()?'Регистр A принял байт.':'Память приняла байт.'][step()]}</output>
    <Playback step={step()} last={3} playing={playing()} seek={seek} play={play}/>
    <button onClick={()=>{reset();setAddress(2);setA(17);setDirection('read');}}>Сбросить</button>
    <p><small>При смене параметра восстанавливается начальная память. Три шага объясняют порядок событий, длительность не моделируется.</small></p>
  </fieldset>;
}
