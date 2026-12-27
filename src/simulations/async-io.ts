export function receiveTrace(blocking:boolean,limit:number,empty:boolean){
  if(!Number.isInteger(limit)||limit<1||limit>4) throw new RangeError('Размер приёма от 1 до 4 Б');
  let queue='',received='',calls=0,ended=false;
  function snapshot(result:string,message:string){
    return {queue,received,calls,ended,result,message};
  }
  const trace=[snapshot('—','Сокет подключён, очередь пока пуста.')];
  calls++;
  trace.push(blocking?snapshot('ждёт','Первый recv ещё не вернул управление. Поток исполнения ждёт внутри вызова.'):
    snapshot('EAGAIN','Первый recv уже вернул −1. Код ошибки EAGAIN. Можно заняться другим соединением.'));
  queue=empty?'':'ABC';
  ended=true;
  trace.push(snapshot(blocking?'ждёт':'—',(empty?'Отправитель ничего не передал.':'В очереди три байта.')+
    ' Система получила признак конца передачи. '+(blocking?'Ожидающий поток ещё не продолжил работу.':'Можно повторить recv.')));
  if(!blocking) calls++;
  while(queue){
    const chunk=queue.slice(0,limit);
    received+=chunk;
    queue=queue.slice(chunk.length);
    trace.push(snapshot(String(chunk.length),'Вызов №'+calls+' вернул '+chunk.length+' Б. К полученным данным добавились '+chunk+'.'));
    calls++;
  }
  trace.push(snapshot('0','Вызов №'+calls+' вернул 0. Очередь пуста и отправитель закончил передачу.'));
  return trace;
}

export function noticeTrace(completion:boolean,rival:boolean){
  let queue='',buffer='',other='';
  function snapshot(stage:number,notice:string,message:string){
    return {stage,queue,buffer,other,notice,message};
  }
  const trace=[snapshot(0,'—',completion?'Передаём системе запрос на приём до 4 Б и буфер.':'Просим сообщить, когда можно читать. Буфер пока у нас.')];
  queue='AB';
  trace.push(snapshot(1,'—','Пришли два байта. Отправитель оставил поток открытым.'));
  if(completion){ buffer=queue;queue=''; }
  const notice=completion?'принято 2 Б':'готовность';
  trace.push(snapshot(2,notice,completion?'Система выполнила приём. В очередь результатов помещено число байтов.':
    'Система сообщила о готовности. Оба байта ещё в сокете.'));
  if(rival){
    other=queue;
    queue='';
    trace.push(snapshot(3,notice,other?'Другой читатель успел забрать AB. Уведомление уже доставлено.':
      'Другой читатель получил EAGAIN. Буфер первой операции ему недоступен.'));
  }
  if(!completion){buffer=queue;queue='';}
  trace.push(snapshot(4,completion?'результат 2':buffer?'recv → 2':'EAGAIN',
    completion?'Обработчик забирает результат и использует AB. Повторного чтения нет.':
      buffer?'Обработчик вызывает recv. В его буфере теперь AB.':'Обработчик вызывает recv и получает EAGAIN. Возвращаемся к ожиданию готовности.'));
  return trace;
}

type Source='A'|'B';
function decoder(){
  return {length:0,body:'',status:'длина'};
}

export function reactorTrace(budget:number,cut:boolean){
  if(!Number.isInteger(budget)||budget<1||budget>3) throw new RangeError('Бюджет от 1 до 3 Б');
  const state={A:decoder(),B:decoder()};
  const queues={A:cut?'3XY':'3XYZ',B:'2KL'};
  const ready:Source[]=['A','B'];
  function snapshot(active:Source|null,chunk:string,message:string){
    return {A:{...state.A},B:{...state.B},queues:{...queues},ready:[...ready],active,chunk,message};
  }
  const trace=[snapshot(null,'','Оба сокета готовы. В каждом одна запись, затем конец потока.')];
  while(ready.length){
    const id=ready.shift()!;
    const record=state[id];
    const chunk=queues[id].slice(0,budget);
    queues[id]=queues[id].slice(chunk.length);
    if(!chunk){
      const missing=record.length-record.body.length;
      record.status=missing?'обрыв':'конец';
      trace.push(snapshot(id,chunk,missing?'EOF внутри записи. Не хватает '+missing+' Б. Отклоняем запись.':
        'EOF на границе записи. Снимаем сокет с наблюдения.'));
      continue;
    }
    for(const byte of chunk){
      if(record.length===0) record.length=Number(byte);
      else record.body+=byte;
    }
    const missing=record.length-record.body.length;
    record.status=missing?'тело':'готово';
    ready.push(id);
    trace.push(snapshot(id,chunk,(missing?'Осталось получить '+missing+' Б. Сохраняем состояние.':
      'Запись собрана. Передаём тело обработчику.')+' '+id+' возвращается в хвост очереди.'));
  }
  return trace;
}
export type Poller='level'|'edge'|'filter'|'clear';
export function pollTrace(mode:Poller,limit:number,resume:boolean){
  if(!Number.isInteger(limit)||limit<1||limit>5) throw new RangeError('Бюджет от 1 до 5 Б');
  let queue='ABCDE',received='',events=0;
  function snapshot(action:string,message:string){
    return {action,message,queue,received,events};
  }
  const trace=[snapshot('приход','В открытый сокет поступило 5 Б. Больше данных и других событий не будет.')];
  const repeated=mode==='level'||mode==='filter';
  do {
    if(!events||(!resume&&repeated)){
      events++;
      trace.push(snapshot('событие',mode==='clear'||mode==='filter'?
        'Фильтр чтения сообщил о готовности. В поле data сейчас '+queue.length+' Б.':
        'epoll_wait вернул сокет с признаком EPOLLIN.'));
    }else if(resume){
      trace.push(snapshot('свой ход','Берём сокет из своей очереди. Новое событие ядра для этого не нужно.'));
    }else{
      trace.push(snapshot('пауза','В этом расписании нового уведомления нет. В сокете остались данные, обработчик спит.'));
      return trace;
    }
    const chunk=queue.slice(0,limit);
    queue=queue.slice(limit);
    received+=chunk;
    trace.push(snapshot('чтение','Получено '+chunk+'. '+(resume?'Планируем ещё одну попытку в цикле.':'Снова запрашиваем события у ядра.')));
  }while(queue);
  trace.push(resume?snapshot('EAGAIN','Попытка без ожидания вернула EAGAIN. Можно ждать новое событие.'):
    snapshot('пауза','В сокете больше нет данных. Ждём следующее событие.'));
  return trace;
}

export type ReadOutcome='short'|'eof'|'error';
export function completionTrace(reverse:boolean,outcome:ReadOutcome){
  const first={id:17,result:'4'},second={id:42,result:outcome==='short'?'2':outcome==='eof'?'0':'−EIO'};
  const order=reverse?[second,first]:[first,second];
  const results:Record<number,string>={};
  const pending=[first.id,second.id];
  const cq:typeof order=[];
  function snapshot(message:string,id?:number){
    return {message,id,cq:[...cq],pending:[...pending],results:{...results}};
  }
  const trace=[snapshot('В очередь подачи помещены запросы 17 и 42. Каждому выделен свой буфер на 4 Б.')];
  trace.push(snapshot('Ядро приняло оба запроса. Пока нельзя использовать их буферы.'));
  for(const entry of order){
    cq.push(entry);
    trace.push(snapshot('Ядро записало результат с меткой '+entry.id+'. Обработчик ещё не прочитал его.',entry.id));
  }
  while(cq.length){
    const {id,result}=cq.shift()!;
    pending.splice(pending.indexOf(id),1);
    results[id]=result;
    const meaning=result==='−EIO'?'Ошибка ввода-вывода. Данные не выдаём.':
      result==='0'?'Достигнут конец файла.':result==='2'?'Используем только первые 2 Б. Успех частичный.':'Используем все 4 Б.';
    trace.push(snapshot('Нашли запрос '+id+' по метке. '+meaning,id));
  }
  return trace;
}

export type FutureMode='later'|'early'|'failure';
export function futureTrace(mode:FutureMode,initial:number){
  if(!Number.isInteger(initial)||initial<0||initial>8) throw new RangeError('Начальная сумма от 0 до 8');
  let future='ожидание',task='исполняется',line=1,total=initial;
  function snapshot(message:string){
    return {future,task,line,total,message};
  }
  const trace=[snapshot('Сохраняем начальную сумму. Получение следующего числа уже запущено.')];
  line=2;
  if(mode==='early'){
    future='значение 3';
    trace.push(snapshot('Результат готов к моменту проверки. Здесь модель сразу продолжает вычисление.'));
  }else{
    task='приостановлена';
    trace.push(snapshot('Результата нет. Сохраняем сумму и место продолжения, возвращаем управление диспетчеру.'));
    trace.push(snapshot('Диспетчер обрабатывает другое событие. Сумма первой задачи не меняется.'));
    future=mode==='failure'?'ошибка':'значение 3';
    task='в очереди';
    trace.push(snapshot('Результат известен. Продолжение поставлено в очередь, но пока не исполняется.'));
  }
  if(mode==='failure'){
    line=4;
    task='отказ';
    trace.push(snapshot('Ожидание закончилось ошибкой. Переходим к обработке отказа без сложения.'));
  }else{
    line=3;
    task='завершена';
    total+=3;
    trace.push(snapshot('Значение получено. Прибавляем 3 ровно один раз и возвращаем сумму.'));
  }
  return trace;
}
export type CancelMode='won'|'late'|'busy';
export function cancelTrace(mode:CancelMode,originalFirst:boolean){
  let read='в работе',cancel='—',expired=false,released=false;
  function snapshot(active:number,message:string){
    return {read,cancel,expired,released,active,message};
  }
  const trace=[snapshot(17,'Принят однократный запрос 17. Его буфер принадлежит операции до завершения.')];
  expired=true;
  trace.push(snapshot(0,'Срок клиента истёк. Больше не выдаём ответ, но продолжаем следить за запросом 17.'));
  cancel='подана';
  trace.push(snapshot(91,'Запрос 91 просит отменить 17. Распознаём их результаты по разным меткам.'));
  for(const id of originalFirst?[17,91]:[91,17]){
    if(id===17){
      read=mode==='won'?'−ECANCELED':'2 Б';
      trace.push(snapshot(id,mode==='won'?'Само чтение завершилось отменой. Данных для обработки нет.':
        'Чтение успело получить два байта. По правилу службы поздний ответ не отправляем.'));
      released=true;
      trace.push(snapshot(0,'Результат 17 обработан. Других пользователей буфера нет, возвращаем его в пул.'));
    }else{
      cancel=mode==='won'?'0':mode==='late'?'−ENOENT':'−EALREADY';
      const reason=mode==='won'?'Запрос найден и отменён.':mode==='late'?'Цель не найдена. Здесь она уже завершилась.':
        'Чтение уже завершалось при попытке отмены.';
      trace.push(snapshot(id,reason+(released?' Буфер уже возвращён, второй раз его не освобождаем.':
        ' По нашему правилу нужно отдельно обработать результат 17.')));
    }
  }
  return trace;
}

export function pressureTrace(capacity:number,limit:number,period:number,cut:boolean){
  if(!Number.isInteger(capacity)||capacity<2||capacity>8||
     !Number.isInteger(limit)||limit<1||limit>4||
     !Number.isInteger(period)||period<1||period>3) throw new RangeError('Проверьте ёмкость, порцию и период');
  const source=cut?'ABCDEFGHIJK':'ABCDEFGHIJKL';
  let tick=0,cursor=0,reserved=0,pauses=0,queue='',consumed='',eof=false;
  function snapshot(action:string,message:string){
    return {tick,reserved,pauses,queue,consumed,eof,action,message,left:source.slice(cursor)};
  }
  const trace=[snapshot('старт','Каждая пара букв образует одну запись. Вход уже доступен, после последнего байта будет EOF.')];
  while(!eof||queue.length>=2){
    tick++;
    const served=tick%period===0&&queue.length>=2;
    if(served){
      const pair=queue.slice(0,2);
      consumed+=pair;
      queue=queue.slice(2);
      trace.push(snapshot('обработка','Получатель обработал '+pair+'. Освободилось 2 Б.'));
    }
    if(eof){
      if(!served) trace.push(snapshot('ожидание','Вход закончился. Ждём очередного хода получателя.'));
      continue;
    }
    reserved=Math.min(capacity-queue.length,limit);
    if(!reserved){
      pauses++;
      trace.push(snapshot('пауза','Очередь заполнена. Новый приём не заказываем, байты остаются у источника.'));
      continue;
    }
    trace.push(snapshot('запрос','Закрепляем за операцией '+reserved+' Б. Другой запрос не может занять это место.'));
    const chunk=source.slice(cursor,cursor+reserved);
    cursor+=chunk.length;
    queue+=chunk;
    reserved=0;
    eof=!chunk;
    trace.push(snapshot('завершение',eof?'Результат 0. Снимаем резерв и заканчиваем приём.':
      'Результат '+chunk.length+' Б. Добавляем '+chunk+' в очередь, снимаем резерв.'));
  }
  trace.push(queue?snapshot('обрыв','EOF внутри последней пары. Отклоняем одиночный байт '+queue+'. Полные записи сохранены.'):
    snapshot('готово','Все полные записи обработаны. Резерв и очередь пусты.'));
  return trace;
}
