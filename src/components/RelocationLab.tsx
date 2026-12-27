import { createMemo,createSignal,For,onSettled } from 'solid-js';
import { relocate } from '../simulations/elf';
import { byte } from '../simulations/byte';
import Playback from './Playback';

export default function RelocationLab() {
  const [ready,setReady]=createSignal(false);
  const [base,setBase]=createSignal(32);
  const [add,setAdd]=createSignal(2);
  const [dynamic,setDynamic]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const data=createMemo(()=>relocate(base(),6,add()));
  const written=()=>step()===(dynamic()?3:2) && data().field!==null;
  const phase=()=>step()===0?'Объектный файл':step()===1 || !dynamic()?'Сборка':'Запуск';
  const known=()=>step()>=(dynamic()?2:1);
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab relocation" disabled={!ready()} aria-label="Симуляция перемещения">
    <strong>Симуляция · Где появится адрес?</strong>
    <p>Указатель занимает байт со смещением 2. Сравните, на каком этапе поле заполнится для двух способов связывания.</p>
    <div class="row">
      <button aria-pressed={!dynamic()?'true':'false'} onClick={()=>{rewind();setDynamic(false);}}>Статическое</button>
      <button aria-pressed={dynamic()?'true':'false'} onClick={()=>{rewind();setDynamic(true);}}>Динамическое</button>
    </div>
    <label>Начало секции B · {base()}
      <input type="range" min="0" max="249" value={base()} onInput={e=>{rewind();setBase(e.currentTarget.valueAsNumber);}}/>
    </label>
    <label>Добавка · {add()}
      <input type="range" min="-8" max="8" value={add()} onInput={e=>{rewind();setAdd(e.currentTarget.valueAsNumber);}}/>
    </label>
    <b>Секция A · байты в hex</b>
    <div class="slots">
      <For each={[0,1,2,3]}>{i=><span aria-current={i===2?'step':undefined}>
        <small>{i}</small><code>{i===2?written()?byte(data().value).hex:'??':['A1','B2','','C3'][i]}</code>
      </span>}</For>
    </div>
    <output>{phase()} · {known()?'S = '+base()+' + 6 = '+data().symbol:'Адрес S ещё неизвестен'}</output>
    <p>{!known()?step()===0?'Задано правило для поля 2.':'Оставляем ссылку на библиотеку до запуска.':
      data().field===null?'Ошибка. Значение '+data().value+' не помещается в байт.':
      'Значение поля — '+data().value+'. '+(written()?'Запись выполнена.':'Записываем его на следующем шаге.')}</p>
    <Playback step={step()} last={(dynamic()?3:2)-(data().field===null?1:0)} playing={playing()} seek={seek} play={play}/>
    <small>Учебная модель. Два вопросительных знака обозначают поле до заполнения.</small>
    <button onClick={()=>{rewind();setBase(32);setAdd(2);setDynamic(false);}}>Сбросить</button>
  </fieldset>;
}
