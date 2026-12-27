import { sampleBytes } from './io';

export function bufferTrace(capacity:number) {
  if(!Number.isInteger(capacity)||capacity<1||capacity>6) throw new RangeError('Буфер от 1 до 6 Б');
  let pending='',cache='',storage='',writes=0;
  function snapshot(active:'stream'|'cache'|'storage',message:string){
    return {pending,cache,storage,writes,active,message,dirty:cache!==storage};
  }
  const trace=[snapshot('stream','Новый пустой файл. Программа выдаёт по одному байту.')];
  function drain(){
    const sent=pending;
    cache+=sent;
    pending='';
    writes++;
    trace.push(snapshot('cache','Ядро приняло '+sent+' одним вызовом записи. Буфер программы освобождён.'));
  }
  for(const byte of sampleBytes){
    pending+=byte;
    trace.push(snapshot('stream','Принят байт '+byte+'. '+(pending.length===capacity?'Буфер полон. Следующий шаг передаст его ядру.':'Байт ещё в программе.')));
    if(pending.length===capacity) drain();
  }
  if(pending) drain();
  trace.push(snapshot('cache','Другой читатель получил '+cache+' из кэша. Чтение устройства не потребовалось.'));
  storage=cache;
  trace.push(snapshot('storage','Фоновая запись завершена. Устройство модели сохранило все шесть байтов.'));
  return trace;
}

const commands=[{tag:7,block:6,buffer:'P',data:'ABCD'},{tag:2,block:9,buffer:'Q',data:'EFGH'}] as const;
type Phase='idle'|'device'|'done'|'ready'|'error';

export function dmaTrace(reverse:boolean,failFirst:boolean){
  const phases:Phase[]=['idle','idle'];
  function snapshot(active:number|null,message:string){
    const slots=commands.map((cmd,i)=>({
      tag:cmd.tag,block:cmd.block,buffer:cmd.buffer,phase:phases[i],
      available:phases[i]==='ready'?cmd.data:'',
    }));
    return {active,message,slots};
  }
  const trace=[snapshot(null,'Два блока по 4 Б отсутствуют в кэше. Буферы P и Q зарезервированы.')];
  for(const [i,c] of commands.entries()){
    phases[i]='device';
    trace.push(snapshot(c.tag,`Драйвер подготовил доступ к ${c.buffer}. Устройству передан запрос с меткой ${c.tag} на блок ${c.block}.`));
  }
  for(const i of reverse?[1,0]:[0,1]){
    const c=commands[i];
    const error=i===0 && failFirst;
    phases[i]='done';
    trace.push(snapshot(c.tag,`Устройство завершило запрос ${c.tag} ${error?'с ошибкой':'и перенесло 4 Б'}. Подано прерывание. Драйвер ещё не обработал результат.`));
    phases[i]=error?'error':'ready';
    trace.push(snapshot(c.tag,`Драйвер нашёл ${c.buffer} по метке ${c.tag}, завершил доступ устройства. `+
      (error?'Ошибка. Данные не выдаём.':'Успех. Процессор может читать '+c.data+'.')));
  }
  return trace;
}

export function relayTrace(reference:boolean,early:boolean,size:number){
  if(!Number.isInteger(size)||size<1||size>6) throw new RangeError('Размер от 1 до 6 Б');
  let source=sampleBytes.slice(0,size),user='',queue='',received='',copies=0;
  function snapshot(active:'source'|'user'|'queue'|'reader',message:string){
    const held=reference && queue!=='' && received==='';
    return {active,source,user,queue,received,copies,held,message};
  }
  const trace=[snapshot('source','Источник уже в памяти ядра. Считаем только копии полезных байтов между ядром и программой.')];
  if(!reference){
    user=source;
    copies+=size;
    trace.push(snapshot('user','Чтение скопировало байты в программу.'));
    queue=user;
    copies+=size;
  } else queue='→ S';
  trace.push(snapshot('queue',reference?'В очередь поставлена ссылка на S. Источник пока требуется читателю.':'Запись создала в очереди независимую копию из буфера программы.'));
  function change(){
    source='X'+source.slice(1);
    trace.push(snapshot('source',reference && !received?'Источник изменён до чтения. Условие неизменности нарушено.':'Первый байт источника заменён на X. Для чтения уже сохранена отдельная версия.'));
  }
  if(early) change();
  received=reference?source:queue;
  queue='';
  trace.push(snapshot('reader','Читатель получил '+received+'. Очередь пуста. Источник можно использовать снова.'));
  if(!early) change();
  return trace;
}
export type SaveAction='flush'|'sync'|'answer';
export type SaveFailure='none'|'flush'|'sync';
export const saveLimit=10;
export function saveTrace(actions:readonly SaveAction[],failure:SaveFailure){
  if(actions.length>saveLimit) throw new RangeError('История содержит больше десяти действий');
  let accepted=2,confirmed=0,error=false,answered=false;
  function snapshot(message:string,action:SaveAction|null){
    return {action,message,error,answered,pending:sampleBytes.slice(accepted),accepted,confirmed};
  }
  const trace=[snapshot('AB приняты ядром, CDEF остались в программе. Файл был пуст.',null)];
  for(const action of actions){
    if(error || answered) break;
    if(action==='flush'){
      if(accepted===sampleBytes.length){
        trace.push(snapshot('Буфер программы пуст. Новых записей нет.',action));
      }else if(failure==='flush'){
        accepted+=2;
        error=true;
        trace.push(snapshot('Первый вызов принял CD, следующий не принял EF. Сброс завершился ошибкой. Успех сообщать нельзя.',action));
      }else{
        accepted=sampleBytes.length;
        trace.push(snapshot('Два вызова записи приняли CD и EF. Буфер программы пуст. Нового подтверждения носителя нет.',action));
      }
    }else if(action==='sync'){
      if(failure==='sync'){
        error=true;
        trace.push(snapshot('Ошибка fsync. Сколько байтов фактически на носителе, по этому ответу определить нельзя.',action));
      }else{
        confirmed=accepted;
        trace.push(snapshot('Успех fsync. Подтверждены только переданные ядру байты — '+confirmed+' Б.',action));
      }
    }else{
      answered=true;
      trace.push(snapshot(confirmed===sampleBytes.length?'Верно. Подтверждена сохранность всей записи.':'Преждевременный ответ. Нет гарантии для '+(sampleBytes.length-confirmed)+' Б.',action));
    }
  }
  return trace;
}
