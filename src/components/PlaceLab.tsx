import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { flip } from '../simulations/bits';
import { trace, weights } from '../simulations/places';
import Playback from './Playback';

const initial = '1011';

export default function PlaceLab() {
  const [ready,setReady] = createSignal(false);
  const [bits,setBits] = createSignal(initial);
  const [step,seek] = createSignal(0);
  const [playing,play] = createSignal(false);
  const sums = createMemo(() => trace(bits()));
  onSettled(() => { setReady(true); });

  function change(word:string) {
    play(false);
    seek(0);
    setBits(word);
  }

  return <fieldset class="lab" disabled={!ready()} aria-label="Симуляция весов разрядов">
    <div class="row"><strong>Симуляция · Веса разрядов</strong>
      <button onClick={() => change(initial)}>Сбросить</button>
    </div>
    <p>Меняйте цифры в верхней строке. Предскажите сумму, затем пройдите разряды слева направо.</p>
    <div class="places">
      <For each={weights}>{(weight,i) =>
        <div class="place" data-state={step() === i()+1 ? 'current' : step() > i() ? 'past' : 'future'}>
          <button aria-pressed={bits()[i()] === '1' ? 'true':'false'} aria-label={`Бит с весом ${weight}, значение ${bits()[i()]}`}
            onClick={() => change(flip(bits(),i()))}>{bits()[i()]}</button>
          <span>× {weight}</span>
          <strong>{step() > i() ? '+' + (sums()[i()+1]-sums()[i()]) : '·'}</strong>
        </div>}
      </For>
    </div>
    <output>Шаг {step()} из 4 · {step() ? `${sums()[step()-1]} + ${sums()[step()]-sums()[step()-1]} = ${sums()[step()]}` : 'Сумма равна 0'}</output>
    <p>{step() ? `Цифра ${bits()[step()-1]} с весом ${weights[step()-1]} ${bits()[step()-1] === '1' ? 'увеличивает сумму на свой вес.' : 'оставляет сумму без изменения.'}` : 'Единица добавит вес разряда. Ноль ничего не добавит.'}</p>
    <Playback step={step()} last={4} playing={playing()} seek={seek} play={play}/>
    <small>Четыре бита без знака. Темп показа не отражает скорость процессора.</small>
  </fieldset>;
}
