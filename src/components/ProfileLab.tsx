import {createMemo,createSignal,For,onSettled,Show} from 'solid-js';
import {sampleStacks,stackPaths,type StackPath} from '../simulations/diagnostics';

export default function ProfileLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [stride,setStride]=createSignal(1);
  const [phase,setPhase]=createSignal(0);
  const [shorter,setShorter]=createSignal(false);
  const [choice,choose]=createSignal<StackPath>('MD');
  const data=createMemo(()=>sampleStacks(stride(),phase(),shorter()));
  const n=()=>data().samples.length;
  const current=()=>data().bars.find(b=>b.path===choice())!;
  return <fieldset class="lab diagnostic profile" disabled={!ready()} aria-label="Симуляция выборок CPU">
    <strong>Симуляция · Профиль двух пакетов</strong>
    <p>Как изменится доля D, если брать каждую вторую выборку со сдвигом?</p>
    <b>Период в тактах CPU</b>
    <div class="row"><For each={[1,2,4]}>{s=>
      <button aria-pressed={stride()===s?'true':'false'} onClick={()=>{setPhase(0);setStride(s);}}>{s}</button>
    }</For></div>
    <Show when={stride()>1}>
      <label>Сдвиг · {phase()}<input type="range" min="0" max={stride()-1} value={phase()} onInput={e=>setPhase(e.currentTarget.valueAsNumber)}/></label>
    </Show>
    <label><input type="checkbox" checked={shorter()} onChange={e=>setShorter(e.currentTarget.checked)}/> Сократить работу D на такт в каждом пакете</label>
    <p>Такты CPU слева направо, начиная с нуля. Отобранные стеки подчёркнуты.</p>
    <div class="stack-samples"><For each={data().ticks} keyed={false}>{(path,i)=>
      <span data-picked={i%stride()===phase()?'yes':undefined}>
        <small>{i}</small><code>{path()}</code>
      </span>
    }</For></div>
    <p>Пламенный график · {n()} из {data().ticks.length} тактов</p>
    <div class="flame"><For each={data().bars} keyed={false}>{bar=>
      <span hidden={!bar().total} aria-current={bar().path===choice()?'true':undefined}
        aria-label={bar().path+' · '+bar().total} role="img"
        style={{width:bar().total*100/n()+'%',left:bar().offset*100/n()+'%',bottom:(bar().path.length-1)*100/3+'%'}}>
        {bar().path.at(-1)}
      </span>
    }</For></div>
    <p>Выберите путь от корня</p>
    <div class="row"><For each={stackPaths}>{path=>
      <button aria-pressed={path===choice()?'true':'false'} onClick={()=>choose(path)}>{path}</button>
    }</For></div>
    <output>{choice()} · с потомками {current().total} из {n()}. Только сам кадр · {current().self}.
      {current().total===0?' Этот путь не попал в выборку.':''}</output>
    <p>Вся серия · {data().ticks.length} тактов CPU + 8 тактов ожидания = {data().elapsed} такта.</p>
    <button onClick={()=>{setStride(1);setPhase(0);setShorter(false);choose('MD');}}>Сбросить</button>
  </fieldset>;
}
