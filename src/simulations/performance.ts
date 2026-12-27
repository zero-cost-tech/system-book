import {sharingTrace} from './atomic';
import {cacheTrace} from './cache';
export const sizes=[256,512,1024];
export const scans=4;
export const measuredPairs=6;

export function makeGrid(width:number){
  if(!sizes.includes(width)) throw new RangeError('Неизвестная ширина матрицы');
  return Uint16Array.from({length:width*width},(_,i)=>i%256);
}

export function sumGrid(grid:Uint16Array,width:number,columns:boolean){
  if(!sizes.includes(width)||grid.length!==width*width) throw new RangeError('Неверные размеры матрицы');
  let sum=0;
  for(let pass=0;pass<scans;pass++){
    for(let i=0;i<width;i++){
      const start=columns?i:i*width,stride=columns?width:1;
      for(let j=0;j<width;j++) sum+=grid[start+j*stride];
    }
  }
  return sum;
}

export function benchmark(width:number,warm:boolean,now:()=>number){
  const grid=makeGrid(width);
  const expected=grid.length*255/2*scans;
  function sample(columns:boolean){
    const start=now();
    const sum=sumGrid(grid,width,columns);
    const elapsed=now()-start;
    if(sum!==expected||!Number.isFinite(elapsed)||elapsed<0) throw new Error('Проверка суммы или часов не пройдена');
    return elapsed;
  }
  function pair(i:number){
    const first=sample(i%2!==0);
    const second=sample(i%2===0);
    return i%2===0?{rows:first,columns:second}:{rows:second,columns:first};
  }
  if(warm){pair(0);pair(1);}
  return {expected,pairs:Array.from({length:measuredPairs},(_,i)=>pair(i))};
}

export function percentile(values:readonly number[],percent:number){
  if(!values.length||values.length>1000||values.some(v=>!Number.isFinite(v)||v<0)
    ||!Number.isInteger(percent)||percent<1||percent>100) throw new RangeError('Проверьте задержки и процент');
  const sorted=[...values].sort((a,b)=>a-b);
  const rank=Math.ceil(sorted.length*percent/100);
  const value=sorted[rank-1];
  return {sorted,rank,value,above:sorted.filter(v=>v>value).length};
}

export function servicePlan(cpu:number,io:number,count:number){
  if(![cpu,io,count].every(v=>Number.isInteger(v)&&v>=1&&v<=6)) throw new RangeError('Введите целые значения от 1 до 6');
  let end=0;
  const jobs=Array.from({length:count},(_,i)=>{
    const start=i*cpu,ready=start+cpu;
    const dispatch=Math.max(ready,end);
    end=dispatch+io;
    return {start,ready,dispatch,end,wait:dispatch-ready};
  });
  const timeline=Array.from({length:end},(_,t)=>{
    const computing=jobs.findIndex(j=>j.start<=t&&t<j.ready)+1;
    const transferring=jobs.findIndex(j=>j.dispatch<=t&&t<j.end)+1;
    const waiting=jobs.filter(j=>j.ready<=t&&t<j.dispatch).length;
    const completed=jobs.filter(j=>j.end<=t+1).length;
    return {computing,transferring,waiting,completed};
  });
  return {jobs,timeline,end,pace:Math.max(cpu,io)};
}
export function layoutTrial(record:number|null,ahead:boolean){
  if(record!==null&&(!Number.isInteger(record)||record<0||record>=8)) throw new RangeError('Номер записи от 0 до 7');
  const read=record===null?Array.from({length:8},(_,id)=>({id,field:0})):
    [0,1,2,3].map(field=>({id:record,field}));
  function plan(separate:boolean){
    const labels=Array.from({length:32},(_,address)=>{
      const field=separate?Math.floor(address/8):address%4;
      const id=separate?address%8:Math.floor(address/4);
      return 'XYZT'[field]+id;
    });
    const addresses=read.map(({id,field})=>separate?field*8+id:id*4+field);
    const trace=cacheTrace(addresses,ahead?'ahead':'direct');
    return {labels,trace};
  }
  return {packed:plan(false),separate:plan(true)};
}

export function vectorPlan(count:number,width:number,bandwidth:number){
  if(!Number.isInteger(count)||count<1||count>16||![2,4,8].includes(width)||![4,8,16,32,64].includes(bandwidth))
    throw new RangeError('Проверьте размер, ширину и пропускную способность');
  const full=Math.floor(count/width),tail=count%width;
  const moves=Array.from({length:full+tail},(_,i)=>{
    const lanes=i<full?width:1;
    const start=i<full?i*width:full*width+i-full;
    return {start,lanes,end:start+lanes};
  });
  const bytes=count*8;
  const memory=Math.ceil(bytes/bandwidth);
  return {full,tail,moves,bytes,memory,scalar:Math.max(count,memory),vector:Math.max(moves.length,memory)};
}
export const branchInputs=['00001111','01010101','00110011','11110000'];
export function branchTrace(pattern:string,last:boolean,penalty:number){
  if(!/^[01]{1,16}$/.test(pattern)||!Number.isInteger(penalty)||penalty<0||penalty>8)
    throw new RangeError('Проверьте последовательность и цену ошибки');
  let guess='0',misses=0,ticks=0;
  const trace=[{actual:'',prediction:'',miss:false,misses,ticks,guess}];
  for(const actual of pattern){
    const prediction=guess;
    const miss=prediction!==actual;
    if(miss) misses++;
    ticks+=1+(miss?penalty:0);
    if(last) guess=actual;
    trace.push({actual,prediction,miss,misses,ticks,guess});
  }
  return trace;
}

export type Placement='local'|'together'|'swapped';
export function numaTrace(placement:Placement,separate:boolean,mutex:boolean){
  const pageA=placement==='swapped'?1:0,pageB=placement==='local'?1:0;
  const counters=sharingTrace(separate?16:4,true);
  let reads=0,remote=0,waiting=0,round=0,writes=0;
  function snapshot(active:'start'|'input'|'lock'|'A'|'B',message:string){
    const {cells,transfers,owners}=counters[writes];
    return {active,message,round,reads,remote,waiting,transfers,owners,a:cells[0],b:cells[separate?4:1]};
  }
  const trace=[snapshot('start','У каждого работника своя входная страница и свой счётчик. Начинаем четыре раунда.')];
  for(round=1;round<=4;round++){
    const far=Number(pageA!==0)+Number(pageB!==1);
    reads+=2;
    remote+=far;
    trace.push(snapshot('input','Каждое ядро читает новую строку своей страницы из памяти. Удалённых чтений в раунде — '+far+'.'));
    if(mutex) waiting+=2;
    trace.push(snapshot('lock',mutex?'После барьера оба запрашивают общий мьютекс. A входит первым. B ждёт 2 такта.':
      'После барьера каждый работает со своим участком. Ожидания мьютекса нет.'));
    for(const writer of ['A','B'] as const){
      writes++;
      trace.push(snapshot(writer,counters[writes].message));
    }
  }
  return {pageA,pageB,trace};
}
