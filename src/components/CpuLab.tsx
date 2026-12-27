import { createMemo, createSignal, For, onSettled, Show } from 'solid-js';
import { byte } from '../simulations/byte';
import { mnemonic, programs, runCpu, type Scenario } from '../simulations/cpu';
import Playback from './Playback';

const phases = {
  start:'Старт',fetch:'Выборка',decode:'Декодирование',execute:'Исполнение',
  halt:'Остановка',interrupt:'Прерывание',limit:'Предел показа',
};
const prompts = {
  linear:'При каком шаге изменится ячейка 1? Сначала пройдите одну команду по шагам.',
  branch:'При каком входе будет пропущена запись? Попробуйте 255 и замените цель перехода.',
  interrupt:'Какой байт получит ячейка 3? Смените момент запроса и сравните.',
};

export default function CpuLab(props:{mode:Exclude<Scenario,'loop'>}) {
  const [ready,setReady] = createSignal(false);
  const [step,seek] = createSignal(0);
  const [playing,play] = createSignal(false);
  const [initial,setInitial] = createSignal(7);
  const [loop,setLoop] = createSignal(false);
  const [after,setAfter] = createSignal(1);
  const scenario = () => loop()?'loop':props.mode;
  const frames = createMemo(()=>runCpu(scenario(),initial(),after()));
  const frame = () => frames()[step()];
  const last = () => frames().length-1;
  const addresses = createMemo(()=>Object.keys(programs[scenario()]).map(Number));
  onSettled(()=>{setReady(true);});

  function rewind() {
    play(false);
    seek(0);
  }

  return <fieldset class="lab cpu" disabled={!ready()} aria-label="Симуляция процессора">
    <strong>Симуляция · От байта к действию</strong>
    <p>{prompts[props.mode]}</p>
    <label>Исходный M[0] · {initial()}
      <input type="range" min="0" max="255" value={initial()} onInput={e=>{rewind();setInitial(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row">
      <Show when={props.mode==='branch'}>
        <button aria-pressed={loop()?'true':'false'} onClick={()=>{rewind();setLoop(!loop());}}>Цель JZ · {loop()?2:4}</button>
      </Show>
      <Show when={props.mode==='interrupt'}>
        <label>Запрос после команды по адресу <select value={String(after()-1)}
          onChange={e=>{rewind();setAfter(Number(e.currentTarget.value)+1);}}>
          <option value="0">0</option><option value="1">1</option><option value="2">2</option>
        </select></label>
      </Show>
      <button onClick={()=>{rewind();setInitial(7);setLoop(false);setAfter(1);}}>Сбросить</button>
    </div>
    <div class="cpu-grid">
      <table>
        <caption>Память команд</caption>
        <thead><tr><th>Адрес</th><th>Байт</th><th>Команда</th></tr></thead>
        <tbody>
          <For each={addresses()}>{address=>{
            const code = ()=>programs[scenario()][address];
            const selected = ()=>frame().address===address;
            return <tr aria-current={selected()?'step':undefined}>
              <td>{address}{selected()?' ←':''}</td><td>0x{byte(code()).hex}</td><td>{mnemonic(code())}</td>
            </tr>;
          }}</For>
        </tbody>
      </table>
      <div>
        <div class="registers">
          <div><strong>PC</strong><b>{frame().pc}</b></div>
          <div><strong>A</strong><b>{frame().a}</b></div>
          <div><strong>Z</strong><b>{Number(frame().z)}</b></div>
        </div>
        <Show when={props.mode==='interrupt'}><small>Возврат · {frame().savedPC??'—'}</small></Show>
        <div class="registers">
          <For each={[0,1,2,3]}>{i=><div data-role={step()>0 && frame().memory[i]!==frames()[step()-1].memory[i]?'to':undefined}>
            <strong>M[{i}]</strong><b>{frame().memory[i]}</b>
          </div>}</For>
        </div>
      </div>
    </div>
    <output>Шаг {step()} · {phases[frame().phase]}</output>
    <p>{frame().message}</p>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Позиция в трассе
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <small>Стрелка отмечает рассматриваемую команду. После исполнения PC уже обновлён. Показываем только флаг Z. Изменение условий начинает новый запуск.</small>
  </fieldset>;
}
