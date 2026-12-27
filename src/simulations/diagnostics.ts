import {receiveTrace} from './async-io';
import {happensBeforeTrace} from './atomic';
import {referenceTrace} from './references';
import {interleaveTrace,plans} from './threads';
import {percentile} from './performance';

export type ListAction=number|'clear'|'check';
export const listProgram=[2,'check',3,'clear',4,'check'] as const;

export function listTrace(program:readonly ListAction[],fixed=false){
  if(program.length>12||!Array.from(program).every(op=>
    op==='clear'||op==='check'||Number.isInteger(op)&&op>=0&&op<=9)){
    throw new RangeError('Допустимо до 12 команд с цифрами от 0 до 9');
  }
  let items:number[]=[];
  let saved=0;
  function snapshot(op:ListAction|null){
    const sum=items.reduce((a,b)=>a+b,0);
    return {op,items,saved,sum,failed:op==='check'&&sum!==saved};
  }
  const trace=[snapshot(null)];
  for(const op of program){
    if(op==='clear'){
      items=[];
      if(fixed) saved=0;
    }else if(typeof op==='number'){
      items=[...items,op];
      saved+=op;
    }
    const frame=snapshot(op);
    trace.push(frame);
    if(frame.failed) break;
  }
  return trace;
}

export function reproduce(keep:readonly boolean[],fixed:boolean){
  if(keep.length!==listProgram.length) throw new RangeError('Нужен выбор для каждой команды');
  const program=listProgram.filter((_,i)=>keep[i]);
  const frame=listTrace(program,fixed).at(-1)!;
  const minimal=frame.failed&&program.every((_,i)=>
    !listTrace(program.filter((_,j)=>i!==j),fixed).at(-1)!.failed);
  return {frame,minimal,tested:keep.at(-1),length:program.length};
}

// In this teaching ISA each call advances its return address by four bytes.
const symbols=new Map([[208,'check'],[120,'apply'],[40,'run']]);
export function failureDump(debugFile:'A'|'B'|null,partial:boolean){
  const {items,saved,sum}=listTrace(listProgram).at(-1)!;
  const build='A';
  const words=partial?[208,124]:[208,124,44];
  const frames=words.map((word,level)=>{
    const address=level===0?word:word-4;
    return {level,word,address,name:debugFile===build?symbols.get(address):undefined};
  });
  return {build,items,saved,sum,frames};
}
export function actionName(op:ListAction){
  return op==='clear'?'Очистить':op==='check'?'Проверить сумму':'Добавить '+op;
}
export const checkers=['ASan','TSan','UBSan'] as const;
export type Checker=typeof checkers[number];
export type Incident='memory'|'race'|'overflow'|'tickets';

export function diagnosticTrace(kind:Incident,checker:Checker,fixed:boolean){
  function event(action:string,detail:string,violation:Checker|'protocol'|null=null){
    return {action,detail,violation,report:checker===violation};
  }
  const start=event('Начало','Выбрана проверка '+checker+'.');
  if(kind==='memory'){
    const [create,copy,free]=referenceTrace('stale',0,1);
    const allocate=event('Выделить A',create.message);
    const alias=event('Скопировать p',copy.message);
    const release=event('Освободить A',free.message);
    const read=event('Прочитать по q',fixed?'A ещё жив. Чтение допустимо.':
      'Блок уже освобождён. Читать A через q нельзя.',fixed?null:'ASan');
    return [start,allocate,alias,...fixed?[read,release]:[release,read]];
  }
  if(kind==='race'){
    const chain=happensBeforeTrace(fixed,true);
    return [start,...chain.map(({event:action,reached,message},i)=>{
      if(i!==chain.length-1) return event(action,message);
      return reached?event(action,'Чтение упорядочено после записи A в D.'):
        event(action,'Запись A и чтение C одной обычной ячейки не упорядочены.','TSan');
    })];
  }
  if(kind==='overflow'){
    const max=2**31-1;
    return [start,event('Счётчик = '+max,'Достигнута верхняя граница знакового целого из 32 бит.'),
      fixed?event('Проверить предел','Отказ до сложения. Значение сохранено.'):
        event('Прибавить 1','Точная сумма '+(max+1)+' вне диапазона. Результат в C++ не определён.','UBSan')];
  }
  const plan=fixed?'take':'split';
  return [start,...interleaveTrace(plan,fixed?'AB':'ABAB').slice(1).map(s=>
    event(s.active+' · '+plans[plan][s[s.active!].pc-1],s.message,s.issued>1?'protocol':null))];
}

const requests=[
  {id:'A',start:0,end:10,read:[1,6],verify:[4,8],failed:false},
  {id:'B',start:2,end:6,read:[2,4],verify:[4,5],failed:false},
  {id:'C',start:4,end:12,read:[5,9],verify:[6,10],failed:true},
] as const;
export type RequestId=typeof requests[number]['id'];
export const requestIds=requests.map(r=>r.id);
export const observationEnd=Math.max(...requests.map(r=>r.end));

export function requestSignals(id:RequestId,missing:boolean){
  const logs=requests.flatMap(r=>[
    {id:r.id,time:r.start,message:'Принят'},
    {id:r.id,time:r.end,message:r.failed?'Отказ':'Готово'},
  ]).sort((a,b)=>a.time-b.time);
  const r=requests.find(r=>r.id===id)!;
  const spans=[
    {name:'Запрос',start:r.start,end:r.end},
    {name:'Чтение',start:r.read[0],end:r.read[1]},
    {name:'Проверка',start:r.verify[0],end:r.verify[1]},
  ].slice(0,missing?2:3);
  const overlap=missing?null:Math.max(0,Math.min(r.read[1],r.verify[1])-Math.max(r.read[0],r.verify[0]));
  const duration=r.end-r.start;
  const covered=overlap===null?null:r.read[1]-r.read[0]+r.verify[1]-r.verify[0]-overlap;
  return {logs,spans,duration,overlap,covered,count:requests.length,
    errors:requests.filter(row=>row.failed).length,
    p50:percentile(requests.map(row=>row.end-row.start),50).value};
}
export function callEvents(limit:number,empty:boolean,linked:boolean){
  const [initial,again,,...tail]=receiveTrace(false,limit,empty);
  const responses=[initial,again,{result:'1'},...tail];
  let calls=0,bytes=0;
  return responses.map(({result},i)=>{
    const tid=i===0?null:i===2?8:7;
    const fd=tid===null?null:tid===7?3:4;
    const request=!linked||!tid?null:tid===7?'A':'B';
    if(tid===7){
      calls++;
      if(result!=='EAGAIN') bytes+=Number(result);
    }
    const time=i<3?i:i+1;
    return {time,tid,fd,request,result,calls,bytes,attributed:linked?bytes:null};
  });
}

const cycle=['MDV','MW','MD','MWV','MDV','M','MD','MW'];
export const stackPaths=['M','MD','MDV','MW','MWV'] as const;
export type StackPath=typeof stackPaths[number];
export function sampleStacks(stride:number,phase:number,shorter:boolean){
  if(![1,2,4].includes(stride)||!Number.isInteger(phase)||phase<0||phase>=stride){
    throw new RangeError('Неверный период или сдвиг отбора');
  }
  // Two identical batches. The shorter decoder saves one of its own ticks per batch.
  const batch=shorter?cycle.filter((_,i)=>i!==2):cycle;
  const ticks=[...batch,...batch];
  const samples=ticks.filter((_,i)=>i%stride===phase);
  const bars=stackPaths.map(path=>{
    const total=samples.filter(s=>s.startsWith(path)).length;
    const self=samples.filter(s=>s===path).length;
    const offset=path.startsWith('MW')?samples.filter(s=>s.startsWith('MD')).length:0;
    return {path,self,total,offset};
  });
  return {ticks,samples,bars,elapsed:ticks.length+8};
}
