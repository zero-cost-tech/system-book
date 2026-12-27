export function signalTrace(count:number,blocked:boolean,handler:boolean) {
  if (!Number.isInteger(count) || count<1 || count>5) throw new RangeError('От одного до пяти сигналов в серии');
  let masked=blocked,pending=false,sent=0,delivered=0,calls=0,alive=true;
  function snapshot(message:string) {
    return {masked,pending,sent,delivered,calls,alive,message};
  }
  const frames=[snapshot('До первого события. SIGUSR1 ещё не возникал.')];
  function send() {
    sent++;
    const merged=pending;
    pending=true;
    frames.push(snapshot(merged?'Отметка SIGUSR1 уже установлена. Счётчик в очереди не появляется.':'Установлена отметка ожидающего SIGUSR1.'));
  }
  function check() {
    if (masked) {
      frames.push(snapshot('Доставка запрещена маской. Отметка остаётся.'));
      return;
    }
    pending=false;
    delivered++;
    if (handler) calls++;
    else alive=false;
    frames.push(snapshot(handler?'Сигнал доставлен. Обработчик вызван и вернулся.':'Сигнал доставлен. Действие по умолчанию завершает процесс.'));
  }
  for (let i=0;i<count && alive;i++) {
    send();
    check();
  }
  if (masked) {
    masked=false;
    frames.push(snapshot('Маска снята. Показываем момент перед проверкой доставки.'));
    check();
  }
  if (alive) {
    send();
    check();
  }
  return frames;
}
