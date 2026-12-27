export function lifetimeTrace(early:boolean) {
  let local='—',dynamic='—',storage=false;
  function snapshot(message:string,ended=false) {
    return {global:ended?'—':'S',local,dynamic,storage,message};
  }
  const trace=[snapshot('Начало работы. Доступен статический объект S.')];
  local='L1';
  trace.push(snapshot('Первый вызов создал L1 по адресу 96.'));
  storage=true;
  trace.push(snapshot('Выделены байты 32–35. Объекта D пока нет.'));
  dynamic='D';
  trace.push(snapshot('Построили D в выделенном месте. Теперь его можно читать.'));
  function finishCall(){
    local='—';
    trace.push(snapshot('Возврат из первого вызова. Время жизни L1 закончилось.'));
  }
  if(!early) finishCall();
  dynamic='—';
  trace.push(snapshot('Жизнь D завершена. Место ещё занято, читать D уже нельзя.'));
  storage=false;
  trace.push(snapshot('Блок 32–35 возвращён распределителю.'));
  if(early) finishCall();
  local='L2';
  trace.push(snapshot('Второй вызов. Адрес 96 теперь отведён для L2.'));
  local='—';
  trace.push(snapshot('Возврат из второго вызова. Жизнь L2 завершена.'));
  trace.push(snapshot('Программа завершилась. Ни один объект больше недоступен.',true));
  return trace;
}

export type Actor='A'|'B';
export type Operation='lend'|'return'|'give'|'release';
export interface Command {actor:Actor;op:Operation}
type Rights={owner:Actor|null;reader:Actor|null};

export function rightsTrace(commands:readonly Command[]) {
  if(commands.length>24) throw new RangeError('Допустимо до 24 событий');
  let rights:Rights={owner:'A',reader:null};
  function snapshot(message:string,ok=true){return {...rights,message,ok};}
  const trace=[snapshot('A отвечает за буфер. Временного читателя нет.')];
  for(const {actor,op} of commands){
    const other=actor==='A'?'B':'A';
    if(!rights.owner) trace.push(snapshot('Буфер освобождён. Дальнейшие операции недоступны.',false));
    else if(op==='return'){
      if(rights.reader!==actor) trace.push(snapshot('Завершить чтение может только текущий читатель.',false));
      else{
        rights.reader=null;
        trace.push(snapshot(`${actor} завершает чтение. Владелец снова может распорядиться буфером.`));
      }
    } else if(rights.owner!==actor) trace.push(snapshot(`${actor} не владеет буфером. Действие отклонено.`,false));
    else if(rights.reader) trace.push(snapshot('Сначала нужно завершить временное чтение.',false));
    else if(op==='lend'){
      rights.reader=other;
      trace.push(snapshot(`${other} может читать. Ответственность остаётся у ${actor}.`));
    } else if(op==='give'){
      rights.owner=other;
      trace.push(snapshot(`Ответственность переходит от ${actor} к ${other}. Данные остаются на месте.`));
    } else{
      rights.owner=null;
      trace.push(snapshot(`${actor} освобождает буфер. Обязанность исполнена.`));
    }
  }
  return trace;
}
