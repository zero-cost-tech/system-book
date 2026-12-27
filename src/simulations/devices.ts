export type Resource='sensor'|'log';
interface Description {id:number;resource:Resource}
export type HandleAction={op:'open';resource:Resource}|{op:'close'|'dup'|'read';fd:number};
export const numbers=[3,4,5] as const;
export const handleLimit=24;
export const resources={sensor:'Датчик',log:'Журнал'};

function readStatus(description:Description|null) {
  return !description?'missing':description.resource==='log'?'denied':'ready';
}

export function handleTrace(actions:readonly HandleAction[]) {
  if (actions.length>handleLimit) throw new RangeError('Допустимо до 24 операций');
  const slots:(Description|null)[]=[{id:1,resource:'sensor'},null,null];
  function snapshot(message:string,fd:number|null,ok=true) {
    return {slots:slots.slice(),message,fd,ok};
  }
  const frames=[snapshot('Датчик уже открыт для чтения.',3)];
  for (const [i,a] of actions.entries()) {
    if (a.op!=='open' && !numbers.some(n=>n===a.fd)) throw new RangeError('Доступны номера 3–5');
    const slot=a.op==='open'?null:slots[a.fd-3];
    if (a.op!=='open' && !slot) {
      frames.push(snapshot('Номер свободен. Операция отклонена.',a.fd,false));
    } else if (a.op==='close') {
      slots[a.fd-3]=null;
      frames.push(snapshot(slots.includes(slot)?'Номер освобождён. Другая ссылка осталась.':'Удалена последняя ссылка на это открытие.',a.fd));
    } else if (a.op==='read') {
      const ok=readStatus(slot)==='ready';
      frames.push(snapshot(ok?'Прочитано значение 37.':'Чтение запрещено. Журнал открыт только для записи.',a.fd,ok));
    } else {
      const idx=slots.indexOf(null);
      if (idx===-1) {
        frames.push(snapshot('Все номера заняты. Таблица не изменилась.',null,false));
        continue;
      }
      slots[idx]=a.op==='open'?{resource:a.resource,id:i+2}:slot;
      frames.push(snapshot(a.op==='open'?'Новое открытие под номером '+(idx+3)+'.':'Другая ссылка на то же открытие под номером '+(idx+3)+'.',idx+3));
    }
  }
  return frames;
}

type Stage='app'|'kernel'|'driver'|'device';
export function driverTrace(fd:number,delay:number,poll:boolean,broken:boolean) {
  if (!numbers.some(n=>n===fd) || !Number.isInteger(delay) || delay<1 || delay>4) throw new RangeError('Проверьте номер и задержку');
  const slots=handleTrace([{op:'open',resource:'log'}]).at(-1)!.slots;
  const status=readStatus(slots[fd-3]);
  let t=0,checks=0,signals=0;
  function event(stage:Stage,message:string,answer:number|null=null) {
    return {t,checks,signals,stage,message,answer};
  }
  const trace=[event('app','Запрос на чтение по номеру '+fd+'.')];
  if (status!=='ready') {
    trace.push(event('kernel',status==='missing'?'Номер свободен.':'Нет права на чтение.'));
    trace.push(event('app','Отказ до обращения к драйверу.'));
    return trace;
  }
  trace.push(event('kernel','Номер 3 ведёт к датчику. Чтение разрешено.'));
  trace.push(event('driver','Драйвер передал устройству команду чтения.'));
  for (t=1;t<=delay;t++) {
    if (t===delay) {
      if (!poll) signals++;
      trace.push(event('device',(broken?'Устройство сообщило о сбое.':'Данные готовы.')+(poll?'':' Отправлено прерывание.')));
    }
    if (poll || t===delay) {
      checks++;
      trace.push(event('driver',t<delay?'Проверка статуса. Устройство пока занято.':
        broken?'В статусе ошибка. Данные не читаем.':'Статус подтверждает успех. Драйвер забирает 37.'));
    } else trace.push(event('device','Операция в работе. Проверки статуса нет.'));
  }
  t=delay;
  trace.push(event('kernel',broken?'Ядро возвращает ошибку устройства.':'Ядро готовит результат 37.'));
  trace.push(event('app',broken?'Чтение не удалось. Показание неизвестно.':'Приложение получило показание 37.',broken?null:37));
  return trace;
}
