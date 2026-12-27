import {createMemo,createSignal,For,onSettled} from 'solid-js';
import {grants,workRights,type Grant} from '../simulations/security';

const labels={read:'Читать вход',append:'Дополнять журнал',search:'Искать имя в каталоге',revise:'Менять историю',network:'Открывать соединения'};
export default function PrivilegeLab(){
  const [ready,setReady]=createSignal(false);
  onSettled(()=>{setReady(true);});
  const [byName,setByName]=createSignal(false);
  const [selected,setSelected]=createSignal<readonly Grant[]>(grants);
  const rights=createMemo(()=>workRights(byName(),selected()));
  return <fieldset class="lab security privilege" disabled={!ready()} aria-label="Симуляция подбора прав">
    <strong>Симуляция · Разрешить только нужное</strong>
    <p>Оставьте минимум прав для чтения входа и добавления результата. Как он зависит от способа открытия?</p>
    <div class="row"><For each={[false,true]}>{mode=>
      <button aria-pressed={mode===byName()?'true':'false'} onClick={()=>setByName(mode)}>{mode?'Путь к файлу':'Готовый дескриптор'}</button>
    }</For></div>
    <div class="grant-list"><For each={grants}>{g=>
      <label>
        <input type="checkbox" checked={selected().includes(g)} onChange={e=>{
          const checked=e.currentTarget.checked;
          setSelected(prev=>checked?[...prev,g]:prev.filter(k=>k!==g));
        }}/>
        <span>{labels[g]}<small>{rights().missing.includes(g)?'Нужно вернуть':rights().extra.includes(g)?'Лишнее право':
          selected().includes(g)?'Нужно для работы':'Не требуется'}</small></span>
      </label>
    }</For></div>
    <div class="slots"><span><small>Выдано</small><b>{selected().length}</b></span>
      <span><small>Не хватает</small><b>{rights().missing.length}</b></span>
      <span><small>Лишних</small><b>{rights().extra.length}</b></span></div>
    <output>{!rights().possible?'Работа невозможна. Проверьте недостающие права.':
      rights().extra.length?'Работа возможна, но часть прав можно отозвать.':'Минимум найден. Каждое оставшееся право необходимо.'}</output>
    <button onClick={()=>{setByName(false);setSelected(grants);}}>Сбросить</button>
  </fieldset>;
}
