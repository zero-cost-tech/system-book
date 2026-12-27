import {covers} from './layout';

export const sensorLimit=4;
const header=2;
const pair=2;

export function packetTrace(bytes:Uint8Array){
  const trace=[{stage:'Начало',message:'Получено байтов · '+bytes.length,ok:true,read:0,published:0}];
  function record(stage:string,message:string,ok:boolean,read:number,published=0){
    trace.push({stage,message,ok,read,published});
    return trace;
  }
  if(bytes.length<header) return record('Заголовок','Нужны два байта. Заголовок не читаем.',false,0);
  const version=bytes[0],count=bytes[1];
  if(version!==1) return record('Заголовок','Версия '+version+' не поддерживается.',false,header);
  record('Заголовок','Версия 1. Заявлено пар · '+count+'.',true,header);
  if(count<1||count>sensorLimit) return record('Лимит','Разрешено от 1 до 4 показаний.',false,header);
  const remaining=bytes.length-header;
  const fits=Math.floor(remaining/pair);
  if(count>fits) return record('Длина','Не хватает данных. Целых пар помещается · '+fits+'.',false,header);
  const size=pair*count;
  if(size!==remaining) return record('Длина','Лишние байты в конце · '+(remaining-size)+'.',false,header);
  record('Длина','Полезная часть ровно '+size+' Б. Можно читать пары.',true,header);
  const seen=new Set<number>();
  for(let i=header;i<bytes.length;i+=pair){
    const id=bytes[i],value=bytes[i+1];
    const label='Пара '+((i-header)/pair+1);
    if(id<1||id>sensorLimit) return record(label,'Номер датчика вне диапазона 1–4.',false,i+pair);
    if(seen.has(id)) return record(label,'Датчик '+id+' уже встречался.',false,i+pair);
    if(value>100) return record(label,'Влажность '+value+' % выше предела 100 %.',false,i+pair);
    seen.add(id);
    record(label,'Датчик '+id+' · влажность '+value+' %. Пара допустима.',true,i+pair);
  }
  return record('Приём','Все проверки пройдены. Пакет принят целиком.',true,bytes.length,count);
}

export type Sender='station'|'reader'|'unknown';
export function importDecision(channel:boolean,sender:Sender,value:number){
  if(!Number.isInteger(value)||value<0||value>255) throw new RangeError('Требуется один байт влажности');
  const steps=[
    {name:'Канал',ok:channel,reason:'Служба принимает данные только по защищённому соединению.'},
    {name:'Участник',ok:sender!=='unknown',reason:'Личность отправителя не подтверждена.'},
    {name:'Право записи',ok:sender==='station',reason:'Наблюдателю не разрешено добавлять показания.'},
  ];
  const failed=steps.findIndex(s=>!s.ok);
  if(failed>=0) return {steps:steps.slice(0,failed+1),accepted:false,message:steps[failed].reason};
  const result=packetTrace(Uint8Array.of(1,1,1,value)).at(-1)!;
  steps.push({name:'Данные',ok:result.ok,reason:result.message});
  return {steps,accepted:result.ok,message:result.ok?'Добавлено одно показание.':result.message};
}

export const humidity=[28,47,63,91] as const;
export function objectAccess(index:number,live:boolean){
  if(!Number.isInteger(index)||index<0||index>8) throw new RangeError('Индекс вне опыта');
  const mapped=covers(0,8,index,1);
  const inside=covers(0,humidity.length,index,1);
  return {mapped,inside,value:live&&inside?humidity[index]:undefined};
}
export const grants=['read','append','search','revise','network'] as const;
export type Grant=typeof grants[number];
export function workRights(byName:boolean,allowed:readonly Grant[]){
  const required:Grant[]=byName?['search','read','append']:['read','append'];
  const missing=required.filter(right=>!allowed.includes(right));
  const extra=grants.filter(right=>allowed.includes(right)&&!required.includes(right));
  return {required,missing,extra,possible:missing.length===0};
}

export const policies={
  initial:['read','append','network'],
  limited:['read','append'],
  strict:['read'],
} as const;
export type Policy=keyof typeof policies;
export const bufferPages=[2,6,4] as const;
export function protectionTrial(run:number,dep:boolean,policy:Policy,value:number){
  if(!Number.isInteger(run)||run<0||run>=bufferPages.length) throw new RangeError('Нет такого запуска');
  const dataPage=bufferPages[run];
  const address=16*dataPage+3;
  const scope:readonly Grant[]=policies[policy];
  const allowed=policies.initial.filter(right=>scope.includes(right));
  const rights=workRights(false,allowed);
  const input=importDecision(true,'station',value);
  return {dataPage,address,executable:!dep,allowed,rights,inputOk:input.accepted,
    written:input.accepted&&rights.possible};
}
