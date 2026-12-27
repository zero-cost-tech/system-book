import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { handleLimit,handleTrace,numbers,resources,type HandleAction } from '../simulations/devices';
import Playback from './Playback';

const sample:HandleAction[]=[{op:'dup',fd:3},{op:'close',fd:3},{op:'open',resource:'log'},{op:'read',fd:3},{op:'read',fd:4}];
const titles={dup:'Дублировать',open:'Открыть',read:'Прочитать',close:'Закрыть'};
export default function HandleLab(){
  const [ready,setReady]=createSignal(false);
  const [actions,setActions]=createSignal(sample);
  const [fd,setFD]=createSignal(3);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>handleTrace(actions()));
  const current=()=>trace()[step()];
  const lastAction=()=>{
    const a=actions()[step()-1];
    return a?titles[a.op]+' · '+(a.op==='open'?resources[a.resource]:a.fd):'Начало';
  };
  function append(action:HandleAction){
    play(false);
    setActions([...actions().slice(0,step()),action]);
    seek(step()+1);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab handles" disabled={!ready()} aria-label="Симуляция дескрипторов">
    <strong>Симуляция · Один номер для двух открытий</strong>
    <p>Проследите, кому достанется номер 3 после закрытия. Сможет ли программа прочитать датчик через дубликат?</p>
    <div class="cpu-grid">
      <table>
        <caption>Таблица приложения</caption>
        <thead><tr><th>Номер</th><th>Связь</th><th>Ресурс</th></tr></thead>
        <tbody><For each={numbers}>{(n,i)=>{
          const description=()=>current().slots[i()];
          return <tr aria-current={current().fd===n?'step':undefined}>
            <td>{n}</td><td>{description()?'→ '+description()!.id:'–'}</td>
            <td>{description()?resources[description()!.resource]:'–'}</td>
          </tr>;
        }}</For></tbody>
      </table>
    </div>
    <small>Число после стрелки обозначает конкретное открытие. Датчик даёт право читать, журнал — писать.</small>
    <output>Шаг {step()} · {lastAction()}<br/>{current().message}</output>
    <Playback step={step()} last={actions().length} playing={playing()} play={play} seek={seek}/>
    <label>Номер для операции <select value={String(fd())} onChange={e=>{play(false);setFD(Number(e.currentTarget.value));}}>
      <For each={numbers}>{n=><option value={n}>{n}</option>}</For>
    </select></label>
    <div class="row">
      <For each={['read','dup','close'] as const}>{op=>
        <button disabled={step()===handleLimit} onClick={()=>append({op,fd:fd()})}>{titles[op]}</button>
      }</For>
      <button disabled={step()===handleLimit} onClick={()=>append({op:'open',resource:'sensor'})}>Открыть датчик</button>
      <button disabled={step()===handleLimit} onClick={()=>append({op:'open',resource:'log'})}>Открыть журнал</button>
    </div>
    <small>Своя команда заменяет оставшиеся шаги. История до {handleLimit} действий. Для открытия выбирается первый свободный номер.</small>
    <button onClick={()=>{play(false);setActions(sample);seek(0);setFD(3);}}>Сбросить</button>
  </fieldset>;
}
