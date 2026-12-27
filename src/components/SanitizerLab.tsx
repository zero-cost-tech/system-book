import {createMemo,createSignal,For} from 'solid-js';
import {checkers,diagnosticTrace,type Checker,type Incident} from '../simulations/diagnostics';
import {createTimeline,Timeline} from './Playback';

const names={memory:'Ссылка',race:'Общая ячейка',overflow:'Счётчик',tickets:'Одно место'};
export default function SanitizerLab(){
  const [kind,setKind]=createSignal<Incident>('memory');
  const [checker,setChecker]=createSignal<Checker>('ASan');
  const [fixed,setFixed]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>diagnosticTrace(kind(),checker(),fixed()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab diagnostic sanitizer" disabled={!ready()} aria-label="Симуляция проверок при выполнении">
    <strong>Симуляция · Что заметит проверка</strong>
    <p>Выберите событие и средство диагностики. На каком шаге появится отчёт?</p>
    <div class="row"><For each={['memory','race','overflow','tickets'] as const}>{k=>
      <button aria-pressed={kind()===k?'true':'false'} onClick={()=>{rewind();setKind(k);}}>{names[k]}</button>
    }</For></div>
    <div class="row"><For each={checkers}>{c=>
      <button aria-pressed={checker()===c?'true':'false'} onClick={()=>{rewind();setChecker(c);}}>{c}</button>
    }</For></div>
    <label><input type="checkbox" checked={fixed()} onChange={e=>{rewind();setFixed(e.currentTarget.checked);}}/> Исправленная версия</label>
    <ol class="probe-trace"><For each={trace().slice(1)} keyed={false}>{(s,i)=>
      <li aria-current={step()===i+1?'step':undefined} data-past={step()>=i+1?'yes':undefined}>
        {s().action}{i<step()&&s().violation?' · нарушение':''}
      </li>
    }</For></ol>
    <div class="io-record" aria-current={frame().report?'true':undefined}>
      <b>{checker()} · {frame().report?'есть отчёт':'нет отчёта'}</b>
    </div>
    <output>Шаг {step()} · {frame().detail}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setKind('memory');setChecker('ASan');setFixed(false);}}/>
  </fieldset>;
}
