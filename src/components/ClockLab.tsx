import { createMemo, createSignal, For, onSettled } from 'solid-js';
import { sample, type Device } from '../simulations/clock';
import Playback from './Playback';

const slots = [1,2,3,4,5,6];

export default function ClockLab(props:{device:Device}) {
  const count = () => props.device==='counter';
  const preset = () => count()?'110101':'101100';
  const word = (n:number) => n.toString(2).padStart(count()?2:1,'0');
  const [ready,setReady] = createSignal(false);
  const [start,setStart] = createSignal(count()?2:0);
  const [input,setInput] = createSignal(preset());
  const [step,seek] = createSignal(0);
  const [playing,play] = createSignal(false);
  const frames = createMemo(() => sample(props.device,input(),start()));
  const current = () => frames()[step()-1];
  onSettled(() => {setReady(true);});

  function change(bits:string,initial:number) {
    play(false);
    seek(0);
    setStart(initial);
    setInput(bits);
  }

  function explanation() {
    const frame = current();
    if (!frame) return 'Предскажите конечное Q. Переходите по одному шагу или запустите всю последовательность.';
    if (!frame.edge) return 'Нет перехода 0 → 1. Вход D не записывается.';
    if (!count()) return 'Передний фронт. Записан бит D = '+frame.data+'.';
    if (!frame.data) return 'Запись запрещена. На вход подано прежнее значение.';
    return frame.before===3?'Сумма 100. Перенос отброшен, остались два нуля.':'Запись разрешена. Прибавили единицу.';
  }

  return <fieldset class="lab timing" disabled={!ready()} aria-label="Симуляция записи">
    <strong>Симуляция · {count()?'Двухбитный счётчик':'Запись по фронту'}</strong>
    <p>{count()?'Каждый шаг — один передний фронт.':'Начальный уровень CLK равен 0.'} Изменение входа возвращает к началу.</p>
    <div class="row">
      <button onClick={()=>change(input(),(start()+1)%(count()?4:2))}>Начальное Q = {word(start())}</button>
      <button onClick={()=>change(preset(),count()?2:0)}>Сбросить</button>
    </div>
    <div class="samples">
      <For each={slots}>{n=>
        <div aria-current={step()===n?'step':undefined}>
          <span>{n}</span>
          <strong>{count()?'↑':frames()[n-1].edge?'↑1':frames()[n-1].level?'1':frames()[n-2]?.level?'↓0':'0'}</strong>
          <button aria-pressed={input()[n-1]==='1'?'true':'false'} aria-label={`${count()?'E':'D'} на шаге ${n}, значение ${input()[n-1]}`}
            onClick={()=>change(input().slice(0,n-1)+(input()[n-1]==='0'?'1':'0')+input().slice(n),start())}>{input()[n-1]}</button>
          <b>{step()>=n?word(frames()[n-1].q):'·'}</b>
        </div>}
      </For>
    </div>
    <small>Сверху вниз — номер шага, CLK (↑ рост, ↓ спад), вход {count()?'E':'D'} и выход Q.</small>
    <output>Шаг {step()} из 6 · Q = {current()?word(current().before)+' → '+word(current().q):word(start())}</output>
    <p>{explanation()}</p>
    <Playback step={step()} last={slots.length} playing={playing()} seek={seek} play={play}/>
    <small>Идеальные сигналы. Вход стабилен вблизи фронта. Темп показа условный.</small>
  </fieldset>;
}
