import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { conditionTrace,type Wake } from '../simulations/sync';
import { Timeline } from './Playback';

const scenarios={normal:'Один потребитель',early:'P пришёл первым',overtake:'B опередил A',spurious:'Ложное пробуждение'};
const states={new:'до входа',inside:'внутри',waiting:'ждёт уведомления',awake:'ждёт мьютекс',done:'получил элемент',invalid:'ошибка извлечения'};

export default function ConditionLab(){
  const [ready,setReady]=createSignal(false);
  const [wake,setWake]=createSignal<Wake>('normal');
  const [loop,setLoop]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>conditionTrace(wake(),loop()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab condition" disabled={!ready()} aria-label="Симуляция условной переменной">
    <strong>Симуляция · Один элемент</strong>
    <p>Потребитель A проверяет очередь. Будет ли что забрать при возврате из ожидания?</p>
    <div class="row"><For each={['normal','early','overtake','spurious'] as const}>{mode=>
      <button aria-pressed={wake()===mode?'true':'false'} onClick={()=>{rewind();setWake(mode);}}>{scenarios[mode]}</button>
    }</For></div>
    <button onClick={()=>{rewind();setLoop(!loop());}}>Проверка · {loop()?'в цикле':'один раз'}</button>
    <div class="protected-pair" data-locked={current().owner??undefined}>
      <b>Мьютекс · {current().owner??'свободен'}</b>
      <div class="slots">
        <span aria-current={current().items?'true':undefined}><small>В очереди</small><b>{current().items}</b></span>
        <span aria-current={current().received?'true':undefined}><small>Получил</small><b>{current().received??'—'}</b></span>
      </div>
      A · {states[current().consumer]}<br/>Проверок A · {current().checks}
    </div>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setWake('normal');setLoop(true);}}/>
  </fieldset>;
}
