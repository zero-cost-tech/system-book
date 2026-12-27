import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { diskTrace } from '../simulations/drives';
import Playback from './Playback';

const radii=[108,82,56,30];
const sectors=Array.from({length:32},(_,block)=>{
  const angle=block%8*Math.PI/4;
  const r=radii[Math.floor(block/8)];
  return {block,x:128+Math.sin(angle)*r,y:128-Math.cos(angle)*r};
});
const captions={start:'Старт',seek:'Смена дорожки',wait:'Ожидание сектора',read:'Прочитан блок'};

export default function DiskLab(){
  const [ready,setReady]=createSignal(false);
  const [initial,setInitial]=createSignal(0);
  const [mixed,setMixed]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const order=createMemo(()=>mixed()?[0,8,1,9]:[0,1,8,9]);
  const trace=createMemo(()=>diskTrace(order(),initial()));
  const current=()=>trace()[step()];
  const angle=()=>45*(current().time+initial());
  const headY=()=>128-radii[current().track];
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab disk" disabled={!ready()} aria-label="Симуляция магнитного диска">
    <strong>Симуляция · Четыре дорожки</strong>
    <p>Сравните два порядка чтения. При каком из них головка чаще меняет дорожку?</p>
    <button onClick={()=>{rewind();setMixed(!mixed());}}>Порядок · {mixed()?'вперемешку':'парами'}</button>
    <label>Начальный сектор · {initial()}
      <input type="range" min="0" max="7" value={initial()} onInput={e=>{rewind();setInitial(e.currentTarget.valueAsNumber);}}/>
    </label>
    <div class="patterns"><For each={order()}>{n=><code aria-current={current().target===n?'step':undefined}>{n}</code>}</For></div>
    <svg viewBox="0 0 256 256" aria-hidden="true">
      <For each={radii}>{r=><circle class="track" cx="128" cy="128" r={r}/>}</For>
      <g class="platter" style={{transform:`rotate(-${angle()}deg)`}}>
        <For each={sectors}>{s=>
          <g transform={`translate(${s.x} ${s.y})`} data-target={current().target===s.block?'true':undefined}>
            <circle r="10.5"/>
            <text y="4.3" style={{transform:`rotate(${angle()}deg)`}}>{s.block}</text>
          </g>
        }</For>
      </g>
      <rect x="115" y={headY()-13} width="26" height="26" rx="5"/>
    </svg>
    <small>Числа — номера блоков. Рамка — головка после шага. Текущий блок выделен на диске и в списке над ним.</small>
    <div class="registers">
      <div><small>Переход</small><b>{current().seek}</b></div>
      <div><small>Ожидание</small><b>{current().wait}</b></div>
      <div><small>Передача</small><b>{current().read}</b></div>
    </div>
    <output>Время · {current().time} инт.<br/>{captions[current().phase]} · {current().target}<br/>
      Дорожка {current().track}, сектор {current().sector}
    </output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setInitial(0);setMixed(false);}}>Сбросить</button>
  </fieldset>;
}
