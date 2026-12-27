import { byte } from './byte';

export function spaces(address:number,value:number,shared:boolean) {
  if (!Number.isInteger(address) || address<0 || address>3) throw new RangeError('Адрес от 0 до 3');
  const cells=[4,8,12,16,5,9,13,17];
  const a=[0,1,2,3],b=[4,5,shared?1:6,7];
  const before=cells.slice();
  cells[a[address]]=byte(value).unsigned;
  return [a,b].map(mapping=>mapping.map(index=>({
    label:String.fromCharCode(65+index),before:before[index],after:cells[index],target:index===a[address],
  })));
}

export type Launch='success'|'fork-error'|'exec-error';
export function lifecycle(mode:Launch,closeOnExec:boolean) {
  type Image='shell'|'report';
  type Child={pid:number;image:Image|null;value:number|null;fd:boolean;exit:number|null};
  const parent={pid:40,image:'shell',value:8,fd:true};
  let offset=5;
  function snapshot(message:string,child:Child|null=null,collected:number|null=null) {
    return {parent,child,offset,collected,message};
  }
  const trace=[snapshot('До fork. У родителя число 8 и открытие с позицией 5.')];
  if (mode==='fork-error') {
    trace.push(snapshot('Ошибка fork. Родитель получил −1, ребёнок не создан.'));
    return trace;
  }
  const copy:Child={pid:41,image:'shell',value:8,fd:true,exit:null};
  trace.push(snapshot('fork вернул 41 родителю и 0 ребёнку. Две ссылки ведут к одному открытию.',copy));
  offset+=2;
  const edited={...copy,value:9};
  trace.push(snapshot('Ребёнок изменил личный байт и прочитал два байта файла. Позиция общая.',edited));
  const ok=mode==='success';
  const next:Child=ok?{...edited,image:'report',value:0,fd:!closeOnExec}:edited;
  trace.push(snapshot(ok?'execve заменил образ. Начало новой программы с тем же PID.':'Файл программы не найден. execve вернул ошибку в старый образ.',next));
  const exit=ok?0:7;
  trace.push(snapshot('Ребёнок завершился. Остаётся запись со статусом для родителя.',{pid:41,image:null,value:null,fd:false,exit}));
  trace.push(snapshot('Родитель получил статус через wait. Запись ребёнка удалена.',null,exit));
  return trace;
}

export const stateNames={ready:'Готов',running:'Исполняется',blocked:'Ожидает',finished:'Завершён'} as const;
export type ProcessState=keyof typeof stateNames;
export const events={dispatch:'Выбор',wait:'Запрос ввода',wake:'Данные готовы',preempt:'Вытеснение',exit:'Завершение'} as const;
export type ProcessEvent=keyof typeof events;
const transitions:Record<ProcessState,Partial<Record<ProcessEvent,ProcessState>>>={
  ready:{dispatch:'running'},
  running:{wait:'blocked',preempt:'ready',exit:'finished'},
  blocked:{wake:'ready'},
  finished:{},
};
export function stateTrace(actions:readonly ProcessEvent[]) {
  if (actions.length>24) throw new RangeError('До 24 событий');
  let state:ProcessState='ready';
  const trace:{state:ProcessState;accepted:boolean}[]=[{state,accepted:true}];
  for (const action of actions) {
    const next:ProcessState|undefined=transitions[state][action];
    state=next??state;
    trace.push({state,accepted:next!==undefined});
  }
  return trace;
}
