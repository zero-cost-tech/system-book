import { createSignal,For,onSettled } from 'solid-js';
import { addressPairs,networkBase,ipText,type AddressWidth } from '../simulations/network';

export default function PrefixLab(){
  const [ready,setReady]=createSignal(false);
  const [width,setWidth]=createSignal<AddressWidth>(32);
  const [length,setLength]=createSignal(26);
  const addresses=()=>addressPairs[width()];
  const base=(i:number)=>networkBase(addresses()[i],width(),length());
  const groups=(i:number)=>{
    const bits=addresses()[i].toString(2).padStart(width(),'0');
    const size=width()===32?8:16;
    return Array.from({length:width()/size},(_,index)=>bits.slice(index*size,(index+1)*size));
  };
  const firstDifference=()=>width()-(addresses()[0]^addresses()[1]).toString(2).length+1;
  function select(w:AddressWidth){setWidth(w);setLength(w===32?26:65);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab prefix" disabled={!ready()} aria-label="Симуляция проверки сетевого префикса">
    <strong>Симуляция · Где проходит граница?</strong>
    <p>Увеличьте длину на один. Останутся ли адреса в одной сети?</p>
    <div class="row"><For each={[32,128] as const}>{w=>
      <button aria-pressed={width()===w?'true':'false'} onClick={()=>select(w)}>IPv{w===32?4:6}</button>
    }</For></div>
    <label>Длина префикса · /{length()}
      <input type="range" min="0" max={width()} value={length()} onInput={e=>setLength(e.currentTarget.valueAsNumber)}/>
    </label>
    <small>Подчёркнуты биты префикса, рамкой отмечено первое отличие. В адресе сети остальные биты заменены нулями.</small>
    <For each={[0,1]}>{i=><div class="prefix-bits">
      <b>{i?'B':'A'} · {ipText(addresses()[i],width())}</b>
      <code><For each={groups(i)} keyed={false}>{(group,index)=>{
        const start=()=>index*group().length;
        const cut=()=>Math.max(0,length()-start());
        const mark=()=>firstDifference()-1-start();
        return <span>
          <strong>{group().slice(0,cut())}</strong>{group().slice(cut())}
          {mark()>=0&&mark()<group().length?<i aria-hidden="true" style={{left:mark()+'ch'}}/>:null}
        </span>;
      }}</For></code>
      <span>Сеть · {ipText(base(i),width())}/{length()}</span>
    </div>}</For>
    <output>Префиксы {base(0)===base(1)?'совпадают':'различаются'}. Первое отличие в адресах — бит {firstDifference()}, если считать слева с единицы.</output>
    <button onClick={()=>select(32)}>Сбросить</button>
  </fieldset>;
}
