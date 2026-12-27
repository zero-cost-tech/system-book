import { hexBytes,readMessage } from './message';

export type PipeMode='clean'|'extra'|'broken';
type PipeResult='ready'|'data'|'waiting'|'eof'|'epipe';

export function pipeTrace(mode:PipeMode,limit:number){
  if(!Number.isInteger(limit)||limit<1||limit>4) throw new RangeError('Размер чтения от 1 до 4 Б');
  let parentRead=true,parentWrite=true,childRead=true,childWrite=true;
  let queue='',received='';
  function snapshot(message:string,result:PipeResult='ready'){
    return {parentRead,parentWrite,childRead,childWrite,queue,received,result,message};
  }
  const trace=[snapshot('Сразу после fork у каждого процесса есть оба конца канала.')];
  parentRead=false;
  trace.push(snapshot('Родитель закрыл свой конец чтения.'));
  if(mode!=='extra'){
    childWrite=false;
    trace.push(snapshot('Потомок закрыл ненужный конец записи.'));
  }
  if(mode==='broken'){
    childRead=false;
    trace.push(snapshot('Потомок закрыл также конец чтения. Теперь читателей нет.'));
    trace.push(snapshot('При записи возник SIGPIPE. Родитель его игнорирует, write вернул ошибку EPIPE.','epipe'));
    return trace;
  }
  queue='ABCD';
  trace.push(snapshot('Родитель записал четыре байта. Канал принял их в буфер.'));
  parentWrite=false;
  trace.push(snapshot('Родитель закрыл свой конец записи. Байты остаются в канале.'));
  while(queue){
    const chunk=queue.slice(0,limit);
    received+=chunk;
    queue=queue.slice(chunk.length);
    trace.push(snapshot('Потомок получил '+chunk+'. Возврат read — '+chunk.length+'.','data'));
  }
  trace.push(childWrite?snapshot('Пусто. У самого потомка открыт конец записи. Чтение блокируется.','waiting'):
    snapshot('Пусто, концов записи не осталось. Следующий read вернул 0 — EOF.','eof'));
  return trace;
}

export type StreamFault='none'|'short'|'header'|'limit'|'encoding';
type DecodeStatus='read'|'frame'|'end'|'error'|'start';
const payloadLimit=3;

export function streamTrace(limit:number,fault:StreamFault){
  if(!Number.isInteger(limit)||limit<1||limit>10) throw new RangeError('Размер порции от 1 до 10 Б');
  const bytes=[0x11,3,0xd0,0xaf,0x21,0x10,0,0x10,1,0x41];
  if(fault==='short') bytes.pop();
  if(fault==='header') bytes.length=8;
  if(fault==='limit') bytes[8]=4;
  if(fault==='encoding') bytes[3]=0;
  let cursor=0;
  const pending:number[]=[];
  const messages:{text:string;urgent:boolean}[]=[];
  const wire=hexBytes(Uint8Array.from(bytes));
  function snapshot(status:DecodeStatus,message:string){
    return {status,message,wire,cursor,pending:hexBytes(Uint8Array.from(pending)),messages:[...messages]};
  }
  const trace=[snapshot('start','Начните с двух байтов заголовка. Текст может прийти несколькими порциями.')];
  while(cursor<bytes.length){
    const chunk=bytes.slice(cursor,cursor+limit);
    cursor+=chunk.length;
    pending.push(...chunk);
    trace.push(snapshot('read','Получено байтов — '+chunk.length+'. Добавляем их в конец остатка.'));
    while(pending.length>=2){
      const size=pending[1];
      if(size>payloadLimit){
        trace.push(snapshot('error','Заявленная длина '+size+' Б превышает предел приёмника 3 Б. Останавливаем разбор.'));
        return trace;
      }
      if(pending.length<2+size) break;
      const decoded=readMessage(hexBytes(Uint8Array.from(pending.slice(0,2+size))).join(' '));
      if(decoded.error!==undefined){
        trace.push(snapshot('error',decoded.error));
        return trace;
      }
      messages.push({text:decoded.text,urgent:decoded.urgent});
      pending.splice(0,2+size);
      trace.push(snapshot('frame','Проверена одна запись длиной '+(size+2)+' Б. Проверяем оставшиеся байты.'));
    }
  }
  if(pending.length) trace.push(snapshot('error',pending.length===1?'EOF в заголовке. Нет байта длины.':
    'EOF внутри текста. Не хватает байтов — '+(pending[1]+2-pending.length)+'.'));
  else trace.push(snapshot('end','EOF на границе записей. Незавершённых сообщений нет.'));
  return trace;
}
export function sharedTrace(unlinkEarly:boolean,overwrite:boolean){
  let named=true,mappedA=true,mappedB=false,full=false;
  let stored=0,read:number|null=null;
  function snapshot(message:string){
    return {named,mappedA,mappedB,full,stored,read,alive:named||mappedA||mappedB,message};
  }
  const trace=[snapshot('A создал и подготовил общую область, закрыл дескриптор, сохранил отображение.')];
  function unlink(){
    named=false;
    trace.push(snapshot('A удалил имя. Уже созданные отображения остались.'));
  }
  if(unlinkEarly) unlink();
  if(!named){
    trace.push(snapshot('B не может открыть прежний объект по имени без создания. Ошибка ENOENT.'));
  }else{
    mappedB=true;
    trace.push(snapshot('B открыл тот же объект, отобразил его у себя и закрыл дескриптор.'));
    unlink();
    stored=42;
    full=true;
    trace.push(snapshot('Под общим мьютексом A записал 42 и занял ячейку.'));
    if(overwrite){
      stored=99;
      trace.push(snapshot('Ошибка протокола. A под мьютексом заменил ещё не прочитанное значение на 99.'));
    }else trace.push(snapshot('A увидел занятое место и отложил запись 99 до подтверждения.'));
    read=stored;
    full=false;
    trace.push(snapshot('B под мьютексом скопировал '+read+' и отметил место свободным.'));
    if(!overwrite){
      stored=99;
      full=true;
      trace.push(snapshot('Теперь A может записать 99. Он занял освободившееся место.'));
      full=false;
      trace.push(snapshot('B принял и второе число, освободив место. На схеме остаётся первый ответ.'));
    }
  }
  mappedA=false;
  trace.push(snapshot('A снял своё отображение.'+(mappedB?' У B ещё есть доступ.':' Последняя ссылка исчезла.')));
  if(mappedB){
    mappedB=false;
    trace.push(snapshot('B снял последнее отображение. Имени и открытых дескрипторов уже нет.'));
  }
  return trace;
}

export type FinishMode='half'|'open'|'short'|'silent';

export function socketTrace(limit:number,mode:FinishMode){
  if(!Number.isInteger(limit)||limit<1||limit>3) throw new RangeError('Размер чтения от 1 до 3 Б');
  let clientWrites=true,serverWrites=true,toServer='',toClient='',request='',reply='',processed=false;
  function snapshot(message:string){
    return {clientWrites,serverWrites,toServer,toClient,request,reply,processed,message};
  }
  const trace=[snapshot('Создана соединённая пара. У клиента и службы по одному концу. Оба могут отправлять.')];
  toServer=mode==='short'?'AB':'ABC';
  trace.push(snapshot('Клиент передал '+toServer+' в сокет. Ответа ещё нет.'));
  if(mode!=='open'){
    clientWrites=false;
    trace.push(snapshot('Клиент выполнил SHUT_WR. Запись запрещена, приём ответа доступен.'));
  }
  while(toServer){
    const chunk=toServer.slice(0,limit);
    request+=chunk;
    toServer=toServer.slice(chunk.length);
    trace.push(snapshot('Служба получила '+chunk+'. Она читает до EOF.'));
  }
  if(clientWrites){
    trace.push(snapshot('Служба ждёт EOF, клиент ждёт ответ. Ни одна сторона не сделает следующую отправку.'));
    return trace;
  }
  trace.push(snapshot('Служба получила EOF запроса. Она ещё может ответить.'));
  processed=request==='ABC';
  trace.push(snapshot(processed?'Служба выполнила команду ABC.':'Команда неполная. Служба её отклонила.'));
  if(mode!=='silent'){
    toClient=processed?'OK':'NO';
    trace.push(snapshot('Служба отправила ответ '+toClient+'.'));
  }
  serverWrites=false;
  trace.push(snapshot('Служба завершила отправку через SHUT_WR.'));
  while(toClient){
    const chunk=toClient.slice(0,limit);
    reply+=chunk;
    toClient=toClient.slice(chunk.length);
    trace.push(snapshot('Клиент получил '+chunk+'.'));
  }
  trace.push(snapshot(reply?'Клиент получил EOF после ответа '+reply+'.':'Клиент получил EOF без ответа. По этому факту исход команды неизвестен.'));
  return trace;
}
export type ReceiverFailure='none'|'before'|'after';

export function ipcCostTrace(size:number,failure:ReceiverFailure){
  if(!Number.isInteger(size)||size<1||size>4096) throw new RangeError('Размер записи от 1 до 4096 Б');
  let stream=0,local=0,busy=false,reading=false,applied=false,confirmed=false;
  function snapshot(message:string){
    return {
      stream:{copied:stream,busy},local:{copied:local,busy},
      direct:{copied:0,busy:busy||reading},applied,confirmed,message,
    };
  }
  const trace=[snapshot('Место для передачи одной записи свободно. Получатель B готов.')];
  stream+=size;
  busy=true;
  trace.push(snapshot('A передал запись. В поток ушла копия. В общей области A сразу создал оригинал.'));
  stream+=size;
  local+=size;
  busy=false;
  reading=true;
  trace.push(snapshot('B забрал данные. При чтении на месте он ещё использует общую область.'));
  if(failure==='before'){
    trace.push(snapshot('B остановился до обработки. В третьем случае занятость сохранилась. Квитанции нет.'));
    return trace;
  }
  applied=true;
  trace.push(snapshot('B применил команду. При чтении на месте осталось вернуть доступ к области.'));
  reading=false;
  trace.push(snapshot('B закончил работу с данными и освободил последнее занятое место. Квитанции пока нет.'));
  confirmed=failure==='none';
  trace.push(snapshot(confirmed?'A получил подтверждение применения команды.':'B остановился до отправки квитанции. A не знает, применена ли команда.'));
  return trace;
}
