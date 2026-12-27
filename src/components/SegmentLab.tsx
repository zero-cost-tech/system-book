import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { fileBytes,fileOffset,loadSegment,virtualAddress } from '../simulations/elf';
import { byte } from '../simulations/byte';

const indexes=fileBytes.map((_,i)=>i);
export default function SegmentLab() {
  const [ready,setReady]=createSignal(false);
  const [file,setFile]=createSignal(4);
  const [size,setSize]=createSignal(6);
  const [entry,setEntry]=createSignal(65);
  const data=createMemo(()=>loadSegment(file(),size(),entry()));
  const start=()=>data().start;
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab segment" disabled={!ready()} aria-label="Симуляция отображения сегмента">
    <strong>Симуляция · Один сегмент PT_LOAD</strong>
    <p>Выберите точку входа. Какой байт окажется по этому адресу и откуда он возьмётся?</p>
    <label>Из файла · {file()} Б
      <input type="range" min="0" max="8" value={file()} onInput={e=>setFile(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>В памяти · {size()} Б
      <input type="range" min="0" max="8" value={size()} onInput={e=>setSize(e.currentTarget.valueAsNumber)}/>
    </label>
    <label>Адрес входа · {entry()}
      <input type="range" min="63" max="72" value={entry()} onInput={e=>setEntry(e.currentTarget.valueAsNumber)}/>
    </label>
    <strong>Файл · смещение и байт</strong>
    <div class="slots">
      <For each={indexes}>{i=><span data-out={i>=file()?'true':undefined} aria-current={start()?.from===fileOffset+i?'step':undefined}>
        <small>{fileOffset+i}</small><code>{byte(fileBytes[i]).hex}</code>
      </span>}</For>
    </div>
    <strong>Память · адрес и байт</strong>
    <div class="slots">
      <For each={indexes}>{i=>{
        const cell=()=>data().cells[i];
        return <span aria-current={entry()===virtualAddress+i?'step':undefined} data-out={!cell()?'true':undefined}>
          <small>{virtualAddress+i}</small>
          <code>{cell()?byte(cell().value).hex:'–'}</code>
          <b>{cell()?cell().from===null?'+':'↓':''}</b>
        </span>;
      }}</For>
    </div>
    <small>↓ из файла, + добавлен ноль, тире вне отображения. Рамка отмечает вход и источник. Байты в hex.</small>
    <output>{!data().valid?'Ошибка. Файловая часть больше сегмента.':!start()?'Точка входа вне сегмента.':
      'Байт 0x'+byte(start()!.value).hex+(start()!.from===null?' из нулевого хвоста.':' из файла по смещению '+start()!.from+'.')}</output>
    <button onClick={()=>{setFile(4);setSize(6);setEntry(65);}}>Сбросить</button>
  </fieldset>;
}
