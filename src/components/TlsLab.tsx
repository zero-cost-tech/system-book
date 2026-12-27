import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { tlsTrace,type TlsCase } from '../simulations/network';
import { Timeline } from './Playback';

const labels={valid:'Всё в порядке','wrong-name':'Другое имя',untrusted:'Нет доверия',expired:'Срок истёк','invalid-proof':'Неверная подпись'};
export default function TlsLab(){
  const [ready,setReady]=createSignal(false);
  const [mode,setMode]=createSignal<TlsCase>('valid');
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const model=createMemo(()=>tlsTrace(mode()));
  const current=()=>model().trace[step()];
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab tls" disabled={!ready()} aria-label="Симуляция проверки службы TLS">
    <strong>Симуляция · Можно ли передать запрос?</strong>
    <p>Назовите проверку, после которой придётся остановиться.</p>
    <div class="row"><For each={['valid','wrong-name','untrusted','expired','invalid-proof'] as const}>{m=>
      <button aria-pressed={mode()===m?'true':'false'} onClick={()=>{play(false);seek(0);setMode(m);}}>{labels[m]}</button>
    }</For></div>
    <p>Ожидали · <code>{model().serviceName}</code><br/>
      В сертификате · <code>{model().presented}</code></p>
    <div class="net-stages">
      <For each={['Доверие','Срок','Имя','Рукопожатие']}>{(name,i)=>
        <span aria-current={step()===i()+1?'step':undefined} data-failed={step()===i()+1&&current().failed?'yes':undefined}>
          {name}<small>{step()<=i()?'—':model().trace[i()+1]?.failed?'Отказ':'✓ Пройдено'}</small>
        </span>
      }</For>
    </div>
    <small>Тире — проверка не выполнялась. Результаты заданы сценарием.</small>
    <p>Отправка запроса · <b>{current().allowed?'разрешена':'закрыта'}</b></p>
    <output>Шаг {step()} · {current().message}</output>
    <Timeline step={step()} last={model().trace.length-1} playing={playing()} seek={seek} play={play}
      reset={()=>setMode('valid')}/>
  </fieldset>;
}
