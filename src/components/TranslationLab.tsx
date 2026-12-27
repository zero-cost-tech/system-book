import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { byte } from '../simulations/byte';
import { translated } from '../simulations/execution';
import Playback from './Playback';

export default function TranslationLab(props:{optimize?:boolean}) {
  const [ready,setReady]=createSignal(false);
  const [input,setInput]=createSignal(7);
  const [amount,setAmount]=createSignal(3);
  const [dest,setDest]=createSignal(1);
  const [events,setEvents]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const short=createMemo(()=>translated(input(),amount(),dest()).steps);
  const original=createMemo(()=>translated(input(),amount(),dest(),true).steps);
  const active=()=>short()[step()-1];
  const initial=()=>[input(),99,0,0][dest()];
  onSettled(()=>{setReady(true);});
  function rewind(){
    play(false);
    seek(0);
  }
  return <fieldset class="lab translate" disabled={!ready()} aria-label="Симуляция перевода программы">
    <strong>Симуляция · {props.optimize?'Можно ли убрать первую запись?':'Выбор операндов'}</strong>
    <p>{props.optimize?'Сравните итоговое значение M[1] и журнал записей при одинаковом входе.':'Какой байт команды изменится, если поменять адрес результата?'}</p>
    <label>Исходный M[0] · {input()}
      <input type="range" min="0" max="255" value={input()} onInput={e=>{rewind();setInput(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Прибавка k · {amount()}
      <input type="range" min="0" max="15" value={amount()} onInput={e=>{rewind();setAmount(e.currentTarget.valueAsNumber);}}/>
    </label>
    <Show when={props.optimize} fallback={<>
      <label>Адрес результата · {dest()}
        <input type="range" min="0" max="3" value={dest()} onInput={e=>{rewind();setDest(e.currentTarget.valueAsNumber);}}/>
      </label>
      <p><code>M[{dest()}] ← M[0] + {amount()} + 1</code></p>
      <div class="cpu-grid">
        <table>
          <caption>Команды по адресам</caption>
          <thead><tr><th>PC</th><th>Имя</th><th>Байт</th></tr></thead>
          <tbody><For each={short()} keyed={false}>{(line,i)=>
            <tr aria-current={step()===i+1?'step':undefined}>
              <td>{i}{step()===i+1?' ←':''}</td><td>{line().text}</td><td>0x{byte(line().opcode).hex}</td>
            </tr>
          }</For></tbody>
        </table>
        <div class="registers">
          <div data-role={step()>0 && step()<4?'to':undefined}><strong>A</strong><b>{active()?.a??0}</b></div>
          <div data-role={step()===4?'to':undefined}><strong>M[{dest()}]</strong><b>{active()?.value??initial()}</b></div>
        </div>
      </div>
      <output>{active()?'Выполнена команда '+active().text:'Начало · A = 0'}</output>
      <Playback step={step()} last={short().length} playing={playing()} seek={seek} play={play}/>
    </>}>
      <div class="row">
        <button aria-pressed={!events()?'true':'false'} onClick={()=>setEvents(false)}>Только итог</button>
        <button aria-pressed={events()?'true':'false'} onClick={()=>setEvents(true)}>Все записи</button>
      </div>
      <div class="cpu-grid">
        <For each={['До удаления','После удаления']}>{(title,i)=>{
          const list=()=>i()===0?original():short();
          return <div>
            <table>
              <caption>{title}</caption>
              <thead><tr><th>Имя</th><th>A</th><th>M[1]</th></tr></thead>
              <tbody><For each={list()} keyed={false}>{(line,j)=>
                <tr class={(events()?line().text==='ST 1':j===list().length-1)?'observed':undefined}>
                  <td>{line().text}</td><td>{line().a}</td><td>{line().value}</td>
                </tr>
              }</For></tbody>
            </table>
            <b>Видно · {events()?list().at(-1)!.stores.join(' → '):list().at(-1)!.value}</b>
          </div>;
        }}</For>
      </div>
      <output>{events()?'Удалять нельзя. Исчезает первое событие записи.':'Итоги совпадают. При таком условии удаление допустимо.'}</output>
      <small>В строках показано состояние после команды. Подчёркнуты наблюдаемые значения.</small>
    </Show>
    <button onClick={()=>{rewind();setInput(7);setAmount(3);setDest(1);setEvents(false);}}>Сбросить</button>
  </fieldset>;
}
