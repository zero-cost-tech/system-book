import {createMemo,createSignal,For} from 'solid-js';
import {vectorPlan} from '../simulations/performance';
import {createTimeline,Timeline} from './Playback';

export default function SimdLab(){
  const [count,setCount]=createSignal(10);
  const [width,setWidth]=createSignal(4);
  const [band,setBand]=createSignal(16);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const model=createMemo(()=>vectorPlan(count(),width(),band()));
  const move=()=>model().moves[step()-1];
  const end=()=>move()?.end??0;
  return <fieldset class="lab performance simd" disabled={!ready()} aria-label="Симуляция векторного сложения">
    <strong>Симуляция · Прибавить единицу</strong>
    <p>Что ограничит обработку — число команд или обмен данными?</p>
    <label>Элементов · {count()}
      <input type="range" min="1" max="16" value={count()} onInput={e=>{rewind();setCount(e.currentTarget.valueAsNumber);}}/>
    </label>
    <b>Ширина в элементах</b>
    <div class="row"><For each={[2,4,8]}>{n=>
      <button aria-pressed={n===width()?'true':'false'} onClick={()=>{rewind();setWidth(n);}}>{n}</button>
    }</For></div>
    <label>Обмен за такт
      <select value={String(band())} onChange={e=>{rewind();setBand(Number(e.currentTarget.value));}}>
        <For each={[4,8,16,32,64]}>{n=><option value={String(n)}>{n} Б</option>}</For>
      </select>
    </label>
    <div class="vector-grid"><For each={Array.from({length:count()},(_,i)=>i)}>{i=>
      <span aria-current={i<end()&&i>=move().start?'step':undefined}>
        <small>{i}</small><code>{i+(i<end()?1:0)}</code>
      </span>
    }</For></div>
    <small>Сверху индекс, снизу текущее значение. Рамка отмечает последнее сложение.</small>
    <p>Полных групп · {model().full}<br/>По одному · {model().tail}<br/>Передано за весь расчёт · {model().bytes} Б</p>
    <b>Нижние границы в тактах</b>
    <div class="limit-cost">Команды · {model().moves.length}
      <div><i style={{width:model().moves.length*100/model().vector+'%'}}/></div>
    </div>
    <div class="limit-cost">Память · {model().memory}
      <div><i style={{width:model().memory*100/model().vector+'%'}}/></div>
    </div>
    <p>По одному · минимум {model().scalar}<br/>С группами · минимум {model().vector}</p>
    <output>Шаг {step()} · {!move()?'Начальные значения равны индексам. Шаг соответствует одной команде сложения.':
      move().lanes===1?'Скалярный хвост. Меняем только элемент '+move().start+'.':
      'Одна команда изменила элементы с '+move().start+' по '+(end()-1)+'.'}</output>
    <Timeline step={step()} last={model().moves.length} playing={playing()} seek={seek} play={play}
      reset={()=>{setWidth(4);setCount(10);setBand(16);}}/>
  </fieldset>;
}
