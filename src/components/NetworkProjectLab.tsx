import {createSignal,createMemo,For} from 'solid-js';
import {serviceRun} from '../simulations/capstones';
import {createTimeline,Timeline} from './Playback';

export default function NetworkProjectLab(){
  const [limit,setLimit]=createSignal(2);
  const [credits,setCredits]=createSignal(false);
  const [remote,setRemote]=createSignal(false);
  const [selected,setSelected]=createSignal(3);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const run=createMemo(()=>serviceRun(limit(),credits(),remote()));
  const current=()=>run().trace[step()];
  const job=()=>run().jobs[selected()];
  const describe=()=>{
    const s=job();
    if(step()<s.created) return 'Ещё не создан.';
    if(step()<s.send) return 'Ждёт отправки уже '+(step()-s.created)+' мс.';
    if(step()<s.arrive) return 'Запрос вышел на сетевой путь.';
    if(!s.accepted) return 'В момент приёма нет свободного буфера.';
    if(step()<s.start) return 'Ждёт процессор с отметки '+s.arrive+' мс.';
    if(step()<s.reply) return 'Начало обработки · '+s.start+' мс. '+(step()===s.end?'Буфер возвращён.':'Буфер занят.');
    return 'Задержка '+(s.reply-s.created)+' мс. До отправки '+(s.send-s.created)+', путь 2, очередь '+(s.start-s.arrive)+', работа '+(s.end-s.start)+'.';
  };
  return <fieldset class="lab architecture project" disabled={!ready()} aria-label="Симуляция сетевой службы">
    <strong>Проект · Шесть запросов</strong>
    <p>Хватит ли двух буферов, чтобы принять все запросы?</p>
    <label>Буферы · {limit()} KiB
      <input type="range" min="1" max="4" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label><input type="checkbox" checked={credits()} onChange={e=>{rewind();setCredits(e.currentTarget.checked);}}/>Ограничить отправку</label>
    <label><input type="checkbox" checked={remote()} onChange={e=>{rewind();setRemote(e.currentTarget.checked);}}/>Память на другом узле</label>
    <div class="slots">
      <span><small>Время</small><b>{step()} мс</b></span>
      <span><small>Занято</small><b>{current().used} KiB</b></span>
      <span><small>Успехи</small><b>{current().done} / 6</b></span>
    </div>
    <small>Выберите запрос для разбора</small>
    <div class="cut-list"><For each={current().phases} keyed={false}>{(phase,i)=>
      <button aria-pressed={selected()===i?'true':'false'} onClick={()=>setSelected(i)}>
        № {i+1}<b>{phase()}</b>
      </button>
    }</For></div>
    <output>№ {selected()+1} · {describe()}</output>
    <p>Получено отказов · {current().rejected}. {step()===run().last?
      'Пик буферов · '+run().peak+' KiB. Наибольшая задержка успеха · '+run().latency+' мс.':''}</p>
    <Timeline step={step()} last={run().last} playing={playing()} seek={seek} play={play}
      reset={()=>{setLimit(2);setCredits(false);setRemote(false);setSelected(3);}}/>
  </fieldset>;
}
