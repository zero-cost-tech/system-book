import { createMemo,createSignal,For,onSettled,Show } from 'solid-js';
import { markTrace,objects } from '../simulations/references';
import Playback from './Playback';

const positions={A:[54,58],B:[54,124],C:[186,58],D:[54,190],E:[186,160]};

export default function MarkLab(){
  const [ready,setReady]=createSignal(false);
  const [a,setA]=createSignal(true);
  const [c,setC]=createSignal(false);
  const [link,setLink]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  const trace=createMemo(()=>markTrace(a(),c(),link()));
  const current=()=>trace()[step()];
  const last=()=>trace().length-1;
  function rewind(){play(false);seek(0);}
  onSettled(()=>{setReady(true);});
  return <fieldset class="lab marking tree-lab" disabled={!ready()} aria-label="Симуляция сборки мусора">
    <strong>Симуляция · Пять объектов</strong>
    <p>Можно ли освободить C и E? Измените корни и связь B → C. Предскажите число просмотренных ссылок между объектами.</p>
    <div class="row">
      <button aria-pressed={a()?'true':'false'} onClick={()=>{rewind();setA(!a());}}>Корень A</button>
      <button aria-pressed={c()?'true':'false'} onClick={()=>{rewind();setC(!c());}}>Корень C</button>
      <button aria-pressed={link()?'true':'false'} onClick={()=>{rewind();setLink(!link());}}>B → C</button>
    </div>
    <svg viewBox="0 0 240 218" aria-hidden="true">
      <defs><marker id="gc-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="var(--muted)"/></marker></defs>
      <For each={['A','C'] as const}>{n=>
        <Show when={n==='A'?a():c()}>
          <text x={positions[n][0]} y="15">Корень</text>
          <line x1={positions[n][0]} x2={positions[n][0]} y1="20" y2="36" marker-end="url(#gc-arrow)"/>
        </Show>
      }</For>
      <Show when={!current().removed.includes('A')}>
        <line x1="54" y1="79" x2="54" y2="102" marker-end="url(#gc-arrow)"/>
        <line x1="54" y1="145" x2="54" y2="168" marker-end="url(#gc-arrow)"/>
        <Show when={link()}><line x1="74" y1="114" x2="166" y2="68" marker-end="url(#gc-arrow)"/></Show>
      </Show>
      <Show when={!current().removed.includes('C')}>
        <line x1="179" y1="78" x2="179" y2="139" marker-end="url(#gc-arrow)"/>
        <line x1="193" y1="140" x2="193" y2="79" marker-end="url(#gc-arrow)"/>
      </Show>
      <For each={objects}>{n=>
        <g transform={`translate(${positions[n].join(' ')})`} data-current={current().active===n?'true':undefined}
          data-dead={current().removed.includes(n)?'true':undefined}>
          <circle r="19"/><text y="6">{n}{current().removed.includes(n)?'×':current().marked.includes(n)?'✓':''}</text>
        </g>
      }</For>
    </svg>
    <small>Галочка — отмечен, фон — просмотрен на шаге, крест — освобождён. Исходные связи A → B → D и C ⇄ E{link()?', также B → C':''}.</small>
    <output>Шаг {step()} · {current().message}<br/>
      Очередь · {current().pending.join(' ')||'—'}<br/>
      Метки · {current().marked.join(' ')||'—'}<br/>
      Ссылки · {current().edges}<br/>
      Освобождены · {current().removed.join(' ')||'—'}
    </output>
    <Playback step={step()} last={last()} playing={playing()} seek={seek} play={play}/>
    <label>Шаг истории
      <input type="range" min="0" max={last()} value={step()} onInput={e=>{play(false);seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{rewind();setA(true);setC(false);setLink(false);}}>Сбросить</button>
  </fieldset>;
}
