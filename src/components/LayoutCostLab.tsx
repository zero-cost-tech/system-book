import {createMemo,createSignal,For,Show} from 'solid-js';
import {layoutTrial} from '../simulations/performance';
import {createTimeline,Timeline} from './Playback';

const slots=Array.from({length:32},(_,i)=>i);
export default function LayoutCostLab(){
  const [whole,setWhole]=createSignal(false);
  const [record,setRecord]=createSignal(2);
  const [ahead,setAhead]=createSignal(false);
  const {ready,step,seek,play,playing,rewind}=createTimeline();
  const model=createMemo(()=>layoutTrial(whole()?record():null,ahead()));
  const active=()=>model().packed.trace[step()-1]?.address;
  return <fieldset class="lab performance layout-cost" disabled={!ready()} aria-label="Симуляция расположения полей">
    <strong>Симуляция · Полезные байты и загрузки</strong>
    <p>Одна строка вмещает 4 Б. Для какого размещения понадобится меньше загрузок?</p>
    <div class="row">
      <button aria-pressed={whole()?'false':'true'} onClick={()=>{rewind();setWhole(false);}}>Все X</button>
      <button aria-pressed={whole()?'true':'false'} onClick={()=>{rewind();setWhole(true);}}>Одна запись</button>
    </div>
    <Show when={whole()}>
      <label>Номер записи · {record()}
        <input type="range" min="0" max="7" value={record()} onInput={e=>{rewind();setRecord(e.currentTarget.valueAsNumber);}}/>
      </label>
    </Show>
    <label><input type="checkbox" checked={ahead()} onChange={e=>{rewind();setAhead(e.currentTarget.checked);}}/> Предвыборка следующей строки</label>
    <div class="two-layouts">
      <For each={['packed','separate'] as const}>{kind=>{
        const plan=()=>model()[kind];
        const frame=()=>plan().trace[step()-1];
        return <div>
          <b>{kind==='packed'?'Вместе по записям':'Вместе по полям'}</b>
          <div class="storage-grid"><For each={slots}>{address=>
            <code aria-current={address===frame()?.address?'step':undefined}
              data-line={Math.floor(address/4)===frame()?.lines[frame().slot]?.block?'yes':undefined}>{plan().labels[address]}</code>
          }</For></div>
          <div>Промахи · {frame()?.misses??0}<br/>Заранее · {frame()?.extra??0}<br/>
            Загружено · <b>{frame()?(frame().misses+frame().extra)*4:0} Б</b></div>
          <small>{!frame()?'До первого чтения':'Адрес '+frame().address+' · '+(frame().hit?'попадание':'промах')}</small>
        </div>;
      }}</For>
    </div>
    <small>Группа из четырёх ячеек — строка кэша. Подчёркнута текущая строка, выделен нужный байт.</small>
    <output>Шаг {step()} · {active()===undefined?'Оба кэша пусты. Обходы запрашивают одни и те же поля.':
      'Читаем '+model().packed.labels[active()]+'. Уже использовано '+step()+' Б в каждом варианте.'}</output>
    <Timeline step={step()} last={model().packed.trace.length} playing={playing()} seek={seek} play={play}
      reset={()=>{setWhole(false);setRecord(2);setAhead(false);}}/>
  </fieldset>;
}
