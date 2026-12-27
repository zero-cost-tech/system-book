import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { covers,follow,readWord,snapshot } from '../simulations/layout';
import { byte } from '../simulations/byte';
import Playback from './Playback';

const addresses=Array.from(snapshot(),(_,i)=>i);
const prompt={
  address:'Выделено восемь байтов с адреса 4. Поместится ли запрос целиком?',
  pointers:'Прочитайте ячейку, затем используйте её значение как адрес. Куда приведут три чтения?',
  endian:'Прочитайте два соседних байта как целое без знака. Что изменится при другом порядке байтов?',
};

export default function InspectorLab(props:{mode:keyof typeof prompt}) {
  const pointer=()=>props.mode==='pointers';
  const word=()=>props.mode==='endian';
  const region=()=>props.mode==='address';
  const initial=()=>pointer()?2:10;
  const [ready,setReady]=createSignal(false);
  const [data,setData]=createSignal(snapshot());
  const [start,setStart]=createSignal(initial());
  const [width,setWidth]=createSignal(3);
  const [little,setLittle]=createSignal(true);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const valid=()=>covers(4,8,start(),width());
  const trace=createMemo(()=>pointer()?follow(data(),start(),3):[]);
  const current=()=>trace()[step()-1];
  const field=createMemo(()=>word()?readWord(data(),start(),little()):undefined);
  const selected=(a:number)=>pointer()?(current()?.address??start())===a:
    a>=start() && a<start()+(word()?2:width());
  const showByte=(v:number)=>word()?byte(v).hex:String(v);
  onSettled(()=>{setReady(true);});
  function select(address:number) {
    play(false);
    seek(0);
    setStart(address);
  }
  function edit(address:number,value:number) {
    const next=data().slice();
    next[address]=value;
    setData(next);
    select(start());
  }
  return <fieldset class="lab inspector" disabled={!ready()} aria-label="Инспектор памяти">
    <strong>Симуляция · Инспектор памяти</strong>
    <p>{prompt[props.mode]}</p>
    <label>Начальный адрес · {start()}
      <input type="range" min="0" max={word()?14:15} value={start()} onInput={e=>select(e.currentTarget.valueAsNumber)}/>
    </label>
    <Show when={region()}>
      <label>Длина запроса, байт · {width()}
        <input type="range" min="0" max="8" value={width()} onInput={e=>setWidth(e.currentTarget.valueAsNumber)}/>
      </label>
    </Show>
    <div class="cells">
      <For each={addresses}>{a=>
        <button disabled={word() && a===15} aria-pressed={a===start()?'true':'false'}
          data-selected={selected(a)?'true':undefined}
          data-region={region() && covers(4,8,a,1)?'true':undefined}
          data-outside={region() && selected(a) && !covers(4,8,a,1)?'true':undefined}
          aria-label={`Адрес и байт · ${a} ${showByte(data()[a])}. ${word() && a===15?'Для пары не хватает байта':'Начать отсюда'}`} onClick={()=>select(a)}>
          <small>{a}</small>{' '}<b>{showByte(data()[a])}</b>
        </button>
      }</For>
    </div>
    <small>Стрелка отмечает начало. Сверху адрес, снизу {word()?'байт в шестнадцатеричной записи':'значение байта'}. Нажмите на ячейку для выбора начала. {region()?'Рамка отмечает область, подчёркивание — запрос, пунктир — выход за границу.':pointer()?'Подчёркнут байт текущего чтения или старта.':'Подчёркнуто выбранное поле.'}</small>
    <Show when={region()}>
      <output>[{start()}, {start()+width()}) · {valid()?'Допустимо':'За границей области'}</output>
      <p>{width()===0?'Пустой запрос. Байты не читаются.':valid()?
        `Читаем адреса ${start()}–${start()+width()-1}. Значения по порядку — ${data().slice(start(),start()+width()).join(', ')}.`:
        `Запрос отклонён целиком. Первый недоступный адрес — ${start()<4 || start()>=12?start():12}.`}</p>
    </Show>
    <Show when={pointer()}>
      <Playback step={step()} last={trace().length} playing={playing()} play={play} seek={seek}/>
      <div class="patterns">
        <For each={trace()}>{(read,i)=>
          <code aria-current={step()===i()+1?'step':undefined}>
            {i()>=step()?'?':read.kind==='byte'?`M[${read.address}] → ${read.value}`:'Стоп'}
          </code>
        }</For>
      </div>
      <output>Шаг {step()} · {current()?.kind==='null'?'Пустая ссылка. Чтения нет.':
        current()?.kind==='outside'?`Адрес ${current().address} вне памяти. Чтения нет.`:
        step()===3?'Цепочка завершена.':step()?'Значение станет адресом следующего чтения.':'Начните с выбранной ячейки.'}</output>
    </Show>
    <Show when={!region()}>
      <For each={word()?[0,1]:[0]}>{offset=>{
        const a=()=>start()+offset;
        return <label>Байт по адресу {a()} · {showByte(data()[a()])}
          <input type="range" min="0" max="255" value={data()[a()]} onInput={e=>edit(a(),e.currentTarget.valueAsNumber)}/>
        </label>;
      }}</For>
    </Show>
    <Show when={field()}>{f=><>
      <div class="row">
        <button aria-pressed={little()?'true':'false'} onClick={()=>setLittle(true)}>Младший первым</button>
        <button aria-pressed={little()?'false':'true'} onClick={()=>setLittle(false)}>Старший первым</button>
      </div>
      <div class="weights">
        <span>Старший · {showByte(f().high)}<b>{f().high} × 256</b></span>
        <span>Младший · {showByte(f().low)}<b>{f().low} × 1</b></span>
      </div>
      <output>0x{showByte(f().high)}{showByte(f().low)} · В десятичной записи {f().value}</output>
    </>}</Show>
    <button onClick={()=>{select(initial());setLittle(true);setWidth(3);setData(snapshot());}}>Сбросить</button>
  </fieldset>;
}
