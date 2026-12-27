import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { socketTrace,type FinishMode } from '../simulations/ipc';
import { Timeline } from './Playback';

const labels={half:'По протоколу',open:'Без EOF запроса',short:'Обрыв запроса',silent:'Без ответа'};

export default function SocketLab(){
  const [ready,setReady]=createSignal(false);
  const [mode,setMode]=createSignal<FinishMode>('half');
  const [limit,setLimit]=createSignal(2);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>socketTrace(limit(),mode()));
  const current=()=>trace()[step()];
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab sockets" disabled={!ready()} aria-label="Симуляция локальных потоковых сокетов">
    <strong>Симуляция · Запрос и ответ</strong>
    <p>Служба читает до EOF, затем проверяет команду. Сможет ли она ответить после EOF?</p>
    <div class="row"><For each={['half','open','short','silent'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{rewind();setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <label>За одно чтение до {limit()} Б
      <input type="range" min="1" max="3" value={limit()} onInput={e=>{rewind();setLimit(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="duplex">
      <b>Клиент → Служба</b>
      <span>Отправка · {current().clientWrites?'открыта':'закрыта'}</span>
      <code>В пути · {current().toServer||'—'}</code>
      <span>Принято · {current().request||'—'}</span>
    </div>
    <div class="duplex">
      <b>Клиент ← Служба</b>
      <span>Отправка · {current().serverWrites?'открыта':'закрыта'}</span>
      <code>В пути · {current().toClient||'—'}</code>
      <span>Принято · {current().reply||'—'}</span>
    </div>
    <small>В пути — передано в сокет, но ещё не прочитано. Тире — байтов нет.</small>
    <p>Команда выполнена · <b>{current().processed?'да':'нет'}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setLimit(2);setMode('half');}}/>
  </fieldset>;
}
