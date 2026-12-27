import {cacheTrace} from './cache';

const frames=[2,0,1];
const pageSize=8;

export function readProgram(source:string){
  const entries=source.trim().split(/\s+/);
  if(source.length>64||entries.length>12||entries.some(s=>!/^[0-5]$/.test(s)))
    throw new RangeError('От 1 до 12 номеров из диапазона 0–5 через пробел.');
  return entries.map(Number);
}

export function memoryRun(source:string,packed:boolean,pages:number,associative=false){
  if(!Number.isInteger(pages)||pages<1||pages>frames.length) throw new RangeError('От 1 до 3 страниц');
  const program=readProgram(source);
  const bytes=new Uint8Array(24);
  for(let id=0;id<6;id++) bytes[packed?id:4*id]=2*(id+1);
  const addresses:number[]=[];
  let sum=0,ticks=0,walks=0,misses=0,pc=0;
  let tlb:number|null=null;
  let lines:(number|null)[]=[null,null];
  function snapshot(message:string,va:number|null=null,pa:number|null=null,fault=false){
    return {pc,sum,walks,misses,ticks,tlb,lines,message,va,pa,fault,finished:pc===program.length};
  }
  const trace=[snapshot('До выборки. TLB и кэш пусты.')];
  for(const id of program){
    const va=packed?id:4*id;
    const page=Math.floor(va/pageSize);
    const hit=tlb===page;
    ticks++;
    if(!hit){walks++;ticks+=3;}
    if(page>=pages){
      trace.push(snapshot('Нет отображения страницы '+page+'. Останов до чтения данных.',va,null,true));
      break;
    }
    tlb=page;
    const pa=frames[page]*pageSize+va%pageSize;
    addresses.push(pa);
    const access=cacheTrace(addresses,associative?'associative':'direct').at(-1)!;
    lines=access.lines.map(line=>line?.block??null);
    if(!access.hit){misses++;ticks+=4;}
    sum+=bytes[va];
    pc++;
    trace.push(snapshot('Датчик '+id+'. '+(hit?'Попадание в TLB. ':'Обход таблицы. ')+
      (access.hit?'Попадание в кэш. ':'Загружен блок '+Math.floor(pa/4)+'. ')+
      'Прибавили '+bytes[va]+'.',va,pa));
  }
  return {program,trace,bytes};
}
export function storageRun(order:string,grouped:boolean,early:boolean){
  if(!/^[AB]{4}$/.test(order)||order.length!==4||order.split('A').length!==3)
    throw new RangeError('Четыре латинские буквы без пробелов, две A и две B.');
  let queue='',buffer='',stable='',ack='',ticks=0,flushes=0;
  const observed=new Map<string,number>();
  function state(event:string){
    return {queue,buffer,stable,ack,ticks,flushes,event,lost:ack.slice(stable.length)};
  }
  const trace=[state('Два производителя готовы. Журнал пуст.')];
  function read(actor:string){
    observed.set(actor,queue.length);
    ticks++;
    trace.push(state(actor+' читает длину '+queue.length+' и запоминает конец очереди.'));
  }
  function publish(actor:string){
    ticks++;
    if(observed.get(actor)!==queue.length){
      trace.push(state(actor+' · CAS не прошёл. Другой производитель изменил очередь.'));
      return false;
    }
    queue+=actor;
    trace.push(state(actor+' · CAS прошёл. Запись видна потребителю.'));
    return true;
  }
  for(const actor of order){
    if(!observed.has(actor)) read(actor);
    else if(!publish(actor)){
      // The other producer has finished. The retry cannot encounter another publisher.
      read(actor);
      publish(actor);
    }
  }
  while(queue){
    const record=queue[0];
    queue=queue.slice(1);
    buffer+=record;
    ticks++;
    trace.push(state('Из очереди в буфер перешла запись '+record+'.'));
    if(early){
      ack+=record;
      trace.push(state('Отправлено раннее подтверждение '+record+'.'));
    }
    if(!grouped||!queue){
      ticks+=4;
      flushes++;
      stable+=buffer;
      buffer='';
      trace.push(state('Фиксация завершена. Буфер очищен.'));
      if(!early){
        ack=stable;
        trace.push(state('Подтверждена устойчивая часть журнала.'));
      }
    }
  }
  return trace;
}
export function serviceRun(limit:number,credits:boolean,remote:boolean){
  if(!Number.isInteger(limit)||limit<1||limit>4) throw new RangeError('От 1 до 4 KiB для буферов');
  const service=remote?4:2;
  const jobs:{created:number;send:number;arrive:number;start:number;end:number;reply:number;accepted:boolean}[]=[];
  let free=0;
  for(let i=0;i<6;i++){
    const permit=credits&&i>=limit?jobs[i-limit].reply:0;
    const send=Math.max(i,permit,(jobs.at(-1)?.send??-1)+1);
    const arrive=send+1;
    const used=jobs.filter(j=>j.accepted&&j.end>arrive).length;
    const accepted=used<limit;
    const start=accepted?Math.max(free,arrive):arrive;
    const end=accepted?start+service:arrive;
    if(accepted) free=end;
    jobs.push({created:i,send,arrive,start,end,reply:end+1,accepted});
  }
  const last=Math.max(...jobs.map(j=>j.reply));
  const trace=Array.from({length:last+1},(_,time)=>{
    const phases=jobs.map(j=>time<j.created?'—':time<j.send?'Источник':time<j.arrive?'В пути':
      time<j.start?'Очередь':time<j.end?'Работа':time<j.reply?(j.accepted?'Ответ':'Отказ в пути'):
      j.accepted?'Готово':'Отказ');
    const used=phases.filter(s=>s==='Очередь'||s==='Работа').length;
    const done=phases.filter(s=>s==='Готово').length;
    const rejected=phases.filter(s=>s==='Отказ').length;
    return {time,phases,used,done,rejected};
  });
  const latency=Math.max(...jobs.filter(j=>j.accepted).map(j=>j.reply-j.created));
  return {jobs,trace,last,latency,peak:Math.max(...trace.map(s=>s.used))};
}
export const machineOptions=['Записи · 1 страница','Записи · 3 страницы','Значения · 1 страница'];
export const journalOptions=['Рано · общая','После · отдельно','После · общая'];
export const serviceOptions=['Сразу · рядом','Лимит · рядом','Лимит · удалённо'];
export const schedules=['ABAB','ABBA','AABB','BABA','BAAB','BBAA'];

export function defend(machine:number,journal:number,network:number,deadline:number){
  if(![machine,journal,network].every(n=>Number.isInteger(n)&&n>=0&&n<=2)
    ||!Number.isInteger(deadline)||deadline<8||deadline>22) throw new RangeError('Проверьте варианты и срок');
  const pages=machine===1?3:1;
  const cpu=memoryRun('0 2 4 0 2 4',machine===2,pages).trace.at(-1)!;
  const storage=schedules.map(order=>storageRun(order,journal!==1,journal===0));
  const losses=Math.max(...storage.flatMap(run=>run.map(s=>s.lost.length)));
  const ticks=Math.max(...storage.map(run=>run.at(-1)!.ticks));
  const replies=serviceRun(2,network!==0,network===2);
  const completed=replies.trace.at(-1)!.done;
  const results=[
    {ok:cpu.finished&&cpu.sum===36&&pages<=1,summary:(cpu.finished?'Сумма ':'Останов на сумме ')+cpu.sum+' · страниц '+pages+' · тактов '+cpu.ticks},
    {ok:losses===0&&ticks<=13,summary:'Максимум потерь после подтверждения · '+losses+'. До '+ticks+' тактов.'},
    {ok:completed===6&&replies.peak<=2&&replies.latency<=deadline,summary:'Успехи · '+completed+' из 6. До '+replies.latency+' мс при пике '+replies.peak+' KiB.'},
  ];
  return {results,passed:results.every(r=>r.ok)};
}
