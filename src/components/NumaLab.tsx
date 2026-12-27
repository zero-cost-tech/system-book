import {createMemo,createSignal,For} from 'solid-js';
import {numaTrace,type Placement} from '../simulations/performance';
import {createTimeline,Timeline} from './Playback';

const labels={local:'У каждого своя рядом',together:'Обе в узле 0',swapped:'На чужих узлах'};
export default function NumaLab(){
  const [placement,setPlacement]=createSignal<Placement>('together');
  const [separate,setSeparate]=createSignal(false);
  const [mutex,setMutex]=createSignal(true);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const model=createMemo(()=>numaTrace(placement(),separate(),mutex()));
  const frame=()=>model().trace[step()];
  return <fieldset class="lab performance numa" disabled={!ready()} aria-label="Симуляция работы двух узлов NUMA">
    <strong>Симуляция · Два узла памяти</strong>
    <p>Какой показатель изменится, если перенести только входные страницы?</p>
    <div class="row"><For each={['local','together','swapped'] as const}>{kind=>
      <button aria-pressed={placement()===kind?'true':'false'} onClick={()=>{rewind();setPlacement(kind);}}>{labels[kind]}</button>
    }</For></div>
    <label><input type="checkbox" checked={separate()} onChange={e=>{rewind();setSeparate(e.currentTarget.checked);}}/> Счётчики в разных строках</label>
    <label><input type="checkbox" checked={mutex()} onChange={e=>{rewind();setMutex(e.currentTarget.checked);}}/> Общий мьютекс на этапе обработки</label>
    <div class="node-pair">
      <For each={['A','B'] as const}>{id=>{
        const node=id==='A'?0:1;
        const home=()=>id==='A'?model().pageA:model().pageB;
        return <div aria-current={frame().active===id||frame().active==='input'?'step':undefined}>
          <b>{id} · узел {node}</b>
          <span>Чтение → {home()}</span>
          <strong>{home()===node?'местное':'удалённое'}</strong>
          <span>Счётчик · {id==='A'?frame().a:frame().b}</span>
        </div>;
      }}</For>
    </div>
    <div aria-current={frame().active==='lock'?'step':undefined} class="io-record">
      <span>Обработка · {mutex()?'по очереди':'параллельно'}</span>
    </div>
    <div>Право записи</div>
    <div class="slots"><For each={separate()?[0,1]:[0]}>{i=>
      <span><small>Строка {i}</small><b>{frame().owners[i]??'—'}</b></span>
    }</For></div>
    <p>Удалённых чтений · {frame().remote} из {frame().reads}<br/>
      Передач права · {frame().transfers}<br/>Такты ожидания мьютекса · {frame().waiting}</p>
    <output>Раунд {frame().round} · {frame().message}</output>
    <Timeline step={step()} last={model().trace.length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setPlacement('together');setSeparate(false);setMutex(true);}}/>
  </fieldset>;
}
