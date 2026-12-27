import {createMemo,createSignal,For} from 'solid-js';
import {actionName,listProgram,listTrace} from '../simulations/diagnostics';
import {createTimeline,Timeline} from './Playback';

export default function DebuggerLab(){
  const [point,setPoint]=createSignal(4);
  const [fixed,setFixed]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>listTrace(listProgram,fixed()));
  const frame=()=>trace()[step()];
  const last=listProgram.length;
  function move(n:number){
    seek(n);
    if(n+1===point()) play(false);
  }
  return <fieldset class="lab diagnostic debugger" disabled={!ready()} aria-label="Симуляция отладчика">
    <strong>Симуляция · Остановка перед командой</strong>
    <p>Нажмите строку, чтобы поставить или снять точку ●. Стрелка указывает на следующую команду.</p>
    <div class="action-list"><For each={listProgram} keyed={false}>{(op,i)=>
      <button aria-pressed={point()===i+1?'true':'false'} aria-current={step()===i?'step':undefined}
        aria-label={'Точка перед командой '+(i+1)+' · '+actionName(op())}
        onClick={()=>{play(false);setPoint(point()===i+1?0:i+1);}}>
        <b>{step()===i?'→':''}</b><b>{point()===i+1?'●':''}</b>{i+1} · {actionName(op())}
      </button>
    }</For></div>
    <label><input type="checkbox" checked={fixed()} onChange={e=>{rewind();setFixed(e.currentTarget.checked);}}/> При очистке обнулять и сумму</label>
    <p>Список · [{frame().items.join(', ')}]</p>
    <div class="slots"><span><small>Сохранено</small><b>{frame().saved}</b></span>
      <span><small>По списку</small><b>{frame().sum}</b></span></div>
    <output>{step()===last?frame().failed?'Останов по ошибке в проверке № 6.':'Программа закончена. Обе проверки прошли.':
      (point()===step()+1?'Точка останова перед № ':'Далее № ')+(step()+1)+'. '+
      (frame().sum===frame().saved?'Суммы совпадают.':'Суммы уже расходятся.')}</output>
    <button disabled={step()===last} onClick={()=>{play(false);seek(point()>step()+1?point()-1:last);}}>
      {point()>step()+1?'До точки останова':'До конца'}
    </button>
    <Timeline step={step()} last={last} playing={playing()} seek={move} play={play}
      reset={()=>{setPoint(4);setFixed(false);}}/>
  </fieldset>;
}
