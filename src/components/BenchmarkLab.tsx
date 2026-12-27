import {createMemo,createSignal,For,onSettled,Show} from 'solid-js';
import {type benchmark,sizes,scans,measuredPairs} from '../simulations/performance';

type Report=ReturnType<typeof benchmark>;
export default function BenchmarkLab(){
  const [ready,setReady]=createSignal(false);
  const [width,setWidth]=createSignal(512);
  const [warm,setWarm]=createSignal(true);
  const [busy,setBusy]=createSignal(false);
  const [unsupported,setUnsupported]=createSignal(false);
  const [message,setMessage]=createSignal('Измерений пока нет.');
  const [report,setReport]=createSignal<Report>();
  const max=createMemo(()=>Math.max(0,...(report()?.pairs.flatMap(p=>[p.rows,p.columns])??[])));
  const length=(value:number)=>max()?value*100/max()+'%':'0%';
  let worker:Worker|undefined;
  function release(){
    worker?.terminate();
    worker=undefined;
  }
  function stop(reason:string){
    release();
    setBusy(false);
    setReport(undefined);
    setMessage(reason);
  }
  const failure='Измерение недоступно. Разберите пример ниже, он не требует запуска.';
  function run(){
    if(worker) return;
    setBusy(true);
    setReport(undefined);
    setMessage('Выполняем обходы в отдельном потоке браузера…');
    try{
      const current=new Worker(new URL('../simulations/benchmark.worker.ts',import.meta.url),{type:'module'});
      worker=current;
      current.onmessage=({data}:MessageEvent<Report>)=>{
        if(current!==worker) return;
        release();
        setBusy(false);
        setReport(data);
        setMessage('Суммы совпали с контрольной во всех запусках. Сумма за серию · '+data.expected+'.');
      };
      current.onerror=e=>{e.preventDefault();if(worker===current) stop(failure);};
      current.postMessage({width:width(),warm:warm()});
    }catch{stop(failure);}
  }
  onSettled(()=>{
    setReady(true);
    if(typeof Worker==='undefined'){setUnsupported(true);setMessage(failure);}
    return release;
  });
  return <fieldset class="lab performance benchmark" disabled={!ready()} aria-label="Эксперимент с порядком обхода">
    <strong>Эксперимент · Время на вашем устройстве</strong>
    <p>Меняется порядок чтения одних и тех же ячеек. Предскажите, у какого обхода будет меньше разброс.</p>
    <div class="row"><For each={sizes}>{size=>
      <button disabled={busy()||unsupported()} aria-pressed={width()===size?'true':'false'}
        onClick={()=>{stop('Измерений для нового плана пока нет.');setWidth(size);}}>{size} × {size}</button>
    }</For></div>
    <label><input type="checkbox" disabled={busy()||unsupported()} checked={warm()} onChange={e=>{
      stop('Измерений для нового плана пока нет.');setWarm(e.currentTarget.checked);
    }}/> Прогреть двумя парами</label>
    <p>В серии {scans} обхода. Учитываем {measuredPairs} пар серий. Время в миллисекундах.</p>
    <div class="row">
      <button class="primary" disabled={busy()||unsupported()} onClick={run}>Измерить</button>
      <button disabled={!busy()&&!report()} onClick={()=>stop(busy()?'Остановлено. Неполные измерения не учтены.':'Результаты очищены.')}>
        {busy()?'Остановить':'Очистить'}
      </button>
    </div>
    <output>{message()}</output>
    <Show when={report()}>
      <b>А · по строкам<br/>Б · по столбцам</b>
      <small>Порядок слева. Длины полос даны относительно самого долгого замера. Ноль означает, что таймер не различил границы.</small>
      <For each={report()?.pairs??[]}>{(p,i)=>
        <div class="bench-pair">
          <b>{i()+1} · {i()%2?'БА':'АБ'}</b>
          <div>А <span><i style={{width:length(p.rows)}}/></span><code>{p.rows.toFixed(3)}</code></div>
          <div>Б <span><i style={{width:length(p.columns)}}/></span><code>{p.columns.toFixed(3)}</code></div>
        </div>
      }</For>
    </Show>
  </fieldset>;
}
