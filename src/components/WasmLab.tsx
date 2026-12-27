import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {contents,linearRead,sampleEnd,sampleStart} from '../simulations/virtualization';
import {runWasm} from '../simulations/wasm-experiment';

function describe(status:string,value?:number|null){
  if(status==='ok') return 'Прочитано · '+value;
  if(status==='link') return 'Нет импорта echo. Экземпляр не создан.';
  if(status==='trap') return 'Ловушка при чтении за границей памяти.';
  return 'WebAssembly недоступен. Можно продолжить в симуляции.';
}
export default function WasmLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [address,setAddress]=createSignal(sampleStart);
  const [linked,setLinked]=createSignal(true);
  const [result,setResult]=createSignal('');
  const predicted=createMemo(()=>linearRead(address(),linked()));
  function run(){
    const actual=runWasm(address(),linked());
    setResult(describe(actual.status,actual.value));
  }
  return <fieldset class="lab isolation linear" disabled={!ready()} aria-label="Симуляция и эксперимент WebAssembly">
    <strong>Симуляция · Последние восемь байтов</strong>
    <p>Поместятся ли четыре байта в поле A? В памяти модуля? Состоится ли вызов?</p>
    <label>Начало чтения · {address()}
      <input type="range" min={sampleStart} max={sampleEnd} value={address()} onInput={e=>{setAddress(e.currentTarget.valueAsNumber);setResult('');}}/>
    </label>
    <label><input type="checkbox" checked={linked()} onChange={e=>{setLinked(e.currentTarget.checked);setResult('');}}/> Предоставить функцию echo</label>
    <div class="packet-cells"><For each={contents}>{(byte,i)=>
      <span data-read={sampleStart+i()>=address()&&sampleStart+i()<address()+4?'true':undefined}>
        <small>{i()<4?'A':'B'}</small>{byte}
      </span>
    }</For></div>
    <small>Слева адрес 65528. Подчёркнута часть запроса внутри памяти.</small>
    <div class="slots">
      <span><small>В поле A</small><b>{predicted().inObject?'Да':'Нет'}</b></span>
      <span><small>В памяти</small><b>{predicted().inMemory?'Да':'Нет'}</b></span>
    </div>
    <output>Прогноз · {describe(predicted().status,predicted().value)}</output>
    <strong>Эксперимент · WebAssembly</strong>
    <p>Фиксированная программа с одной страницей. Без сети, замера скорости или ввода кода.</p>
    <button class="primary" onClick={run}>Запустить в браузере</button>
    <output>{result()||'Для этих условий ещё не запускали.'}</output>
    <button onClick={()=>{setAddress(sampleStart);setLinked(true);setResult('');}}>Сбросить</button>
  </fieldset>;
}
