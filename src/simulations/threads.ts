import { schedule } from './scheduler';

export type Width=1|2;
type Task='A'|'B';
type Lane=Task|'idle';

export function parallelTrace(cores:Width,delay:number,b:number) {
  if(!Number.isInteger(delay)||delay<0||delay>4||!Number.isInteger(b)||b<1||b>4) throw new RangeError('Ожидание от 0 до 4, работа B от 1 до 4');
  const single=cores===1?schedule([3,b],1,false,delay):null;
  const length=single?single.length-1:Math.max(3+delay,b);
  let cpu=0,both=0,hidden=0;
  function snapshot(first:Lane,second:Lane,message:string){
    return {first,second,cpu,both,hidden,message};
  }
  const trace=[snapshot('idle','idle','Задачи A и B готовы. Первой назначается A.')];
  for(let t=0;t<length;t++){
    const waiting=t>0 && t<=delay;
    const run=single?.[t+1].slice;
    const first:Lane=single?run==='A'||run==='B'?run:'idle':waiting||t>=3+delay?'idle':'A';
    const second:Lane=!single && t<b?'B':'idle';
    const active=Number(first!=='idle')+Number(second!=='idle');
    cpu+=active;
    if(active===2) both++;
    if(waiting && active) hidden++;
    const message=waiting?(active?'A ждёт ввод. B использует это время.':'A ждёт ввод, B уже завершена. Работы для ядер нет.'):
      active===2?'Оба ядра заняты. A и B выполняются одновременно.':'Выполняется только '+(first==='idle'?second:first)+'.';
    trace.push(snapshot(first,second,message));
  }
  return trace;
}

export function threadTrace(carriers:Width,release:boolean,close:boolean){
  let a='',b='',open=true,offset=0,waiting=false;
  function snapshot(task:Task|null,carrier:number|null,message:string){
    return {a,b,open,offset,waiting,task,carrier,message};
  }
  const trace=[snapshot(null,null,'Один процесс. Оба потока используют дескриптор 3. В файле XYZ.')];
  function read(task:Task,carrier:number) {
    if(!open){
      trace.push(snapshot(task,carrier,'Номер 3 уже закрыт. Чтение отклонено, сохранённый результат не изменился.'));
      return;
    }
    const byte='XYZ'[offset++];
    if(task==='A') a+=byte;
    else b+=byte;
    trace.push(snapshot(task,carrier,`${task} получил ${byte} через номер 3. Общая позиция увеличилась на один.`));
  }
  function runB(carrier:number){
    read('B',carrier);
    if(close){
      open=false;
      trace.push(snapshot('B',carrier,'B закрыл общий номер 3. Доступ через него исчез для обоих потоков.'));
    }
  }
  read('A',1);
  waiting=true;
  trace.push(snapshot('A',1,release?'A ожидает внешнее событие. Исполнитель 1 освобождён.':'A ожидает внешнее событие и удерживает исполнителя 1.'));
  const canRun=release || carriers===2;
  if(canRun) runB(release?1:2);
  else trace.push(snapshot(null,null,'B готов, но единственный исполнитель занят ожиданием A.'));
  waiting=false;
  trace.push(snapshot('A',1,'Ожидание завершилось. A продолжает после первого чтения со своим результатом X.'));
  read('A',1);
  if(!canRun) runB(1);
  return trace;
}
export const plans={
  increment:['Прочитать','Прибавить 1','Записать'],
  split:['Проверить','Выдать по проверке'],
  take:['Проверить и выдать'],
};
export type Protocol=keyof typeof plans;

export function interleaveTrace(mode:Protocol,order:string,initial=0){
  const limit=plans[mode].length;
  if(order.length>2*limit || !Number.isInteger(initial)||initial<0||initial>8){
    throw new RangeError('Допустимы шаги A и B и начальное значение от 0 до 8');
  }
  let shared=mode==='increment'?initial:1;
  function local():{pc:number;reg:number|null;issued:boolean}{return {pc:0,reg:null,issued:false};}
  const workers={A:local(),B:local()};
  function snapshot(active:Task|null,message:string){
    return {active,message,shared,A:{...workers.A},B:{...workers.B},issued:Number(workers.A.issued)+Number(workers.B.issued)};
  }
  const trace=[snapshot(null,mode==='increment'?'У каждого потока три команды. Оба ещё не читали счётчик.':'Место свободно. Никто ещё не получил разрешение.')];
  for(const name of order){
    if(name!=='A' && name!=='B') throw new RangeError('Нет такого потока');
    const thread=workers[name];
    if(thread.pc===limit) throw new RangeError('Поток уже выполнил все команды');
    let message:string;
    if(mode==='increment'){
      if(thread.pc===0){
        thread.reg=shared;
        message='Скопировал в свой регистр '+shared+'.';
      }else if(thread.pc===1){
        thread.reg=thread.reg!+1;
        message='Увеличил свой регистр до '+thread.reg+'. В памяти по-прежнему '+shared+'.';
      }else{
        shared=thread.reg!;
        message='Записал в память '+shared+'.'+(workers.A.pc+workers.B.pc===2*limit-1 && shared===initial+1?' Одно прибавление потеряно.':'');
      }
    }else if(mode==='split' && !thread.pc){
      thread.reg=shared;
      message=shared?'Запомнил, что место свободно. Пока никто его не занял.':'Увидел занятое место.';
    }else{
      const eligible=mode==='take'?shared:thread.reg;
      if(eligible){
        message=shared?'Получил разрешение и занял место.':'Выдал второе разрешение по устаревшей проверке.';
        shared=0;
        thread.issued=true;
      }else message='Не получил разрешение. Место занято.';
    }
    thread.pc++;
    trace.push(snapshot(name,message));
  }
  return trace;
}
export const requests=[1,2,3,4,5,6] as const;
export function contentionTrace(workers:number,prepare:number,service:number){
  if(![workers,prepare,service].every(Number.isInteger) || workers<1 || workers>4 ||
    prepare<0 || prepare>3 || service<1 || service>3) throw new RangeError('Работников 1–4, подготовка 0–3, обслуживание 1–3');
  const jobs=requests.map(id=>({id,prep:prepare,left:service}));
  let finished=0,wait=0,busy=0;
  function snapshot(preparing:number[],queue:number[],running:number|null,completed:number|null){
    return {preparing,queue,running,completed,finished,wait,busy};
  }
  const trace=[snapshot([],[],null,null)];
  while(finished<jobs.length){
    const active=jobs.slice(finished,finished+workers);
    const preparing=active.filter(j=>j.prep>0);
    const [running,...waiting]=active.filter(j=>!j.prep);
    for(const job of preparing) job.prep--;
    wait+=waiting.length;
    let completed=null;
    if(running){
      busy++;
      if(--running.left===0){
        finished++;
        completed=running.id;
      }
    }
    trace.push(snapshot(preparing.map(j=>j.id),waiting.map(j=>j.id),running?.id??null,completed));
  }
  return trace;
}
