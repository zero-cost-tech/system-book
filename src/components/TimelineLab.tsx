import { createMemo, createSignal, For, onSettled, Show } from 'solid-js';
import { pipeline,predict,schedule } from '../simulations/pipeline';
import Playback from './Playback';

const titles = {
  pipeline:'Заполнение конвейера',
  hazards:'Ожидание или пересылка',
  speculation:'Цена неверной выборки',
  cores:'Ядра и шина',
};
const stages = ['F','D','X','W'];
const symbols = {'чтение':'Ч','запись':'З','счёт':'+','ждёт':'…','готово':'✓'};
const notes = {
  pipeline:'В клетках номера независимых команд. Предскажите такт последней записи.',
  hazards:'Все команды прибавляют 1 к R1. Найдите такт, когда в X появится вторая команда.',
  speculation:'В клетках адреса команд. Решите, будет ли записано M[1]. Зачёркнутый адрес отброшен.',
  cores:'Одна работа на ядро. Ч — чтение, + — вычисление, З — запись, … — ожидание шины, ✓ — работа уже закончена.',
};

export default function TimelineLab(props:{mode:keyof typeof titles}) {
  const [ready,setReady] = createSignal(false);
  const [step,seek] = createSignal(0);
  const [playing,play] = createSignal(false);
  const [size,setSize] = createSignal(3);
  const [cost,setCost] = createSignal(1);
  const [forward,setForward] = createSignal(false);
  const [shared,setShared] = createSignal(true);
  const [z,setZ] = createSignal(true);
  const [guess,setGuess] = createSignal(false);
  const cores = ()=>props.mode==='cores';
  const branch = ()=>props.mode==='speculation';
  const labels = createMemo(()=>cores()?Array.from({length:size()},(_,i)=>'Я'+(i+1)):stages);
  const rows = createMemo(()=>{
    if (cores()) return schedule(size(),cost(),shared()).map(actions=>({
      cells:actions.map(action=>symbols[action]),discard:false,
      detail:actions.map((action,i)=>`Я${i+1} — ${action}`).join(', ')+'.',
    }));
    if (branch()) return predict(z(),guess()).map((tick,i)=>({
      cells:tick.stages.map(address=>address===null?'–':String(address)),discard:tick.discard,
      detail:tick.discard?'Ошибка прогноза. Удаляем команду из F до декодирования.':
        i===1?'Прогноз верен. Выбранная команда идёт дальше.':
        tick.store?'ST меняет M[1].':tick.stages[3]===4?'HALT. Программа завершена.':'Записи в M[1] на этом такте нет.',
    }));
    return pipeline(size(),props.mode==='pipeline'?'independent':forward()?'forward':'stall').map(tick=>({
      cells:tick.stages.map(n=>n?String(n):'–'),discard:false,
      detail:`Завершено — ${tick.completed}. R1 = ${tick.first}. `+
        (tick.stall?'Удерживаем F и D. Следующий X будет пуст.':tick.forwarded?'В X передан предыдущий результат.':
          tick.stages[3]?'В конце такта записан результат.':'Записи пока нет.'),
    }));
  });
  onSettled(()=>{setReady(true);});
  function rewind() {
    play(false);
    seek(0);
  }
  return <fieldset class="lab timeline" disabled={!ready()} aria-label={titles[props.mode]}>
    <strong>Симуляция · {titles[props.mode]}</strong>
    <p>{notes[props.mode]}</p>
    <Show when={!branch()}>
      <label>{cores()?'Ядер':'Команд'} · {size()}
        <input type="range" min="1" max={cores()?4:6} value={size()} onInput={e=>{rewind();setSize(e.currentTarget.valueAsNumber);}}/>
      </label>
    </Show>
    <Show when={cores()}>
      <label>Тактов вычисления на работу · {cost()}
        <input type="range" min="1" max="3" value={cost()} onInput={e=>{rewind();setCost(e.currentTarget.valueAsNumber);}}/>
      </label>
    </Show>
    <div class="row">
      <Show when={cores()}>
        <button aria-pressed={shared()?'true':'false'} onClick={()=>{rewind();setShared(!shared());}}>{shared()?'Общая шина':'Отдельные шины'}</button>
      </Show>
      <Show when={props.mode==='hazards'}>
        <button aria-pressed={forward()?'true':'false'} onClick={()=>{rewind();setForward(!forward());}}>Пересылка · {forward()?'да':'нет'}</button>
      </Show>
      <Show when={branch()}>
        <button aria-pressed={z()?'true':'false'} onClick={()=>{rewind();setZ(!z());}}>Z = {Number(z())}</button>
        <button aria-pressed={guess()?'true':'false'} onClick={()=>{rewind();setGuess(!guess());}}>Прогноз · {guess()?'переход':'по порядку'}</button>
      </Show>
      <button onClick={()=>{rewind();setSize(3);setCost(1);setShared(true);setForward(false);setZ(true);setGuess(false);}}>Сбросить</button>
    </div>
    <Playback step={step()} last={rows().length} playing={playing()} seek={seek} play={play}/>
    <output>Такт {step()} · {step()?rows()[step()-1].detail:'Сделайте прогноз перед запуском.'}</output>
    <table>
      <caption>{cores()?'Действия по ядрам':'Занятость стадий'}</caption>
      <thead><tr><th>Такт</th><For each={labels()}>{name=><th>{name}</th>}</For></tr></thead>
      <tbody>
        <For each={rows()}>{(row,i)=><tr aria-current={step()===i()+1?'step':undefined}>
          <th scope="row">{i()+1}{step()===i()+1?' ←':''}</th>
          <For each={labels()}>{(_,column)=><td>
            {step()<=i()?'·':row.discard && column()===0?<s>{row.cells[column()]}</s>:row.cells[column()]}
          </td>}</For>
        </tr>}</For>
      </tbody>
    </table>
    <label>Позиция в трассе
      <input type="range" min="0" max={rows().length} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <small>Точка скрывает будущий такт. {cores()?'При споре первым идёт ядро с меньшим номером.':'Тире отмечает пустую стадию.'} Показано модельное время.</small>
  </fieldset>;
}
