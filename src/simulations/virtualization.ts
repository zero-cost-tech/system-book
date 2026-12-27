import {covers} from './layout';
import {walk,type Space} from './paging';

export type GuestRequest='compute'|'pid'|'device';
export const executors={app:'Приложение гостя',guest:'Ядро гостя',kvm:'KVM в ядре хоста',monitor:'Модель устройства на хосте'};
export function guestTrace(request:GuestRequest,inKernel:boolean){
  let exits=0,returns=0;
  function frame(actor:keyof typeof executors,message:string,done=false){
    return {actor,message,exits,returns,done};
  }
  const trace=[frame('app','Виртуальный процессор уже выполняет программу гостя.')];
  if(request==='compute'){
    trace.push(frame('app','Прибавили 1 к 6 в регистре. Получили 7.',true));
    return trace;
  }
  trace.push(frame('guest','Системный вызов передал управление ядру гостя.'));
  if(request==='pid'){
    trace.push(frame('guest','Ядро прочитало номер процесса из своих структур.'));
  }else{
    trace.push(frame('guest','Драйвер читает регистр виртуального устройства по адресу памяти.'));
    exits++;
    trace.push(frame('kvm','Перехват обращения. Выполнение гостя приостановлено.'));
    if(inKernel) trace.push(frame('kvm','Выбранное устройство обслуживается в ядре хоста.'));
    else{
      returns++;
      trace.push(frame('monitor','KVM_RUN вернулся с KVM_EXIT_MMIO. Модель подготовила байт состояния.'));
      trace.push(frame('kvm','Повторный вход через KVM_RUN завершает операцию чтения.'));
    }
    trace.push(frame('guest','Продолжаем драйвер с полученным байтом.'));
  }
  trace.push(frame('app','Возврат из вызова к программе гостя.',true));
  return trace;
}

export const machineFrames=[4,5,0,null,3,7,1,6] as const;
export function nestedTrace(space:Space,address:number,warm:boolean){
  const guest=walk(space,address);
  const target=guest.frame===null?null:machineFrames[guest.frame];
  const hit=warm&&target!==null;
  function frame(message:string,gpa:number|null,hpa:number|null,stage:'start'|'guest'|'host'|'hit'){
    return {page:guest.page,offset:guest.offset,gpa,hpa,stage,message};
  }
  const trace=[frame('Разделяем адрес на номер страницы и смещение.',null,null,'start')];
  if(guest.physical===null){
    trace.push(frame('Нет записи в таблице гостя. До второго этапа не дошли.',null,null,'guest'));
    return trace;
  }
  if(!hit) trace.push(frame('Первый этап даёт кадр гостя '+guest.frame+'. Смещение прежнее.',guest.physical,null,'guest'));
  if(target===null) trace.push(frame('Для этого кадра гостя нет отображения у гипервизора.',guest.physical,null,'host'));
  else trace.push(frame(hit?'Сработал общий перевод из TLB. Промежуточный адрес отдельно не вычисляем.':
    'Второй этап даёт кадр хоста '+target+'. Смещение прежнее.',hit?null:guest.physical,target*16+guest.offset,hit?'hit':'host'));
  return trace;
}
export const pidViews=[
  {name:'Хост',ids:[81,410,421,510,528]},
  {name:'Группа A',ids:[null,1,7,null,null]},
  {name:'Группа B',ids:[null,null,null,1,7]},
] as const;
export const processLabels=['Служба хоста','Старт A','Задача A','Старт B','Задача B'];
export function visiblePid(view:number,target:number){
  if(!Number.isInteger(view)||!pidViews[view]||!Number.isInteger(target)||!processLabels[target])
    throw new RangeError('Неизвестная пара пространства имён и процесса');
  const ids=pidViews[view].ids;
  return {pid:ids[target],visible:ids.filter(n=>n!==null).length};
}

export function quotaTrace(workers:number,quota:number){
  if(!Number.isInteger(workers)||workers<1||workers>3||!Number.isInteger(quota)||quota<1||quota>12)
    throw new RangeError('От 1 до 3 потоков, от 1 до 12 мс процессорного времени');
  let used=0;
  const trace=[{elapsed:0,used,remaining:quota,running:0}];
  for(let elapsed=1;elapsed<=10;elapsed++){
    const running=Math.min(workers,quota-used);
    used+=running;
    trace.push({elapsed,used,remaining:quota-used,running});
  }
  return trace;
}

export const sampleStart=65528;
export const sampleEnd=65536;
export const contents=[1,2,3,4,5,6,7,8] as const;
export function linearRead(address:number,linked:boolean){
  if(!Number.isInteger(address)||address<sampleStart||address>sampleEnd)
    throw new RangeError('Адрес в диапазоне от 65528 до 65536');
  const inObject=covers(sampleStart,4,address,4);
  const inMemory=covers(0,sampleEnd,address,4);
  const value=linked&&inMemory?new DataView(Uint8Array.from(contents).buffer).getUint32(address-sampleStart,true):null;
  return {inObject,inMemory,value,status:!linked?'link':inMemory?'ok':'trap'};
}
