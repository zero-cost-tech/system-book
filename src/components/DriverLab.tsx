import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { driverTrace } from '../simulations/devices';
import Playback from './Playback';

const paths=['app','kernel','driver','device'] as const;
const names={app:'Приложение',kernel:'Ядро',driver:'Драйвер',device:'Датчик'};
export default function DriverLab() {
  const [ready,setReady]=createSignal(false);
  const [fd,setFD]=createSignal(3);
  const [delay,setDelay]=createSignal(3);
  const [poll,setPoll]=createSignal(true);
  const [broken,setBroken]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>driverTrace(fd(),delay(),poll(),broken()));
  const event=()=>trace()[step()];
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab driver" disabled={!ready()} aria-label="Симуляция драйвера">
    <strong>Симуляция · Запрос и завершение</strong>
    <p>Предскажите, дойдёт ли запрос до устройства и сколько раз драйвер проверит статус.</p>
    <label>Дескриптор <select value={String(fd())} onChange={e=>{rewind();setFD(Number(e.currentTarget.value));}}>
      <option value="3">3 · Датчик</option>
      <option value="4">4 · Журнал</option>
      <option value="5">5 · Свободно</option>
    </select></label>
    <label>Задержка устройства · {delay()}
      <input type="range" min="1" max="4" value={delay()} onInput={e=>{rewind();setDelay(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="row">
      <button aria-pressed={poll()?'true':'false'} onClick={()=>{rewind();setPoll(true);}}>Опрос</button>
      <button aria-pressed={!poll()?'true':'false'} onClick={()=>{rewind();setPoll(false);}}>Прерывание</button>
      <button aria-pressed={broken()?'true':'false'} onClick={()=>{rewind();setBroken(!broken());}}>Сбой датчика · {broken()?'да':'нет'}</button>
    </div>
    <ol>
      <For each={paths}>{path=><li aria-current={event().stage===path?'step':undefined}>
        <b>{names[path]}</b>
        <span>{trace().slice(0,step()+1).flatMap((f,i)=>f.stage===path?[i]:[]).join(' · ')||'–'}</span>
      </li>}</For>
    </ol>
    <small>Справа номера шагов. Время t в условных интервалах ожидания устройства.</small>
    <div class="registers">
      <div><small>t</small><b>{event().t}</b></div>
      <div><small>Проверки</small><b>{event().checks}</b></div>
      <div><small>Сигналы</small><b>{event().signals}</b></div>
    </div>
    <output>Шаг {step()} из {last()} · {event().message}</output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Позиция в трассе
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setFD(3);setDelay(3);setBroken(false);setPoll(true);}}>Сбросить</button>
  </fieldset>;
}
