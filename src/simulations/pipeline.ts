export interface Tick {
  stages:readonly [number,number,number,number];
  stall:boolean;
  forwarded:boolean;
  completed:number;
  first:number;
}

export function pipeline(size:number,policy:'independent'|'stall'|'forward') {
  if (!Number.isInteger(size) || size<1 || size>6) throw new RangeError('От одной до шести команд');
  const ticks:Tick[] = [];
  let f=1,d=0,x=0,w=0,next=2;
  let completed=0,first=0,pending=0;
  while (f || d || x || w) {
    const stall = policy==='stall' && !!(d && x);
    const forwarded = policy==='forward' && !!(x && w);
    // X reads at the beginning of a tick. W publishes the prior result at its end.
    const operand = forwarded?pending:policy==='independent'?0:first;
    if (w) {
      completed++;
      if (w===1 || policy!=='independent') first=pending;
    }
    if (x) pending=operand+1;
    ticks.push({stages:[f,d,x,w],stall,forwarded,completed,first});
    w=x;
    x=stall?0:d;
    if (!stall) {
      d=f;
      f=next<=size?next++:0;
    }
  }
  return ticks;
}

export function predict(taken:boolean,guess:boolean) {
  // JZ at 2 resolves at the end of D. Only the next fetch is speculative.
  const path = taken?[2,4]:[2,3,4];
  const miss = taken!==guess;
  const fetched = [2,...(miss?[guess?4:3]:[]),...path.slice(1)];
  return Array.from({length:fetched.length+3},(_,tick)=>{
    const stages = [0,1,2,3].map(offset=>{
      const source = tick-offset;
      return miss && source===1 && offset>0 ? null : fetched[source]??null;
    });
    return {stages,discard:miss && tick===1,store:stages[3]===3};
  });
}

type Work = 'чтение' | 'счёт' | 'запись' | 'ждёт' | 'готово';

export function schedule(cores:number,calculate:number,shared:boolean) {
  if (!Number.isInteger(cores) || cores<1 || cores>4 ||
    !Number.isInteger(calculate) || calculate<1 || calculate>3) throw new RangeError('Проверьте параметры ядер');
  const remaining = Array<number>(cores).fill(calculate+2);
  const ticks:Work[][] = [];
  // One independent job per core, ties on the shared bus go to the lower index.
  while (remaining.some(n=>n>0)) {
    let busy=false;
    const actions = remaining.map((n,i):Work=>{
      if (!n) return 'готово';
      const io = n===1 || n===calculate+2;
      if (io && shared && busy) return 'ждёт';
      if (io) busy=true;
      remaining[i]--;
      return n===1?'запись':io?'чтение':'счёт';
    });
    ticks.push(actions);
  }
  return ticks;
}
