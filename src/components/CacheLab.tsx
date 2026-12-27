import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { cacheTrace,parseAddresses,type Mapping,type Replacement } from '../simulations/cache';
import Playback from './Playback';

const examples = {
  locality:'0 1 2 3 4 5 6 7',
  associativity:'0 8 0 8',
  replacement:'0 4 0 8 0',
  prefetch:'0 4 8 12',
};
const questions = {
  locality:'Сравните число загрузок при двух порядках чтения одних и тех же байтов.',
  associativity:'Оставьте два места. Что произойдёт при переходе от двух наборов к одному?',
  replacement:'Кого вытеснят на четвёртом шаге? Сравните время загрузки и последнего доступа.',
  prefetch:'Два набора по одному месту. Сначала пройдите трассу без предвыборки. Сравните промахи и объём загрузок после её включения.',
};

export default function CacheLab(props:{mode:keyof typeof examples}) {
  const local = ()=>props.mode==='locality';
  const choices = ()=>props.mode==='associativity';
  const lookAhead = ()=>props.mode==='prefetch';
  const initial = ():Mapping=>local()?'single':props.mode==='replacement'?'associative':'direct';
  const [ready,setReady] = createSignal(false);
  const [mapping,setMapping] = createSignal<Mapping>(initial());
  const [policy,setPolicy] = createSignal<Replacement>('LRU');
  const [text,setText] = createSignal(examples[props.mode]);
  const [list,setList] = createSignal(parseAddresses(text()));
  const [error,setError] = createSignal('');
  const [step,seek] = createSignal(0);
  const [playing,play] = createSignal(false);
  const events = createMemo(()=>cacheTrace(list(),mapping(),policy()));
  const current = ()=>events()[step()-1];
  const changed = ()=>text().trim()!==list().join(' ');
  const slots = createMemo(()=>local()?[0]:[0,1]);
  onSettled(()=>{setReady(true);});
  function rewind() {
    play(false);
    seek(0);
  }
  function apply(value:string) {
    try {
      const addresses=parseAddresses(value);
      setText(addresses.join(' '));
      setList(addresses);
      setError('');
      rewind();
    } catch (e) {
      setError(e instanceof Error?e.message:'Проверьте адреса.');
    }
  }

  return <fieldset class="lab cache" disabled={!ready()} aria-label="Симуляция кэша">
    <strong>Симуляция · Строки по четыре байта</strong>
    <p>{questions[props.mode]}</p>
    <form onSubmit={e=>{e.preventDefault();apply(text());}}>
      <label>Адреса чтения от 0 до 31
        <input type="text" maxlength="64" value={text()} onInput={e=>{play(false);setText(e.currentTarget.value);setError('');}}/>
      </label>
      <div class="row">
        <button type="submit">Применить адреса</button>
        <button type="button" onClick={()=>{setPolicy('LRU');setMapping(initial());apply(examples[props.mode]);}}>Сбросить</button>
      </div>
      <Show when={error()}><p role="alert">{error()}</p></Show>
      <Show when={changed()}><p>До применения ниже остаётся предыдущая последовательность.</p></Show>
    </form>
    <div class="row">
      <Show when={local()}>
        <button onClick={()=>apply('0 6 1 5 3 4 2 7')}>Перемешать по примеру</button>
      </Show>
      <Show when={choices()}>
        <button aria-pressed={mapping()==='associative'?'true':'false'} onClick={()=>{
          rewind();setMapping(mapping()==='direct'?'associative':'direct');
        }}>{mapping()==='direct'?'Два набора по одному месту':'Один набор на два места'}</button>
      </Show>
      <Show when={props.mode==='replacement'}>
        <button aria-pressed={policy()==='FIFO'?'true':'false'} onClick={()=>{rewind();setPolicy(policy()==='FIFO'?'LRU':'FIFO');}}>Правило · {policy()}</button>
      </Show>
      <Show when={lookAhead()}>
        <button aria-pressed={mapping()==='ahead'?'true':'false'} onClick={()=>{
          rewind();setMapping(mapping()==='ahead'?'direct':'ahead');
        }}>Предвыборка · {mapping()==='ahead'?'вкл':'выкл'}</button>
      </Show>
    </div>
    <div class="patterns">
      <For each={list()} keyed={false}>{(address,i)=><code aria-current={i+1===step()?'step':undefined}>{address()}</code>}</For>
    </div>
    <Playback step={step()} last={list().length} playing={playing()} seek={seek} play={play}/>
    <div class="cache-lines">
      <For each={slots()}>{index=>{
        const entry=()=>current()?.lines[index];
        return <div aria-current={current()?.slot===index?'true':undefined} data-ahead={current()?.prefetch?.slot===index?'true':undefined}>
          <small>{local()?'Единственное место':`Набор ${mapping()==='associative'?0:index} · Место ${mapping()==='associative'?index:0}`}</small>
          <Show when={current()?.prefetch?.slot===index}><small>Заранее</small></Show>
          <Show when={entry()} fallback={<b>Пусто</b>}>{line=><>
            <b>Блок {line().block}</b>
            <span>Адреса {line().block*4}–{line().block*4+3}</span>
            <Show when={!local()}><span>Тег {line().tag}</span></Show>
            <Show when={props.mode==='replacement'}><small>Загрузка · {line().loaded}<br/>Доступ · {line().used}</small></Show>
          </>}</Show>
        </div>;
      }}</For>
    </div>
    <output>Шаг {step()} · {step()?(current().hit?'Попадание':'Промах'):'Кэш пуст'}<br/>
      Попаданий — {current()?.hits??0} · Промахов — {current()?.misses??0}
      <Show when={lookAhead()}><br/>Заранее — {current()?.extra??0} бл. · Всего — {4*((current()?.extra??0)+(current()?.misses??0))} Б</Show>
    </output>
    <p>{step()?`Адрес ${current().address} в блоке ${Math.floor(current().address/4)}. `+
      (current().hit?'Используем имеющуюся копию.':current().evicted===undefined?'Заполняем свободное место.':`Вытеснен блок ${current().evicted}.`):'Предскажите результат первого чтения.'}</p>
    <Show when={current()?.prefetch}>{fetch=>
      <p>Следом загружен блок {fetch().block}. {fetch().evicted!==undefined?`Он вытеснил блок ${fetch().evicted}.`:'Место было свободно.'}</p>
    }</Show>
    <small>Читаем по байту. В начале все места пусты. На промахе загружаем блок целиком. Время обмена не моделируем.</small>
  </fieldset>;
}
