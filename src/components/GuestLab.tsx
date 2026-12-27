import {createMemo,createSignal,For} from 'solid-js';
import {guestTrace,executors,type GuestRequest} from '../simulations/virtualization';
import {createTimeline,Timeline} from './Playback';

const titles={compute:'Сложение',pid:'Номер процесса',device:'Устройство'};
export default function GuestLab(){
  const [request,setRequest]=createSignal<GuestRequest>('device');
  const [kernel,setKernel]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const trace=createMemo(()=>guestTrace(request(),kernel()));
  const frame=()=>trace()[step()];
  return <fieldset class="lab isolation" disabled={!ready()} aria-label="Симуляция исполнения в виртуальной машине">
    <strong>Симуляция · От гостя к хосту</strong>
    <p>Потребуется ли приостановить гостя? Какой код получит управление?</p>
    <div class="row"><For each={['compute','pid','device'] as const}>{r=>
      <button aria-pressed={request()===r?'true':'false'} onClick={()=>{rewind();setRequest(r);}}>{titles[r]}</button>
    }</For></div>
    <label><input type="checkbox" disabled={request()!=='device'} checked={kernel()} onChange={e=>{rewind();setKernel(e.currentTarget.checked);}}/> Устройство обслуживает KVM</label>
    <div class="machine-path"><For each={['app','guest','kvm','monitor'] as const}>{actor=>
      <div class="io-record" aria-current={frame().actor===actor?'step':undefined}>
        {frame().actor===actor?'▶ ':'· '}{executors[actor]}
      </div>
    }</For></div>
    <div class="slots">
      <span><small>Выходы из ВМ</small><b>{frame().exits}</b></span>
      <span><small>К модели хоста</small><b>{frame().returns}</b></span>
    </div>
    <output>{frame().message}</output>
    <Timeline step={step()} last={trace().length-1} playing={playing()} seek={seek} play={play}
      reset={()=>{setRequest('device');setKernel(false);}}/>
  </fieldset>;
}
