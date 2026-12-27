import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {humidity,objectAccess} from '../simulations/security';

export default function SafetyLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [index,setIndex]=createSignal(3);
  const [live,setLive]=createSignal(true);
  const access=createMemo(()=>objectAccess(index(),live()));
  return <fieldset class="lab security safety" disabled={!ready()} aria-label="Симуляция границы массива">
    <strong>Симуляция · Что можно прочитать</strong>
    <p>На каком индексе закончится массив? Где заканчивается отображение?</p>
    <label>Индекс от начала массива · {index()}
      <input type="range" min="0" max="8" value={index()} onInput={e=>setIndex(e.currentTarget.valueAsNumber)}/>
    </label>
    <label><input type="checkbox" checked={live()} onChange={e=>setLive(e.currentTarget.checked)}/> Объект ещё жив</label>
    <div class="packet-cells"><For each={[0,1,2,3,4,5,6,7,8]}>{i=>
      <span aria-current={index()===i?'true':undefined} data-read={i<humidity.length&&live()?'yes':undefined}>
        <small>{i}</small><b>{i===8?'×':i>=humidity.length?'·':live()?humidity[i]:'—'}</b>
      </span>
    }</For></div>
    <small>Подчёркнут живой массив. Точка — область вне него, прочерк — объект завершил жизнь, крест — нет страницы.</small>
    <div class="io-record">Страница · {access().mapped?'чтение разрешено':'нет отображения'}</div>
    <div class="io-record">Границы массива · {access().inside?'внутри':'снаружи'}</div>
    <output>{access().value!==undefined?'Чтение допустимо. Влажность · '+access().value+' %.':
      !live()?'Объект больше не существует. Чтения нет.':'Индекс вне массива. Чтения нет.'}</output>
    <button onClick={()=>{setIndex(3);setLive(true);}}>Сбросить</button>
  </fieldset>;
}
