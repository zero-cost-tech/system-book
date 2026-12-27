import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { extractMin,treeSearch } from '../simulations/trees';
import Playback from './Playback';

const balanced=[7,3,11,1,5,9,13];
const chain=[1,3,5,7,9,11,13];
const heapX=[160,80,240,40,120,200,280];

export default function TreeLab(props:{mode:'trees'|'heap-order'}) {
  const heap=()=>props.mode==='heap-order';
  const [ready,setReady]=createSignal(false);
  const [target,setTarget]=createSignal(13);
  const [alternate,setAlternate]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const order=()=>alternate()?chain:balanced;
  const search=createMemo(()=>treeSearch(order(),target()));
  const removal=createMemo(()=>extractMin(alternate()?[1,2,2,4,3,6,8]:[1,3,2,8,7,4,9]));
  const frame=()=>removal().frames[step()];
  const last=()=>heap()?removal().frames.length-1:search().path.length;
  const current=()=>heap()?frame().at:search().path[step()-1];
  const positions=createMemo(()=>heap()?heapX.map((x,i)=>({
    x,y:30+Math.floor(Math.log2(i+1))*70,parent:i?Math.floor((i-1)/2):undefined,
  })):search().tree.map(node=>({
    x:20*node.key+20,y:30+(alternate()?42:70)*node.depth,parent:node.parent,
  })));
  const visible=(i:number)=>!heap() || i<frame().data.length;
  const label=(i:number)=>heap()?frame().data[i]:search().tree[i].key;
  const explanation=createMemo(()=>{
    if (heap()) {
      if (!step()) return 'Снимите корень и поставьте на его место последний элемент.';
      const move=step()===1?'Последний ключ перенесён в корень.':`Обмен позиций ${frame().from} и ${frame().at}.`;
      return move+(step()===last()?' Порядок восстановлен.':' Проверьте детей выделенной позиции.');
    }
    if (!step()) return 'Первое сравнение будет в корне.';
    const key=label(current());
    if (key===target()) return 'Совпадение. Поиск завершён.';
    return `${target()} ${target()<key?'меньше':'больше'} ${key}. Идём ${target()<key?'влево':'вправо'}.`+
      (step()===last()?' Ребёнка нет. Ключ отсутствует.':'');
  });
  function rewind() {
    seek(0);
    play(false);
  }
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab tree-lab" disabled={!ready()} aria-label="Симуляция дерева">
    <strong>Симуляция · {heap()?'Извлечение минимума':'Поиск от корня'}</strong>
    <p>{heap()?'Какой ребёнок поднимется и где окажется последний ключ?':'Сравните число проверок при двух порядках вставки одних ключей.'}</p>
    <button aria-pressed={alternate()?'true':'false'} onClick={()=>{rewind();setAlternate(!alternate());}}>
      {heap()?(alternate()?'Равные дети':'Разные дети'):(alternate()?'Цепочка':'Три уровня')}
    </button>
    <Show when={!heap()}>
      <label>Ищем · {target()}
        <input type="range" min="0" max="14" value={target()} onInput={e=>{rewind();setTarget(e.currentTarget.valueAsNumber);}}/>
      </label>
      <small>Порядок вставки · {order().join(', ')}</small>
    </Show>
    <svg viewBox={heap() || !alternate()?'0 0 320 200':'0 0 320 312'} aria-hidden="true">
      <For each={positions()}>{(pos,i)=>
        <Show when={pos.parent!==undefined && visible(i())}>
          <line x1={positions()[pos.parent!].x} y1={positions()[pos.parent!].y} x2={pos.x} y2={pos.y}/>
        </Show>
      }</For>
      <For each={positions()}>{(pos,i)=>
        <Show when={visible(i())}>
          <g transform={`translate(${pos.x} ${pos.y})`} data-current={current()===i()?'true':undefined}>
            <circle r="18"/><text y="6">{label(i())}</text>
          </g>
        </Show>
      }</For>
    </svg>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <output>{heap()?`По уровням · ${frame().data.join(' ')}`:
      `Высота — ${search().height} · Проверок — ${step()}\nПуть · ${search().path.slice(0,step()).map(i=>label(i)).join(' → ')||'—'}`}</output>
    <p>{explanation()}</p>
    <button onClick={()=>{rewind();setTarget(13);setAlternate(false);}}>Сбросить</button>
  </fieldset>;
}
