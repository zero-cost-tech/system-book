export type Cause='ordinary'|'protected'|'request'|'fault'|'interrupt';

export const causes={
  ordinary:'Сложение',protected:'Прямое чтение датчика',request:'Запрос к ядру',
  fault:'Повтор чтения',interrupt:'Сигнал таймера',
} as const;

export function readSensor(operation:number,device:number,allowed:boolean) {
  if (![operation,device].every(n=>Number.isInteger(n) && n>=0 && n<=15)) throw new RangeError('Требуются поля 0–15');
  if (operation!==7) return {result:-1,detail:'Неизвестный номер операции.'};
  if (device!==2) return {result:-2,detail:'Такого датчика нет.'};
  if (!allowed) return {result:-3,detail:'Нет права на чтение.'};
  return {result:37,detail:'Доступ разрешён. Датчик вернул 37.'};
}

interface Snapshot {
  mode:'user'|'kernel';
  pc:number;
  saved:number|null;
  result:number|null;
  message:string;
  stopped:boolean;
}

const entries={protected:180,request:120,fault:140,interrupt:160};

export function boundary(cause:Cause,pc:number,operation=7,device=2,allowed=true) {
  if (!Number.isInteger(pc) || pc<0 || pc>96 || pc%4) throw new RangeError('Нужен адрес команды от 0 до 96 с шагом 4');
  const start:Snapshot={mode:'user',pc,saved:null,result:null,stopped:false,
    message:cause==='interrupt'?'Таймер подал сигнал перед следующей командой.':'Приложение готово выполнить команду.'};
  if (cause==='ordinary') return [start,{...start,pc:pc+4,result:5,message:'Сложили 2 и 3. Уровень привилегий прежний.'}];
  const saved=cause==='request'?pc+4:pc;
  const entry:Snapshot={mode:'kernel',pc:entries[cause],saved,result:null,stopped:false,
    message:`Переход к обработчику ${entries[cause]}. В защищённом состоянии сохранён адрес ${saved}.`};
  if (cause==='protected') return [start,entry,{...entry,pc:entry.pc+4,stopped:true,
    message:'Прямое чтение запрещено. Приложение остановлено без доступа к датчику.'}];
  const action=cause==='request'?readSensor(operation,device,allowed):{result:null,
    detail:cause==='fault'?'Ядро подготовило недоступные ранее данные.':'Ядро учло событие таймера.'};
  const handled:Snapshot={...entry,pc:entry.pc+4,result:action.result,message:action.detail};
  const resume:Snapshot={...start,pc:saved,result:action.result,
    message:cause==='fault'?'Повторяем прерванное чтение с того же адреса.':cause==='interrupt'?
      'Выполним ожидавшую команду. Её адрес сохранён без изменения.':'Возврат к команде после запроса. Результат доступен приложению.'};
  const trace=[start,entry,handled,resume];
  if (cause==='fault') trace.push({...resume,pc:pc+4,result:9,message:'Повторное чтение дало 9. Команда завершена один раз.'});
  return trace;
}
