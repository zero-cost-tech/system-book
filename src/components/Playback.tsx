import { createEffect, createSignal, onSettled } from 'solid-js';

export default function Playback(props:{
  step:number; last:number; playing:boolean;
  seek:(step:number) => void; play:(playing:boolean) => void;
}) {
  const [delay, setDelay] = createSignal(1200);
  createEffect(
    () => props.playing ? {step:props.step, delay:delay()} : undefined,
    frame => {
      if (!frame) return;
      const timer = window.setTimeout(() => {
        const next = frame.step+1;
        props.seek(next);
        if (next >= props.last) props.play(false);
      }, frame.delay);
      return () => window.clearTimeout(timer);
    }
  );

  function move(step:number) {
    props.play(false);
    props.seek(step);
  }
  return <div class="playback row">
    <button disabled={props.step === 0} onClick={() => move(props.step-1)}>Назад</button>
    <button class="primary" onClick={() => {
      if (props.step === props.last) props.seek(0);
      props.play(!props.playing);
    }}>{props.playing ? 'Пауза' : props.step === props.last ? 'Повторить' : 'Пуск'}</button>
    <button disabled={props.step === props.last} onClick={() => move(props.step+1)}>Шаг →</button>
    <label>Темп <select onChange={event => setDelay(Number(event.currentTarget.value))}>
      <option value="1200">Обычный</option>
      <option value="2400">Медленно</option>
      <option value="600">Быстро</option>
    </select></label>
  </div>;
}
export function Timeline(props:Parameters<typeof Playback>[0] & {reset:()=>void}) {
  return <>
    <Playback step={props.step} last={props.last} playing={props.playing} seek={props.seek} play={props.play}/>
    <label>Шаг истории
      <input type="range" min="0" max={props.last} value={props.step} onInput={e=>{props.play(false);props.seek(e.currentTarget.valueAsNumber);}}/>
    </label>
    <button onClick={()=>{props.play(false);props.seek(0);props.reset();}}>Сбросить</button>
  </>;
}
export function createTimeline(){
  const [ready,setReady]=createSignal(false);
  const [step,seek]=createSignal(0);
  const [playing,play]=createSignal(false);
  onSettled(()=>{setReady(true);});
  function rewind(){play(false);seek(0);}
  return {ready,step,seek,playing,play,rewind};
}
