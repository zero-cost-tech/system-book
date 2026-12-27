export function observationTrace(flagFirst:boolean,late:boolean){
  let data=0x00ff,flag=0,visibleData=data,visibleFlag=flag;
  let readData:number|null=null,readFlag:number|null=null;
  function snapshot(message:string){
    return {data,flag,visibleData,visibleFlag,readData,readFlag,message};
  }
  const trace=[snapshot('До начала работы оба потока видят исходные значения.')];
  function deliver(isFlag:boolean){
    if(isFlag) visibleFlag=flag;
    else visibleData=data;
    trace.push(snapshot('Для B теперь видна новая запись '+(isFlag?'F.':'D.')));
  }
  data=0xff00;
  trace.push(snapshot('A записал в D новое слово целиком. Для B оно ещё не видно.'));
  flag=1;
  trace.push(snapshot('A записал единицу в F. Обе записи сделаны, B пока видит прежние значения.'));
  deliver(flagFirst);
  readFlag=visibleFlag;
  trace.push(snapshot('B прочитал F и запомнил '+readFlag+'.'));
  if(late) deliver(!flagFirst);
  readData=visibleData;
  trace.push(snapshot('B прочитал D. Он получил '+(readData===data?'новое':'старое')+' слово целиком.'));
  if(!late) deliver(!flagFirst);
  trace.push(snapshot('Обе записи видны B. Уже прочитанная пара остаётся прежней.'));
  return trace;
}

export function happensBeforeTrace(left:boolean,right:boolean){
  const events=['A пишет D','A отпускает M',left?'B берёт M':'B берёт X','B отпускает N',right?'C берёт N':'C берёт Y','C читает D'];
  const edges=[true,left,true,right,true];
  let reached=true;
  return events.map((event,index)=>{
    const linked=!index||edges[index-1];
    reached=reached&&linked;
    const message=!index?'Начало пути от записи D.':
      !linked?'Мьютексы разные. Между этими событиями нет ребра синхронизации.':
      !reached?'Ребро есть, но путь от записи D уже прерван.':
      index%2?'Следующее действие того же потока продолжает путь.':'Успешный захват после освобождения того же мьютекса продолжает путь.';
    return {event,linked,reached,message};
  });
}

export const counterValues=[0,4,1,7] as const;

export function relaxedPair(first:number,second:number,linked:boolean){
  for(const index of [first,second]){
    if(!Number.isInteger(index)||index<0||index>=counterValues.length) throw new RangeError('Требуется номер записи от 0 до 3');
  }
  const earliest=Math.max(first,linked?2:0);
  const allowed=second>=earliest;
  const message=allowed?'Источник второго чтения не раньше всех обязательных записей.':
    second<first?'Второе чтение не может вернуться к записи до источника первого.':
    'Запись № 2 предшествует второму чтению по happens-before. Более ранняя версия исключена.';
  return {earliest,allowed,message};
}
export type FlagSource='initial'|'sender'|'other';

export function publication(source:FlagSource,release:boolean,acquire:boolean,atomicData:boolean){
  const synchronized=source==='sender' && release && acquire;
  const read=source!=='initial';
  const race=read&&!synchronized&&!atomicData;
  const result=!read?'D не читается':synchronized?'D = 42':race?'Гонка данных':'D = 0 или 42';
  const reason=!read?'B прочитал исходный ноль и не вошёл в ветвь чтения.':
    source==='other'?'Единица от C не передаёт запись данных A.':
    !release?'Запись A во флаг ослабленная.':
    !acquire?'Чтение флага ослабленное.':
    'Чтение с acquire получило значение от записи A с release. Есть путь от записи D к чтению D.';
  return {synchronized,read,race,result,reason};
}

type Actor='A'|'B';
type Action='issue'|'drain'|'fence'|'load';

// One store per participant, and each load addresses only the other participant's location.
function localOrders(fenced:boolean):Action[][]{
  return fenced?[['issue','drain','fence','load']]:[
    ['issue','load','drain'],['issue','drain','load'],
  ];
}

interface Core { pending:boolean; shared:number; read:number|null }
const core=():Core=>({pending:false,shared:0,read:null});
interface BufferFrame { A:Core; B:Core; message:string }

function execute(frame:BufferFrame,actor:Actor,action:Action):BufferFrame{
  const next={A:{...frame.A},B:{...frame.B},message:''};
  const own=next[actor],other=actor==='A'?'B':'A';
  const address=actor==='A'?'X':'Y';
  switch(action){
    case 'issue':
      own.pending=true;
      next.message=actor+' поместил запись '+address+' = 1 в свой буфер.';
      break;
    case 'drain':
      own.pending=false;
      own.shared=1;
      next.message='Запись '+address+' вышла из буфера '+actor+' и видна обоим.';
      break;
    case 'fence':
      next.message=actor+' завершил MFENCE. Буфер пуст, можно перейти к чтению.';
      break;
    case 'load':
      own.read=next[other].shared;
      next.message=actor+' прочитал '+(actor==='A'?'Y':'X')+' и получил '+own.read+'.';
  }
  return next;
}

export function storeTraces(fenceA:boolean,fenceB:boolean){
  const results=new Map<string,BufferFrame[]>();
  function merge(a:Action[],b:Action[],trace:BufferFrame[]){
    const s=trace[trace.length-1];
    if(!a.length&&!b.length){
      const pair=''+s.A.read+s.B.read;
      if(!results.has(pair)) results.set(pair,trace);
      return;
    }
    if(a.length) merge(a.slice(1),b,[...trace,execute(s,'A',a[0])]);
    if(b.length) merge(a,b.slice(1),[...trace,execute(s,'B',b[0])]);
  }
  for(const a of localOrders(fenceA)) for(const b of localOrders(fenceB)){
    merge(a,b,[{A:core(),B:core(),message:'Обе ячейки равны 0. Буферы пусты, чтений ещё не было.'}]);
  }
  return results;
}
export function casTrace(increment:number,recompute:boolean){
  if(!Number.isInteger(increment)||increment<0||increment>4) throw new RangeError('Конкурирующее изменение от 0 до 4');
  let shared=5,expected=shared,desired=expected+2,attempts=0;
  let success:boolean|null=null;
  function snapshot(message:string){
    return {shared,expected,desired,attempts,success,message};
  }
  const trace=[snapshot('A прочитал 5 и подготовил прибавление двух. Общая ячейка ещё не изменилась.')];
  function attempt(){
    attempts++;
    success=shared===expected;
    if(success) shared=desired;
    else expected=shared;
    trace.push(snapshot(!success?'Несовпадение. Ячейка не изменилась. Теперь A ожидает прочитанное значение.':
      shared===7+increment?'Сравнение успешно. В ячейке нужная сумма.':
      'Сравнение успешно, но записано 7 вместо '+(7+increment)+'. Вклад B потерян.'));
    return success;
  }
  if(increment){
    shared+=increment;
    trace.push(snapshot('B одним действием прибавил '+increment+'. Значение для записи у A пока прежнее.'));
  }
  if(!attempt()){
    if(recompute) desired=expected+2;
    trace.push(snapshot(recompute?'A пересчитал новое значение от нового значения.':'A оставил прежнее значение для записи, хотя основание изменилось.'));
    attempt();
  }
  return trace;
}

export function abaTrace(changes:number,bits:number){
  if(![0,2,4].includes(changes)||![0,1,2].includes(bits)) throw new RangeError('Недопустимый сценарий замены');
  let id=7,tag=0;
  function replace(next:number){
    id=next;
    tag=(tag+1)%(2**bits);
  }
  function snapshot(instance:number,accepted:boolean|null,message:string){
    return {instance,id,tag,accepted,message};
  }
  const trace=[snapshot(0,null,'A запомнил номер 7 и начальную метку, если она есть. Нужно отменить только эту заявку.')];
  for(let i=1;i<=changes;i++){
    replace(i%2?9:7);
    trace.push(snapshot(i,null,'В очереди другая заявка. Номер для сравнения — '+id+'.'));
  }
  const accepted=id===7&&tag===0;
  if(accepted) replace(0);
  trace.push(snapshot(changes,accepted,!accepted?'Метка изменилась. CAS отказал, новая заявка осталась.':
    changes?'Сравнение прошло. Ошибка протокола — отменена чужая заявка.':'Сравнение прошло. Отменена исходная заявка.'));
  return trace;
}

type Writer='A'|'B';
export function sharingTrace(offset:number,alternate:boolean){
  if(!Number.isInteger(offset)||offset<0||offset>28||offset%4!==0) throw new RangeError('Смещение от 0 до 28 Б с шагом 4 Б');
  const owners:(Writer|null)[]=[null,null];
  const cells=Array<number>(8).fill(0);
  let transfers=0,firsts=0;
  function snapshot(writer:Writer|null,line:number|null,message:string){
    return {writer,line,owners:[...owners],cells:[...cells],transfers,firsts,message};
  }
  const trace=[snapshot(null,null,'Обе строки ещё не закреплены за ядрами. Счётчики нулевые.')];
  for(let i=0;i<8;i++){
    const writer:Writer=(alternate?i%2:i>=4)?'B':'A';
    const address=writer==='A'?0:offset;
    const line=Math.floor(address/16);
    const previous=owners[line];
    if(!previous) firsts++;
    else if(previous!==writer) transfers++;
    owners[line]=writer;
    cells[address/4]++;
    const action=!previous?'первое получение права':previous===writer?'право уже у ядра':'передача права от '+previous;
    trace.push(snapshot(writer,line,writer+' прибавляет 1 по смещению '+address+' Б. Строка '+line+', '+action+'.'));
  }
  return trace;
}
