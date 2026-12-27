export type ProgressMode='cas'|'fetch'|'blocked';

export function progressTrace(mode:ProgressMode,rounds:number){
  if(!Number.isInteger(rounds)||rounds<1||rounds>5) throw new RangeError('От одного до пяти раундов');
  let a=0,b=0,steps=0,expected:number|null=null;
  function frame(actor:string,message:string){
    return {actor,message,a,b,steps,expected,value:a+b};
  }
  const trace=[frame('—',mode==='blocked'?'Б захватил мьютекс и остановлен.':'У каждого потока есть работа.')];
  for(let i=0;i<rounds;i++){
    if(mode==='blocked'){
      steps++;
      trace.push(frame('А','А проверяет мьютекс. Владелец не сделал ни шага.'));
      continue;
    }
    if(mode==='cas'){
      expected=a+b;
      steps++;
      trace.push(frame('А','А читает счётчик и готовит прибавление единицы.'));
    }
    b++;
    trace.push(frame('Б','Б прибавляет единицу атомарно и завершает свою операцию.'));
    steps++;
    if(mode==='fetch'){
      a++;
      trace.push(frame('А','А одним атомарным шагом прибавляет единицу и завершает операцию.'));
    }else{
      trace.push(frame('А','CAS не прошёл. В счётчике уже '+(a+b)+', ожидалось '+expected+'. А повторит чтение.'));
    }
  }
  return trace;
}

export type Interference='none'|'pop'|'reuse';
export function stackTrace(other:Interference,tagged:boolean){
  let stack='ABC',version=0,expected='A',saved=0,next='B',corrupt=false;
  function frame(message:string,success:boolean|null=null){
    return {message,stack,version,expected,saved,next,success,corrupt};
  }
  const trace=[frame('Поток 1 прочитал вершину A и следующую ссылку B.')];
  if(other!=='none'){
    stack=stack.slice(1);
    version++;
    trace.push(frame('Поток 2 снял A. На вершине B.'));
    if(other==='reuse'){
      stack=stack.slice(1);
      version++;
      trace.push(frame('Поток 2 снял B. Узел B остаётся у него.'));
      stack='A'+stack;
      version++;
      trace.push(frame('Поток 2 вернул A. Теперь A ведёт к C, а не к B.'));
    }
  }
  const success=stack[0]===expected&&(!tagged||version===saved);
  if(success){
    corrupt=stack[1]!==next;
    stack=corrupt?'BC':stack.slice(1);
    version++;
    trace.push(frame(corrupt?'Сравнение прошло. Старая ссылка вернула в стек уже выданный B.':'Сняли A. Вершина сместилась на B.',true));
  }else{
    trace.push(frame('Сравнение не прошло. Стек не изменился.',false));
    expected=stack[0];
    saved=version;
    next=stack[1];
    trace.push(frame('Поток 1 заново читает вершину, её метку и следующую ссылку.'));
    stack=stack.slice(1);
    version++;
    trace.push(frame('Других изменений нет. Повторный CAS снимает '+expected+'.',true));
  }
  return trace;
}

export type Helper='owner'|'consumer'|'producer';
export function queueTrace(helper:Helper){
  let nodes='S',head=0,tail=0,removed='';
  function frame(message:string){
    return {nodes,head,tail,removed,items:nodes.slice(head+1),message};
  }
  const trace=[frame('Голова и хвост указывают на фиктивный узел S.')];
  nodes+='A';
  trace.push(frame('Первый поток связал S с A и остановился до сдвига хвоста. A уже в очереди.'));
  tail++;
  trace.push(frame(helper==='owner'?'Первый поток сам сдвинул хвост на A.':
    'Другой поток увидел следующую ссылку у S и помог сдвинуть хвост на A.'));
  if(helper==='producer'){
    nodes+='B';
    trace.push(frame('Второй отправитель связал A с B. Оба значения доступны по порядку.'));
    tail++;
    trace.push(frame('Второй отправитель переместил хвост с A на B.'));
  }
  function take(){
    head++;
    removed=nodes[head];
    trace.push(frame('Получатель сдвинул голову на A и забрал значение A. Теперь A — фиктивный узел.'));
  }
  if(helper==='consumer') take();
  if(helper!=='owner') trace.push(frame('Первый поток ожидал хвост S. Его CAS не прошёл. Вставка A уже состоялась.'));
  if(helper!=='consumer') take();
  return trace;
}
export type Removal='before'|'during'|'after';
export function hazardTrace(when:Removal,verify:boolean){
  let head='A',guard=false,freed=false,read=false,invalid=false,restart=false;
  function frame(message:string){return {head,guard,freed,read,invalid,restart,message};}
  const trace=[frame('Прочитали имя A из головы. Поля узла ещё не трогали.')];
  function remove(){
    head='B';
    trace.push(frame('Писатель исключил A и отложил его освобождение.'));
    freed=!guard;
    trace.push(frame(guard?'Проверка видит метку A. Узел оставляем в памяти.':'Метки нет. Память A освобождена.'));
  }
  if(when==='before') remove();
  guard=true;
  trace.push(frame('Читатель пометил имя A. Оживить уже освобождённый узел метка не может.'));
  if(when==='during') remove();
  restart=verify&&head!=='A';
  trace.push(frame(!verify?'Повторная проверка пропущена.':restart?
    'Голова уже B. Отказываемся от чтения A и начнём заново.':'Голова по-прежнему A. Защита установлена.'));
  if(when==='after') remove();
  if(!restart){
    invalid=freed;
    read=!invalid;
    trace.push(frame(invalid?'Остановлено до обращения к освобождённому A.':'Прочитали поле живого A под защитой.'));
  }
  if(!invalid){
    guard=false;
    trace.push(frame('Снимаем метку. Читатель больше не обращается к A.'));
    if(!freed){
      freed=true;
      trace.push(frame('Новая проверка не нашла защиты. Теперь A можно освободить.'));
    }
  }
  return trace;
}

export function epochTrace(heldRounds:number){
  if(!Number.isInteger(heldRounds)||heldRounds<0||heldRounds>5) throw new RangeError('От 0 до 5 раундов чтения');
  let epoch=0;
  let pending:number[]=[];
  function frame(round:number,active:boolean,message:string){
    return {round,active,epoch,pending:[...pending],freed:round-pending.length,message};
  }
  const trace=[frame(0,true,'Читатель объявил эпоху 0. Удалённых узлов пока нет.')];
  for(let round=1;round<=5;round++){
    const active=round<=heldRounds;
    const before=epoch;
    pending.push(epoch);
    if(!active||epoch===0) epoch++;
    const count=pending.length;
    pending=pending.filter(retired=>retired+2>epoch);
    trace.push(frame(round,active,'Снят узел в эпохе '+before+'. '+(epoch===before?
      'Читатель остался в эпохе 0. Переход запрещён.':
      'Переход в эпоху '+epoch+'. Освобождено на шаге · '+(count-pending.length)+'.')));
  }
  return trace;
}

export type Arrival=1|3|5;
export function rcuTrace(firstExit:number,arrival:Arrival,early:boolean){
  if(!Number.isInteger(firstExit)||firstExit<5||firstExit>9) throw new RangeError('Выход первого читателя в такт 5–9');
  const end=Math.max(firstExit,arrival<4?8:4);
  return Array.from({length:10},(_,time)=>{
    const published=time>=2?'B':'A';
    const first=time<firstExit?'A':'—';
    const second=time>=arrival&&time<8?(arrival<2?'A':'B'):'—';
    const wait=time<4?[]:[...(first==='A'?[1]:[]),...(second!=='—'&&arrival<4?[2]:[])];
    const freed=time>=(early?2:end);
    const unsafe=freed&&(first==='A'||second==='A');
    const events=[];
    if(!time) events.push('Первый читатель взял A.');
    if(time===arrival) events.push('Второй читатель взял '+second+'.');
    if(time===2) events.push('Опубликована новая версия B.');
    if(time===4) events.push('Начали ждать завершения уже идущих чтений.');
    if(time===firstExit) events.push('Первый читатель вышел.');
    if(time===8) events.push('Второй читатель вышел.');
    if(time===end) events.push('Все нужные чтения завершены.');
    if(time===(early?2:end)) events.push('Память A возвращена.');
    return {time,published,first,second,wait,freed,unsafe,end,message:events.join(' ')||'Состояние не изменилось.'};
  });
}
