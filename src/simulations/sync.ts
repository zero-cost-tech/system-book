type Owner='A'|'B'|null;

export function mutexTrace(amount:number,split:boolean){
  if(!Number.isInteger(amount)||amount<1||amount>6) throw new RangeError('Можно перенести от 1 до 6 единиц');
  let free=6,used=2,owner:Owner=null,waiting=false;
  let observed:number|null=null;
  function snapshot(message:string){
    return {free,used,owner,waiting,observed,message};
  }
  const trace=[snapshot('Всего восемь мест. A резервирует часть, B проверяет сумму.')];
  function inspect(){
    owner='B';
    waiting=false;
    trace.push(snapshot('B захватил мьютекс. Теперь он может проверить оба поля.'));
    observed=free+used;
    trace.push(snapshot('B прочитал сумму '+observed+'. '+(observed===8?'Инвариант соблюдён.':'Обнаружено промежуточное состояние.')));
    owner=null;
    trace.push(snapshot('B освободил мьютекс. Прочитанный результат остался у B.'));
  }
  owner='A';
  trace.push(snapshot('A захватил мьютекс и проверил наличие свободных мест.'));
  free-=amount;
  trace.push(snapshot('A уменьшил свободный остаток. Вторая часть изменения ещё впереди.'));
  if(split){
    owner=null;
    trace.push(snapshot('A освободил мьютекс до восстановления суммы. Другой поток может войти.'));
    inspect();
    owner='A';
    trace.push(snapshot('A снова захватил мьютекс для второй части.'));
  }else{
    waiting=true;
    trace.push(snapshot('B пытается войти и ждёт. A остаётся владельцем.'));
  }
  used+=amount;
  trace.push(snapshot('A увеличил число занятых мест. Сумма снова равна восьми.'));
  owner=null;
  trace.push(snapshot('A завершил операцию и освободил мьютекс.'));
  if(waiting) inspect();
  return trace;
}

export type ReturnMode='once'|'lost'|'twice';
export function semaphoreTrace(capacity:number,mode:ReturnMode){
  if(!Number.isInteger(capacity)||capacity<1||capacity>3) throw new RangeError('От одного до трёх разрешений');
  let free=capacity;
  const inside:string[]=[],waiting:string[]=[];
  function snapshot(message:string){
    return {inside:inside.slice(),waiting:waiting.slice(),free,message};
  }
  const trace=[snapshot('Доступных разрешений столько же, сколько мест в пуле.')];
  function enter(name:string){
    if(free){
      free--;
      inside.push(name);
      trace.push(snapshot(name+' получил разрешение и вошёл.'));
    }else{
      waiting.push(name);
      trace.push(snapshot(name+' ждёт. Свободных разрешений нет.'));
    }
  }
  function post(){
    const next=waiting.shift();
    if(next){
      inside.push(next);
      trace.push(snapshot('Возврат и следующий успешный захват объединены. Разрешение получил '+next+'.'));
    }else{
      free++;
      trace.push(snapshot('Ждущих нет. Счётчик разрешений увеличился.'));
    }
  }
  for(const name of 'ABCD') enter(name);
  inside.shift();
  if(mode==='lost') trace.push(snapshot('A вышел, но пропустил возврат. Одно разрешение потеряно.'));
  else post();
  if(mode==='twice') post();
  enter('E');
  return trace;
}

export function rwTrace(late:number,bypass:boolean){
  if(!Number.isInteger(late)||late<1||late>3) throw new RangeError('От одного до трёх новых читателей');
  const readers:string[]=[],queue:string[]=[];
  let writer=false;
  function snapshot(message:string){
    return {readers:readers.slice(),queue:queue.slice(),writer,message};
  }
  const trace=[snapshot('Общий объект свободен. A запрашивает чтение первым.')];
  readers.push('A');
  trace.push(snapshot('A получил доступ для чтения.'));
  queue.push('W');
  trace.push(snapshot('W хочет изменить объект. Пока читает A, писатель ждёт.'));
  for(const name of 'BCD'.slice(0,late)){
    if(bypass) readers.push(name);
    else queue.push(name);
    trace.push(snapshot(name+(bypass?' присоединился к A, обойдя ожидающего W.':' ждёт за писателем W.')));
  }
  function releaseReaders(){
    while(readers.length){
      const name=readers.shift();
      trace.push(snapshot(name+' завершил чтение.'+(readers.length?' Другие читатели остались.':' Больше никто не читает.')));
    }
  }
  releaseReaders();
  queue.shift();
  writer=true;
  trace.push(snapshot('W получил исключительный доступ. Читателей нет.'));
  writer=false;
  trace.push(snapshot('W закончил запись и освободил объект.'));
  if(queue.length){
    readers.push(...queue.splice(0));
    trace.push(snapshot('Ждавшие читатели получили совместный доступ.'));
    releaseReaders();
  }
  return trace;
}
export type Wake='normal'|'overtake'|'spurious'|'early';
type Consumer='new'|'inside'|'waiting'|'awake'|'done'|'invalid';

export function conditionTrace(scenario:Wake,loop:boolean){
  let owner:Owner|'P'=null,consumer:Consumer='new',items=0,checks=0;
  let received:Owner=null;
  function snapshot(message:string){
    return {owner,consumer,items,checks,received,message};
  }
  const trace=[snapshot('Очередь пуста. Потребитель A хочет получить один элемент.')];
  function produce(){
    owner='P';
    items=1;
    trace.push(snapshot('Под мьютексом P положил элемент в очередь.'));
    if(consumer==='waiting'){
      consumer='awake';
      trace.push(snapshot('P послал уведомление. A может бороться за мьютекс, которым пока владеет P.'));
    }else trace.push(snapshot('P послал уведомление. Ждущих пока нет, уведомление не сохраняется.'));
    owner=null;
    trace.push(snapshot('P освободил мьютекс.'));
  }
  function wait(){
    consumer='waiting';
    owner=null;
    trace.push(snapshot('Пусто. A начинает ожидание и освобождает мьютекс одним действием.'));
  }
  if(scenario==='early') produce();
  owner='A';
  consumer='inside';
  checks++;
  trace.push(snapshot('A захватил мьютекс и проверил длину очереди. Элементов — '+items+'.'));
  if(!items){
    wait();
    if(scenario==='spurious'){
      consumer='awake';
      trace.push(snapshot('Ложное пробуждение A. В очередь ничего не добавляли.'));
    }else produce();
    if(scenario==='overtake'){
      owner='B';
      received='B';
      items=0;
      trace.push(snapshot('B первым захватил мьютекс и забрал единственный элемент.'));
      owner=null;
      trace.push(snapshot('B освободил мьютекс.'));
    }
    owner='A';
    consumer='inside';
    trace.push(snapshot('A снова владеет мьютексом. Ожидание вернуло управление.'));
    if(loop){
      checks++;
      trace.push(snapshot('A снова проверил очередь. Элементов — '+items+'.'));
      if(!items){
        wait();
        return trace;
      }
    }
  }
  if(items){
    received='A';
    items=0;
    owner=null;
    consumer='done';
    trace.push(snapshot('A забрал элемент и освободил мьютекс.'));
  }else{
    consumer='invalid';
    trace.push(snapshot('Ошибка. A попытался извлечь элемент из пустой очереди. Модель остановлена до извлечения.'));
  }
  return trace;
}

export function barrierTrace(duration:number,missing:boolean){
  if(!Number.isInteger(duration)||duration<1||duration>4) throw new RangeError('Работа C от 1 до 4 интервалов');
  const trace=[];
  let time=0;
  for(const phase of [1,2]){
    const work=phase===1?[1,2,duration]:[3,1,missing?null:2];
    const end=Math.max(...work.map(n=>n??0));
    for(let t=0;t<=end;t++){
      const left=work.map(n=>n===null?null:Math.max(0,n-t));
      const arrived=left.filter(n=>n===0).length;
      const passed=arrived===3;
      const stuck=t===end && !passed;
      const message=stuck?'C не участвует. Для выхода не хватает одного прибытия.':
        passed?'Пришли все трое. Проход открыт для всей группы.':
        t===0?'Начало фазы. Счётчик прибытий обнулён.':'Закончившие свою часть ждут остальных.';
      trace.push({phase,time:time+t,left,arrived,passed,stuck,message});
    }
    time+=end;
  }
  return trace;
}
type Worker=NonNullable<Owner>;
type Lock='X'|'Y';

export function lockTrace(ordered:boolean,first:Worker){
  const owners:Record<Lock,Owner>={X:null,Y:null};
  const wants:Record<Worker,Lock|null>={A:null,B:null};
  let completed=0;
  function snapshot(message:string){
    const waitingFor=(w:Worker)=>wants[w]?owners[wants[w]]:null;
    const a=waitingFor('A'),b=waitingFor('B');
    return {owners:{...owners},wants:{...wants},a,b,cycle:a==='B'&&b==='A',completed,message};
  }
  const trace=[snapshot('Обоим нужны X и Y. Каждый начнёт с запроса первого мьютекса.')];
  function take(w:Worker,lock:Lock){
    const owner=owners[lock];
    if(owner) wants[w]=lock;
    else{
      owners[lock]=w;
      wants[w]=null;
    }
    trace.push(snapshot(owner?w+' ждёт '+lock+'. Владелец — '+owner+'.':w+' захватил '+lock+'.'));
  }
  function finish(w:Worker){
    completed++;
    owners.Y=null;
    owners.X=null;
    trace.push(snapshot(w+' закончил работу и освободил Y, затем X.'));
  }
  const second=first==='A'?'B':'A';
  const start=(w:Worker)=>ordered||w==='A'?'X':'Y';
  take(first,start(first));
  take(second,start(second));
  take(first,start(first)==='X'?'Y':'X');
  if(ordered){
    finish(first);
    take(second,'X');
    take(second,'Y');
    finish(second);
  }else take(second,start(first));
  return trace;
}

export type Pattern='blocked'|'retry'|'bypass';

export function progressTrace(pattern:Pattern,rounds:number,interrupt:boolean){
  if(!Number.isInteger(rounds)||rounds<1||rounds>6) throw new RangeError('От 1 до 6 раундов');
  let steps=0,target=0,others=0;
  const snapshot=(round:number,message:string)=>({round,steps,target,others,message});
  const trace=[snapshot(0,pattern==='blocked'?'A ждёт B, B ждёт A. Оба спят.':
    pattern==='retry'?'A и B берут мьютексы в разном порядке. Второй пробуют захватить без ожидания.':
    'Писатель W ждёт. Внутри один читатель. Новые читатели могут его сменять.')];
  for(let round=1;round<=rounds;round++){
    if(pattern==='blocked'){
      trace.push(snapshot(round,'Оба ждут. Никто не может дойти до освобождения мьютекса.'));
    }else if(pattern==='retry'){
      if(interrupt && round===rounds){
        steps+=3;
        target++;
        trace.push(snapshot(round,'B отложил попытку. A взял X, затем Y и завершил операцию с освобождением обоих.'));
      }else{
        steps+=6;
        trace.push(snapshot(round,'A взял X, B взял Y. Оба неудачно попробовали взять второй. Каждый отпустил свой мьютекс.'));
      }
    }else{
      others++;
      if(interrupt && round===rounds){
        steps+=3;
        target++;
        trace.push(snapshot(round,'Нового читателя нет. Последний вышел. W вошёл, выполнил запись и вышел.'));
      }else{
        steps+=2;
        trace.push(snapshot(round,'Новый читатель вошёл. Предыдущий закончил и вышел. W всё ещё ждёт.'));
      }
    }
  }
  return trace;
}

export function inversionTrace(medium:number,inherit:boolean,low=2){
  if(!Number.isInteger(medium)||medium<0||medium>5||!Number.isInteger(low)||low<1||low>3) throw new RangeError('Неверные длительности L или M');
  let l=low,m=medium,h=1,wait=0;
  const snapshot=(ran:'L'|'M'|'H'|null,message:string)=>({
    ran,l,m,h,wait,boosted:inherit&&l>0,owner:l?'L':h?'H':null,message,
  });
  const trace=[snapshot(null,'L владеет мьютексом. H уже запросил его и ждёт. Потоку M мьютекс не требуется.')];
  while(l||m||h){
    if(l) wait++;
    if(l && (inherit||!m)){
      l--;
      trace.push(snapshot('L',l?'L продолжает критическую секцию.':'L освободил мьютекс. H сразу захватил его, ожидание окончено.'));
    }else if(h&&!l){
      h--;
      trace.push(snapshot('H','H закончил операцию и освободил мьютекс.'));
    }else{
      m--;
      trace.push(snapshot('M',l?'M вытесняет готового владельца L. H продолжает ждать.':'M выполняет независимую работу.'));
    }
  }
  return trace;
}
