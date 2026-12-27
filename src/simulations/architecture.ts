import {crashMatrix,type Commit} from './reliability';
import {percentile} from './performance';
import {packetTrace} from './security';

export type FinalReply='ok'|'reject'|'duplicate';
export function serviceWindow(deadline:number,slow:number,last:FinalReply){
  if(![deadline,slow].every(n=>Number.isInteger(n)&&n>=4&&n<=16)) throw new RangeError('От 4 до 16 мс');
  const times=[...Array.from({length:18},(_,i)=>4+i%3*2),slow,last==='ok'?5:2];
  const outcomes=times.map((ms,i)=>i===19&&last!=='ok'?last:ms<=deadline?'ok':'late');
  const good=outcomes.filter(s=>s==='ok').length;
  return {times,outcomes,good,p95:percentile(times,95).value,met:good>=19,unique:last!=='duplicate'};
}

// All requests reserve buffers together. Two workers, no replenishment before the deadline.
export function batchBudget(memory:number,cpu:number,deadline:number){
  if(!Number.isInteger(memory)||memory<8||memory>48||![cpu,deadline].every(n=>Number.isInteger(n)&&n>=0&&n<=20))
    throw new RangeError('Память от 8 до 48 KiB, время от 0 до 20 мс');
  const limits=[Math.floor((memory-8)/4),Math.floor(cpu/2),2*Math.floor(deadline/2)];
  const count=Math.min(...limits);
  return {limits,count,bytes:(8+4*count)*1024,spent:count*2,end:Math.ceil(count/2)*2};
}

export function envelopeTrace(bytes:Uint8Array,modern:boolean){
  const trace:{field:string;end:number;message:string;published:number}[]=[];
  function mark(field:string,end:number,message:string,published=0){
    trace.push({field,end,message,published});
    return trace;
  }
  if(bytes.length<3||bytes.length>17) return mark('Размер',0,'Нужно от 3 до 17 Б для начала проверки.');
  const [version,tag,length]=bytes;
  if(version!==1) return mark('Версия',1,'Неподдерживаемая версия оболочки.');
  mark('Версия',1,'Получатель понимает оболочку 1.');
  const next=3+length;
  if(length>4||next>bytes.length) return mark('Длина',3,'Нет места для поля или превышен лимит 4 Б.');
  mark('Длина',3,'За заголовком поле длиной '+length+' Б.');
  if(tag===0){
    if(length!==0) return mark('Поле',3,'При коде 0 данных поля быть не должно.');
    mark('Поле',next,'Дополнительного поля нет.');
  }else if(tag===3&&modern){
    if(length!==1) return mark('Поле',3,'Минута занимает один байт.');
    if(bytes[3]>=60) return mark('Поле',next,'Минута вне диапазона 0–59.');
    mark('Поле',next,'Прочитана минута · '+bytes[3]+'.');
  }else if(tag%2) return mark('Поле',3,'Неизвестное обязательное поле. Отказ.');
  else mark('Поле',next,'Пропускаем незнакомое необязательное поле.');
  const result=packetTrace(bytes.subarray(next)).at(-1)!;
  return mark('Пакет',next+result.read,result.ok?'Пакет проверен. Записано показаний · '+result.published+'.':result.message,result.published);
}
export function workerSchedule(shared:boolean,slots:number,first:number){
  if(!Number.isInteger(slots)||slots<1||slots>4||!Number.isInteger(first)||first<1||first>4)
    throw new RangeError('От 1 до 4 мест или миллисекунд');
  const free=[0,0],assigned=[0,0];
  const jobs=Array.from({length:6},(_,i)=>{
    const lane=shared?Number(free[1]<free[0]):Number(i>=4);
    if(shared?i>=2*slots:assigned[lane]>=slots) return {id:i+1,lane:-1,start:-1,end:-1};
    const start=free[lane];
    free[lane]+=i===0?first:1;
    assigned[lane]++;
    return {id:i+1,lane,start,end:free[lane]};
  });
  const end=Math.max(...free);
  const frames=Array.from({length:end+1},(_,time)=>({
    time,busy:free.map((_,lane)=>jobs.find(j=>j.lane===lane&&j.start<=time&&time<j.end)?.id),
    done:jobs.filter(j=>j.lane!==-1&&j.end<=time).length,waiting:jobs.filter(j=>j.start>time).length,
  }));
  return {jobs,frames,end,rejected:jobs.filter(j=>j.lane===-1).map(j=>j.id)};
}

export type Cut='before'|'between'|'after';
export function requestRecovery(order:Commit,cut:Cut){
  const cases=crashMatrix(order,1);
  // A single atomic commit has no interior cut. A stop before it leaves the old state.
  const row=cases[cut==='before'||cut==='between'&&order==='together'?0:cut==='between'?1:cases.length-2];
  const applied=row.reserved;
  const frame=(message:string,held:boolean,records:number,key:boolean,client:string)=>({message,held,records,key,client});
  return [
    frame('Станция отправляет операцию K. Пакет с одним показанием допустим.',false,0,false,'Ждёт'),
    frame('Обработчик занимает единственное место. Ключ K пока не найден.',true,0,false,'Ждёт'),
    frame(row.saved&&applied?'На носителе есть запись и результат для K.':row.saved?'На носителе только отметка успеха K.':
      applied?'На носителе только показание.':'Остановка до первой фиксации. На носителе пусто.',true,applied,row.saved,'Ждёт'),
    frame('Процесс остановлен. Ответ не отправлен. Новый процесс начинает со свободным местом.',false,applied,row.saved,'Нет ответа'),
    frame('После тайм-аута станция повторяет K. Обработчик снова занимает место.',true,applied,row.saved,'Повтор'),
    frame(row.saved?'По ключу найден прежний успех. Повторной записи нет.':'Ключ не найден. Записываем показание и результат для K.',true,row.after,true,'Повтор'),
    frame('Место освобождено. '+(row.valid?'Одно показание подтверждено.':row.after?'Обнаружен дубль.':'Подтверждена отсутствующая запись.'),false,row.after,true,'Успех'),
  ];
}

export function redesignTrial(count:number,duplicate:boolean){
  if(!Number.isInteger(count)||count<2||count>4) throw new RangeError('Нужно от двух до четырёх пар');
  const ids=Array.from({length:count},(_,i)=>duplicate&&i===count-1?1:i+1);
  const flags=Array<boolean>(4).fill(false);
  let comparisons=0,lookups=0;
  const repeated=ids.some((id,i)=>ids.slice(0,i).some(old=>{comparisons++;return old===id;}));
  const seen=ids.some(id=>{
    lookups++;
    const exists=flags[id-1];
    flags[id-1]=true;
    return exists;
  });
  const fixed=3+count;
  function profile(setup:number,scan:number,reject:boolean){
    return {fixed,setup,scan,total:fixed+setup+scan,accepted:!reject};
  }
  return {ids,pairs:profile(0,comparisons*2,repeated),table:profile(flags.length,lookups,seen)};
}
