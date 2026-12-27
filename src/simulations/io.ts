export const sampleBytes='ABCDEF';
interface OpenFile {id:string;offset:number}

export function offsetTrace(duplicate:boolean,first:number) {
  if(!Number.isInteger(first)||first<1||first>4) throw new RangeError('Первое чтение от 1 до 4 Б');
  let left:OpenFile|null={id:'X',offset:0};
  let right:OpenFile|null=null;
  function snapshot(fd:number,message:string,bytes=''){
    return {fd,message,bytes,left:left && {...left},right:right && {...right}};
  }
  function read(fd:number,file:OpenFile,count:number){
    const from=file.offset;
    const bytes=sampleBytes.slice(from,from+count);
    file.offset+=bytes.length;
    return snapshot(fd,`Чтение через ${fd} с позиции ${from} дало ${bytes}. Новая позиция ${file.id} равна ${file.offset}.`,bytes);
  }
  const trace=[snapshot(3,'Открыли файл. Получили номер 3 и описание X с позицией 0.')];
  trace.push(read(3,left,first));
  right=duplicate?left:{id:'Y',offset:0};
  trace.push(snapshot(4,duplicate?'Дубликат 4 ссылается на X и делит позицию с 3.':'Номер 4 ведёт к новому открытию Y с позицией 0.'));
  trace.push(read(4,right,1));
  left=null;
  trace.push(snapshot(3,duplicate?'Закрыли номер 3. X остаётся доступным через 4.':'Закрыли номер 3. Ссылок на X больше нет.'));
  left={id:'Z',offset:0};
  trace.push(snapshot(3,'Снова открыли файл. Свободный номер 3 ведёт к новому описанию Z.'));
  trace.push(read(3,left,1),read(4,right,1));
  right=null;
  trace.push(snapshot(4,'Закрыли 4. Доступ через 3 к Z сохранился.'));
  return trace;
}

export type TransferMode='read'|'write';
export type Fault='none'|'interrupt'|'error'|'stall';
export function transferTrace(mode:TransferMode,limit:number,fault:Fault,target:number,repeat=false){
  const read=mode==='read';
  if(!Number.isInteger(limit)||limit<1||limit>4||!Number.isInteger(target)||target<1||target>(read?8:6)
    ||read && (repeat||fault==='stall')) throw new RangeError('Недопустимый сценарий передачи');
  let data='';
  function frame(request:number,start:number,reply:string,message:string) {
    return {data,request,start,reply,message,left:target-data.length};
  }
  const trace=[frame(0,0,'—','Приёмник пуст. Нужно передать '+target+' Б.')];
  while(data.length<target) {
    const request=target-data.length;
    const start=repeat?0:data.length;
    if(trace.length===2 && fault!=='none'){
      if(fault==='interrupt'){
        trace.push(frame(request,start,'−1 · EINTR','До передачи прервал сигнал. Позиции прежние, повторяем запрос.'));
        continue;
      }
      if(fault==='stall') trace.push(frame(request,start,'0','Запись не продвинулась. Останавливаем цикл без повторов.'));
      else trace.push(frame(request,start,read?'−1 · EIO':'−1 · ENOSPC',read?'Ошибка ввода-вывода. Сохраняем число ранее полученных байтов.':'Места больше нет. Уже принятые байты учитываем отдельно от ошибки.'));
      break;
    }
    const chunk=sampleBytes.slice(start,start+Math.min(request,limit));
    if(!chunk.length){
      trace.push(frame(request,start,'0','Конец файла. Байтов для заполнения остатка нет.'));
      break;
    }
    data+=chunk;
    const reason=data!==sampleBytes.slice(0,data.length)?'Повторили начало. Содержимое уже неверно.':
      data.length===target?'Цель достигнута.':'Короткий результат. Продолжаем с остатком.';
    trace.push(frame(request,start,String(chunk.length),'Передано '+chunk+'. '+reason));
  }
  return trace;
}
