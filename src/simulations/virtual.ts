import { byte } from './byte';

type Mode='faults'|'mapping';
type Policy='read'|'both'|'none';
type Reason='unmapped'|'denied'|'exhausted'|null;
type Page={policy:Policy;frame:number|null;value:number|null};

export function demandTrace(mode:Mode,requests:readonly number[],write:boolean,free:number) {
  if(!Number.isInteger(free) || free<0 || free>4) throw new RangeError('Допустимо от 0 до 4 свободных кадров');
  if(!requests.length || requests.length>8 || requests.some(n=>!Number.isInteger(n) || n<0 || n>3)) {
    throw new RangeError('От 1 до 8 обращений к страницам 0–3');
  }
  const pages:Page[]=mode==='mapping'
    ? Array.from({length:4},()=>({policy:'both',frame:null,value:null}))
    : [{policy:'read',frame:0,value:8},{policy:'both',frame:1,value:6},
       {policy:'both',frame:null,value:null},{policy:'none',frame:null,value:null}];
  let completed=0,exceptions=0;
  function snapshot(page:number|null,message:string,stop:Reason=null) {
    return {page,pages:pages.map(p=>({...p})),free,exceptions,completed,stop,message};
  }
  const trace=[snapshot(null,'До первой команды. Проверьте права области и наличие кадров.')];
  for(const index of requests) {
    const p=pages[index];
    const denied=write && p.policy==='read';
    const fault=p.frame===null || denied;
    if(fault){
      exceptions++;
      trace.push(snapshot(index,denied?'Защита от записи. Команда приостановлена, байт прежний.':'Перевода нет. Команда приостановлена, управление у ядра.'));
      if (p.policy==='none' || denied || free===0) {
        if(p.policy==='none') trace.push(snapshot(index,'Области нет. Остановка без повтора.','unmapped'));
        else if(denied) trace.push(snapshot(index,'Область только для чтения. Остановка без повтора.','denied'));
        else trace.push(snapshot(index,'Доступ разрешён, но нет свободного кадра. Остановка модели.','exhausted'));
        break;
      }
      p.frame=pages.filter(x=>x.frame!==null).length;
      p.value=0;
      free--;
      trace.push(snapshot(index,'Ядро выделило кадр и обнулило его, затем установило перевод. Команда ещё не завершена.'));
    }
    completed++;
    if(write) p.value=40+completed;
    const action=write?'Записан байт':'Прочитан байт';
    trace.push(snapshot(index,`${fault?'Повтор':'Сразу'}. ${action} ${p.value} на странице ${index}.`));
  }
  return trace;
}

export function copyTrace(shared:boolean,spare:boolean,value:number) {
  const next=byte(value).unsigned;
  let child=0,blocked=!shared,copies=0;
  const bytes=[8];
  function snapshot(message:string,failed=false) {
    return {parent:bytes[0],child,childValue:bytes[child],blocked,copies,failed,message};
  }
  const trace=[snapshot(shared?'После fork общая страница доступна для записи.':'После fork обе записи таблиц защищены от записи. Данные в одном кадре.')];
  if(!shared){
    trace.push(snapshot('Ребёнок пытается писать. Исключение до изменения байта.'));
    if(!spare){
      trace.push(snapshot('Кадра для копии нет. Останавливаем модель, обе версии целы.',true));
      return trace;
    }
    bytes.push(bytes[0]);
    child=1;
    copies++;
    blocked=false;
    trace.push(snapshot('Страница скопирована в кадр 1. Ребёнку разрешена запись в свою копию.'));
  }
  bytes[child]=next;
  trace.push(snapshot(shared?'Ребёнок записал байт в общий кадр.':'Повтор команды. Ребёнок записал байт в кадр 1.'));
  bytes[child]=next===255?0:next+1;
  trace.push(snapshot('Вторая запись ребёнка проходит сразу. Новый кадр не понадобился.'));
  return trace;
}
