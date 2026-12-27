export type Journal='empty'|'map'|'both'|'commit';
interface Disk {busy:boolean;linked:boolean;log:Journal}

export function recover(disk:Disk):Disk {
  if(disk.log==='commit') return {busy:true,linked:true,log:'empty'};
  return {...disk,log:'empty'};
}

export function journalTrace(useLog:boolean) {
  let log:Journal='empty',busy=false,linked=false;
  function snapshot(message:string){
    const disk={log,busy,linked};
    return {disk,message,after:recover(disk)};
  }
  const trace=[snapshot('Блок 4 свободен. У файла ещё нет ссылки на него.')];
  if(useLog){
    log='map';
    trace.push(snapshot('В журнале новая карта занятости. Ссылки там пока нет.'));
    log='both';
    trace.push(snapshot('Обе новые записи в журнале. Подтверждения ещё нет.'));
    log='commit';
    trace.push(snapshot('Подтверждение на носителе. При восстановлении нужно применить обе записи.'));
  }
  busy=true;
  trace.push(snapshot('В основной карте блок 4 занят. Узел пока прежний.'));
  linked=true;
  trace.push(snapshot('Узел обновлён. Карта и ссылка согласованы.'));
  if(useLog){
    log='empty';
    trace.push(snapshot('Обе основные записи сохранены. Освобождаем место в журнале.'));
  }
  return trace;
}

export type Failure='none'|'file'|'directory';
export function durableTrace(failure:Failure,early:boolean){
  let visible='A',file=false,directory=false,ack=false;
  function snapshot(message:string,failed=false) {
    const possible=visible==='A'?'A':directory?'B':'A или B';
    return {visible,file,directory,ack,possible,failed,message};
  }
  const trace=[snapshot('Устойчивое имя ведёт к версии A.')];
  trace.push(snapshot('Версия B записана во временный файл. Сохранение на устройстве ещё не подтверждено.'));
  if(failure==='file'){
    trace.push(snapshot('Ошибка синхронизации файла. Замену имени не выполняем.',true));
    return trace;
  }
  file=true;
  trace.push(snapshot('Синхронизация файла успешна. Байты B сохранены. Имя по-прежнему ведёт к A.'));
  visible='B';
  trace.push(snapshot('Имя заменено. Новое открытие видит B, устойчивость замены ещё не подтверждена.'));
  if(early){
    ack=true;
    trace.push(snapshot('Отправили ответ раньше подтверждения каталога. После сбоя можно потерять замену.'));
  }
  if(failure==='directory'){
    trace.push(snapshot('Ошибка синхронизации каталога. Результат после перезапуска не определён однозначно.',true));
    return trace;
  }
  directory=true;
  trace.push(snapshot('Каталог синхронизирован. В условиях модели имя и содержимое B сохранятся.'));
  if(!early){
    ack=true;
    trace.push(snapshot('Отправили подтверждение клиенту после успешной синхронизации.'));
  }
  return trace;
}
