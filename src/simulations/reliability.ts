import {durableTrace} from './journal';
import {sampleBytes,transferTrace,type Fault} from './io';
import {requestTrace} from './network';

export function reportTrace(limit:number,fault:Fault,keep:boolean){
  const calls=transferTrace('write',limit,fault,sampleBytes.length);
  const frames=calls.map<(typeof calls)[number]&{stage:string;reported:number|null;cause:string}>(c=>({...c,stage:'Запись',reported:null,cause:''}));
  const last=calls.at(-1)!;
  const failed=last.left>0;
  const cause=failed?(fault==='error'?'ENOSPC':'Нет продвижения'):'';
  frames.push({...last,stage:'Буфер',reported:last.data.length,cause,
    message:failed?'Остановились. Сохраняем число принятых байтов и причину.':'Все байты приняты. Долговечность ещё не проверяли.'});
  frames.push({...last,stage:'Импорт',reported:failed&&!keep?null:last.data.length,cause:keep?cause:'',
    message:!failed?'Импорт передал весь пакет в файл.':keep?'Пакет 17 записан частично. Известны причина и граница.':'Ошибка импорта. Граница и причина потеряны при возврате.'});
  return frames;
}

export const resources=['Файл','Буфер','Мьютекс'] as const;
export function cleanupTrace(stop:number,closeError:boolean){
  if(!Number.isInteger(stop)||stop<0||stop>4) throw new RangeError('Отказ на шаге 0–3 или успех 4');
  const held:string[]=[];
  let primary='',secondary='';
  function frame(action:string){return {held:[...held],primary,secondary,action};}
  const trace=[frame('Пока ничего не получено.')];
  for(const name of resources.slice(0,stop)){
    held.push(name);
    trace.push(frame('Получен ресурс · '+name));
  }
  if(stop<4) primary=['Открытие','Выделение','Захват','Запись'][stop];
  trace.push(frame(primary?'Отказ · '+primary:'Работа выполнена. Переходим к уборке.'));
  while(held.length){
    const name=held.pop()!;
    if(!held.length&&closeError){
      if(primary) secondary='Закрытие';
      else primary='Закрытие';
      trace.push(frame('Закрытие вернуло ошибку. Дескриптор уже освобождён.'));
    }else trace.push(frame('Освобождён ресурс · '+name));
  }
  return trace;
}

export type Loss='request'|'reply'|'none';
export function outcomeTrace(loss:Loss,deadline:number){
  const end=requestTrace(loss==='request'?'mtu':loss,deadline).at(-1)!;
  const times=[0,18,loss==='request'?19:25];
  if(end.outcome==='success') times.push(end.time);
  else times.push(deadline);
  return [...new Set(times)].sort((a,b)=>a-b).map(time=>{
    const applied=time>=25&&loss!=='request';
    const timedOut=time>=deadline&&end.outcome==='timeout';
    const received=end.outcome==='success'&&time===end.time;
    return {time,applied,timedOut,received,free:applied?9:10,
      client:received?'Успех':timedOut?'Исход неизвестен':'Ждёт',
      event:time===0?'Начали запрос.':time===18?'Команда отправлена.':time===19?'Пакет потерян до службы.':
        received?'Приложение приняло ответ.':time===25&&applied?
          (loss==='reply'?'Служба заняла место. Ответ потерян.':'Служба заняла место и отправила ответ.')+(time===deadline?' Истёк срок.':''):
          'Истёк срок. Клиент прекратил ожидание.'};
  });
}
export type Repeat='same'|'different'|'conflict';

function replay(reserved:number,saved:boolean,places:number,repeat:Repeat){
  if(saved&&repeat!=='different'){
    return {reserved,reply:repeat==='conflict'?'Конфликт':'Прежний результат'};
  }
  return {reserved:reserved+places,reply:'Новая бронь'};
}

export function retryTrace(repeat:Repeat,delay:number,budget:number){
  if(!Number.isInteger(delay)||delay<0||delay>20||!Number.isInteger(budget)||budget<70||budget>110)
    throw new RangeError('Пауза 0–20 мс, общий срок 70–110 мс');
  const first=outcomeTrace('reply',40);
  const trace=first.map(s=>({time:s.time,reserved:10-s.free,client:s.client,event:s.event,key:'K'}));
  const start=40+delay;
  if(start+40>budget){
    trace.push({...trace.at(-1)!,event:'Не хватает времени на полную попытку. Повтора нет.'});
    return trace;
  }
  const key=repeat==='different'?'L':'K';
  const after=replay(1,true,1,repeat);
  trace.push({time:start,reserved:1,client:'Ждёт',event:'После паузы отправляем запрос на '+(repeat==='conflict'?'два места.':'одно место.'),key});
  trace.push({time:start+25,reserved:after.reserved,client:'Ждёт',event:after.reply+' · служба отправляет ответ.',key});
  trace.push({time:start+34,reserved:after.reserved,client:after.reply,event:'Ответ на вторую попытку получен.',key});
  return trace;
}

export type Update='separate'|'safe'|'early'|'file'|'directory';
export function integrityTrace(mode:Update){
  function state(free:number,reserved:number,possible:string,ack:boolean,message:string){
    return {free,reserved,possible,ack,message,valid:free+reserved===10,promisedTooSoon:ack&&possible!=='B'};
  }
  if(mode==='separate') return [
    state(10,0,'A',false,'Оба счётчика в исходном состоянии.'),
    state(9,0,'Смесь',false,'Устойчиво уменьшили число свободных мест. Второе поле ещё старое.'),
    state(9,1,'B',false,'Устойчиво увеличили число занятых мест.'),
    state(9,1,'B',true,'Ответ отправлен. Сбой между полями всё ещё был возможен.'),
  ];
  return durableTrace(mode==='file'||mode==='directory'?mode:'none',mode==='early').map(s=>
    state(s.visible==='A'?10:9,s.visible==='A'?0:1,s.possible,s.ack,s.message));
}

export type Commit='effect'|'key'|'together';
export function crashMatrix(order:Commit,places:number){
  if(!Number.isInteger(places)||places<1||places>4) throw new RangeError('Бронь от 1 до 4 мест');
  function cut(stage:string,reserved:number,saved:boolean){
    const after=replay(reserved,saved,places,'same');
    return {stage,reserved,saved,after:after.reserved,reply:after.reply,valid:after.reserved===places};
  }
  const rows=[cut('До записи',0,false)];
  if(order==='effect') rows.push(cut('Только бронь',places,false));
  if(order==='key') rows.push(cut('Только ключ',0,true));
  rows.push(cut('Обе записи',places,true),cut('Ответ отправлен',places,true));
  return rows;
}
